"""Kamera des Geräts, auf dem JARVIS läuft: Schnappschuss für Claude + Helligkeit beobachten."""
from __future__ import annotations

import threading
import time
from typing import Callable

import config


class Camera:
    def __init__(self, on_light_change: Callable[[str, float], None]) -> None:
        self.index = int(config.get("KAMERA_INDEX", "0") or 0)
        self.on_light_change = on_light_change
        self.brightness = -1.0
        self.error: str | None = None
        self._lock = threading.Lock()
        threading.Thread(target=self._watch, daemon=True).start()

    def _grab(self):
        import os

        import cv2

        api = cv2.CAP_DSHOW if os.name == "nt" else cv2.CAP_ANY
        with self._lock:
            cap = cv2.VideoCapture(self.index, api)
            try:
                if not cap.isOpened():
                    self.error = "Kamera lässt sich nicht öffnen (von anderem Programm benutzt?)"
                    return None
                cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
                cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
                frame = None
                t = time.time()
                while time.time() - t < 1.5:    # Belichtung einpendeln lassen
                    ok, f = cap.read()
                    if ok:
                        frame = f
                self.error = None if frame is not None else "Kamera liefert kein Bild"
                return frame
            finally:
                cap.release()

    def snapshot(self) -> bytes | None:
        import cv2

        frame = self._grab()
        if frame is None:
            return None
        self.brightness = float(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY).mean())
        ok, jpg = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
        return jpg.tobytes() if ok else None

    def _watch(self) -> None:
        """Alle 2 Minuten Helligkeit messen; meldet 'hell' oder 'dunkel', wenn es deutlich umschlägt."""
        import cv2

        state = None
        while True:
            try:
                frame = self._grab()
                if frame is not None:
                    b = float(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY).mean())
                    self.brightness = b
                    new = "hell" if b > 70 else "dunkel" if b < 35 else state
                    if state is not None and new != state:
                        self.on_light_change(new, b)
                    state = new
            except Exception as e:  # noqa: BLE001
                self.error = str(e)
            time.sleep(120)
