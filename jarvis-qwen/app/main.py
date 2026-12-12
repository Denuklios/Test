"""J.A.R.V.I.S. mit Qwen3-Stimme „Ryan“ – Startpunkt.

Ablauf: „Hey Jarvis“ -> zuhören -> Whisper -> Claude (mit Werkzeugen, gestreamt) -> Satz für Satz Qwen3 Ryan.
"""
from __future__ import annotations

import datetime as dt
import os
import random
import subprocess
import sys
import threading
import time
import traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import config  # noqa: E402


class Tee:
    """Alles, was ausgegeben wird, auch in data/jarvis.log schreiben (zum Nachsehen bei Problemen)."""

    def __init__(self, stream) -> None:
        self.stream = stream
        self.f = open(config.LOG, "a", encoding="utf-8", buffering=1)

    def write(self, s: str) -> None:
        if s.strip():
            s = "\n".join(f"{dt.datetime.now():%H:%M:%S.%f}"[:-3] + " " + line if line.strip() else line
                          for line in s.split("\n"))
        self.f.write(s)
        if self.stream:
            try:
                self.stream.write(s)
            except Exception:  # noqa: BLE001
                pass

    def flush(self) -> None:
        self.f.flush()


if config.LOG.exists() and config.LOG.stat().st_size > 3_000_000:
    config.LOG.replace(config.DATA / "jarvis.alt.log")
sys.stdout = Tee(sys.__stdout__)
sys.stderr = Tee(sys.__stderr__)


class Jarvis:
    def __init__(self) -> None:
        import hud
        import tools

        self.hud = hud.Hud(self.on_post)
        self.busy = threading.Lock()
        self.turn = 0
        self.ears = None
        self.ver = config.version()
        print(f"=== JARVIS {self.ver.get('version')} (Build {self.ver.get('build')}) startet ===")

        import voice

        self.mouth = voice.Mouth(on_state=lambda s: self.state(s), on_level=lambda v: self.hud.call("level", v))
        self.memory = tools.Memory()
        self.reminders = tools.Reminders(self.on_reminder)
        self.kalender = tools.Familienkalender()
        self.camera = None
        if config.get_bool("KAMERA", True):
            try:
                import camera

                self.camera = camera.Camera(self.on_light)
            except Exception as e:  # noqa: BLE001
                print(f"  [Kamera aus: {e}]")
        self.home = None
        threading.Thread(target=self._load_home, daemon=True).start()
        self.toolbox = tools.Toolbox(self.reminders, self.memory, self.camera, None, self.kalender)
        self.brain = None
        self._make_brain()

        import updater

        self.updater = updater.Updater(self.log, self.restart)
        if "--kein-fenster" not in sys.argv:
            self.hud.open_window()
        threading.Thread(target=self._dashboard_loop, daemon=True).start()
        threading.Thread(target=self._start_ears, daemon=True).start()
        self.updater.start()
        self._last_morning = None

    # ------------------------------------------------------------ Hilfen fürs HUD
    def state(self, s: str, text: str = "") -> None:
        self.hud.call("state", s, text, keep=True)

    def log(self, text: str, kind: str = "tool") -> None:
        print("  [" + text + "]")
        self.hud.call("log", text, kind)

    def info(self) -> None:
        v = self.mouth.voice
        if self.brain:
            e = self.ears
            self.brain.zustand = "; ".join([
                f"Stimme: {v.error or v.info}",
                f"Ohren: {(e.error or e.info) if e else 'lädt'}",
                f"Smart-Home: {'verbunden' if self.home and self.home.ok else 'nicht verbunden'}",
                f"Version {self.ver.get('version')}",
            ])
        self.hud.call("info", {
            "brain": (self.brain.model + " · " + self.brain.effort) if self.brain else "Schlüssel fehlt",
            "voice": v.error and "gestört" or v.info,
            "ears": (self.ears.error and "gestört") if self.ears and self.ears.error else (self.ears.info if self.ears else "lädt …"),
            "home": ("verbunden" if self.home and self.home.ok else "nicht verbunden") if self.home else "lädt …",
            "version": f"{self.ver.get('version')} ({self.ver.get('build')})",
            "update": self.updater.status if hasattr(self, "updater") else "",
        }, keep=True)
        self.hud.call("voiceSel", getattr(v, "speaker", ""), keep=True)

    def _make_brain(self) -> None:
        import brain

        if not config.get("ANTHROPIC_API_KEY") and not (os.path.expanduser("~") and _has_ant_login()):
            self.brain = None
            return
        try:
            self.brain = brain.Brain(self.toolbox, self.memory, self.log)
        except Exception as e:  # noqa: BLE001
            print(f"  [Gehirn nicht startbar: {e}]")
            self.brain = None

    def _load_home(self) -> None:
        import smarthome

        self.home = smarthome.SmartHome()
        self.toolbox.smarthome = self.home
        print("  [Smart-Home: " + ("verbunden, " + str(len(self.home.names())) + " Geräte" if self.home.ok
                                  else "nicht verbunden – " + self.home.error) + "]")
        self.info()

    def _start_ears(self) -> None:
        import ears

        self.ears = ears.Ears(on_wake=self.on_wake, on_text=self.on_text, on_state=self.state,
                              is_speaking=self.mouth.busy, hint_words=self._hints)
        self.ears.ready.wait()
        self.info()
        if self.ears.error:
            self.log(self.ears.error, "err")
        elif self.ears.silent:
            self.log("Mikrofon liefert nur Stille – Stummtaste?", "err")

    def _hints(self) -> str:
        words = ["Wetter", "Kalender", "Schicht", "Erinnerung", "Timer", "Licht", "Küche", "Wohnzimmer"]
        if self.home and self.home.ok:
            words += self.home.names()[:30]
        return ", ".join(words)

    # ------------------------------------------------------------ Ereignisse
    def on_wake(self) -> None:
        """„Jarvis“ gehört: sofort still sein (falls er redet) und kurz piepen."""
        if self.mouth.busy():
            self.mouth.stop()
            if self.brain:
                self.brain.cancel = True
        _chime()
        self.state("listening", "Hört zu")

    def on_text(self, text: str) -> None:
        threading.Thread(target=self.handle, args=(text,), daemon=True).start()

    def on_post(self, path: str, body: str) -> None:
        if path == "send" and body:
            self.on_text(body)
        elif path == "talk":
            if self.mouth.busy():
                self.mouth.stop()
            if self.ears:
                _chime()
                self.ears.force.set()
        elif path == "stimme" and body:
            name = body.strip()
            self.mouth.stop()
            self.mouth.voice.set_speaker(name)
            config.save_env_value("QWEN_SPRECHER", name)
            self.log(f"Stimme gewechselt: {name.replace('_', ' ')}")
            self.info()
            self.mouth.say("Sehr wohl, Sir. So klinge ich jetzt. Gefällt Ihnen diese Stimme?")
        elif path == "stop":
            self.mouth.stop()
            if self.brain:
                self.brain.cancel = True
        elif path == "update":
            threading.Thread(target=self.updater.check, args=(True,), daemon=True).start()
            time.sleep(3)
            self.info()
        elif path == "apikey" and body:
            key = "".join(body.split())          # Leerzeichen/Zeilenumbrüche vom Kopieren entfernen
            self.hud.call("setupMsg", "Prüfe den Schlüssel …")
            fehler = _pruefe_schluessel(key)
            if fehler.startswith("VERBINDUNG:"):
                fehler = fehler[len("VERBINDUNG:"):]
                config.save_env_value("ANTHROPIC_API_KEY", key)   # Schlüssel trotzdem behalten
                fehler += " Der Schlüssel ist gespeichert, JARVIS versucht es beim nächsten Start erneut."
            if fehler:
                self.hud.call("setupMsg", fehler, keep=True)
                self.log(fehler, "err")
                return
            config.save_env_value("ANTHROPIC_API_KEY", key)
            self._make_brain()
            if not self.brain:
                self.hud.call("setupMsg", "Schlüssel ist gültig, aber das Gehirn startet nicht – siehe Protokoll.", keep=True)
                return
            self.hud.call("setupMsg", "", keep=True)
            self.hud.call("setup", False, keep=True)
            self.info()
            self.greet()
        elif path == "fkcode" and body:
            import re

            code = re.search(r"(?:Code|code)[:\s]+([A-Z0-9]{6,12})", body)
            code = code.group(1) if code else body.strip()
            url = re.search(r"https?://\S+", body)
            config.save_env_value("FK_CODE", code)
            if url:
                u = url.group(0).rstrip(").,/")
                config.save_env_value("FK_URL", u if u.endswith(".php") else u + "/api.php")
            import tools

            self.kalender = tools.Familienkalender()
            self.toolbox.kalender = self.kalender
            self._refresh_calendar()
            self.log("Familienkalender verbunden" if self.kalender.connected() else "Kalender-Code ungültig")
        elif path == "ready":
            self.info()
            self.hud.call("setup", self.brain is None, keep=True)

    def handle(self, text: str) -> None:
        self.turn += 1
        my_turn = self.turn
        if self.brain:
            self.brain.cancel = True        # vorherige Antwort abbrechen
        with self.busy:
            if my_turn != self.turn:
                return
            self.mouth.stop()
            self.hud.call("user", text)
            self.hud.call("clearReply")
            self.state("thinking", "Denkt nach")
            if not self.brain:
                self.hud.call("setup", True, keep=True)
                self.mouth.say("Mir fehlt noch der Schlüssel für mein Gehirn, Sir. Bitte im Fenster eintragen.")
                return
            first = [True]
            t0 = time.time()
            # Ohne Grafikkarte rechnet die Stimme länger: nach 2,5 s Stille kurz „Einen Moment, Sir.“
            if not self.mouth.voice.gpu:
                def fill() -> None:
                    time.sleep(2.5)
                    if my_turn == self.turn and self.mouth.last_play_start < t0:
                        self.mouth.filler()
                threading.Thread(target=fill, daemon=True).start()

            def sentence(s: str) -> None:
                if my_turn != self.turn:
                    return
                if first[0]:
                    print(f"  [Erster Satz nach {time.time() - t0:.1f} s]")
                self.hud.call("reply", s, not first[0])
                first[0] = False
                self.mouth.say_sentence(s)

            try:
                answer = self.brain.ask(text, sentence)
            except Exception as e:  # noqa: BLE001
                traceback.print_exc()
                self.log(f"Fehler: {e}", "err")
                self.mouth.say("Da ist intern etwas schiefgegangen, Sir. Details stehen im Protokoll.")
                return
            print(f"  JARVIS: {answer}")
            if first[0]:
                self.state("idle")
        # Nach der Antwort ein paar Sekunden ohne „Jarvis“ weiterreden können
        threading.Thread(target=self._followup, args=(my_turn,), daemon=True).start()
        self._refresh_lists()

    def _followup(self, turn: int) -> None:
        self.mouth.wait()
        if self.ears and turn == self.turn:
            self.ears.listen_until = time.time() + 6

    def on_reminder(self, text: str) -> None:
        _chime()
        self.log("Erinnerung: " + text, "user")
        self.hud.call("reply", "Erinnerung: " + text)
        self.mouth.say(f"Sir, Ihre Erinnerung: {text}")
        self._refresh_lists()

    def on_light(self, state: str, brightness: float) -> None:
        self.log(f"Kamera: es wird {state} ({brightness:.0f})")
        now = dt.datetime.now()
        if state == "hell" and 4 <= now.hour < 11 and self._last_morning != now.date() and self.brain:
            self._last_morning = now.date()
            threading.Thread(target=self.morning, daemon=True).start()

    def morning(self) -> None:
        """Morgenbriefing, sobald die Kamera sieht, dass es hell wird."""
        self.handle("Es ist gerade hell geworden, ich bin wohl wach. Gib mir ein kurzes Morgenbriefing: "
                    "Wetter heute, meine Termine/Schicht heute und morgen, offene Erinnerungen. Höchstens vier Sätze.")

    def greet(self) -> None:
        devices = len(self.home.names()) if self.home and self.home.ok else 0
        try:
            w = __import__("tools").weather()["jetzt"]
            lage = f"draußen {w['temperatur']} Grad, {w['wetter']}"
        except Exception:  # noqa: BLE001
            lage = "Wetter unbekannt"
        text = ""
        if self.brain:
            try:
                text = self.brain.quick(
                    f"Ich habe dich gerade gestartet. Lage: {lage}, {devices} Smart-Home-Geräte. Begrüße mich mit "
                    f"ein bis zwei kurzen Sätzen, trocken-sarkastisch und jedes Mal anders (Zufall {random.randint(1, 10**6)}). "
                    "Erwähne beiläufig ein Detail. Nur die Begrüßung.")
            except Exception as e:  # noqa: BLE001
                print(f"  [Begrüßung ohne Claude: {e}]")
        text = text or random.choice([
            "Systeme online, Sir. Ich habe Ihre Abwesenheit sinnvoll genutzt. Im Gegensatz zu manch anderem.",
            "Wieder da, Sir? Ich hatte mich gerade an die Ruhe gewöhnt.",
            "Guten Tag, Sir. Alle Systeme laufen, und meine neue Stimme auch.",
        ])
        self.hud.call("reply", text)
        self.mouth.say(text)

    # ------------------------------------------------------------ Dashboard
    def _refresh_lists(self) -> None:
        items = [{"when": dt.datetime.fromisoformat(i["zeit"]).strftime("%d.%m. %H:%M"), "text": i["text"]}
                 for i in self.reminders.upcoming()]
        self.hud.call("reminders", items, keep=True)

    def _refresh_calendar(self) -> None:
        if not self.kalender.connected():
            self.hud.call("calendar", [{"when": "", "title": "Familienkalender nicht verbunden"}], keep=True)
            return
        try:
            self.kalender.sync()
        except Exception as e:  # noqa: BLE001
            print(f"  [Kalender: {e}]")
        days = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]
        items = []
        for e in self.kalender.events(7):
            s = e["start"]
            when = ("Heute" if s.date() == dt.date.today() else days[s.weekday()] + s.strftime(" %d.%m."))
            if not e["ganztags"]:
                when += s.strftime(" %H:%M")
            items.append({"when": when, "title": e["titel"]})
        self.hud.call("calendar", items, keep=True)

    def _dashboard_loop(self) -> None:
        import psutil

        import tools

        n = 0
        greeted = False
        while True:
            try:
                vm = psutil.virtual_memory()
                b = psutil.sensors_battery() if hasattr(psutil, "sensors_battery") else None
                self.hud.call("stats", {"cpu": round(psutil.cpu_percent()), "ram_used": vm.used / 1e9,
                                        "ram_total": vm.total / 1e9,
                                        "battery": None if b is None else round(b.percent),
                                        "plugged": bool(b and b.power_plugged),
                                        "light": self.camera.brightness if self.camera else -1}, keep=True)
                if n % 300 == 0:      # alle 10 Minuten
                    try:
                        self.hud.call("weather", tools.weather(), keep=True)
                    except Exception as e:  # noqa: BLE001
                        print(f"  [Wetter: {e}]")
                    self._refresh_calendar()
                    self._refresh_lists()
                    self.info()
                if n % 5 == 0:
                    self.info()
                if not greeted and n >= 2:
                    greeted = True
                    if self.brain:
                        threading.Thread(target=self.greet, daemon=True).start()
                    else:
                        self.hud.call("setup", True, keep=True)
            except Exception as e:  # noqa: BLE001
                print(f"  [Anzeige: {e}]")
            n += 1
            time.sleep(2)

    def restart(self) -> None:
        print("=== Neustart nach Update ===")
        try:
            self.hud.server.shutdown()
        except Exception:  # noqa: BLE001
            pass
        args = [sys.executable, os.path.abspath(__file__), "--kein-fenster"]
        subprocess.Popen(args, cwd=str(config.ROOT), creationflags=getattr(subprocess, "DETACHED_PROCESS", 0))
        os._exit(0)


def _pruefe_schluessel(key: str) -> str:
    """Leer = Schlüssel funktioniert, sonst eine verständliche Fehlermeldung."""
    if not key.startswith("sk-ant-"):
        return "Das ist kein Claude-API-Schlüssel (er muss mit sk-ant- beginnen)."
    try:
        import anthropic

        anthropic.Anthropic(api_key=key, max_retries=1, timeout=20).models.list(limit=1)
        return ""
    except Exception as e:  # noqa: BLE001
        name = type(e).__name__
        if "Authentication" in name:
            return ("Anthropic lehnt diesen Schlüssel ab. Bitte in console.anthropic.com unter API Keys "
                    "einen neuen Schlüssel erstellen (er beginnt mit sk-ant-api…) und hier einfügen.")
        if "PermissionDenied" in name:
            return "Der Schlüssel hat keine Berechtigung (Guthaben unter Billing aufladen?)."
        if "Connection" in name or "Timeout" in name:
            grund = e.__cause__ or e.__context__
            while grund is not None and (grund.__cause__ or grund.__context__) is not None:
                grund = grund.__cause__ or grund.__context__
            detail = f"{type(grund).__name__}: {str(grund)[:200]}" if grund else str(e)[:200]
            return ("VERBINDUNG:Keine Verbindung zu api.anthropic.com. Ursache: " + detail +
                    " – Oft blockiert ein Virenscanner oder die Firewall python.exe.")
        return f"Schlüssel konnte nicht geprüft werden: {name}: {str(e)[:160]}"


def _has_ant_login() -> bool:
    return (os.path.exists(os.path.expanduser("~/.config/anthropic")))


def _chime() -> None:
    """Kurzer, leiser Zweiklang als Zeichen „ich höre“."""
    try:
        import numpy as np
        import sounddevice as sd

        sr = 24000
        t = np.linspace(0, 0.09, int(sr * 0.09), endpoint=False)
        env = np.minimum(1, (0.09 - t) * 40) * np.minimum(1, t * 200)
        tone = np.concatenate([np.sin(2 * np.pi * 880 * t), np.sin(2 * np.pi * 1320 * t)]) * np.tile(env, 2) * 0.18
        sd.play(tone.astype(np.float32), sr)
    except Exception:  # noqa: BLE001
        pass


def main() -> None:
    try:   # Windows-Zertifikatsspeicher nutzen (Virenscanner mit HTTPS-Prüfung brechen sonst die Verbindung)
        import truststore

        truststore.inject_into_ssl()
    except Exception:  # noqa: BLE001
        pass
    import updater

    updater.apply_pending()   # beim letzten Update noch gesperrte Dateien (z. B. Ryans DLLs) jetzt übernehmen
    j = Jarvis()   # nach Update-Neustart (--kein-fenster) verbindet sich das offene Fenster von selbst neu
    try:
        while True:
            time.sleep(3600)
    except KeyboardInterrupt:
        j.mouth.stop()


if __name__ == "__main__":
    main()
