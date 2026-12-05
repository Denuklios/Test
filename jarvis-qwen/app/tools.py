"""Werkzeuge, die JARVIS (Claude) benutzen kann. Jede Funktion gibt Text (oder ein Bild) zurück."""
from __future__ import annotations

import base64
import ctypes
import datetime as dt
import json
import os
import subprocess
import threading
import time
import webbrowser
from pathlib import Path
from typing import Any, Callable

import config

WIN = os.name == "nt"

# ===================================================================== Wetter (Open-Meteo, kostenlos)

_WMO = {0: "klar", 1: "überwiegend klar", 2: "teils bewölkt", 3: "bedeckt", 45: "Nebel", 48: "Reifnebel",
        51: "leichter Nieselregen", 53: "Nieselregen", 55: "starker Nieselregen", 56: "gefrierender Niesel",
        57: "gefrierender Niesel", 61: "leichter Regen", 63: "Regen", 65: "starker Regen", 66: "Eisregen",
        67: "starker Eisregen", 71: "leichter Schneefall", 73: "Schneefall", 75: "starker Schneefall",
        77: "Schneegriesel", 80: "Regenschauer", 81: "Regenschauer", 82: "heftige Schauer",
        85: "Schneeschauer", 86: "starke Schneeschauer", 95: "Gewitter", 96: "Gewitter mit Hagel",
        99: "schweres Gewitter mit Hagel"}
_DIRS = ["Nord", "Nordost", "Ost", "Südost", "Süd", "Südwest", "West", "Nordwest"]
_geo_cache: dict[str, tuple[float, float, str]] = {}
_weather_cache: dict[str, tuple[float, dict]] = {}


def _http_json(url: str, timeout: float = 10, headers: dict | None = None) -> Any:
    import httpx

    r = httpx.get(url, timeout=timeout, headers=headers or {}, follow_redirects=True)
    r.raise_for_status()
    return r.json()


def geocode(name: str) -> tuple[float, float, str]:
    if name in _geo_cache:
        return _geo_cache[name]
    if name == config.get("ORT") and config.get("ORT_LAT") and config.get("ORT_LON"):
        res = (config.get_float("ORT_LAT", 0), config.get_float("ORT_LON", 0), name)
    else:
        import urllib.parse

        j = _http_json("https://geocoding-api.open-meteo.com/v1/search?count=1&language=de&name="
                       + urllib.parse.quote(name))
        if not j.get("results"):
            raise ValueError(f"Ort {name} nicht gefunden")
        g = j["results"][0]
        res = (g["latitude"], g["longitude"], g["name"])
    _geo_cache[name] = res
    return res


def weather(place: str = "") -> dict:
    place = place or config.get("ORT", "Vilsbæk")
    if place in _weather_cache and time.time() - _weather_cache[place][0] < 600:
        return _weather_cache[place][1]
    lat, lon, name = geocode(place)
    j = _http_json(
        f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&timezone=auto"
        "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,"
        "wind_gusts_10m,precipitation,relative_humidity_2m"
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,"
        "precipitation_sum,sunrise,sunset&forecast_days=3")
    c, d = j["current"], j["daily"]
    out = {
        "ort": name,
        "jetzt": {"temperatur": round(c["temperature_2m"]), "gefuehlt": round(c["apparent_temperature"]),
                  "wetter": _WMO.get(c["weather_code"], "?"), "wind_kmh": round(c["wind_speed_10m"]),
                  "boeen_kmh": round(c["wind_gusts_10m"]), "windrichtung": _DIRS[int((c["wind_direction_10m"] + 22.5) // 45) % 8],
                  "niederschlag_mm": c["precipitation"], "feuchte": c["relative_humidity_2m"]},
        "tage": [{"datum": d["time"][i], "wetter": _WMO.get(d["weather_code"][i], "?"),
                  "max": round(d["temperature_2m_max"][i]), "min": round(d["temperature_2m_min"][i]),
                  "regen_prozent": d["precipitation_probability_max"][i], "regen_mm": d["precipitation_sum"][i],
                  "sonnenaufgang": d["sunrise"][i][-5:], "sonnenuntergang": d["sunset"][i][-5:]}
                 for i in range(len(d["time"]))],
    }
    _weather_cache[place] = (time.time(), out)
    return out


# ===================================================================== Familienkalender

class Familienkalender:
    """Liest den eigenen Familienkalender (api.php?a=sync mit X-Group-Key), wie die SchichtWecker-App."""

    def __init__(self) -> None:
        self.file = config.DATA / "familienkalender.json"
        self.url = config.get("FK_URL")
        self.code = config.get("FK_CODE")
        self.me = config.get("FK_ME", "Robert")

    def connected(self) -> bool:
        return bool(self.url and self.code)

    def _cache(self) -> dict:
        try:
            return json.loads(self.file.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            return {"since": 0, "member": {}, "event": {}}

    def sync(self) -> None:
        c = self._cache()
        j = _http_json(f"{self.url}?a=sync&since={c.get('since', 0)}", timeout=20,
                       headers={"X-Group-Key": self.code, "Accept": "application/json"})
        if not j.get("ok"):
            raise RuntimeError(j.get("error", "Fehler vom Kalender-Server"))
        for kind, key in (("member", "members"), ("event", "events")):
            for o in j.get(key) or []:
                if not o.get("id"):
                    continue
                if o.get("deleted"):
                    c[kind].pop(o["id"], None)
                else:
                    c[kind][o["id"]] = o
        c["since"] = j.get("since", c.get("since", 0))
        self.file.write_text(json.dumps(c, ensure_ascii=False), encoding="utf-8")

    def events(self, days: int = 7, everyone: bool = False) -> list[dict]:
        c = self._cache()
        members = {m["id"]: m.get("name", "?") for m in c["member"].values()}
        me = next((i for i, n in members.items() if n.strip().lower() == self.me.lower()), "")
        today = dt.date.today()
        return expand_events(list(c["event"].values()), "" if everyone else me, today,
                             today + dt.timedelta(days=days), members)


def _parse_dt(s: str | None) -> dt.datetime | None:
    if not s:
        return None
    try:
        if s.endswith("Z") or (len(s) > 19 and s[-6] in "+-" and s[-3] == ":"):
            return dt.datetime.fromisoformat(s.replace("Z", "+00:00")).astimezone().replace(tzinfo=None)
        return dt.datetime.fromisoformat(s[:19])
    except ValueError:
        try:
            return dt.datetime.combine(dt.date.fromisoformat(s[:10]), dt.time())
        except ValueError:
            return None


def _add_months(d: dt.datetime, n: int) -> dt.datetime:
    import calendar

    m = d.month - 1 + n
    y, m = d.year + m // 12, m % 12 + 1
    return d.replace(year=y, month=m, day=min(d.day, calendar.monthrange(y, m)[1]))


def expand_events(events: list[dict], me: str, frm: dt.date, to: dt.date, members: dict) -> list[dict]:
    """Wiederholungen ausrechnen (daily/weekly/biweekly/monthly/yearly, interval, repeatUntil, exdates)."""
    out = []
    for e in events:
        if e.get("deleted") or e.get("kind") in ("birthday_hidden",):
            continue
        if me:
            parts = e.get("participants") or []
            if e.get("ownerId") != me and me not in parts:
                continue
        s0 = _parse_dt(e.get("start"))
        if not s0:
            continue
        e0 = _parse_dt(e.get("end")) or s0
        dur = max(e0 - s0, dt.timedelta(0))
        rep, iv = e.get("repeat") or "none", max(1, int(e.get("interval") or 1))
        if rep == "biweekly":
            rep, iv = "weekly", 2
        until = _parse_dt(e.get("repeatUntil"))
        ex = set(e.get("exdates") or [])
        who = [members.get(p, "") for p in (e.get("participants") or [])]

        def add(s: dt.datetime) -> None:
            out.append({"titel": e.get("title", ""), "start": s, "ende": s + dur, "ganztags": bool(e.get("allDay")),
                        "art": e.get("kind", "normal"), "wer": [w for w in who if w]})

        if rep in ("none", ""):
            if frm - dt.timedelta(days=1) <= s0.date() <= to:
                add(s0)
            continue
        for n in range(0, 3000):
            if rep == "daily":
                s = s0 + dt.timedelta(days=n * iv)
            elif rep == "weekly":
                s = s0 + dt.timedelta(weeks=n * iv)
            elif rep == "monthly":
                s = _add_months(s0, n * iv)
            else:
                s = _add_months(s0, 12 * n * iv)
            if s.date() > to or (until and s.date() > until.date()):
                break
            if s.date().isoformat() in ex or s.date() < frm:
                continue
            add(s)
    return sorted(out, key=lambda x: x["start"])


# ===================================================================== Erinnerungen / Timer

class Reminders:
    def __init__(self, notify: Callable[[str], None]) -> None:
        self.file = config.DATA / "erinnerungen.json"
        self.notify = notify
        self.items: list[dict] = self._load()
        self.lock = threading.Lock()
        threading.Thread(target=self._loop, daemon=True).start()

    def _load(self) -> list[dict]:
        try:
            return json.loads(self.file.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            return []

    def _save(self) -> None:
        self.file.write_text(json.dumps(self.items, ensure_ascii=False, indent=1), encoding="utf-8")

    def add(self, when: dt.datetime, text: str) -> dict:
        with self.lock:
            item = {"id": int(time.time() * 1000), "zeit": when.isoformat(timespec="seconds"), "text": text}
            self.items.append(item)
            self._save()
        return item

    def remove(self, text_or_id: str) -> int:
        with self.lock:
            before = len(self.items)
            self.items = [i for i in self.items if str(i["id"]) != text_or_id
                          and text_or_id.lower() not in i["text"].lower()]
            self._save()
            return before - len(self.items)

    def upcoming(self) -> list[dict]:
        return sorted(self.items, key=lambda i: i["zeit"])

    def _loop(self) -> None:
        while True:
            now = dt.datetime.now()
            due = []
            with self.lock:
                for i in list(self.items):
                    if dt.datetime.fromisoformat(i["zeit"]) <= now:
                        due.append(i)
                        self.items.remove(i)
                if due:
                    self._save()
            for i in due:
                self.notify(i["text"])
            time.sleep(1)


# ===================================================================== Gedächtnis

class Memory:
    def __init__(self) -> None:
        self.file = config.DATA / "gedaechtnis.json"
        try:
            self.facts: list[str] = json.loads(self.file.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            self.facts = []

    def add(self, fact: str) -> None:
        if fact and fact not in self.facts:
            self.facts.append(fact)
            self.file.write_text(json.dumps(self.facts, ensure_ascii=False, indent=1), encoding="utf-8")

    def forget(self, what: str) -> int:
        before = len(self.facts)
        self.facts = [f for f in self.facts if what.lower() not in f.lower()]
        self.file.write_text(json.dumps(self.facts, ensure_ascii=False, indent=1), encoding="utf-8")
        return before - len(self.facts)


# ===================================================================== Windows-Steuerung

VK = {"play": 0xB3, "pause": 0xB3, "weiter": 0xB0, "naechster": 0xB0, "zurueck": 0xB1, "vorheriger": 0xB1,
      "stopp": 0xB2, "stumm": 0xAD, "leiser": 0xAE, "lauter": 0xAF}


def press(vk: int, times: int = 1) -> None:
    if not WIN:
        return
    for _ in range(times):
        ctypes.windll.user32.keybd_event(vk, 0, 0, 0)
        ctypes.windll.user32.keybd_event(vk, 0, 2, 0)
        time.sleep(0.01)


def set_volume(percent: int) -> str:
    """Lautstärke in 2-%-Schritten über die Lautstärketasten setzen (ohne Zusatzpakete)."""
    percent = max(0, min(100, int(percent)))
    press(VK["leiser"], 50)
    press(VK["lauter"], round(percent / 2))
    return f"Lautstärke auf {percent} Prozent"


def _start_menu_links() -> list[Path]:
    dirs = [Path(os.environ.get("APPDATA", "")) / r"Microsoft\Windows\Start Menu\Programs",
            Path(os.environ.get("PROGRAMDATA", "")) / r"Microsoft\Windows\Start Menu\Programs",
            Path.home() / "Desktop", Path(os.environ.get("PUBLIC", r"C:\Users\Public")) / "Desktop"]
    out = []
    for d in dirs:
        if d.exists():
            out += list(d.rglob("*.lnk")) + list(d.rglob("*.url"))
    return out


_APPS = {"rechner": "calc", "taschenrechner": "calc", "editor": "notepad", "notepad": "notepad",
         "explorer": "explorer", "dateien": "explorer", "einstellungen": "ms-settings:",
         "aufgabenplanung": "taskschd.msc", "task manager": "taskmgr", "taskmanager": "taskmgr",
         "paint": "mspaint", "kamera": "microsoft.windows.camera:", "spotify": "spotify:",
         "mail": "outlookmail:", "kalender": "outlookcal:", "word": "winword", "excel": "excel"}


def open_program(name: str) -> str:
    low = name.lower().strip()
    if low in _APPS:
        os.startfile(_APPS[low]) if WIN else None
        return f"{name} geöffnet"
    proj = Path.home() / "Documents" / "Projekte" / "Windows-Programme"
    best = None
    for p in ([*proj.rglob("*.exe")] if proj.exists() else []) + _start_menu_links():
        stem = p.stem.lower()
        if low == stem:
            best = p
            break
        if low in stem and (best is None or len(stem) < len(best.stem)):
            best = p
    if best:
        os.startfile(str(best)) if WIN else None
        return f"{best.stem} geöffnet"
    return f"Kein Programm namens {name} gefunden"


def system_status() -> dict:
    import psutil

    b = psutil.sensors_battery() if hasattr(psutil, "sensors_battery") else None
    vm = psutil.virtual_memory()
    du = psutil.disk_usage(os.environ.get("SystemDrive", "C:") + "\\" if WIN else "/")
    return {"cpu_prozent": psutil.cpu_percent(interval=0.3), "ram_belegt_gb": round(vm.used / 1e9, 1),
            "ram_gesamt_gb": round(vm.total / 1e9, 1), "festplatte_frei_gb": round(du.free / 1e9),
            "akku": None if b is None else {"prozent": round(b.percent), "laedt": b.power_plugged},
            "laeuft_seit": str(dt.timedelta(seconds=int(time.time() - psutil.boot_time())))}


def pc_action(action: str) -> str:
    if not WIN:
        return "Nur unter Windows"
    if action == "sperren":
        ctypes.windll.user32.LockWorkStation()
        return "Bildschirm gesperrt"
    if action == "bildschirm_aus":
        ctypes.windll.user32.SendMessageW(0xFFFF, 0x0112, 0xF170, 2)
        return "Bildschirm aus"
    cmds = {"herunterfahren": "shutdown /s /t 30", "neustart": "shutdown /r /t 30",
            "abbrechen": "shutdown /a", "energiesparen": "rundll32.exe powrprof.dll,SetSuspendState 0,1,0"}
    if action in cmds:
        subprocess.Popen(cmds[action], shell=True)
        return {"herunterfahren": "Fahre in 30 Sekunden herunter (abbrechen möglich)",
                "neustart": "Neustart in 30 Sekunden (abbrechen möglich)",
                "abbrechen": "Abgebrochen", "energiesparen": "Energiesparmodus"}[action]
    return f"Unbekannte Aktion {action}"


# ===================================================================== Werkzeug-Liste für Claude

def _tool(name: str, desc: str, props: dict, required: list[str] | None = None) -> dict:
    return {"name": name, "description": desc, "eager_input_streaming": True,
            "input_schema": {"type": "object", "properties": props, "required": required or []}}


TOOLS = [
    _tool("wetter", "Aktuelles Wetter und Vorhersage für 3 Tage. Ohne Ort: Wohnort des Nutzers.",
          {"ort": {"type": "string"}}),
    _tool("kalender", "Termine aus Roberts Familienkalender (Schichten, Termine) für die nächsten Tage.",
          {"tage": {"type": "integer", "description": "Anzahl Tage ab heute, Standard 7"},
           "alle": {"type": "boolean", "description": "true = Termine der ganzen Familie"}}),
    _tool("erinnerung_stellen", "Timer oder Erinnerung stellen. Entweder minuten ODER uhrzeit (HH:MM, optional datum YYYY-MM-DD).",
          {"text": {"type": "string"}, "minuten": {"type": "number"}, "uhrzeit": {"type": "string"},
           "datum": {"type": "string"}}, ["text"]),
    _tool("erinnerungen", "Offene Timer/Erinnerungen auflisten oder eine löschen.",
          {"loeschen": {"type": "string", "description": "Text oder ID der zu löschenden Erinnerung"}}),
    _tool("merken", "Etwas dauerhaft über den Nutzer merken (Vorlieben, Namen, Fakten) oder vergessen.",
          {"fakt": {"type": "string"}, "vergessen": {"type": "string"}}),
    _tool("programm_oeffnen", "Ein Programm auf dem PC öffnen (z. B. Chrome, Spotify, StickStudio, Rechner).",
          {"name": {"type": "string"}}, ["name"]),
    _tool("webseite_oeffnen", "Eine Webseite oder Suche im Browser öffnen (YouTube, Google Maps usw.).",
          {"url": {"type": "string"}}, ["url"]),
    _tool("medien", "Musik/Video steuern oder Lautstärke ändern.",
          {"aktion": {"type": "string", "enum": ["play", "pause", "weiter", "zurueck", "stumm", "lauter", "leiser", "lautstaerke"]},
           "prozent": {"type": "integer", "description": "nur bei lautstaerke"}}, ["aktion"]),
    _tool("pc", "PC sperren, Bildschirm aus, herunterfahren, Neustart, Energiesparen oder Herunterfahren abbrechen. "
          "Herunterfahren und Neustart nur, wenn der Nutzer es ausdrücklich will.",
          {"aktion": {"type": "string", "enum": ["sperren", "bildschirm_aus", "herunterfahren", "neustart", "energiesparen", "abbrechen"]}},
          ["aktion"]),
    _tool("systemstatus", "Prozessor, Arbeitsspeicher, Festplatte, Akku des PCs.", {}),
    _tool("kamera", "Mit der Kamera des Geräts schauen (was ist zu sehen, wie hell ist es, hält jemand etwas hoch).",
          {"frage": {"type": "string"}}),
    _tool("smarthome", "Lampen, Steckdosen und Geräte schalten (Tuya, Meross, Alexa). "
          "aktion 'liste' zeigt alle Geräte.",
          {"geraet": {"type": "string"}, "aktion": {"type": "string", "enum": ["an", "aus", "liste", "status"]},
           "helligkeit": {"type": "integer"}}, ["aktion"]),
    _tool("zwischenablage", "Text in die Zwischenablage kopieren oder den Inhalt lesen.",
          {"text": {"type": "string", "description": "leer lassen zum Lesen"}}),
]


class Toolbox:
    def __init__(self, reminders: Reminders, memory: Memory, camera, smarthome, kalender: Familienkalender) -> None:
        self.reminders, self.memory, self.camera = reminders, memory, camera
        self.smarthome, self.kalender = smarthome, kalender

    def run(self, name: str, args: dict) -> str | list:
        fn = getattr(self, "t_" + name, None)
        if fn is None:
            return f"Unbekanntes Werkzeug {name}"
        return fn(**{k: v for k, v in (args or {}).items() if v not in (None, "")})

    def t_wetter(self, ort: str = "") -> str:
        return json.dumps(weather(ort), ensure_ascii=False)

    def t_kalender(self, tage: int = 7, alle: bool = False) -> str:
        if not self.kalender.connected():
            return "Familienkalender ist nicht verbunden (FK_CODE fehlt in .env)."
        try:
            self.kalender.sync()
        except Exception as e:  # noqa: BLE001
            note = f"(Server nicht erreichbar: {e}; zeige zuletzt gespeicherten Stand) "
        else:
            note = ""
        ev = self.kalender.events(int(tage), bool(alle))
        if not ev:
            return note + "Keine Termine in diesem Zeitraum."
        lines = []
        for e in ev[:40]:
            when = e["start"].strftime("%a %d.%m.") + ("" if e["ganztags"] else e["start"].strftime(" %H:%M"))
            lines.append(f"{when}: {e['titel']}" + (f" ({', '.join(e['wer'])})" if alle and e["wer"] else ""))
        return note + "\n".join(lines)

    def t_erinnerung_stellen(self, text: str, minuten: float | None = None, uhrzeit: str = "", datum: str = "") -> str:
        now = dt.datetime.now()
        if minuten is not None:
            when = now + dt.timedelta(minutes=float(minuten))
        elif uhrzeit:
            h, m = (int(x) for x in uhrzeit.replace(".", ":").split(":")[:2])
            day = dt.date.fromisoformat(datum) if datum else now.date()
            when = dt.datetime.combine(day, dt.time(h, m))
            if when <= now and not datum:
                when += dt.timedelta(days=1)
        else:
            return "Bitte minuten oder uhrzeit angeben."
        self.reminders.add(when, text)
        return f"Erinnerung gestellt für {when.strftime('%d.%m. %H:%M:%S')}: {text}"

    def t_erinnerungen(self, loeschen: str = "") -> str:
        if loeschen:
            return f"{self.reminders.remove(loeschen)} Erinnerung(en) gelöscht."
        items = self.reminders.upcoming()
        return "\n".join(f"{i['zeit']}: {i['text']} (ID {i['id']})" for i in items) or "Keine offenen Erinnerungen."

    def t_merken(self, fakt: str = "", vergessen: str = "") -> str:
        if vergessen:
            return f"{self.memory.forget(vergessen)} Einträge vergessen."
        self.memory.add(fakt)
        return "Gemerkt."

    def t_programm_oeffnen(self, name: str) -> str:
        return open_program(name)

    def t_webseite_oeffnen(self, url: str) -> str:
        if not url.startswith(("http://", "https://")):
            url = "https://" + url
        webbrowser.open(url)
        return "Geöffnet: " + url

    def t_medien(self, aktion: str, prozent: int | None = None) -> str:
        if aktion == "lautstaerke":
            return set_volume(prozent if prozent is not None else 50)
        press(VK[aktion], 5 if aktion in ("lauter", "leiser") else 1)
        return "Erledigt: " + aktion

    def t_pc(self, aktion: str) -> str:
        return pc_action(aktion)

    def t_systemstatus(self) -> str:
        return json.dumps(system_status(), ensure_ascii=False)

    def t_kamera(self, frage: str = "") -> str | list:
        if self.camera is None:
            return "Kamera ist ausgeschaltet (KAMERA=0)."
        jpg = self.camera.snapshot()
        if jpg is None:
            return "Kamera liefert kein Bild: " + (self.camera.error or "unbekannt")
        return [{"type": "image", "source": {"type": "base64", "media_type": "image/jpeg",
                                             "data": base64.b64encode(jpg).decode()}},
                {"type": "text", "text": f"Kamerabild von jetzt. Helligkeit {self.camera.brightness:.0f}/255. {frage}"}]

    def t_smarthome(self, aktion: str, geraet: str = "", helligkeit: int | None = None) -> str:
        if self.smarthome is None or not self.smarthome.ok:
            return "Smart-Home ist nicht verbunden: " + (getattr(self.smarthome, "error", "") or "kein Modul")
        return self.smarthome.do(aktion, geraet, helligkeit)

    def t_zwischenablage(self, text: str = "") -> str:
        if not WIN:
            return "Nur unter Windows"
        if text:
            subprocess.run(["clip"], input=text.encode("utf-16-le"), check=False)
            return "In die Zwischenablage kopiert."
        r = subprocess.run(["powershell", "-NoProfile", "-Command", "Get-Clipboard"], capture_output=True, text=True)
        return r.stdout.strip()[:4000] or "Zwischenablage ist leer."
