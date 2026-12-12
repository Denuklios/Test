"""Ryan als eigener kleiner Dienst (llama.cpp + ONNX Runtime, ohne PyTorch).

Läuft in einer eigenen Python-Umgebung (.venv-ryan) – auf ARM-Laptops nativ statt emuliert.
Protokoll über stdin/stdout:
  Start: b"OK\\n" oder b"ERR <Grund>\\n"
  rein:  eine Zeile JSON {"text": "..."}
  raus:  4 Byte Anzahl Samples (little endian) + float32-Samples (24 kHz)
         bei Fehler: 0xFFFFFFFF + 4 Byte Länge + Fehlertext (UTF-8)
"""
import json
import logging
import os
import struct
import sys
import time
import traceback

# stdout gehört allein dem Protokoll – alle anderen Ausgaben nach stderr (Logdatei)
_proto = os.fdopen(os.dup(1), "wb", buffering=0)
os.dup2(2, 1)
sys.stdout = sys.stderr

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "ryan"))

# fp32 zuerst: auf ARM rechnet ONNX Runtime fp16 wirklich in halber Genauigkeit -> Rauschen/Knacken
DECODER = ["qwen3_tts_decoder.fp32.onnx", "qwen3_tts_decoder.fp16.onnx", "qwen3_tts_decoder.int8.onnx"]
FEHLER: list[str] = []


class _Sammler(logging.Handler):
    def emit(self, rec: logging.LogRecord) -> None:
        if rec.levelno >= logging.ERROR:
            msg = rec.getMessage()
            if rec.exc_info:
                msg += " | " + "".join(traceback.format_exception(*rec.exc_info))[-600:]
            FEHLER.append(msg)
            print("FEHLER:", msg, file=sys.stderr)


def fehlertext() -> str:
    return (FEHLER[-1] if FEHLER else "unbekannt").replace("\n", " ")[:900]


def kerne_einstellen(st, sprich) -> None:
    """Einmal messen, ob alle Kerne oder nur die Hälfte schneller sind (big.LITTLE wie Snapdragon 8cx:
    langsame Kerne bremsen sonst die schnellen aus). Ergebnis wird gemerkt."""
    from qwen3_tts_gguf.inference import llama

    def setzen(n: int) -> None:
        for ctx in (st.talker_ctx, st.predictor_ctx):
            llama.llama.llama_set_n_threads(ctx.ptr, n, n)

    llama.llama.llama_set_n_threads.argtypes = [llama.ctypes.c_void_p, llama.ctypes.c_int32, llama.ctypes.c_int32]
    llama.llama.llama_set_n_threads.restype = None
    datei = os.path.join(ROOT, "data", "ryan_kerne.txt")
    cpu = os.cpu_count() or 4
    try:
        n = int(open(datei, encoding="utf-8").read().strip())
        if 1 <= n <= cpu:
            setzen(n)
            print(f"Ryan-Dienst: {n} Kerne (gemerkt)", file=sys.stderr)
            return
    except Exception:  # noqa: BLE001
        pass
    kandidaten = sorted({cpu, max(1, cpu // 2)}, reverse=True)
    if len(kandidaten) == 1:
        return
    zeiten = {}
    for n in kandidaten:
        setzen(n)
        t = time.time()
        sprich(st, "Guten Tag, Sir. Alles bereit.")
        zeiten[n] = time.time() - t
    best = min(zeiten, key=zeiten.get)
    setzen(best)
    print(f"Ryan-Dienst: Kerne gemessen {zeiten} -> {best}", file=sys.stderr)
    try:
        os.makedirs(os.path.dirname(datei), exist_ok=True)
        open(datei, "w", encoding="utf-8").write(str(best))
    except Exception:  # noqa: BLE001
        pass


MODI = {"alles": ("1", "1"), "talker": ("1", "0"), "prozessor": ("0", "0")}   # (Talker-GPU, Predictor-GPU)


def _starte(modell, TTSEngine, modus: str, dec: str):
    gpu, pred = MODI[modus]
    os.environ["RYAN_DECODER"] = dec
    os.environ["RYAN_PRED_GPU"] = pred
    eng = TTSEngine(model_dir=modell, onnx_provider="CPU", llm_use_gpu=gpu == "1", verbose=False,
                    subprocess_decoder=False)
    if not eng.ready:
        raise RuntimeError(fehlertext())
    return eng, eng.create_stream()


def grafik_modus_waehlen(modell, sprich, TTSEngine):
    """Mit NVIDIA einmal messen, was am schnellsten ist: alles auf der Grafikkarte, nur der große Teil
    (Talker) dort und der Predictor auf dem Prozessor, oder alles auf dem Prozessor. Ergebnis wird gemerkt."""
    dec = next((d for d in DECODER if os.path.exists(os.path.join(modell, d))), DECODER[0])
    datei = os.path.join(ROOT, "data", "ryan_modus.txt")
    try:
        gemerkt = open(datei, encoding="utf-8").read().strip()
        if gemerkt in MODI:
            eng, st = _starte(modell, TTSEngine, gemerkt, dec)
            sprich(st, "Sir.")
            print(f"Ryan-Dienst: Modus {gemerkt} (gemerkt)", file=sys.stderr)
            return st
    except Exception as e:  # noqa: BLE001
        print(f"Ryan-Dienst: gemerkter Modus geht nicht: {e}", file=sys.stderr)
    test = "Guten Tag, Sir. Das Wetter ist heute mild, und alle Systeme laufen."
    best, best_rtf, best_st = None, 1e9, None
    for modus in MODI:
        try:
            eng, st = _starte(modell, TTSEngine, modus, dec)
            sprich(st, "Sir.")
            t = time.time()
            a = sprich(st, test)
            rtf = (time.time() - t) / max(0.1, len(a) / 24000)
            print(f"Ryan-Dienst: Modus {modus}: {rtf:.2f}-fache Echtzeit", file=sys.stderr)
            if rtf < best_rtf:
                if best_st is not None:
                    try:
                        best_st.shutdown()
                    except Exception:  # noqa: BLE001
                        pass
                best, best_rtf, best_st = modus, rtf, st
            else:
                try:
                    st.shutdown()
                except Exception:  # noqa: BLE001
                    pass
        except Exception as e:  # noqa: BLE001
            print(f"Ryan-Dienst: Modus {modus} geht nicht: {e}", file=sys.stderr)
    if best:
        try:
            open(datei, "w", encoding="utf-8").write(best)
        except Exception:  # noqa: BLE001
            pass
        print(f"Ryan-Dienst: gewählt {best} ({best_rtf:.2f}-fache Echtzeit)", file=sys.stderr)
    return best_st


def main() -> None:
    modell = sys.argv[1]
    sprecher = sys.argv[2] if len(sys.argv) > 2 else "Ryan"
    import numpy as np
    from qwen3_tts_gguf import logger
    from qwen3_tts_gguf.inference import TTSConfig, TTSEngine

    logger.addHandler(_Sammler())

    def sprich(st, text: str, wer: str | None = None):
        cfg = TTSConfig(streaming=False, max_steps=min(600, 40 + 2 * len(text)))
        r = st.custom(text=text, speaker=wer or sprecher, language="german", config=cfg)
        if r is None or r.audio is None or len(r.audio) == 0:
            raise RuntimeError(fehlertext())
        return np.asarray(r.audio, dtype=np.float32)

    st = None
    gruende = []
    if os.environ.get("RYAN_GPU") == "1":
        st = grafik_modus_waehlen(modell, sprich, TTSEngine)
    for dec in ([] if st else DECODER):
        if not os.path.exists(os.path.join(modell, dec)):
            continue
        os.environ["RYAN_DECODER"] = dec
        t = time.time()
        try:
            eng = TTSEngine(model_dir=modell, onnx_provider="CPU", llm_use_gpu=os.environ.get("RYAN_GPU") == "1",
                            verbose=False,
                            subprocess_decoder=False)
            if not eng.ready:
                raise RuntimeError(fehlertext())
            st = eng.create_stream()
            sprich(st, "Sir.")
            print(f"Ryan-Dienst bereit mit {dec} in {time.time() - t:.1f} s", file=sys.stderr)
            break
        except Exception as e:  # noqa: BLE001
            gruende.append(f"{dec}: {e}")
            print(f"Ryan-Dienst: {dec} geht nicht: {e}\n{traceback.format_exc()}", file=sys.stderr)
            st = None
    if st is None:
        _proto.write(("ERR " + " || ".join(gruende or ["kein Decoder gefunden"])).replace("\n", " ")
                     .encode("utf-8", "replace")[:3000] + b"\n")
        sys.exit(1)
    kerne_einstellen(st, sprich)
    _proto.write(b"OK\n")
    for line in sys.stdin.buffer:
        try:
            auftrag = json.loads(line.decode("utf-8"))
            a = sprich(st, auftrag["text"], auftrag.get("sprecher"))
            _proto.write(struct.pack("<I", len(a)) + a.tobytes())
        except Exception as e:  # noqa: BLE001
            print(f"Ryan-Dienst Fehler: {e}\n{traceback.format_exc()}", file=sys.stderr)
            m = str(e).encode("utf-8", "replace")[:2000]
            _proto.write(struct.pack("<II", 0xFFFFFFFF, len(m)) + m)


if __name__ == "__main__":
    main()
