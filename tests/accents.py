"""Verify that accents, marcatos, staccatos and tenutos move above or below the staff in MuseScore."""

from pathlib import Path
import shutil
import tempfile
import xml.etree.ElementTree as ET
from zipfile import ZipFile

from host import HERE, launch

# File order, ending with the untouched staccatissimo.
CASES = {
    "above": ["0"] * 18 + [None],
    "below": ["1"] * 18 + [None],
    "auto": [None] * 19,
    "rollback": [None] * 7 + ["1"] + [None] * 11,
}


def run(home):
    jobs = []
    for name in CASES:
        source = home / (name + ".mscx")
        shutil.copy(HERE / "fixtures/accents.mscx", source)
        jobs.append({"in": str(source), "out": str(home / (name + ".mscz"))})
    log = launch(home, jobs, (HERE / "accents.qml.in").read_text())
    for name, expected in CASES.items():
        assert "Accents passed " + name in log, log[-12000:]
        with ZipFile(home / (name + ".mscz")) as archive:
            score = ET.fromstring(archive.read(next(
                item for item in archive.namelist() if item.endswith(".mscx")
            )))
        marks = score.findall(".//Articulation")
        assert [mark.findtext("anchor") for mark in marks] == expected, (name, [
            ET.tostring(mark) for mark in marks])
        assert "Staccatissimo" in marks[-1].findtext("subtype")
        directions = [mark.findtext("direction") for mark in marks]
        assert directions == [None, "down" if name == "rollback" else None] + [None] * 17
        print(name, "OK")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="ezsticking-accents-") as directory:
        run(Path(directory))
