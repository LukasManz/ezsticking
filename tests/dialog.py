"""Run python3 tests/dialog.py to exercise the QML controls in MuseScore."""

from pathlib import Path
import shutil
import xml.etree.ElementTree as ET
from zipfile import ZipFile
import tempfile

from host import HERE, UPPER, launch, verify


def run(home):
    # The CLI needs a non-windowed plugin. Keep the real controls and their
    # handlers, then run assertions immediately after the initial scan.
    qml = (HERE.parent / "EzSticking.qml").read_text()
    qml = qml.replace('pluginType: "dialog"', 'pluginType: "plugin"')
    qml = qml.replace("        loadScore()", "        loadScore()\n        try { testDialog() } catch (error) { console.error(error) }", 1)
    qml = qml.replace("    onRun: {", (HERE / "dialog.qml.in").read_text() + "\n    onRun: {")
    qml = qml.replace("            issue = error.message", "            console.error(error, error.stack)\n            issue = error.message")
    assert qml.count("var after = readScore()") == 1
    qml = qml.replace("var after = readScore()", "var after = testRescan()")
    # The CLI has no open notation to undo. Simulate it in dialog.qml.in.
    qml = qml.replace("cmd(", "testCmd(")
    assert qml.count("refresh(readScore())") == 1
    qml = qml.replace("refresh(readScore())", "refresh(testRescan())")
    source = home / "dialog.mscx"
    output = home / "dialog.mscz"
    shutil.copy(HERE / "fixtures/stickings.mscx", source)
    bare = home / "bare.mscx"
    tree = ET.parse(source)
    for voice in tree.findall(".//voice"):
        for label in voice.findall("Sticking"):
            voice.remove(label)
    for duration in tree.findall(".//durationType"):
        duration.text = "eighth" if duration.text == "quarter" else "half"
    tree.write(bare)
    swapped = home / "swapped.mscx"
    shutil.copy(HERE / "fixtures/drums.mscx", swapped)
    postcommit = home / "postcommit.mscx"
    shutil.copy(HERE / "fixtures/stickings.mscx", postcommit)
    for name in ("control", "selected"):
        shutil.copy(source, home / (name + ".mscx"))
    log = launch(home, [
        {"in": str(home / "control.mscx"), "out": str(home / "control.mscz")},
        {"in": str(home / "selected.mscx"), "out": str(home / "selected.mscz")},
        {"in": str(source), "out": str(output)},
        {"in": str(bare), "out": str(home / "bare.mscz")},
        {"in": str(swapped), "out": str(home / "swapped.mscz")},
        {"in": str(postcommit), "out": str(home / "postcommit.mscz")},
    ], qml)
    assert "EzSticking passed selected" in log, [line for line in log.splitlines() if "Error" in line]

    def untouched(name):
        with ZipFile(home / (name + ".mscz")) as archive:
            score = ET.fromstring(archive.read(name + ".mscx"))
        upper, lower = score.findall("./Score/Staff")
        # Fresh conversions get different element IDs.
        for parent in score.iter():
            for eid in parent.findall("eid"):
                parent.remove(eid)
        voice = upper.find("Measure/voice")
        for tag in ("Sticking", "Chord"):
            voice.remove(voice.find(tag))
        return ET.tostring(upper), ET.tostring(lower)

    assert untouched("control") == untouched("selected")
    verify(home / "selected.mscz", ["R", "L", "R", "l", "RL", "L", "r"], [10] * 7)
    assert "EzSticking passed postcommit" in log, [line for line in log.splitlines() if "Error" in line]
    assert "EzSticking passed swapped" in log, [line for line in log.splitlines() if "Error" in line]
    assert "EzSticking passed bare" in log, [line for line in log.splitlines() if "Error" in line]
    with ZipFile(home / "bare.mscz") as archive:
        bare_score = ET.fromstring(archive.read("bare.mscx"))
    beams = bare_score.findall(".//Beam")
    assert beams and all(b.findtext("StemDirection") == "down" for b in beams)
    assert [c.findtext("StemDirection") for c in bare_score.findall(".//Chord")] == ["down"] * 8
    assert "EzSticking passed dialog" in log, log[:12000]
    verify(output, UPPER, [11.3, 11.3, 11.2, 11.3, 10, 11.2, 11.3])
    with ZipFile(output) as archive:
        score = ET.fromstring(archive.read("dialog.mscx"))
    chords = score.findall("./Score/Staff//Chord")
    assert [c.findtext("StemDirection") for c in chords] == ["down"] * 4 + [None] * 4
    print("dialog OK")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="ezsticking-dialog-") as directory:
        run(Path(directory))
