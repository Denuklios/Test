"""Automatische Updates: bei JEDEM Start und alle 6 Stunden version.json auf GitHub prüfen.
Neue Version -> Zweig als Zip laden, Ordner jarvis-qwen drüberkopieren (data/, .env, .venv bleiben),
bei geänderter requirements.txt Pakete nachinstallieren, JARVIS neu starten."""
from __future__ import annotations

import hashlib
import io
import json
import os
import shutil
import subprocess
import sys
import threading
import time
import zipfile
from typing import Callable

import config

REPO = "Denuklios/Test"
FOLDER = "jarvis-qwen"
KEEP = {"data", ".env", ".venv", ".venv-ryan", "modelle", "__pycache__"}


def newer(remote: dict, local: dict) -> bool:
    try:
        return int(remote.get("build", 0)) > int(local.get("build", 0))
    except (TypeError, ValueError):
        return False


class Updater:
    def __init__(self, log: Callable[[str, str], None], restart: Callable[[], None]) -> None:
        self.log, self.restart = log, restart
        self.status = ""
        self.busy = threading.Lock()

    def start(self) -> None:
        def loop():
            while True:
                self.check()
                time.sleep(6 * 3600)
        threading.Thread(target=loop, daemon=True).start()

    def _get(self, url: str) -> bytes:
        import httpx

        r = httpx.get(url, timeout=60, follow_redirects=True, headers={"Cache-Control": "no-cache"})
        r.raise_for_status()
        return r.content

    def check(self, manual: bool = False) -> None:
        if not self.busy.acquire(blocking=False):
            return
        try:
            local = config.version()
            branch = local.get("branch", "main")
            url = f"https://raw.githubusercontent.com/{REPO}/{branch}/{FOLDER}/version.json?t={int(time.time())}"
            remote = json.loads(self._get(url))
            if not newer(remote, local):
                self.status = f"Version {local.get('version')} ist aktuell"
                if manual:
                    self.log(self.status, "tool")
                return
            self.log(f"Update auf {remote.get('version')} wird geladen: {remote.get('notes', '')}", "tool")
            self.install(remote.get("branch", branch))
            self.log("Update installiert, JARVIS startet neu …", "tool")
            time.sleep(1.5)
            self.restart()
        except Exception as e:  # noqa: BLE001
            self.status = f"Update-Prüfung fehlgeschlagen: {e}"
            self.log(self.status, "err")
        finally:
            self.busy.release()

    def install(self, branch: str) -> None:
        data = self._get(f"https://github.com/{REPO}/archive/refs/heads/{branch}.zip")
        old_req = _hash(config.ROOT / "requirements.txt")
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            names = [n for n in z.namelist() if f"/{FOLDER}/" in n]
            if not names:
                raise RuntimeError("Ordner fehlt im Download")
            prefix = names[0].split(f"/{FOLDER}/")[0] + f"/{FOLDER}/"
            for n in names:
                rel = n[len(prefix):]
                if not rel or rel.split("/")[0] in KEEP:
                    continue
                target = config.ROOT / rel
                if n.endswith("/"):
                    target.mkdir(parents=True, exist_ok=True)
                    continue
                target.parent.mkdir(parents=True, exist_ok=True)
                neu = z.read(n)
                try:
                    if target.exists() and target.read_bytes() == neu:
                        continue                      # unverändert (z. B. DLLs, die gerade benutzt werden)
                except OSError:
                    pass
                tmp = target.with_suffix(target.suffix + ".neu")
                tmp.write_bytes(neu)
                try:
                    os.replace(tmp, target)
                except PermissionError:
                    pass                              # Datei in Benutzung: wird beim nächsten Start übernommen
        if _hash(config.ROOT / "requirements.txt") != old_req:
            self.log("Neue Pakete werden installiert …", "tool")
            subprocess.run([sys.executable, "-m", "pip", "install", "-q", "-r",
                            str(config.ROOT / "requirements.txt")], check=False)


def apply_pending() -> None:
    """Beim Start: Dateien übernehmen, die beim Update noch in Benutzung waren (*.neu)."""
    kandidaten = list(config.ROOT.glob("*.neu"))
    for ordner in ("app", "ryan", "tests"):
        kandidaten += list((config.ROOT / ordner).rglob("*.neu"))
    for tmp in kandidaten:
        try:
            os.replace(tmp, tmp.with_suffix(""))
        except OSError:
            pass


def _hash(p) -> str:
    try:
        return hashlib.sha1(p.read_bytes()).hexdigest()
    except OSError:
        return ""
