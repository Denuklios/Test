# Von umwandeln.py über Umgebungsvariablen gesetzt (Original: HaujetZhao/Qwen3-TTS-GGUF, MIT)
import os
from pathlib import Path

MODEL_DIR = Path(os.environ["RYAN_QUELLE"])
EXPORT_DIR = Path(os.environ["RYAN_ZIEL"])
