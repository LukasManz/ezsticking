"""Fuzz the dialog on random scores in real windows: python3 -B qa/fuzz.py [first seed] [scores] [steps]

Each score gets its own MuseScore, three at a time. fuzz.js checks every step.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import sys
import tempfile
import time

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tests"))
from window import Gui, ROOT
import randscore


def patch(qml):
    """The two default choices have no id in the dialog."""
    for name, label in (("stemUp", 'text: "Up"; Accessible.name: "Stems up"'), ("markAbove", 'text: "Above"; Accessible.name: "All above staff"')):
        assert qml.count("RadioButton { " + label) == 1, label
        qml = qml.replace("RadioButton { " + label, f"RadioButton {{ Component.onCompleted: root.{name} = this; {label}")
    # Keep what the dialog compared, to explain a failed check.
    assert qml.count("verified = Batch.verify(") == 1
    qml = qml.replace("verified = Batch.verify(", "root.qa.compared = [snapshot, Batch.snapshot(after)]; verified = Batch.verify(")
    return qml.replace("    onRun: {", "    property var stemUp: null\n    property var markAbove: null\n    onRun: {", 1)


def one(home, seed, steps, retry=True):
    # MuseScore reads a folder of .mscx files as one project, so never share one.
    path = Path(home) / str(seed) / f"seed{seed}.mscx"
    path.parent.mkdir(exist_ok=True)
    path.write_text(randscore.make(seed))
    try:
        with Gui(path, patch=patch) as g:
            g.js((ROOT / "qa/fuzz.js").read_text())
            return seed, g.js(f"return qa.run({seed}, {steps}) + qa.turbo({seed}, {steps})", 90), ""
    except TimeoutError as error:
        # MuseScore's own menus can stay empty when several copies start.
        return one(home, seed, steps, False) if retry and "plugin menu" in str(error) else (seed, 0, f"Timeout {error}")
    except Exception as error:
        return seed, 0, f"{type(error).__name__} {error}"


def main(first=1, count=12, steps=60):
    begin, failed, applies = time.time(), [], 0
    with tempfile.TemporaryDirectory(prefix="ez-fuzz-") as home, ThreadPoolExecutor(3) as pool:
        for seed, n, error in pool.map(lambda s: one(home, s, steps), range(first, first + count)):
            applies += n
            if error:
                failed.append(seed)
                print(f"seed {seed}: {error[:1700]}\n", flush=True)
    print(f"{count} scores, {applies} verified edits, failed seeds: {failed or 'none'}, {time.time() - begin:.0f} s")
    return bool(failed)


if __name__ == "__main__":
    sys.exit(main(*map(int, sys.argv[1:])))
