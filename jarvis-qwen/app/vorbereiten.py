"""Einmalig beim Installieren: alle Modelle herunterladen und kurz testen (zeigt Geschwindigkeit an).

Bei wackeligem Internet wird immer wieder neu angesetzt; schon geladene Teile bleiben erhalten
(der Download macht dort weiter, wo er abgebrochen ist).
"""
import os
import sys
import time

os.environ.setdefault("HF_HUB_DOWNLOAD_TIMEOUT", "60")
os.environ.setdefault("HF_HUB_ETAG_TIMEOUT", "30")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import config  # noqa: E402
import voice  # noqa: E402

VERSUCHE = 30


def holen(was, fn):
    for i in range(1, VERSUCHE + 1):
        try:
            return fn()
        except Exception as e:  # noqa: BLE001
            print(f"  [{was}: Verbindung unterbrochen ({str(e)[:80]}) – Versuch {i}/{VERSUCHE}, mache gleich weiter ...]")
            time.sleep(min(60, 5 * i))
    print(f"\n{was} konnte nicht vollständig geladen werden. Das Internet ist zu instabil.")
    print("Einfach später installieren.bat noch einmal starten – es geht dort weiter, wo es aufgehört hat.")
    sys.exit(1)


def gpu():
    try:
        import torch

        return torch.cuda.is_available()
    except Exception:  # noqa: BLE001
        return False


# 1) Stimme: Qwen3 Ryan. Ist der Rechner dafür zu langsam, schnelle Ersatzstimme einstellen.
def ersatzstimme():
    config.save_env_value("STIMME", "edge")
    e = voice.EdgeVoice()
    holen("Ersatzstimme", lambda: e.synth("Guten Abend, Sir. Alle Systeme sind bereit."))
    print("Stimme:", e.info, "| ok")


if config.get("STIMME", "qwen").lower() == "edge":
    print("Stimme: schnelle Ersatzstimme ist eingestellt.")
    ersatzstimme()
else:
    from huggingface_hub import snapshot_download

    name = config.get("QWEN_MODELL", "auto")
    if name == "auto":
        name = "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice" if gpu() else "Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice"
    print("Lade Stimme", name, "...")
    holen("Stimme", lambda: snapshot_download(name))

    v = voice.QwenVoice()
    v.load()
    print("Stimme:", v.info, "|", v.error or "ok")
    if v.model is None:
        print("Die Stimme ließ sich nicht starten:", v.error)
        sys.exit(1)
    t = time.time()
    a = v.synth("Guten Abend, Sir. Alle Systeme sind bereit.")
    faktor = (time.time() - t) / max(0.5, len(a) / v.sr)
    print(f"Testsatz: {time.time() - t:.1f} s Rechenzeit für {len(a) / v.sr:.1f} s Sprache")
    if faktor > 3:
        print("Dieser Rechner ist für Ryan zu langsam (JARVIS würde ewig zum Antworten brauchen).")
        print("Stelle auf die schnelle Ersatzstimme um (braucht Internet, klingt trotzdem gut) ...")
        ersatzstimme()

# 2) Ohren: Whisper + Wake-Word
import ears  # noqa: E402
from faster_whisper import WhisperModel  # noqa: E402

wname = config.get("WHISPER_MODELL", "auto")
g = ears._gpu()
wname = ("large-v3-turbo" if g else "small") if wname == "auto" else wname
print("Lade Spracherkennung", wname, "...")
holen("Spracherkennung", lambda: WhisperModel(wname, device="cuda" if g else "cpu",
                                               compute_type="float16" if g else "int8"))
holen("Wake-Word", ears.load_wakeword)
print("Ohren: ok")
