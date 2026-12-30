"""Run python3 tests/turbo.py to exercise turbo sticking in MuseScore."""

from pathlib import Path
import shutil
import sys
import tempfile
import xml.etree.ElementTree as ET
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "qa"))
from fixtures import REST, part, score as make_score, staff, voice
from host import HERE, launch

EXPECTED = "RRr.LRLRLRLRLRLRLRLR"

TRIPLET = ("<Tuplet><normalNotes>2</normalNotes><actualNotes>3</actualNotes><baseNote>eighth</baseNote></Tuplet>"
           + "<Rest><durationType>eighth</durationType></Rest>" * 3 + "<endTuplet/>")
LINKED = "RRLRR" + "." * 18
ENTRY = make_score(part([1], "Drums"), [staff(1, [REST, REST, voice(TRIPLET * 4), REST])])

NINE = "<Rest><durationType>measure</durationType><duration>9/8</duration></Rest></voice>"
COMPOUND = make_score(part([1], "Drums"), [staff(1, [
    "<voice><TimeSig><sigN>9</sigN><sigD>8</sigD></TimeSig>" + NINE, "<voice>" + NINE])])


def read_score(path):
    with ZipFile(path) as archive:
        return ET.fromstring(archive.read(next(
            name for name in archive.namelist() if name.endswith(".mscx")
        ))).find("Score")


def hands(voices):
    """One letter per main chord, or a dot. Stickings precede their chord."""
    result, label = "", "."
    for item in (item for voice in voices for item in voice):
        if item.tag == "Sticking":
            label = "".join(item.find("text").itertext())
        elif item.tag == "Chord" and item.find("acciaccatura") is None:
            result, label = result + label, "."
    return result


def music(score):
    """Everything except stickings. Fresh conversions get different IDs."""
    for parent in score.iter():
        for tag in ("eid", "Sticking"):
            for child in parent.findall(tag):
                parent.remove(child)
    return ET.tostring(score.find("Staff"))


def run(home):
    qml = (HERE.parent / "EzSticking.qml").read_text()
    qml = qml.replace('pluginType: "dialog"', 'pluginType: "plugin"')
    start = "    onRun: {\n        loadScore()"
    assert qml.count(start) == 1
    qml = qml.replace(start, (HERE / "turbo.qml.in").read_text() + "\n" + start + """
        if (curScore.scoreName.split(".")[0] !== "control")
            try { testDialog() } catch (error) { console.error(error) }""")
    names = ("control", "turbo", "linked", "entry", "compound")
    for name in names:
        shutil.copy(HERE / "fixtures/turbo.mscx", home / (name + ".mscx"))
    (home / "entry.mscx").write_text(ENTRY)
    (home / "compound.mscx").write_text(COMPOUND)
    log = launch(home, [{"in": str(home / (name + ".mscx")), "out": str(home / (name + ".mscz"))}
                        for name in names], qml)
    for name in names[1:]:
        assert "EzSticking passed " + name in log, [line for line in log.splitlines() if "rror" in line]
    score = read_score(home / "turbo.mscz")
    measures = score.findall("Staff/Measure")
    assert hands(m.find("voice") for m in measures) == EXPECTED
    assert hands([measures[0].findall("voice")[1]]) == "LL.."
    assert len(score.findall(".//Sticking")) == 21
    assert music(score) == music(read_score(home / "control.mscz"))
    linked = read_score(home / "linked.mscz")
    for staff in linked.findall("Staff"):
        # The rest of the overwritten note stays as notes of their own.
        got = hands(m.find("voice") for m in staff.findall("Measure"))
        assert got == LINKED, got
    assert len(linked.findall("Staff")) == 2
    print("turbo OK")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="ezsticking-turbo-") as directory:
        run(Path(directory))
