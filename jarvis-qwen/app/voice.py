"""Mund: Qwen3-TTS mit Sprecher „Ryan“ (kostenlos, läuft auf dem PC).

Damit JARVIS trotzdem schnell antwortet:
- Das Modell wird EINMAL geladen und bleibt im Speicher.
- Antworten werden satzweise gesprochen: Während Satz 1 läuft, wird Satz 2 schon berechnet.
- Häufige Sätze („Sehr wohl, Sir.“) liegen fertig im Zwischenspeicher (data/stimme/).
- Mit Grafikkarte (CUDA) läuft das größere 1.7B-Modell mit Sprechstil, ohne das schnelle 0.6B-Modell.
"""
from __future__ import annotations

import hashlib
import queue
import random
import re
import threading
import time
from pathlib import Path
from typing import Callable

import numpy as np

import config

CACHE = config.DATA / "stimme"
CACHE.mkdir(exist_ok=True)

# Sätze, die oft vorkommen und deshalb vorab erzeugt werden
STANDARDSAETZE = [
    "Ja, Sir?",
    "Sir?",
    "Zu Diensten.",
    "Sehr wohl, Sir.",
    "Erledigt, Sir.",
    "Einen Moment, Sir.",
    "Das habe ich leider nicht verstanden, Sir.",
    "Wie Sie wünschen.",
    "Ich schaue nach.",
    "Moment.",
    "Einen Augenblick, Sir.",
    "Ich kümmere mich darum.",
]
FUELLSAETZE = ["Einen Moment, Sir.", "Moment.", "Einen Augenblick, Sir.", "Ich schaue nach.", "Ich kümmere mich darum."]

# ----------------------------------------------------------------- Text aufbereiten

_ABK = {
    r"\bz\.\s?B\.": "zum Beispiel",
    r"\bu\.\s?a\.": "unter anderem",
    r"\bd\.\s?h\.": "das heißt",
    r"\bbzw\.": "beziehungsweise",
    r"\bca\.": "circa",
    r"\bggf\.": "gegebenenfalls",
    r"\busw\.": "und so weiter",
    r"\bNr\.": "Nummer",
    r"\bkm/h\b": "Kilometer pro Stunde",
    r"°C\b": " Grad",
    r"°": " Grad",
    r"%": " Prozent",
    r"€": " Euro",
    r"\bkWh\b": "Kilowattstunden",
}


def speakable(text: str) -> str:
    """Markdown, Links und Sonderzeichen entfernen, Abkürzungen ausschreiben."""
    t = re.sub(r"```.*?```", " ", text, flags=re.S)
    t = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", t)          # [Text](Link) -> Text
    t = re.sub(r"https?://\S+", "", t)
    t = re.sub(r"[*_#`>|]+", "", t)
    t = re.sub(r"^\s*[-•]\s+", "", t, flags=re.M)
    for pat, rep in _ABK.items():
        t = re.sub(pat, rep, t)
    t = re.sub(r"(\d{1,2}):(\d{2})\s*Uhr", lambda m: f"{int(m[1])} Uhr {int(m[2])}" if m[2] != "00" else f"{int(m[1])} Uhr", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t


_SPLIT = re.compile(r"(?<=[.!?…])\s+(?=[A-ZÄÖÜ0-9„\"'(])")


def split_sentences(text: str) -> list[str]:
    """In Sätze teilen; sehr kurze Stücke an den Vorgänger hängen (klingt flüssiger)."""
    out: list[str] = []
    for part in _SPLIT.split(text.strip()):
        part = part.strip()
        if not part:
            continue
        if out and len(part) < 18:
            out[-1] += " " + part
        else:
            out.append(part)
    return out


class SentenceBuffer:
    """Sammelt gestreamten Text und gibt fertige Sätze heraus, sobald sie komplett sind."""

    def __init__(self) -> None:
        self.buf = ""

    def feed(self, chunk: str) -> list[str]:
        self.buf += chunk
        done: list[str] = []
        while True:
            m = _SPLIT.search(self.buf)
            if not m:
                break
            sentence, self.buf = self.buf[: m.start()].strip(), self.buf[m.end():]
            # Erster Satz darf kurz sein (schneller Start), danach kurze Stücke zusammenhalten
            if len(sentence) < 18 and self.buf and done:
                self.buf = sentence + " " + self.buf
                break
            if sentence:
                done.append(sentence)
        return done

    def flush(self) -> list[str]:
        rest, self.buf = self.buf.strip(), ""
        return [rest] if rest else []


# ----------------------------------------------------------------- Qwen3-TTS


def _pick_device():
    import torch

    if torch.cuda.is_available():
        return "cuda:0", torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16, True
    return "cpu", torch.float32, False


STIL_STANDARD = ("Spricht klares, akzentfreies Hochdeutsch wie ein deutscher Muttersprachler. "
                 "Ruhiger, souveräner Butler, trocken und leicht ironisch, zügiges natürliches Sprechtempo.")


def _stuecke(satz: str, erstes: bool) -> list[str]:
    """Lange Sätze an Komma/Semikolon/Gedankenstrich teilen: der erste Teil ist schneller fertig
    gerechnet, Ryan fängt früher an zu sprechen, der Rest rechnet währenddessen weiter."""
    grenze = 45 if erstes else 110
    if len(satz) <= grenze:
        return [satz]
    teile = re.split(r"(?<=[,;:–—])\s+", satz)
    out: list[str] = []
    for t in teile:
        lim = 25 if erstes and len(out) == 1 else 60
        if out and (len(out[-1]) < lim or len(t) < 15):
            out[-1] += " " + t
        else:
            out.append(t)
    return out


class QwenVoice:
    """Lädt Qwen3-TTS einmal und erzeugt Audio (numpy float32, Abtastrate sr)."""

    def __init__(self) -> None:
        self.model = None
        self.sr = 24000
        self.ready = threading.Event()
        self.error: str | None = None
        self.info = "Stimme wird geladen …"
        self.speaker = config.get("QWEN_SPRECHER", "Eric")
        self.tempo = config.get_float("QWEN_TEMPO", 1.12)
        self.style = config.get("QWEN_STIL", STIL_STANDARD)
        if "britisch" in self.style.lower() or "british" in self.style.lower():
            self.style = STIL_STANDARD     # „britisch“ ließ Ryan englisch klingen
        self.use_style = False
        self.gpu = False
        self._lock = threading.Lock()

    def load(self) -> None:
        try:
            import torch
            from qwen_tts import Qwen3TTSModel

            device, dtype, gpu = _pick_device()
            self.gpu = gpu
            name = config.get("QWEN_MODELL", "auto")
            if name == "auto":
                name = "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice" if gpu else "Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice"
            if not gpu:
                import os

                torch.set_num_threads(max(1, (os.cpu_count() or 4) - 1))
            t = time.time()
            self.model = Qwen3TTSModel.from_pretrained(name, device_map=device, dtype=dtype)
            self.use_style = "1.7B" in name and bool(self.style)
            speakers = [s.lower() for s in (self.model.get_supported_speakers() or [])]
            if speakers and self.speaker.lower() not in speakers:
                self.error = f"Sprecher {self.speaker} gibt es nicht ({', '.join(speakers)})"
            short = name.split("/")[-1].replace("Qwen3-TTS-12Hz-", "")
            self.info = f"Qwen3 {self.speaker} · {short} · {'Grafikkarte' if gpu else 'Prozessor'}"
            print(f"  [Stimme geladen in {time.time() - t:.0f} s: {self.info}]")
            self.synth("Sir.")   # einmal aufwärmen
            self.ready.set()
        except Exception as e:  # noqa: BLE001
            self.error = f"Stimme konnte nicht geladen werden: {e}"
            self.info = "Stimme gestört"
            print("  [" + self.error + "]")
            self.ready.set()

    def set_speaker(self, name: str) -> None:
        self.speaker = name
        self.info = re.sub(r"^Qwen3 \S+", f"Qwen3 {name}", self.info)

    def _cache_file(self, text: str) -> Path:
        key = f"{self.info}|{self.tempo}|{self.style if self.use_style else ''}|{text}"
        return CACHE / (hashlib.sha1(key.encode("utf-8")).hexdigest()[:20] + ".npy")

    def synth(self, text: str) -> np.ndarray:
        f = self._cache_file(text)
        if f.exists():
            try:
                return np.load(f)
            except Exception:  # noqa: BLE001
                f.unlink(missing_ok=True)
        with self._lock:
            kw = {"text": text, "speaker": self.speaker, "language": "German"}
            if self.use_style:
                kw["instruct"] = self.style
            wavs, sr = self.model.generate_custom_voice(**kw)
        self.sr = sr
        audio = np.asarray(wavs[0], dtype=np.float32)
        audio = _trim_silence(audio, sr)
        if abs(self.tempo - 1.0) > 0.01:
            audio = _time_stretch(audio, self.tempo)
        if len(text) <= 60:          # kurze Sätze merken, die kommen wieder
            np.save(f, audio)
        return audio


# --------------------------------------------------------- DIE Stimme: Klon „stimme_041“
# Robert, 13.12.: „Ab jetzt für Jarvis NUR diese Stimme, exakt so“ – Qwen3-TTS 1.7B-Base,
# generate_voice_clone(language="German", ref_audio, ref_text), Seed 41, danach Tempo ×1,2.
# Vorlage aus Denuklios/videostudio (kanal/stimme_vorlage.wav/.txt, engine/qwen_stimme.py).
KLON_MODELL = "Qwen/Qwen3-TTS-12Hz-1.7B-Base"
KLON_VORLAGE = config.ROOT / "stimme" / "stimme_vorlage.wav"
KLON_TEXT = config.ROOT / "stimme" / "stimme_vorlage.txt"
KLON_SEED = 41
KLON_TEMPO = 1.2


class KlonVoice:
    """Stimm-Klon stimme_041 – die einzige Stimme von JARVIS."""

    def __init__(self) -> None:
        self.model = None
        self.prompt = None
        self.sr = 24000
        self.ready = threading.Event()
        self.error: str | None = None
        self.speaker = "stimme_041"
        self.tempo = KLON_TEMPO
        self.gpu = False
        self.info = "Stimme 041 wird geladen …"
        self._lock = threading.Lock()

    def set_speaker(self, name: str) -> None:   # es gibt nur diese eine Stimme
        pass

    def load(self) -> None:
        try:
            import torch
            from qwen_tts import Qwen3TTSModel

            if torch.cuda.is_available():
                device, dtype, self.gpu = "cuda:0", (torch.bfloat16 if torch.cuda.is_bf16_supported()
                                                     else torch.float16), True
            else:
                import os

                torch.set_num_threads(max(1, (os.cpu_count() or 4) - 1))
                device, dtype = "cpu", torch.float32
            t = time.time()
            self.model = Qwen3TTSModel.from_pretrained(KLON_MODELL, device_map=device, dtype=dtype)
            # Vorlage einmal einlesen (gleiche Rechnung wie ref_audio/ref_text bei jedem Aufruf, nur schneller)
            self.prompt = self.model.create_voice_clone_prompt(
                ref_audio=str(KLON_VORLAGE), ref_text=KLON_TEXT.read_text(encoding="utf-8").strip())
            self.info = f"Stimm-Klon 041 · 1.7B-Base · {'Grafikkarte' if self.gpu else 'Prozessor'}"
            print(f"  [Stimme geladen in {time.time() - t:.0f} s: {self.info}]")
            self.synth("Sir.")
            self.ready.set()
        except Exception as e:  # noqa: BLE001
            self.model = None
            self.error = f"Stimme konnte nicht geladen werden: {e}"
            self.info = "Stimme gestört"
            print("  [" + self.error + "]")
            self.ready.set()

    def _cache_file(self, text: str) -> Path:
        key = f"klon041|{KLON_SEED}|{self.tempo}|{text}"
        return CACHE / (hashlib.sha1(key.encode("utf-8")).hexdigest()[:20] + ".npy")

    def synth(self, text: str) -> np.ndarray:
        f = self._cache_file(text)
        if f.exists():
            try:
                return np.load(f)
            except Exception:  # noqa: BLE001
                f.unlink(missing_ok=True)
        import torch

        with self._lock:
            torch.manual_seed(KLON_SEED)
            wavs, sr = self.model.generate_voice_clone(text=text, language="German",
                                                       voice_clone_prompt=self.prompt, max_new_tokens=4096)
        self.sr = sr
        audio = _trim_silence(np.asarray(wavs[0], dtype=np.float32), sr)
        audio = _time_stretch(audio, self.tempo)
        if len(text) <= 60:
            np.save(f, audio)
        return audio


RYAN_MODELL = config.ROOT / "modelle" / "ryan-gguf"


def _ryan_python() -> Path:
    v = config.ROOT / ".venv-ryan"
    return v / "Scripts" / "python.exe" if (v / "Scripts").exists() else v / "bin" / "python"


def _ist_arm64(exe: Path) -> bool:
    """Steht im Programmkopf von python.exe ARM64 (0xAA64)?"""
    try:
        with open(exe, "rb") as f:
            kopf = f.read(4096)
        pe = int.from_bytes(kopf[0x3C:0x40], "little")
        return int.from_bytes(kopf[pe + 4:pe + 6], "little") == 0xAA64
    except Exception:  # noqa: BLE001
        return False


RYAN_CUDA = config.ROOT / "ryan" / "bin-cuda"


def _ryan_bins() -> list[tuple[str | None, bool]]:
    """Welche llama.cpp-Übersetzungen probieren (Ordner, Grafikkarte)? None = die Standardversion (Prozessor)."""
    if _ist_arm64(_ryan_python()):
        r = config.ROOT / "ryan"
        return [(str(r / "bin-arm64"), False), (str(r / "bin-arm64-basis"), False)]
    if config.get("RYAN_GRAFIKKARTE", "ja").lower() != "nein" and (RYAN_CUDA / "ggml-cuda.dll").exists():
        return [(str(RYAN_CUDA), True), (None, False)]
    return [(None, False)]


def ryan_schnell_vorhanden() -> bool:
    return _ryan_python().exists() and (RYAN_MODELL / "qwen3_tts_talker.q5_k.gguf").exists()


class GgufVoice:
    """Ryan über llama.cpp + ONNX Runtime (eigener Dienst-Prozess).

    Gleiches Qwen3-Modell, gleiche Stimme – aber ohne PyTorch und auf ARM-Laptops nativ,
    dadurch auf Rechnern ohne NVIDIA-Grafikkarte um ein Vielfaches schneller.
    """

    def __init__(self) -> None:
        self.model = None
        self.sr = 24000
        self.ready = threading.Event()
        self.error: str | None = None
        self.speaker = config.get("QWEN_SPRECHER", "Eric")
        self.tempo = config.get_float("QWEN_TEMPO", 1.12)
        self.info = f"Qwen3 {self.speaker} · 0.6B schnell · Prozessor"
        self.gpu = False
        self.proc = None
        self._lock = threading.Lock()

    def load(self) -> None:
        import subprocess

        try:
            t = time.time()
            import os

            flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
            env = dict(os.environ, PYTHONIOENCODING="utf-8", PYTHONUTF8="1")
            self._log = open(config.DATA / "ryan.log", "ab")   # Meldungen des Dienstes (pythonw hat keine Konsole)
            gruende = []
            for b, mit_gpu in _ryan_bins():   # jede Variante in einem frischen Prozess (ein Absturz verdirbt ihn)
                env.pop("RYAN_BIN", None)
                if b:
                    env["RYAN_BIN"] = b
                env["RYAN_GPU"] = "1" if mit_gpu else "0"
                self.gpu = mit_gpu
                self.info = f"Qwen3 {self.speaker} · 0.6B schnell · {'Grafikkarte' if mit_gpu else 'Prozessor'}"
                self.proc = subprocess.Popen(
                    [str(_ryan_python()), str(config.APP / "ryan_dienst.py"), str(RYAN_MODELL), self.speaker],
                    stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=self._log, env=env, creationflags=flags)
                antwort = self.proc.stdout.readline().decode("utf-8", "replace").strip()
                if antwort == "OK":
                    break
                gruende.append(f"[{Path(b).name if b else 'Standard'}] "
                               + (antwort[4:] if antwort.startswith("ERR") else "ohne Meldung (siehe data/ryan.log)"))
                self.proc.kill()
            else:
                raise RuntimeError("Ryan-Dienst startet nicht: " + " ### ".join(gruende))
            self.model = True
            print(f"  [Stimme geladen in {time.time() - t:.0f} s: {self.info}]")
        except Exception as e:  # noqa: BLE001
            self.model = None
            self.error = f"Stimme konnte nicht geladen werden: {e}"
            self.info = "Stimme gestört"
            print("  [" + self.error + "]")
        self.ready.set()

    def set_speaker(self, name: str) -> None:
        self.speaker = name
        self.info = re.sub(r"^Qwen3 \S+", f"Qwen3 {name}", self.info)

    def _cache_file(self, text: str) -> Path:
        key = f"gguf|{self.speaker}|{self.tempo}|{text}"
        return CACHE / (hashlib.sha1(key.encode("utf-8")).hexdigest()[:20] + ".npy")

    def synth(self, text: str) -> np.ndarray:
        import json
        import struct

        f = self._cache_file(text)
        if f.exists():
            try:
                return np.load(f)
            except Exception:  # noqa: BLE001
                f.unlink(missing_ok=True)
        with self._lock:
            self.proc.stdin.write((json.dumps({"text": text, "sprecher": self.speaker}) + "\n").encode("utf-8"))
            self.proc.stdin.flush()
            kopf = self.proc.stdout.read(4)
            if len(kopf) < 4:
                raise RuntimeError("Ryan-Dienst beendet")
            n = struct.unpack("<I", kopf)[0]
            if n == 0xFFFFFFFF:
                m = struct.unpack("<I", self.proc.stdout.read(4))[0]
                raise RuntimeError("Ryan konnte den Satz nicht sprechen: "
                                   + self.proc.stdout.read(m).decode("utf-8", "replace"))
            data = self.proc.stdout.read(4 * n)
        audio = _trim_silence(np.frombuffer(data, dtype=np.float32).copy(), self.sr)
        if abs(self.tempo - 1.0) > 0.01:
            audio = _time_stretch(audio, self.tempo)
        if len(text) <= 60:
            np.save(f, audio)
        return audio


def make_voice():
    """JARVIS spricht ausschließlich mit dem Stimm-Klon 041 (Roberts Vorgabe)."""
    return KlonVoice()


def _alte_stimmen():   # nicht mehr benutzt – nur noch als Referenz
    art = config.get("STIMME", "auto").lower()
    if art not in ("qwen", "gguf"):
        art = "auto"
    if art == "gguf" or (art == "auto" and ryan_schnell_vorhanden()):
        return GgufVoice()
    return QwenVoice()


def _trim_silence(a: np.ndarray, sr: int, thr: float = 0.01) -> np.ndarray:
    idx = np.where(np.abs(a) > thr)[0]
    if len(idx) == 0:
        return a
    s = max(0, idx[0] - int(0.03 * sr))
    e = min(len(a), idx[-1] + int(0.12 * sr))
    return a[s:e]


def _time_stretch(a: np.ndarray, rate: float) -> np.ndarray:
    """Schneller sprechen ohne höhere Stimme (WSOLA)."""
    try:
        from audiotsm import wsola
        from audiotsm.io.array import ArrayReader, ArrayWriter

        reader = ArrayReader(a.reshape(1, -1))
        writer = ArrayWriter(channels=1)
        wsola(channels=1, speed=rate).run(reader, writer)
        return writer.data[0].astype(np.float32)
    except Exception:  # noqa: BLE001
        return a


# ----------------------------------------------------------------- Mund (Warteschlange + Wiedergabe)


class Mouth:
    """Spricht Sätze nacheinander. Berechnen und Abspielen laufen parallel."""

    def __init__(self, on_state: Callable[[str], None] | None = None,
                 on_level: Callable[[float], None] | None = None) -> None:
        self.voice = make_voice()
        self.on_state = on_state or (lambda s: None)
        self.on_level = on_level or (lambda v: None)
        self.texts: queue.Queue = queue.Queue()
        self.audio: queue.Queue = queue.Queue(maxsize=3)
        self.gen = 0                     # wird bei Unterbrechung erhöht -> alte Sätze verfallen
        self.speaking = threading.Event()
        self.pending = 0
        self._plock = threading.Lock()
        self.last_end = 0.0
        self.last_play_start = 0.0
        self.rtf = 1.0                   # Rechenzeit / Sprechdauer (gleitend gemessen, gemerkt)
        try:
            self.rtf = max(0.2, min(5.0, float((config.DATA / "stimme_tempo.txt").read_text().strip())))
        except Exception:  # noqa: BLE001
            pass
        self.s_pro_zeichen = 0.075       # Sprechdauer je Buchstabe (gleitend gemessen)
        self.offen_zeichen = 0           # noch nicht gerechneter Text
        self.out_device = _find_device(config.get("LAUTSPRECHER"), output=True)
        threading.Thread(target=self.voice.load, daemon=True).start()
        threading.Thread(target=self._synth_loop, daemon=True).start()
        threading.Thread(target=self._play_loop, daemon=True).start()
        threading.Thread(target=self._warm_cache, daemon=True).start()

    # --- öffentlich
    def say(self, text: str) -> None:
        for s in split_sentences(speakable(text)):
            self.say_sentence(s)

    def say_sentence(self, sentence: str) -> None:
        s = speakable(sentence)
        if not s or not re.search(r"\w", s):
            return
        erstes = not self.speaking.is_set()
        for teil in _stuecke(s, erstes):
            with self._plock:
                self.pending += 1
                self.offen_zeichen += len(teil)
            self.speaking.set()
            self.texts.put((self.gen, teil))

    def stop(self) -> None:
        """Sofort verstummen (z. B. wenn man „Jarvis“ dazwischenruft)."""
        self.gen += 1
        try:
            import sounddevice as sd

            sd.stop()
        except Exception:  # noqa: BLE001
            pass
        for q in (self.texts, self.audio):
            while True:
                try:
                    q.get_nowait()
                except queue.Empty:
                    break
        with self._plock:
            self.pending = 0
            self.offen_zeichen = 0
        self._done()

    def filler(self) -> bool:
        """Sofort einen fertigen Füllsatz abspielen („Einen Moment, Sir.“), während der echte Satz noch rechnet.
        Nur aus dem Zwischenspeicher – kostet keine Rechenzeit."""
        for s in random.sample(FUELLSAETZE, len(FUELLSAETZE)):
            f = self.voice._cache_file(s)
            if f.exists():
                with self._plock:
                    self.pending += 1
                self.speaking.set()
                self.audio.put((self.gen, np.load(f), self.voice.sr))
                return True
        return False

    def busy(self) -> bool:
        return self.speaking.is_set()

    def wait(self, timeout: float = 120) -> None:
        end = time.time() + timeout
        while self.speaking.is_set() and time.time() < end:
            time.sleep(0.05)

    # --- intern
    def _done(self) -> None:
        if self.speaking.is_set():
            self.speaking.clear()
            self.last_end = time.time()
            self.on_level(0.0)
            self.on_state("idle")

    def _finish_one(self) -> None:
        with self._plock:
            self.pending = max(0, self.pending - 1)
            empty = self.pending == 0
        if empty:
            self._done()

    def _warm_cache(self) -> None:
        self.voice.ready.wait()
        if self.voice.model is None:
            return
        for s in STANDARDSAETZE:
            try:
                self.voice.synth(s)
            except Exception:  # noqa: BLE001
                return

    def _synth_loop(self) -> None:
        while True:
            gen, s = self.texts.get()
            with self._plock:
                self.offen_zeichen = max(0, self.offen_zeichen - len(s))
            if gen != self.gen:
                continue
            if not self.voice.ready.is_set():
                self.on_state("thinking")
                self.voice.ready.wait()
            if self.voice.model is None:
                self._finish_one()
                continue
            t = time.time()
            try:
                audio = self.voice.synth(s)
            except Exception as e:  # noqa: BLE001
                print(f"  [Stimme: {e}]")
                self._finish_one()
                continue
            dur = len(audio) / self.voice.sr
            rechen = time.time() - t
            if rechen > 0.3 and dur > 0.3:     # nicht aus dem Zwischenspeicher -> Messung zählt
                self.rtf = 0.7 * self.rtf + 0.3 * (rechen / dur)
                self.s_pro_zeichen = 0.8 * self.s_pro_zeichen + 0.2 * (dur / max(1, len(s)))
                try:
                    (config.DATA / "stimme_tempo.txt").write_text(f"{self.rtf:.3f}")
                except OSError:
                    pass
            print(f"  [Stimme {rechen:.1f} s für {dur:.1f} s: {s[:50]}]")
            if gen == self.gen:
                self.audio.put((gen, audio, self.voice.sr))
            else:
                self._finish_one()

    def _play_loop(self) -> None:
        import sounddevice as sd

        while True:
            gen, audio, sr = self.audio.get()
            if gen != self.gen:
                self._finish_one()
                continue
            # Rechnet die Stimme langsamer als Echtzeit, erst so viel vorrechnen, dass der Rest
            # während des Sprechens fertig wird – lieber kurz warten als abgehackt sprechen.
            # Was schon fertig ist, wird am Stück abgespielt (keine Lücke zwischen den Teilen).
            extra = 0
            t_warte = time.time()
            while True:
                try:
                    g2, a2, _ = self.audio.get(timeout=0.05)
                except queue.Empty:
                    g2 = None
                if g2 is not None:
                    if g2 == gen:
                        audio = np.concatenate([audio, np.zeros(int(sr * 0.08), dtype=np.float32), a2])
                        extra += 1
                    else:
                        self._finish_one()
                    continue
                if gen != self.gen:
                    break
                with self._plock:
                    rest_s = self.offen_zeichen * self.s_pro_zeichen
                noetig = rest_s * max(0.0, self.rtf - 1.0) * 1.1
                if len(audio) / sr >= noetig or time.time() - t_warte > 20:
                    break
            self.on_state("speaking")
            self.last_play_start = time.time()
            try:
                try:      # letzten Satz zum Nachhören ablegen (data/letzter_satz.wav)
                    import soundfile as sf

                    sf.write(str(config.DATA / "letzter_satz.wav"), audio, sr)
                except Exception:  # noqa: BLE001
                    pass
                # großer Puffer: auf ausgelasteten Rechnern sonst Knacken und Aussetzer
                sd.play(audio, sr, device=self.out_device, latency="high", blocksize=4096)
                # Lautstärke an das HUD melden, solange es spielt
                step = int(sr * 0.05)
                t0 = time.time()
                n = len(audio)
                while True:
                    pos = int((time.time() - t0) * sr)
                    if pos >= n or gen != self.gen:
                        break
                    seg = audio[pos:pos + step]
                    self.on_level(float(min(1.0, np.sqrt(np.mean(seg ** 2)) * 6)) if len(seg) else 0.0)
                    time.sleep(0.05)
                sd.wait()
            except Exception as e:  # noqa: BLE001
                print(f"  [Lautsprecher: {e}]")
            for _ in range(1 + extra):
                self._finish_one()


def _find_device(name: str, output: bool):
    if not name:
        return None
    try:
        import sounddevice as sd

        for i, d in enumerate(sd.query_devices()):
            ch = d["max_output_channels"] if output else d["max_input_channels"]
            if ch > 0 and name.lower() in d["name"].lower():
                return i
    except Exception:  # noqa: BLE001
        pass
    return None
