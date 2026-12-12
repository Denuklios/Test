"""Einstellungen aus .env, Pfade und Versionsinfo."""
from __future__ import annotations

import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent          # jarvis-qwen/
APP = ROOT / "app"
DATA = ROOT / "data"                                    # bleibt bei Updates unangetastet
DATA.mkdir(exist_ok=True)
LOG = DATA / "jarvis.log"


# Zweite Ablage im Benutzerprofil: Schlüssel überleben Neuinstallation, neuen Ordner und Updates.
DAUERHAFT = Path.home() / ".jarvis" / "zugang.env"
DAUERHAFT_KEYS = ("ANTHROPIC_API_KEY", "FK_CODE", "FK_URL")


def _read_env(env: Path) -> None:
    if not env.exists():
        return
    for line in env.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        if v.strip():
            os.environ.setdefault(k.strip(), v.strip())


def _load_env() -> None:
    _read_env(ROOT / ".env")
    _read_env(DAUERHAFT)


_load_env()


def get(key: str, default: str = "") -> str:
    return os.environ.get(key, "").strip() or default


def get_float(key: str, default: float) -> float:
    try:
        return float(get(key, str(default)).replace(",", "."))
    except ValueError:
        return default


def get_bool(key: str, default: bool) -> bool:
    v = get(key, "1" if default else "0").lower()
    return v in ("1", "ja", "true", "on", "an")


def version() -> dict:
    try:
        return json.loads((ROOT / "version.json").read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return {"build": 0, "version": "?", "branch": "main"}


def save_env_value(key: str, value: str) -> None:
    """Einen Wert in .env setzen (z. B. API-Schlüssel aus dem HUD)."""
    env = ROOT / ".env"
    lines = env.read_text(encoding="utf-8-sig").splitlines() if env.exists() else []
    out, done = [], False
    for line in lines:
        if line.split("=", 1)[0].strip() == key:
            out.append(f"{key}={value}")
            done = True
        else:
            out.append(line)
    if not done:
        out.append(f"{key}={value}")
    env.write_text("\n".join(out) + "\n", encoding="utf-8")
    os.environ[key] = value
    if key in DAUERHAFT_KEYS:
        try:
            DAUERHAFT.parent.mkdir(parents=True, exist_ok=True)
            alt = DAUERHAFT.read_text(encoding="utf-8").splitlines() if DAUERHAFT.exists() else []
            neu = [z for z in alt if z.split("=", 1)[0].strip() != key] + [f"{key}={value}"]
            DAUERHAFT.write_text("\n".join(neu) + "\n", encoding="utf-8")
        except OSError:
            pass


def _sichern() -> None:
    """Vorhandene Zugänge aus .env einmalig ins Benutzerprofil übernehmen."""
    try:
        da = DAUERHAFT.read_text(encoding="utf-8") if DAUERHAFT.exists() else ""
        for k in DAUERHAFT_KEYS:
            v = os.environ.get(k, "").strip()
            if v and f"{k}={v}" not in da:
                save_env_value(k, v)
    except OSError:
        pass


_sichern()
