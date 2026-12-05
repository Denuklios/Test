"""Einmalig beim Installieren: alle Modelle herunterladen und kurz testen (zeigt Geschwindigkeit an)."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import voice  # noqa: E402

v = voice.QwenVoice()
v.load()
print("Stimme:", v.info, "|", v.error or "ok")
if v.model is not None:
    t = time.time()
    a = v.synth("Guten Abend, Sir. Alle Systeme sind bereit.")
    print(f"Testsatz: {time.time() - t:.1f} s Rechenzeit für {len(a) / v.sr:.1f} s Sprache")
try:
    import ears
    from faster_whisper import WhisperModel

    name = os.environ.get("WHISPER_MODELL", "auto")
    gpu = ears._gpu()
    WhisperModel(("large-v3-turbo" if gpu else "small") if name == "auto" else name,
                 device="cuda" if gpu else "cpu", compute_type="float16" if gpu else "int8")
    ears.load_wakeword()
    print("Ohren: ok")
except Exception as e:  # noqa: BLE001
    print("Ohren:", e)
