"""Run python3 tests/natural.py to exercise natural sticking in MuseScore."""

from pathlib import Path
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "qa"))
from fixtures import note, part, score, staff
from host import HERE, launch
from turbo import hands, music, read_score

TRIPLET = "<Tuplet><normalNotes>2</normalNotes><actualNotes>3</actualNotes><baseNote>eighth</baseNote></Tuplet>"
REST = "<Rest><durationType>{}</durationType></Rest>"


def notes(count, kind):
    return note(0, kind) * count


# 1 e & a, 1 (e) & a, a triplet without its first note, then 32nds on 4.
UPPER = (notes(4, "16th") + notes(1, "16th") + REST.format("16th") + notes(2, "16th")
         + TRIPLET + REST.format("eighth") + notes(2, "eighth") + "<endTuplet/>" + notes(4, "32nd") + notes(1, "eighth"))
LOWER = notes(4, "eighth") + REST.format("half")
EXPECTED = ["RLRL" + "RRL" + "LR" + "RLRLR", "RRRR"]
SCORE = score(
    part([1], "Drums") + '<Part><Staff id="2"><StaffType group="pitched"><name>stdNormal</name></StaffType></Staff>'
    '<trackName>Marimba</trackName><Instrument id="marimba"><trackName>Marimba</trackName></Instrument></Part>',
    [staff(1, [f"<voice>@SIG{UPPER}</voice><voice>{LOWER}</voice>"]),
     staff(2, [f"<voice>@SIG{notes(4, 'quarter')}</voice>"])])


def dense(count):
    """Two such staves have notes less than two ticks apart."""
    return (f"<voice>@SIG<Tuplet><normalNotes>16</normalNotes><actualNotes>{count}</actualNotes><baseNote>64th</baseNote></Tuplet>"
            + notes(count, "64th") + "<endTuplet/>" + REST.format("quarter") + REST.format("half") + "</voice>")


DENSE = score(part([1], "One") + part([2], "Two"), [staff(1, [dense(17)]), staff(2, [dense(19)])])


def meter(n, d, stretch=""):
    return f"<TimeSig><sigN>{n}</sigN><sigD>{d}</sigD>{stretch}</TimeSig>"


TRIPLETS = TRIPLET + notes(3, "eighth") + "<endTuplet/>"
# In one staff, a triplet note rounds to the tick next to a septuplet note.
CLOSE = score(part([1], "Drums"), [staff(1, [
    f"<voice>@SIG{notes(3, '64th')}<Tuplet><normalNotes>4</normalNotes><actualNotes>7</actualNotes><baseNote>32nd</baseNote></Tuplet>"
    f"{notes(7, '32nd')}<endTuplet/>{notes(5, '64th')}{REST.format('quarter')}{REST.format('half')}</voice>"
    f"<voice>{TRIPLETS}{REST.format('quarter')}{REST.format('half')}</voice>"])])
# A short bar after a complete one, then a short bar in another meter of the same length.
METERS = score(part([1], "Drums"), [staff(1, [
    f"<voice>{meter(3, 4)}{notes(3, 'quarter')}</voice>", (' len="1/8"', f"<voice>{notes(1, 'eighth')}</voice>"),
    (' len="5/8"', f"<voice>{meter(6, 8)}{notes(5, 'eighth')}</voice>")])])
# Rounding errors must not add up over a local 7/4 bar.
LOCAL = score(part([1], "Global") + part([2], "Local"), [
    staff(1, [f"<voice>{meter(3, 4)}{notes(3, 'quarter')}</voice>"]),
    staff(2, [f"<voice>{meter(7, 4, '<stretchN>7</stretchN><stretchD>3</stretchD>')}{TRIPLETS * 7}</voice>"])])
# Linking a staff leaves out the first of two stickings.
UNEVEN = score(part([1], "Drums"), [staff(1, ["<voice>@SIG" + ("<Sticking><text>L</text></Sticking>" + note(0, text="R")) * 2
                                              + REST.format("half") + "</voice>"])])
# Both tuplets end the score. MuseScore finds no segment at the rounded tick of the last note.
END = Path(__file__).parent / "fixtures" / "natural-end.mscx"
SCORES = {"end": END.read_text(), "dense": DENSE, "close": CLOSE, "meters": METERS, "local": LOCAL, "uneven": UNEVEN}


def run(home):
    qml = (HERE.parent / "EzSticking.qml").read_text()
    qml = qml.replace('pluginType: "dialog"', 'pluginType: "plugin"')
    start = "    onRun: {\n        loadScore()"
    assert qml.count(start) == 1
    qml = qml.replace(start, (HERE / "natural.qml.in").read_text().replace("EXPECTED", str(EXPECTED)) + "\n" + start + """
        if (curScore.scoreName.split(".")[0] !== "control")
            try { testDialog() } catch (error) { console.error(error) }""")
    names = ("control", "natural", "linked", *SCORES)
    for name in names:
        (home / (name + ".mscx")).write_text(SCORES.get(name, SCORE))
    log = launch(home, [{"in": str(home / (name + ".mscx")), "out": str(home / (name + ".mscz"))} for name in names], qml)
    for name in names[1:]:
        assert "EzSticking passed " + name in log, [line for line in log.splitlines() if "rror" in line]
    result = read_score(home / "natural.mscz")
    voices = result.findall("Staff")[0].findall("Measure/voice")
    assert [hands([voice]) for voice in voices] == EXPECTED
    assert music(result) == music(read_score(home / "control.mscz"))
    # Exported copies recognize every sticking on both linked staves.
    linked = read_score(home / "linked.mscz")
    assert [hands([linked.findall("Staff")[i].find("Measure/voice")]) for i in range(2)] == [EXPECTED[0]] * 2
    close = read_score(home / "dense.mscz")
    assert [hands(s.findall("Measure/voice")) for s in close.findall("Staff")] == [("RL" * 10)[:17], ("RL" * 10)[:19]]
    for name, expected in (("meters", ["RRR" + "R" + "RLRLR"]), ("local", ["RRR", ("RL" * 11)[:21]])):
        got = [hands(s.findall("Measure/voice")) for s in read_score(home / (name + ".mscz")).findall("Staff")]
        assert got == expected, (name, got)
    print("natural OK")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="ezsticking-natural-") as directory:
        run(Path(directory))
