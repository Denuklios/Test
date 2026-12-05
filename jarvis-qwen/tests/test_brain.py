"""Gehirn-Schleife mit einer nachgebauten Claude-Antwort testen (ohne Internet)."""
import os
import sys
from types import SimpleNamespace as NS

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "app"))
os.environ.setdefault("ANTHROPIC_API_KEY", "test")

import brain  # noqa: E402


class FakeStream:
    def __init__(self, msg, texts):
        self.msg, self.texts = msg, texts

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    def __iter__(self):
        for t in self.texts:
            yield NS(type="text", text=t)

    def get_final_message(self):
        return self.msg


class FakeMessages:
    def __init__(self, rounds):
        self.rounds, self.calls = rounds, []

    def stream(self, **kw):
        self.calls.append(kw)
        return self.rounds.pop(0)


class Box:
    def __init__(self):
        self.ran = []

    def run(self, name, args):
        self.ran.append((name, args))
        return "4 Grad, Regen"


def test_werkzeug_runde_und_saetze():
    r1 = FakeStream(NS(content=[NS(type="tool_use", id="t1", name="wetter", input={"ort": "Vejen"})],
                       stop_reason="tool_use"), [])
    r2 = FakeStream(NS(content=[NS(type="text", text="Vier Grad und Regen, Sir. Nehmen Sie einen Schirm mit.")],
                       stop_reason="end_turn"), ["Vier Grad und Regen, Sir. ", "Nehmen Sie einen Schirm mit."])
    b = brain.Brain(Box(), NS(facts=["mag Kaffee"]), lambda *a: None)
    fm = FakeMessages([r1, r2])
    b.client = NS(beta=NS(messages=fm))
    said = []
    out = b.ask("Wie ist das Wetter?", said.append)
    assert b.toolbox.ran == [("wetter", {"ort": "Vejen"})]
    assert said == ["Vier Grad und Regen, Sir.", "Nehmen Sie einen Schirm mit."]
    assert out.startswith("Vier Grad")
    assert fm.calls[0]["fallbacks"] == "default"
    roles = [m["role"] for m in b.history]
    assert roles == ["user", "assistant", "user", "assistant"]
    assert "mag Kaffee" in fm.calls[0]["system"][-1]["text"]


def test_fehler_laesst_verlauf_sauber():
    class Boom:
        def stream(self, **kw):
            raise b.anthropic.APIConnectionError(request=None)

    b = brain.Brain(Box(), NS(facts=[]), lambda *a: None)
    b.client = NS(beta=NS(messages=Boom()))
    said = []
    b.ask("Hallo", said.append)
    assert said and "Internet" in said[0]
    assert b.history == []
