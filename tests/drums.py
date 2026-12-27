"""Compare percussion score edits to an untouched MuseScore conversion."""

from copy import deepcopy
from pathlib import Path
import shutil
import tempfile
import xml.etree.ElementTree as ET
from zipfile import ZipFile

from host import HERE, launch

CASES = {
    "control": ("rLRl", [10] * 4),
    "stems": ("rLRl", [10] * 4),
    "mode0": ("RLRL", [11] * 4),
    "mode1": ("rlrl", [11] * 4),
    "mode2": ("Rlrl", [11] * 4),
    "mode3": ("RLRL", [13, 11, 11, 11]),
    "headGroup": ("rLRl", [10] * 4),
    "line": ("rLRl", [10] * 4),
    "map": ("RLRL", [13, 11, 11, 11]),
    "hidden": ("RLRL", [13, 11, 11, 11]),
}


def add_hidden_part(path):
    """Add a hidden copy of the drum part. MuseScore never lays it out."""
    tree = ET.parse(path)
    score = tree.getroot().find("Score")
    part, staff = deepcopy(score.find("Part")), deepcopy(score.find("Staff"))
    part.find("Staff").set("id", "2")
    ET.SubElement(part, "show").text = "0"
    staff.set("id", "2")
    voice = staff.find("Measure/voice")
    for sticking in voice.findall("Sticking"):
        voice.remove(sticking)
    score.insert(list(score).index(score.find("Part")) + 1, part)
    score.append(staff)
    tree.write(path)


def read_score(path, expected):
    with ZipFile(path) as archive:
        score = ET.fromstring(archive.read(next(
            name for name in archive.namelist() if name.endswith(".mscx")
        ))).find("Score")
    if path.stem == "stems":
        chords = score.findall("./Staff//Chord")
        assert [c.findtext("StemDirection") for c in chords] == ["down"] * 4
        for chord in chords:
            chord.remove(chord.find("StemDirection"))
    if path.stem == "hidden":
        for tag in ("Part", "Staff"):
            score.remove(score.findall(tag)[1])
    labels = score.findall(".//Sticking")
    hands = "".join("".join(label.find("text").itertext()) for label in labels)
    sizes = [float(label.findtext("size", "10")) for label in labels]
    assert (hands, sizes) == expected, (hands, sizes)
    # Fresh imports generate unique IDs. Everything else, including the
    # entire custom drum map, chord, note and articulation XML, must match.
    for parent in score.iter():
        for child in list(parent):
            if child.tag in ("eid", "Sticking"):
                parent.remove(child)
    return ET.tostring(score)


def run(home):
    jobs = []
    for name in CASES:
        source = home / (name + ".mscx")
        shutil.copy(HERE / "fixtures/drums.mscx", source)
        if name == "hidden":
            add_hidden_part(source)
        jobs.append({"in": str(source), "out": str(home / (name + ".mscz"))})
    log = launch(home, jobs, (HERE / "drums.qml.in").read_text())
    for name, expected in CASES.items():
        geometry = "[[37,1,1,0.5],[38,0,4,2],[40,0,6,3],[38,0,4,2]]"
        assert f"Drums passed {name} {geometry}" in log, [
            line for line in log.splitlines() if "Drums" in line or "qml:" in line
        ]
        score = read_score(home / (name + ".mscz"), expected)
        if name == "control":
            control = score
        assert score == control, name
        print(name, "OK")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="ezsticking-drums-") as directory:
        run(Path(directory))
