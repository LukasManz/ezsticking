"""Run QA probes in real MuseScore: python3 -B qa/probe.py [case ...]"""
import subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tests"))
import host
from host import launch
import fixtures

HERE = Path(__file__).resolve().parent
_run = subprocess.run


class _Quick:  # A hung probe fails after 25 s instead of host.py's 60 s.
    run = staticmethod(lambda *a, **k: _run(*a, **{**k, "timeout": 25}))


host.subprocess = _Quick


def run(names, inject="probe.qml.in"):
    found = []
    qml = (HERE.parent / "EzSticking.qml").read_text().replace("curScore", "theScore")
    qml = qml.replace('pluginType: "dialog"', 'pluginType: "plugin"').replace("cmd(", "testCmd(").replace("Batch.snapshot(", "snap(")
    qml = qml.replace("    onRun: {\n        loadScore()", (HERE / inject).read_text() +
                      '\n    onRun: {\n        theScore = curScore\n        loadScore()\n'
                      '        try { probe() } catch (error) { console.log("QA ERROR " + theName + " " + error + " " + error.stack) }', 1)
    with tempfile.TemporaryDirectory(prefix="ez-qa-") as d:
        home = Path(d)
        jobs = [{"in": str(fixtures.write(home, n)), "out": str(home / f"{n}-out.mscz")} for n in names]
        log = launch(home, jobs, qml)
        for line in log.splitlines():
            if "QA " in line or "Error" in line or "error" in line.lower() and "qml" in line.lower():
                found.append(line.split("|")[-1].strip()[:1800])
    return found


def report(name):
    try:
        return [f"== {name}"] + run([name])
    except Exception as error:
        return [f"== {name}", f"RUN FAILED {type(error).__name__} {str(error)[-1500:]}"]


if __name__ == "__main__":
    names = sys.argv[1:] or list(fixtures.CASES)
    # Timed cases run alone, after the rest, so the timings stay honest.
    with ThreadPoolExecutor(3) as pool:
        for lines in pool.map(report, [n for n in names if not n.startswith("big")]):
            print("\n".join(lines))
    for name in names:
        if name.startswith("big"):
            print("\n".join(report(name)))
