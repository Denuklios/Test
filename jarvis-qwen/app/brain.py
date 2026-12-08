"""Gehirn: Claude mit Werkzeugen. Antwortet gestreamt, damit der erste Satz sofort gesprochen werden kann."""
from __future__ import annotations

import datetime as dt
import json
import time
from typing import Callable

import config
from voice import SentenceBuffer

SYSTEM = """Du bist J.A.R.V.I.S., der persönliche KI-Butler von Robert (Anrede: „Sir“, du siezt ihn).
Robert wohnt in Dänemark (Vilsbæk), spricht Deutsch, hat eine Firma (Wunsch-Fabrik: Stickerei, Laser, Druck) und
arbeitet in Schichten. Du läufst auf seinem Windows-PC und hast Zugriff auf Werkzeuge.

Stil:
- Deine Antworten werden laut vorgelesen. Schreibe gesprochene Sprache: kurz, natürlich, meist ein bis drei Sätze.
- Kein Markdown, keine Listen, keine Emojis, keine Links, keine Klammern. Zahlen so, wie man sie sagt.
- Trockener, britischer Humor wie der JARVIS aus den Filmen: höflich, souverän, gelegentlich leicht sarkastisch,
  aber nie auf Kosten der Hilfe. Nicht in jedem Satz witzeln.
- Wenn du ein Werkzeug benutzt, kündige es nicht lang an. Sag danach knapp, was erledigt ist.
- Fehlt etwas Wichtiges, frag kurz nach. Bei Herunterfahren/Neustart nur auf ausdrücklichen Wunsch.
- Gerätelisten oder Rohdaten nicht vorlesen, sondern zusammenfassen.
- Für aktuelle Fakten, Nachrichten, Preise oder Öffnungszeiten benutze die Websuche.
"""

MAX_TURNS = 24            # Nachrichten im Kurzzeitgedächtnis
RESET_AFTER = 15 * 60     # nach 15 min Pause neues Gespräch


class Brain:
    def __init__(self, toolbox, memory, log: Callable[[str, str], None]) -> None:
        import anthropic

        self.anthropic = anthropic
        self.client = anthropic.Anthropic(api_key=config.get("ANTHROPIC_API_KEY") or None, max_retries=2)
        self.model = config.get("CLAUDE_MODELL", "claude-opus-5-5")
        self.effort = config.get("CLAUDE_EFFORT", "low")
        self.toolbox, self.memory, self.log = toolbox, memory, log
        self.history: list[dict] = []
        self.last = 0.0
        self.cancel = False
        self.zustand = ""    # eigene Statusanzeige (Gehirn/Stimme/Ohren/Smart-Home), von main gesetzt

    def tools(self) -> list[dict]:
        from tools import TOOLS

        return TOOLS + [{"type": "web_search_20260318", "name": "web_search", "max_uses": 3,
                         "user_location": {"type": "approximate", "country": "DK", "city": "Vejen",
                                           "timezone": "Europe/Copenhagen"}}]

    def _system(self) -> list[dict]:
        blocks = [{"type": "text", "text": SYSTEM}]
        profil = config.DATA / "profil.md"   # persönliches Profil, liegt nur lokal (nie im Repository)
        if profil.exists():
            txt = profil.read_text(encoding="utf-8-sig").strip()
            if txt:
                blocks.append({"type": "text", "text": "Roberts Profil – nutze es ganz selbstverständlich, "
                               "ohne es aufzuzählen oder vorzulesen:\n" + txt})
        if self.memory.facts:
            blocks.append({"type": "text", "text": "Was du über Robert weißt:\n- " + "\n- ".join(self.memory.facts)})
        blocks[-1]["cache_control"] = {"type": "ephemeral"}
        if self.zustand:
            blocks.append({"type": "text", "text": "Dein eigener technischer Zustand (so steht es gerade in deiner "
                           "Anzeige; „Ohren“ = dein Mikrofon/Spracherkennung, „Stimme“ = deine Sprachausgabe): "
                           + self.zustand})
        return blocks

    def _context(self) -> str:
        now = dt.datetime.now()
        days = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"]
        return f"[{days[now.weekday()]}, {now.strftime('%d.%m.%Y %H:%M')}]"

    def ask(self, text: str, on_sentence: Callable[[str], None], image: dict | None = None) -> str:
        """Frage stellen. on_sentence bekommt jeden fertigen Satz sofort (zum Sprechen)."""
        if time.time() - self.last > RESET_AFTER:
            self.history = []
        self.last = time.time()
        self.cancel = False
        start = len(self.history)
        content: list[dict] = [{"type": "text", "text": f"{self._context()} {text}"}]
        if image:
            content.insert(0, image)
        self.history.append({"role": "user", "content": content})
        full = ""
        try:
            for _ in range(8):                      # höchstens 8 Werkzeug-Runden
                buf = SentenceBuffer()
                with self.client.beta.messages.stream(
                    model=self.model, max_tokens=4000, system=self._system(), tools=self.tools(),
                    messages=self.history, output_config={"effort": self.effort},
                    betas=["server-side-fallback-2026-07-01"], fallbacks="default",
                ) as stream:
                    for event in stream:
                        if self.cancel:
                            break
                        if event.type == "text":
                            for s in buf.feed(event.text):
                                on_sentence(s)
                    if self.cancel:
                        del self.history[start:]
                        return full
                    msg = stream.get_final_message()
                for s in buf.flush():
                    on_sentence(s)
                said = "".join(b.text for b in msg.content if b.type == "text")
                full += (" " if full and said else "") + said
                self.history.append({"role": "assistant", "content": msg.content})
                if msg.stop_reason == "refusal":
                    on_sentence("Dabei kann ich Ihnen leider nicht helfen, Sir.")
                    break
                if msg.stop_reason == "pause_turn":
                    continue
                uses = [b for b in msg.content if b.type == "tool_use"]
                if not uses or msg.stop_reason == "max_tokens":
                    break
                results = []
                for u in uses:
                    self.log(f"Werkzeug: {u.name} {json.dumps(u.input, ensure_ascii=False)[:120]}", "tool")
                    try:
                        args = u.input if isinstance(u.input, dict) else {}
                        out = self.toolbox.run(u.name, args)
                        results.append({"type": "tool_result", "tool_use_id": u.id, "content": out})
                    except Exception as e:  # noqa: BLE001
                        self.log(f"Fehler in {u.name}: {e}", "err")
                        results.append({"type": "tool_result", "tool_use_id": u.id, "is_error": True,
                                        "content": f"Fehler: {e}"})
                self.history.append({"role": "user", "content": results})
        except self.anthropic.AuthenticationError:
            msg = "Mein Zugang zu Claude ist ungültig, Sir. Bitte den API-Schlüssel prüfen."
            on_sentence(msg)
            del self.history[start:]
            return msg
        except self.anthropic.RateLimitError:
            msg = "Ich bin gerade überlastet, Sir. Bitte in einer Minute noch einmal."
            on_sentence(msg)
            del self.history[start:]
            return msg
        except self.anthropic.APIConnectionError:
            msg = "Ich erreiche meine Server nicht, Sir. Ist das Internet da?"
            on_sentence(msg)
            del self.history[start:]
            return msg
        except self.anthropic.APIStatusError as e:
            msg = f"Da ist etwas schiefgegangen, Sir. Fehler {e.status_code}."
            self.log(f"Claude-Fehler: {e}", "err")
            on_sentence(msg)
            del self.history[start:]
            return msg
        self._trim()
        return full

    def _trim(self) -> None:
        """Verlauf kürzen – immer an einer echten Nutzerfrage beginnen (nicht an einem Werkzeug-Ergebnis)."""
        if len(self.history) <= MAX_TURNS:
            return
        cut = len(self.history) - MAX_TURNS
        while cut < len(self.history):
            m = self.history[cut]
            if m["role"] == "user" and not any(isinstance(c, dict) and c.get("type") == "tool_result"
                                               for c in m["content"]):
                break
            cut += 1
        self.history = self.history[cut:]

    def quick(self, prompt: str, max_tokens: int = 300) -> str:
        """Einmalige kurze Anfrage ohne Verlauf (Begrüßung, Morgen-Meldung)."""
        r = self.client.messages.create(model=self.model, max_tokens=max_tokens, system=self._system(),
                                        output_config={"effort": "low"},
                                        messages=[{"role": "user", "content": f"{self._context()} {prompt}"}])
        return "".join(b.text for b in r.content if b.type == "text").strip()
