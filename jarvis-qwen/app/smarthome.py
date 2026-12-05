"""Smart-Home: nutzt die Geräte-Anbindung des alten JARVIS (Tuya, Meross, Alexa-Brücke) weiter.

Der alte JARVIS liegt unter ALTER_JARVIS (Standard C:\\Users\\rober\\Desktop\\JARVIS\\jarvis). Seine Smart-Home-Datei
wird von dort geladen, die eigenen Schlüssel (.env) werden mitgelesen. So muss nichts neu eingerichtet werden.
"""
from __future__ import annotations

import difflib
import importlib.util
import inspect
import os
import sys
from pathlib import Path

import config


def _load_env(folder: Path) -> None:
    env = folder / ".env"
    if not env.exists():
        env = folder.parent / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8-sig").splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


class SmartHome:
    def __init__(self) -> None:
        self.ok = False
        self.error = ""
        self.hub = None
        folder = Path(config.get("ALTER_JARVIS", r"C:\Users\rober\Desktop\JARVIS\jarvis"))
        try:
            if not folder.exists():
                raise FileNotFoundError(f"Ordner {folder} fehlt")
            _load_env(folder)
            src = None
            for p in sorted(folder.glob("*.py")):
                t = p.read_text(encoding="utf-8", errors="ignore")
                if "_load_tuya" in t or "_load_meross" in t:
                    src = p
                    break
            if src is None:
                raise FileNotFoundError("Smart-Home-Datei im alten JARVIS nicht gefunden")
            sys.path.insert(0, str(folder))
            spec = importlib.util.spec_from_file_location("alter_jarvis_" + src.stem, src)
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            cls = next(c for _, c in inspect.getmembers(mod, inspect.isclass)
                       if c.__module__ == mod.__name__ and hasattr(c, "_load_tuya"))
            self.hub = cls()
            self.ok = True
        except Exception as e:  # noqa: BLE001
            self.error = str(e)

    # ------------------------------------------------------------ Hilfen
    def names(self) -> list[str]:
        devs = getattr(self.hub, "devices", []) or []
        return [getattr(d, "name", str(d)) for d in devs]

    def _find(self, name: str):
        devs = getattr(self.hub, "devices", []) or []
        names = [getattr(d, "name", "") for d in devs]
        low = name.lower()
        for d, n in zip(devs, names):
            if n.lower() == low:
                return d
        cand = [d for d, n in zip(devs, names) if low in n.lower() or n.lower() in low]
        if cand:
            return cand[0]
        m = difflib.get_close_matches(low, [n.lower() for n in names], n=1, cutoff=0.55)
        return devs[[n.lower() for n in names].index(m[0])] if m else None

    def _call(self, candidates: list[str], *args):
        for c in candidates:
            fn = getattr(self.hub, c, None)
            if callable(fn):
                return fn(*args)
        raise AttributeError("keine passende Schalt-Methode (" + ", ".join(candidates) + ")")

    # ------------------------------------------------------------ Befehl
    def do(self, aktion: str, geraet: str = "", helligkeit: int | None = None) -> str:
        if aktion == "liste":
            return "Geräte: " + ", ".join(self.names()) if self.names() else "Keine Geräte gefunden."
        dev = self._find(geraet) if geraet else None
        if dev is None:
            return f"Gerät {geraet} nicht gefunden. Vorhanden: " + ", ".join(self.names())
        name = getattr(dev, "name", geraet)
        if aktion == "status":
            r = self._call(["status", "get_state", "state"], dev)
            return f"{name}: {r}"
        on = aktion == "an"
        if helligkeit is not None:
            try:
                r = self._call(["set_brightness", "brightness", "dim"], dev, int(helligkeit))
                return f"{name} auf {helligkeit} Prozent. {r or ''}".strip()
            except AttributeError:
                pass
        r = self._call(["switch", "set_power", "turn", "set", "power", "toggle"], dev, on)
        return f"{name} {'an' if on else 'aus'}. {r or ''}".strip()
