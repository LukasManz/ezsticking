"""Edit random scores, save, reopen and compare the files: python3 -B qa/roundtrip.py [first seed] [scores]

Everything except stickings, stem directions and articulation positions must
match an unedited copy. A second conversion of the result must change nothing.
"""
from pathlib import Path
import re
import sys
import tempfile
import xml.etree.ElementTree as ET
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tests"))
from host import launch
import randscore

EDIT = '''import QtQuick
import MuseScore 3.0
import "Scan.js" as Scan
import "Styles.js" as Styles
import "Batch.js" as Batch
MuseScore { title: "roundtrip"; onRun: {
    if (curScore.scoreName.indexOf("edit") !== 0) return
    Batch.apply(curScore, Styles.plan(Scan.scan(curScore), 3, 9, 2.5).changes)
    Batch.apply(curScore, Styles.planStems(Scan.stems(curScore, null), Direction.DOWN).changes)
    Batch.apply(curScore, Styles.planAccents(Scan.accents(curScore), 1).changes)
    console.log("ROUNDTRIP " + curScore.scoreName.split(".")[0])
} }'''


def read(path):
    with ZipFile(path) as archive:
        return ET.fromstring(archive.read(next(n for n in archive.namelist() if n.endswith(".mscx"))))


def strip(root, edits):
    """Fresh conversions get new ids. Drop the edited parts too, if asked."""
    drop = {"eid", "linkedTo"} | ({"Sticking", "StemDirection", "anchor", "Beam"} if edits else set())
    for parent in root.iter():
        for child in list(parent):
            # Saving writes a beam only once it has a direction of its own.
            # Text on hidden staves loses formatting that its tags repeat.
            repeated = parent.tag == "Sticking" and child.tag in ("size", "family", "bold", "italic", "underline")
            if child.tag in drop or repeated or (edits and parent.tag == "Articulation" and child.tag == "direction"):
                parent.remove(child)
    text = ET.tostring(root.find("Score")).decode()
    return re.sub(r">\s+<", "><", re.sub(r"(artic\w+)(Above|Below)", r"\1", text) if edits else text)


def main(first=1, count=12):
    failed = 0
    with tempfile.TemporaryDirectory(prefix="ez-trip-") as d:
        home, jobs, again = Path(d), [], []
        for seed in range(first, first + count):
            for kind in ("edit", "control"):
                source = home / f"{kind}{seed}" / f"{kind}{seed}.mscx"
                source.parent.mkdir()
                source.write_text(randscore.make(seed))
                jobs.append({"in": str(source), "out": str(home / f"{kind}{seed}.mscz")})
                again.append({"in": str(home / f"{kind}{seed}.mscz"), "out": str(home / f"again-{kind}{seed}.mscz")})
        for sub, batch in (("a", jobs), ("b", again)):
            (home / sub).mkdir()
            log = launch(home / sub, batch, EDIT if sub == "a" else "import MuseScore 3.0\nMuseScore { title: 'noop'; onRun: {} }")
            if sub == "a":
                edited = log
        for seed in range(first, first + count):
            edit, control, twice, plain = (read(home / f"{k}{seed}.mscz") for k in ("edit", "control", "again-edit", "again-control"))
            hands = ["".join(s.find("text").itertext()) for s in edit.iter("Sticking")]
            problems = []
            if f"ROUNDTRIP edit{seed}\n" not in edited:
                problems.append("edit did not finish")
            if [h for h in hands if h.strip() in ("r", "l")]:
                # Only labels without a chord of their own may stay lowercase.
                problems.append(f"lowercase left: {hands}")
            if "staffMove" not in ET.tostring(edit).decode() and {c.findtext("StemDirection") for c in edit.iter("Chord") if c.find("noStem") is None and c.findtext("durationType") != "whole"} - {"down"}:
                problems.append("stems")
            if strip(edit, False) != strip(twice, False):
                a, b = strip(edit, False), strip(twice, False)
                at = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
                same = strip(control, False) == strip(plain, False)
                if same:
                    problems.append(f"reopening changes the file: {a[at - 200:at + 80]} | {b[at - 80:at + 80]}")
                else:
                    print(f"seed {seed}: MuseScore changes even the unedited copy on reopening")
            if strip(edit, True) != strip(control, True):
                a, b = strip(edit, True), strip(control, True)
                at = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
                problems.append(f"other content differs: {a[at - 200:at + 80]} | {b[at - 80:at + 80]}")
            failed += bool(problems)
            print(f"seed {seed}: {len(hands)} stickings", "; ".join(problems)[:900] or "OK")
    print(f"{count} scores, {failed} failed")
    return bool(failed)


if __name__ == "__main__":
    sys.exit(main(*map(int, sys.argv[1:])))
