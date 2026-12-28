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


def run(home):
    qml = (HERE.parent / "EzSticking.qml").read_text()
    qml = qml.replace('pluginType: "dialog"', 'pluginType: "plugin"')
    start = "    onRun: {\n        loadScore()"
    assert qml.count(start) == 1
    qml = qml.replace(start, (HERE / "natural.qml.in").read_text().replace("EXPECTED", str(EXPECTED)) + "\n" + start + """
        if (curScore.scoreName.split(".")[0] !== "control")
            try { testDialog() } catch (error) { console.error(error) }""")
    names = ("control", "natural", "linked", "dense")
    for name in names:
        (home / (name + ".mscx")).write_text(DENSE if name == "dense" else SCORE)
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
    print("natural OK")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="ezsticking-natural-") as directory:
        run(Path(directory))
