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


# 1) Stimme Ryan (Qwen3-TTS)
from huggingface_hub import snapshot_download  # noqa: E402

bin_dir = config.ROOT / "ryan" / "qwen3_tts_gguf" / "inference" / "bin"
quant = next((p for p in (bin_dir / "llama-quantize.exe", bin_dir / "llama-quantize") if p.exists()), None)
name = config.get("QWEN_MODELL", "auto")
if name == "auto":
    # Mit llama.cpp (auch auf der Grafikkarte) ist das 0.6B-Modell um ein Vielfaches schneller als PyTorch
    name = ("Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice" if gpu() and quant is None
            else "Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice")
print("Lade Stimme", name, "...")
quelle = holen("Stimme", lambda: snapshot_download(name))

# Für llama.cpp umwandeln (gleiches Modell, viel schneller – mit NVIDIA auf der Grafikkarte, sonst Prozessor)
if quant is not None and "0.6B-CustomVoice" in name:
    import subprocess

    print("Wandle die Stimme für schnelles Sprechen um (einmalig, 5-20 Minuten) ...")
    r = subprocess.run([sys.executable, str(config.ROOT / "ryan" / "umwandeln.py"), quelle,
                        str(voice.RYAN_MODELL), str(quant)])
    if r.returncode != 0:
        print("Ryan ließ sich nicht umwandeln – installieren.bat bitte noch einmal starten.")
        sys.exit(1)

v = voice.make_voice()
v.load()
print("Stimme:", v.info, "|", v.error or "ok")
if v.model is None:
    print("Die Stimme ließ sich nicht starten:", v.error)
    log = config.DATA / "ryan.log"
    if log.exists():
        print("--- Letzte Meldungen (data\\ryan.log) ---")
        print("\n".join(log.read_text(encoding="utf-8", errors="replace").splitlines()[-25:]))
    sys.exit(1)
for satz in ["Guten Abend, Sir. Alle Systeme sind bereit.", "Das Wetter ist heute mild, Sir."]:
    v._cache_file(satz).unlink(missing_ok=True)   # wirklich rechnen, nicht aus dem Zwischenspeicher
    t = time.time()
    a = v.synth(satz)
    print(f"Testsatz: {time.time() - t:.1f} s Rechenzeit für {len(a) / v.sr:.1f} s Sprache")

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
