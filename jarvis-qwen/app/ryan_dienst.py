"""Ryan als eigener kleiner Dienst (llama.cpp + ONNX Runtime, ohne PyTorch).

Läuft in einer eigenen Python-Umgebung (.venv-ryan) – auf ARM-Laptops nativ statt emuliert.
Protokoll über stdin/stdout:
  rein:  eine Zeile JSON {"text": "..."}
  raus:  4 Byte Länge (little endian, Anzahl Samples) + float32-Samples (24 kHz); Länge 0 = Fehler
Bei "bereit" wird einmal b"OK\n" geschickt.
"""
import json
import os
import struct
import sys
import time

# stdout gehört allein dem Protokoll – alle anderen Ausgaben nach stderr
_proto = os.fdopen(os.dup(1), "wb", buffering=0)
os.dup2(2, 1)
sys.stdout = sys.stderr

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "ryan"))


def main() -> None:
    modell = sys.argv[1]
    sprecher = sys.argv[2] if len(sys.argv) > 2 else "Ryan"
    import numpy as np
    from qwen3_tts_gguf.inference import TTSConfig, TTSEngine

    t = time.time()
    eng = TTSEngine(model_dir=modell, onnx_provider="CPU", llm_use_gpu=False, verbose=False,
                    subprocess_decoder=False)
    st = eng.create_stream() if eng.ready else None
    if st is None:
        print("Ryan-Dienst: Modell ließ sich nicht laden", file=sys.stderr)
        sys.exit(1)
    print(f"Ryan-Dienst bereit in {time.time() - t:.1f} s", file=sys.stderr)
    _proto.write(b"OK\n")
    for line in sys.stdin.buffer:
        try:
            text = json.loads(line.decode("utf-8"))["text"]
            cfg = TTSConfig(streaming=False, max_steps=min(600, 40 + 2 * len(text)))
            r = st.custom(text=text, speaker=sprecher, language="german", config=cfg)
            a = np.asarray(r.audio, dtype=np.float32) if r is not None and r.audio is not None else np.zeros(0, np.float32)
        except Exception as e:  # noqa: BLE001
            print(f"Ryan-Dienst Fehler: {e}", file=sys.stderr)
            a = np.zeros(0, np.float32)
        _proto.write(struct.pack("<I", len(a)) + a.tobytes())


if __name__ == "__main__":
    main()
