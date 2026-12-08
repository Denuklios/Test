"""Ryan (Qwen3-TTS 0.6B CustomVoice) einmalig für die schnelle Rechen-Software umwandeln.

Aufruf: python umwandeln.py <Originalmodell-Ordner> <Zielordner> <llama-quantize>
Nach dem Umwandeln läuft Ryan mit llama.cpp + ONNX Runtime: auf Rechnern ohne NVIDIA-Grafikkarte
um ein Vielfaches schneller als mit PyTorch. Die Stimme bleibt dieselbe.
"""
import os
import shutil
import subprocess
import sys
from pathlib import Path

HIER = Path(__file__).resolve().parent
SCHRITTE = ["13-Export-Decoder.py", "14-Export-Embeddings.py", "15-Copy-Tokenizer.py",
            "16-Quantize-ONNX-Models.py", "21-Extract-Talker-Weights.py", "22-Prepare-Talker-Tokenizer.py",
            "23-Convert-Talker-GGUF.py", "31-Extract-Predictor-Weights.py", "32-Prepare-Predictor-Tokenizer.py",
            "33-Convert-Predictor-GGUF.py"]
DECODER = ["qwen3_tts_decoder.fp16.onnx", "qwen3_tts_decoder.fp32.onnx", "qwen3_tts_decoder.fp32.onnx.data",
           "qwen3_tts_decoder.int8.onnx"]   # drei Varianten: der Dienst nimmt die erste, die auf dem Rechner läuft
FERTIG = ["qwen3_tts_talker.q5_k.gguf", "qwen3_tts_predictor.q8_0.gguf", "tokenizer.json", "embeddings"] + DECODER


def fertig(ziel: Path) -> bool:
    return all((ziel / f).exists() for f in FERTIG)


def main() -> int:
    quelle, ziel, quantize = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
    if fertig(ziel):
        print("Ryan ist schon umgewandelt.")
        return 0
    ziel.mkdir(parents=True, exist_ok=True)
    schritte, quant = SCHRITTE, True
    if all((ziel / f).exists() for f in FERTIG if f not in DECODER):
        schritte, quant = ["13-Export-Decoder.py", "16-Quantize-ONNX-Models.py"], False   # nur Decoder nachholen
    env = dict(os.environ, RYAN_QUELLE=str(quelle), RYAN_ZIEL=str(ziel), PYTHONIOENCODING="utf-8",
               PYTHONUTF8="1")
    gesamt = len(schritte) + (2 if quant else 0)
    for i, s in enumerate(schritte, 1):
        print(f"  Ryan umwandeln: Schritt {i}/{gesamt} ...", flush=True)
        r = subprocess.run([sys.executable, s], cwd=HIER, env=env, capture_output=True, text=True,
                           encoding="utf-8", errors="replace")
        aus = (r.stdout or "") + (r.stderr or "")
        if r.returncode != 0 or "❌" in aus:
            print(aus[-3000:])
            print(f"Umwandeln fehlgeschlagen bei {s}")
            return 1
    for i, (name, art) in enumerate([("talker", "q5_k"), ("predictor", "q8_0")] if quant else [], len(schritte) + 1):
        print(f"  Ryan umwandeln: Schritt {i}/{gesamt} ...", flush=True)
        src, dst = ziel / f"qwen3_tts_{name}.f16.gguf", ziel / f"qwen3_tts_{name}.{art}.gguf"
        r = subprocess.run([str(quantize), str(src), str(dst), art], capture_output=True, text=True,
                           encoding="utf-8", errors="replace", cwd=quantize.parent)
        if r.returncode != 0 or not dst.exists():
            print((r.stdout or "")[-1500:] + (r.stderr or "")[-1500:])
            print(f"Umwandeln fehlgeschlagen bei {name}")
            return 1
    # Zwischendateien weg (mehrere GB)
    for p in list(ziel.iterdir()):
        if p.name not in FERTIG:
            shutil.rmtree(p) if p.is_dir() else p.unlink()
    print("Ryan umgewandelt.")
    return 0 if fertig(ziel) else 1


if __name__ == "__main__":
    sys.exit(main())
