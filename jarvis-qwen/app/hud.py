"""Kleiner Webserver für die Oberfläche (HUD). Python schickt Ereignisse per SSE, die Seite schickt Text/Befehle."""
from __future__ import annotations

import json
import os
import queue
import shutil
import subprocess
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Callable

import config

PORT = 8765


class Hud:
    def __init__(self, on_post: Callable[[str, str], None]) -> None:
        self.on_post = on_post
        self.clients: list[queue.Queue] = []
        self.lock = threading.Lock()
        self.last: dict[str, list] = {}           # letzter Stand je Aufruf (für neu geöffnete Fenster)
        hud = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *a):  # noqa: D401 - leise
                pass

            def do_GET(self):  # noqa: N802
                if self.path in ("/", "/index.html"):
                    body = (config.APP / "hud.html").read_bytes()
                    self.send_response(200)
                    self.send_header("Content-Type", "text/html; charset=utf-8")
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    self.wfile.write(body)
                elif self.path == "/events":
                    self.send_response(200)
                    self.send_header("Content-Type", "text/event-stream")
                    self.send_header("Cache-Control", "no-cache")
                    self.end_headers()
                    q: queue.Queue = queue.Queue()
                    with hud.lock:
                        hud.clients.append(q)
                        snapshot = list(hud.last.values())
                    try:
                        for msg in snapshot:
                            self.wfile.write(f"data: {json.dumps(msg)}\n\n".encode())
                        self.wfile.flush()
                        while True:
                            try:
                                msg = q.get(timeout=15)
                                self.wfile.write(f"data: {json.dumps(msg)}\n\n".encode())
                            except queue.Empty:
                                self.wfile.write(b": ping\n\n")
                            self.wfile.flush()
                    except (BrokenPipeError, ConnectionResetError, OSError):
                        pass
                    finally:
                        with hud.lock:
                            if q in hud.clients:
                                hud.clients.remove(q)
                else:
                    self.send_response(404)
                    self.end_headers()

            def do_POST(self):  # noqa: N802
                n = int(self.headers.get("Content-Length") or 0)
                body = self.rfile.read(n).decode("utf-8", "replace") if n else ""
                self.send_response(204)
                self.end_headers()
                threading.Thread(target=hud.on_post, args=(self.path.strip("/"), body), daemon=True).start()

        self.server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def call(self, name: str, *args, keep: bool = False) -> None:
        msg = {"call": name, "args": list(args)}
        with self.lock:
            if keep:
                self.last[name] = msg
            for q in self.clients:
                q.put(msg)

    def open_window(self) -> None:
        """Als eigenes Fenster (ohne Adressleiste) im Vollbild öffnen – Edge, sonst Chrome, sonst Standardbrowser."""
        url = f"http://127.0.0.1:{PORT}/"
        full = config.get_bool("VOLLBILD", True)
        cands = [shutil.which("msedge"), shutil.which("chrome"),
                 os.path.expandvars(r"%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"),
                 os.path.expandvars(r"%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"),
                 os.path.expandvars(r"%ProgramFiles%\Google\Chrome\Application\chrome.exe")]
        for exe in cands:
            if exe and os.path.exists(exe):
                args = [exe, f"--app={url}", f"--user-data-dir={config.DATA / 'fenster'}",
                        "--no-first-run", "--autoplay-policy=no-user-gesture-required"]
                if full:
                    args.append("--start-fullscreen")
                subprocess.Popen(args)
                return
        import webbrowser

        webbrowser.open(url)
