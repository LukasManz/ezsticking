"""Compare Natural.scan with MuseScore's saved XML: python3 -B qa/natural_fuzz.py [first seed] [count]"""
import json
from pathlib import Path
import sys
import tempfile
import xml.etree.ElementTree as ET

from natural_oracle import analyze
from natural_scores import make
from roundtrip import read

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tests"))
from host import launch

QML = '''import QtQuick
import MuseScore 3.0
import "Natural.js" as Natural
MuseScore { title: "natural"; onRun: {
    var rows = Natural.scan(curScore).map(function(r) { return [r.place.segment.tick, r.track, r.hand] })
    console.log("NATURAL " + curScore.scoreName.split(".")[0] + " " + JSON.stringify(rows))
} }'''


def compare(source, output, actual):
    problems = []
    _, original = analyze(ET.parse(source).getroot())
    hands, saved = analyze(read(output))
    changed = [k for k in sorted(original.keys() | saved.keys()) if original.get(k) != saved.get(k)]
    if changed:
        k = changed[0]
        problems.append(f"{len(original)} -> {len(saved)} chords, {len(changed)} changed, first {k}: "
                        f"{original.get(k)} -> {saved.get(k)}")
    # Distinct tuplet onsets on different tracks can round to the same tick.
    order = sorted(saved, key=lambda k: (saved[k][0], k))
    expected = [[round(saved[k][0] * 1920), 4 * k[0] + k[1], hands[k]] for k in order if hands[k]]
    if actual is None:
        problems.append("no scan result")
    elif expected != actual:
        i = next((i for i, (a, b) in enumerate(zip(expected, actual)) if a != b), min(len(expected), len(actual)))
        problems.append(f"row {i}: expected {expected[i:i+3]}, got {actual[i:i+3]}")
    return len(expected), problems


def main(first=1, count=12):
    with tempfile.TemporaryDirectory(prefix="ez-natural-") as directory:
        home, jobs = Path(directory), []
        for seed in range(first, first + count):
            source = home / f"seed{seed}" / f"seed{seed}.mscx"
            source.parent.mkdir()
            source.write_text(make(seed))
            jobs.append({"in": str(source), "out": str(home / f"seed{seed}.mscz")})
        log = launch(home, jobs, QML)
        scans = {}
        corrupt = False
        for line in log.splitlines():
            if "NATURAL seed" in line:
                name, data = line.split("NATURAL ")[1].split(" ", 1)
                scans[name] = json.loads(data)
            elif "corrupt" in line.lower() and "EngravingProject::checkCorrupted " not in line:
                print(line)
                corrupt = True
            elif "rror" in line and (".qml" in line or ".js:" in line):
                print(line)
        failed = 0
        for job in jobs:
            source, output = Path(job["in"]), Path(job["out"])
            if not output.exists():
                print(source.stem, "missing export")
                failed += 1
                continue
            strikes, problems = compare(source, output, scans.get(source.stem))
            failed += bool(problems)
            print(f"{source.stem}: {strikes} strikes", "; ".join(problems) or "OK")
        print(f"{count} scores, {failed} failed")
        return bool(failed or corrupt)


if __name__ == "__main__":
    sys.exit(main(*map(int, sys.argv[1:])))
