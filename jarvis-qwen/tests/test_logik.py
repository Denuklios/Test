import datetime as dt
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "app"))

import ears  # noqa: E402
import tools  # noqa: E402
import updater  # noqa: E402
import voice  # noqa: E402


def test_speakable_entfernt_markdown_und_schreibt_aus():
    t = voice.speakable("**Achtung**: z.B. 5 °C und 30 % Regen, siehe [Seite](https://x.de). Termin 08:30 Uhr")
    assert "*" not in t and "http" not in t and "zum Beispiel" in t
    assert "Grad" in t and "Prozent" in t and "8 Uhr 30" in t


def test_split_sentences_haengt_kurze_an():
    s = voice.split_sentences("Sehr wohl, Sir. Ok. Die Küche ist jetzt an und das Wohnzimmer bleibt dunkel.")
    assert s[0] == "Sehr wohl, Sir. Ok."
    assert len(s) == 2


def test_sentence_buffer_gibt_saetze_beim_streamen():
    b = voice.SentenceBuffer()
    out = []
    for chunk in ["Guten Mor", "gen, Sir. Draußen sind es ", "sieben Grad. Und es ", "regnet."]:
        out += b.feed(chunk)
    out += b.flush()
    assert out[0] == "Guten Morgen, Sir."
    assert out[-1].endswith("regnet.")
    assert "".join(out).replace(" ", "") == "GutenMorgen,Sir.Draußensindessiebengrad.Undesregnet.".replace("grad", "Grad")


def test_clean_transcript():
    assert ears.clean_transcript("Hey Jarvis, wie spät ist es?") == "wie spät ist es?"
    assert ears.clean_transcript("Untertitel im Auftrag des ZDF") == ""
    assert ears.clean_transcript("Jarvis") == ""


def test_update_vergleich():
    assert updater.newer({"build": 3}, {"build": 2})
    assert not updater.newer({"build": 2}, {"build": 2})
    assert not updater.newer({"build": "x"}, {"build": 1})


def test_kalender_wiederholungen():
    today = dt.date.today()
    start = dt.datetime.combine(today - dt.timedelta(days=14), dt.time(6, 0))
    events = [
        {"id": "a", "title": "Frühschicht", "start": start.isoformat(), "end": (start + dt.timedelta(hours=8)).isoformat(),
         "repeat": "weekly", "ownerId": "r", "exdates": [(today - dt.timedelta(days=0)).isoformat()]},
        {"id": "b", "title": "Zahnarzt", "start": (start + dt.timedelta(days=16)).isoformat(), "ownerId": "x",
         "participants": ["r"]},
        {"id": "c", "title": "Fremd", "start": (start + dt.timedelta(days=15)).isoformat(), "ownerId": "x"},
    ]
    out = tools.expand_events(events, "r", today, today + dt.timedelta(days=14), {"r": "Robert"})
    titles = [e["titel"] for e in out]
    assert "Fremd" not in titles and "Zahnarzt" in titles
    shifts = [e for e in out if e["titel"] == "Frühschicht"]
    assert all(e["start"].date() != today for e in shifts)       # exdate ausgelassen
    assert len(shifts) == 2                                      # +7 und +14 Tage
    assert shifts[0]["ende"] - shifts[0]["start"] == dt.timedelta(hours=8)


def test_monatsende():
    assert tools._add_months(dt.datetime(2026, 1, 31), 1) == dt.datetime(2026, 2, 28)
