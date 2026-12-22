"""Lina-Stimme: erzeugt auf Roberts PC Linas Stimme für den Website-Chat der Wunsch-Fabrik.

Die Website legt für jede Antwort von Lina einen Auftrag an (nur wenn ein Besucher den Lautsprecher eingeschaltet hat).
Dieses Programm holt die Aufträge ab, spricht sie Satz für Satz mit dem Stimm-Klon aus Video 034 (Qwen3-TTS 1.7B-Base,
Vorlage stimme/vorlage.wav) und lädt jeden fertigen Satz sofort hoch – der Besucher hört den ersten Satz, während der
nächste noch gerechnet wird. Läuft unsichtbar im Hintergrund (Autostart), Protokoll: lina_stimme.log.

Einstellungen in lina_stimme.ini (wird nicht ins Repository geschrieben):
    URL=https://www.wunsch-fabrik.dk/auftraege/tts.php
    KEY=<Schlüssel>
"""
from __future__ import annotations

import io
import json
import os
import re
import socket
import sys
import time
import traceback
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LOG = ROOT / "lina_stimme.log"
MODELL = "Qwen/Qwen3-TTS-12Hz-1.7B-Base"
VORLAGE = ROOT / "stimme" / "vorlage.wav"
VORLAGE_TEXT = ROOT / "stimme" / "vorlage.txt"
SEED = 34          # fester Seed: jeder Satz klingt gleich
TEMPO = 1.2        # wie im Geist-Video (Qwen-Ausgabe ×1,2)
SPRACHE = {"de": "German", "en": "English"}


def log(msg: str) -> None:
    line = time.strftime("%Y-%m-%d %H:%M:%S ") + msg
    print(line, flush=True)
    try:
        if LOG.exists() and LOG.stat().st_size > 2_000_000:
            LOG.replace(LOG.with_suffix(".alt.log"))
        with open(LOG, "a", encoding="utf-8") as f:
            f.write(line + "\n")
    except OSError:
        pass


def einstellungen() -> dict:
    cfg = {"URL": "https://www.wunsch-fabrik.dk/auftraege/tts.php", "KEY": ""}
    f = ROOT / "lina_stimme.ini"
    if f.exists():
        for z in f.read_text(encoding="utf-8-sig").splitlines():
            if "=" in z and not z.strip().startswith("#"):
                k, v = z.split("=", 1)
                cfg[k.strip().upper()] = v.strip()
    cfg["URL"] = os.environ.get("LINA_STIMME_URL", cfg["URL"])
    cfg["KEY"] = os.environ.get("LINA_STIMME_KEY", cfg["KEY"])
    return cfg


def saetze(text: str) -> list[str]:
    """In Sätze teilen; sehr kurze Stücke an den vorigen Satz hängen (klingt natürlicher)."""
    teile = [t.strip() for t in re.split(r"(?<=[.!?])\s+", text) if t.strip()]
    out: list[str] = []
    for t in teile:
        if out and (len(t) < 18 or len(out[-1]) < 18) and len(out[-1]) + len(t) < 220:
            out[-1] += " " + t
        else:
            out.append(t)
    return out or [text]


class Stimme:
    def __init__(self) -> None:
        import torch
        from qwen_tts import Qwen3TTSModel

        self.torch = torch
        if torch.cuda.is_available():
            device = "cuda:0"
            dtype = torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
            art = "Grafikkarte " + torch.cuda.get_device_name(0)
        else:
            torch.set_num_threads(max(1, (os.cpu_count() or 4) - 1))
            device, dtype, art = "cpu", torch.float32, "Prozessor"
        t = time.time()
        self.model = Qwen3TTSModel.from_pretrained(MODELL, device_map=device, dtype=dtype)
        self.prompt = self.model.create_voice_clone_prompt(
            ref_audio=str(VORLAGE), ref_text=VORLAGE_TEXT.read_text(encoding="utf-8").strip())
        log(f"Stimme geladen in {time.time() - t:.0f} s ({art})")

    def sprich(self, text: str, lang: str):
        import numpy as np

        with self.torch.inference_mode():
            self.torch.manual_seed(SEED)
            wavs, sr = self.model.generate_voice_clone(text=text, language=SPRACHE.get(lang, "German"),
                                                       voice_clone_prompt=self.prompt, max_new_tokens=2048)
        a = np.asarray(wavs[0], dtype=np.float32)
        idx = np.where(np.abs(a) > 0.01)[0]
        if len(idx):
            a = a[max(0, idx[0] - int(0.03 * sr)):min(len(a), idx[-1] + int(0.15 * sr))]
        a = schneller(a, TEMPO)
        return a, sr


def schneller(a, rate: float):
    """Schneller sprechen, ohne dass die Stimme höher wird (WSOLA)."""
    import numpy as np

    try:
        from audiotsm import wsola
        from audiotsm.io.array import ArrayReader, ArrayWriter

        w = ArrayWriter(channels=1)
        wsola(channels=1, speed=rate).run(ArrayReader(a.reshape(1, -1)), w)
        return w.data[0].astype(np.float32)
    except Exception:  # noqa: BLE001
        return a


def wav_bytes(a, sr: int) -> bytes:
    import soundfile as sf

    b = io.BytesIO()
    sf.write(b, a, sr, format="WAV", subtype="PCM_16")
    return b.getvalue()


class Server:
    def __init__(self, url: str, key: str) -> None:
        self.url, self.key = url, key

    def _req(self, query: str, data: bytes | None = None, timeout: float = 40):
        r = urllib.request.Request(self.url + "?" + query, data=data, method="POST" if data is not None else "GET",
                                   headers={"X-Stimme-Key": self.key, "User-Agent": "Lina-Stimme/1.0",
                                            "Content-Type": "audio/wav" if data else "text/plain"})
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))

    def naechster(self):
        return self._req("a=next&wait=20", timeout=45)

    def abliefern(self, job: int, teil: int, letzter: bool, wav: bytes) -> bool:
        return bool(self._req(f"a=put&id={job}&part={teil}&last={1 if letzter else 0}", wav, timeout=60).get("ok"))

    def aufgeben(self, job: int) -> None:
        try:
            self._req(f"a=fail&id={job}", b"", timeout=20)
        except Exception:  # noqa: BLE001
            pass


def nur_einmal() -> socket.socket | None:
    """Läuft schon eine Lina-Stimme? Dann nicht doppelt starten."""
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        s.bind(("127.0.0.1", 47634))
        return s
    except OSError:
        return None


def main() -> None:
    sperre = nur_einmal()
    if sperre is None:
        print("Lina-Stimme läuft bereits.")
        return
    cfg = einstellungen()
    if not cfg["KEY"]:
        log("FEHLER: In lina_stimme.ini fehlt KEY=…")
        sys.exit(1)
    srv = Server(cfg["URL"], cfg["KEY"])
    stimme = None
    pause = 2
    log("Lina-Stimme startet")
    while True:
        try:
            if stimme is None:
                # erst melden (Website zeigt den Lautsprecher-Knopf), dann das Modell laden
                srv._req("a=next&wait=0", timeout=30)
                stimme = Stimme()
                stimme.sprich("Hallo.", "de")   # aufwärmen
            r = srv.naechster()
            pause = 2
            job = r.get("job")
            if not job:
                continue
            t0 = time.time()
            teile = saetze(job["text"])
            try:
                for i, satz in enumerate(teile):
                    a, sr = stimme.sprich(satz, job.get("lang", "de"))
                    if not srv.abliefern(job["id"], i, i == len(teile) - 1, wav_bytes(a, sr)):
                        log(f"Auftrag {job['id']}: Server hat Satz {i} abgelehnt")
                        break
                    if i == 0:
                        log(f"Auftrag {job['id']}: erster Satz nach {time.time() - t0:.1f} s")
                log(f"Auftrag {job['id']}: {len(teile)} Sätze in {time.time() - t0:.1f} s")
            except Exception as e:  # noqa: BLE001
                log(f"Auftrag {job['id']} fehlgeschlagen: {e}")
                srv.aufgeben(job["id"])
        except urllib.error.HTTPError as e:
            log(f"Server antwortet {e.code}" + (" – Schlüssel falsch?" if e.code == 403 else ""))
            time.sleep(pause)
            pause = min(120, pause * 2)
        except (urllib.error.URLError, TimeoutError, ConnectionError, socket.timeout) as e:
            log(f"Keine Verbindung ({e}), neuer Versuch in {pause} s")
            time.sleep(pause)
            pause = min(120, pause * 2)
        except Exception:  # noqa: BLE001
            log("Fehler:\n" + traceback.format_exc())
            stimme = None if "CUDA" in traceback.format_exc() else stimme
            time.sleep(pause)
            pause = min(120, pause * 2)


if __name__ == "__main__":
    main()
