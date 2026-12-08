"""Ohren: Mikrofon -> Wake-Word „Hey Jarvis“ (openWakeWord) -> Sprache aufnehmen (VAD) -> Whisper.

Wie bei den meisten selbstgebauten JARVIS-Projekten (GitHub/YouTube):
openWakeWord hört dauerhaft und lokal auf „Hey Jarvis“ (auch einfach „Jarvis“ klappt meist),
danach nimmt webrtcvad auf, bis man aufhört zu reden, und faster-whisper schreibt es mit.
Nach einer Antwort hört JARVIS ein paar Sekunden ohne Wake-Word weiter (Gesprächsmodus).
"""
from __future__ import annotations

import collections
import queue
import threading
import time
from typing import Callable

import numpy as np

import config

SR = 16000
FRAME = 480            # 30 ms für webrtcvad
OWW_CHUNK = 1280       # 80 ms für openWakeWord


def _gpu() -> bool:
    try:
        import ctranslate2

        return ctranslate2.get_cuda_device_count() > 0
    except Exception:  # noqa: BLE001
        return False


class Ears:
    def __init__(self, on_wake: Callable[[], None], on_text: Callable[[str], None],
                 on_state: Callable[[str, str], None], is_speaking: Callable[[], bool],
                 hint_words: Callable[[], str]) -> None:
        self.on_wake, self.on_text, self.on_state = on_wake, on_text, on_state
        self.is_speaking, self.hint_words = is_speaking, hint_words
        self.frames: queue.Queue = queue.Queue(maxsize=400)
        self.threshold = config.get_float("WAKEWORD_SCHWELLE", 0.5)
        self.listen_until = 0.0          # Gesprächsmodus: bis dahin ohne Wake-Word zuhören
        self.force = threading.Event()   # Mikro-Knopf im HUD
        self.level = 0.0
        self.silent = False
        self.ready = threading.Event()
        self.info = "Ohren werden geladen …"
        self.error: str | None = None
        self.whisper = None
        self.oww = None
        threading.Thread(target=self._run, daemon=True).start()

    # ------------------------------------------------------------- Setup
    def _load(self) -> None:
        import webrtcvad
        from faster_whisper import WhisperModel

        gpu = _gpu()
        name = config.get("WHISPER_MODELL", "auto")
        if name == "auto":
            name = "large-v3-turbo" if gpu else "small"
        t = time.time()
        self.whisper = WhisperModel(name, device="cuda" if gpu else "cpu",
                                    compute_type="float16" if gpu else "int8")
        self.vad = webrtcvad.Vad(2)
        try:
            self.oww = load_wakeword()
        except Exception as e:  # noqa: BLE001
            self.error = f"Wake-Word nicht verfügbar ({e}) – Mikro-Knopf benutzen"
            print("  [" + self.error + "]")
        self.info = f"Whisper {name} · {'Grafikkarte' if gpu else 'Prozessor'}"
        print(f"  [Ohren bereit in {time.time() - t:.0f} s: {self.info}]")

    def _stream(self):
        import sounddevice as sd

        from voice import _find_device

        dev = _find_device(config.get("MIKROFON"), output=False)

        def cb(indata, frames, t, status):  # noqa: ARG001
            try:
                self.frames.put_nowait(bytes(indata))
            except queue.Full:
                pass

        return sd.RawInputStream(samplerate=SR, blocksize=FRAME, channels=1, dtype="int16",
                                 device=dev, callback=cb)

    # ------------------------------------------------------------- Hauptschleife
    def _run(self) -> None:
        try:
            self._load()
        except Exception as e:  # noqa: BLE001
            self.error = f"Spracherkennung konnte nicht starten: {e}"
            self.info = "Ohren gestört"
            print("  [" + self.error + "]")
            self.ready.set()
            return
        while True:
            try:
                with self._stream():
                    if self.error and self.error.startswith("Mikrofon"):
                        self.error = None          # Mikrofon geht wieder
                    self.ready.set()
                    self._loop()
            except Exception as e:  # noqa: BLE001
                self.error = f"Mikrofon: {e}"
                print("  [" + self.error + "]")
                self.ready.set()
                time.sleep(5)    # z. B. Headset abgezogen -> neu versuchen

    def _loop(self) -> None:
        oww_buf = np.zeros(0, dtype=np.int16)
        ring = collections.deque(maxlen=10)          # 300 ms vor Sprechbeginn mitnehmen
        quiet_since = time.time()
        loud_frames = 0
        while True:
            frame = self.frames.get()
            pcm = np.frombuffer(frame, dtype=np.int16)
            rms = float(np.sqrt(np.mean(pcm.astype(np.float32) ** 2)))
            self.level = min(1.0, rms / 3000)
            loud_frames = loud_frames + 1 if rms > 30 else loud_frames
            if time.time() - quiet_since > 8:
                self.silent = loud_frames == 0
                quiet_since, loud_frames = time.time(), 0
            ring.append(frame)

            # 1) Mikro-Knopf im HUD
            if self.force.is_set():
                self.force.clear()
                self._listen(list(ring), wake=True)
                ring.clear()
                continue

            # 2) Wake-Word (läuft auch, während JARVIS spricht -> dazwischenrufen)
            if self.oww is not None:
                oww_buf = np.concatenate([oww_buf, pcm])
                while len(oww_buf) >= OWW_CHUNK:
                    chunk, oww_buf = oww_buf[:OWW_CHUNK], oww_buf[OWW_CHUNK:]
                    score = max(self.oww.predict(chunk).values())
                    if score >= self.threshold:
                        self.oww.reset()
                        oww_buf = np.zeros(0, dtype=np.int16)
                        self.on_wake()
                        self._drain(0.25)
                        self._listen([], wake=True)
                        ring.clear()
                        break

            # 3) Gesprächsmodus: kurz nach einer Antwort ohne Wake-Word weiterreden
            if (not self.is_speaking() and time.time() < self.listen_until
                    and self.vad.is_speech(frame, SR)):
                self.listen_until = 0
                self._listen(list(ring), wake=False)
                ring.clear()

    def _drain(self, seconds: float) -> None:
        end = time.time() + seconds
        while time.time() < end:
            try:
                self.frames.get(timeout=0.05)
            except queue.Empty:
                pass

    def _listen(self, pre: list[bytes], wake: bool) -> None:
        """Aufnehmen bis ~0,8 s Stille, dann transkribieren."""
        self.on_state("listening", "Hört zu")
        frames = list(pre)
        started = not wake
        silence = 0
        start = time.time()
        max_wait = 6.0 if wake else 3.0
        while True:
            try:
                f = self.frames.get(timeout=1)
            except queue.Empty:
                continue
            frames.append(f)
            speech = self.vad.is_speech(f, SR)
            if speech:
                started, silence = True, 0
            elif started:
                silence += 1
            el = time.time() - start
            if started and silence > 27:       # 27 × 30 ms ≈ 0,8 s Pause
                break
            if not started and el > max_wait:  # gar nichts gesagt
                self.on_state("idle", "")
                return
            if el > 25:
                break
        audio = np.frombuffer(b"".join(frames), dtype=np.int16).astype(np.float32) / 32768
        self.on_state("thinking", "Versteht …")
        t = time.time()
        text = self.transcribe(audio)
        print(f"  [Spracherkennung {time.time() - t:.1f} s: {text}]")
        if text:
            self.on_text(text)
        else:
            self.on_state("idle", "")

    def transcribe(self, audio: np.ndarray) -> str:
        segs, _ = self.whisper.transcribe(
            audio, language="de", beam_size=5, vad_filter=True,
            condition_on_previous_text=False,
            initial_prompt="Jarvis, " + self.hint_words(),
        )
        text = " ".join(s.text.strip() for s in segs if s.no_speech_prob < 0.6).strip()
        return clean_transcript(text)


def load_wakeword():
    """openWakeWord „hey_jarvis“ laden – funktioniert mit alter (0.4) und neuer (0.6) Version."""
    import openwakeword
    from openwakeword.model import Model

    dl = getattr(getattr(openwakeword, "utils", None), "download_models", None)
    if dl:
        try:
            dl(["hey_jarvis"])
        except Exception:  # noqa: BLE001 - schon vorhanden / offline
            pass
    try:
        return Model(wakeword_models=["hey_jarvis"], inference_framework="onnx")
    except TypeError:
        table = getattr(openwakeword, "MODELS", None) or getattr(openwakeword, "models")
        path = table["hey_jarvis"]["model_path"]
        return Model(wakeword_model_paths=[path])


_HALLU = ("untertitel", "amara.org", "vielen dank fürs zuschauen", "copyright", "swr ", "zdf")


def clean_transcript(text: str) -> str:
    """Typische Whisper-Halluzinationen und das Wake-Word am Anfang entfernen."""
    t = text.strip()
    low = t.lower()
    if any(h in low for h in _HALLU) or len(low.strip(" .,!?")) < 2:
        return ""
    import re

    t = re.sub(r"^(hey|hallo|hi|okay|ok)?[\s,]*(jarvis|davis|travis|jervis)[\s,.!?]*", "", t, flags=re.I)
    return t.strip()
