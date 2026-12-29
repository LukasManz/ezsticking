"""Run python3 tests/host.py on macOS with MuseScore Studio 4 installed."""

import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import xml.etree.ElementTree as ET
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
MSCORE = os.getenv("MSCORE", "/Applications/MuseScore 4.app/Contents/MacOS/mscore")
# File order is upper staff first, then lower. The unsupported RL sits at index 4.
UPPER = ["R", "L", "R", "L", "RL", "L", "R"]
LOWER = ["r", "l", "r", "l", "RL", "l", "r"]
UNIFORM = [11, 11, 11, 11, 10, 11, 11]
LARGE = [15, 15, 11, 15, 10, 11, 15]
CASES = {
    "upper": (UPPER, UNIFORM),
    "lower": (LOWER, UNIFORM),
    "mixed": (["R", "L", "r", "L", "RL", "l", "R"], UNIFORM),
    "rollback": (["r", "L", "R", "l", "RL", "L", "r"], [10] * 7),
    "large": (UPPER, LARGE),
    "preserve": (LOWER, LARGE),
    "resize": (UPPER, [16.3, 16.3, 12.1, 16.3, 10, 12.1, 16.3]),
}


def isolated(home):
    """Command prefix and environment for a MuseScore that cannot touch the real profile.

    macOS stores settings through a service that ignores HOME, so a temporary
    HOME alone would still read and write the user's own MuseScore settings.
    """
    real = Path.home()
    profile = ('(version 1)(allow default)'
               '(deny mach-lookup (global-name "com.apple.cfprefsd.agent") (global-name "com.apple.cfprefsd.daemon"))'
               '(deny file-write* ' + "".join(f'(subpath "{real / folder}")' for folder in
                                              ("Library/Preferences", "Library/Application Support/MuseScore", "Documents")) + ")")
    return ["sandbox-exec", "-p", profile], dict(os.environ, HOME=str(home), CFFIXED_USER_HOME=str(home))


def verify(path, hands, sizes):
    with ZipFile(path) as archive:
        score = ET.fromstring(archive.read(next(
            name for name in archive.namelist() if name.endswith(".mscx")
        )))
    labels = score.findall("./Score/Staff//Sticking")
    actual = ["".join(label.find("text").itertext()) for label in labels]
    points = [float(label.findtext("size", "10")) for label in labels]
    assert actual == hands, (path.name, actual, hands)
    assert points == sizes, (path.name, points, sizes)
    assert score.findtext(".//StaffText/text") == "R"
    assert score.findtext(".//Lyrics/text") == "L"


def launch(home, jobs, qml):
    plugins = home / "Documents/MuseScore4/Plugins"
    plugins.mkdir(parents=True)
    (plugins / "host.qml").write_text(qml)
    for module in ("Scan.js", "Styles.js", "Batch.js", "Turbo.js", "Natural.js"):
        shutil.copy(HERE.parent / module, plugins)
    batch = home / "jobs.json"
    batch.write_text(json.dumps(jobs))
    prefix, env = isolated(home)
    result = subprocess.run(
        [*prefix, MSCORE, "-d", "--extension", "musescore://extensions/v1/host.qml", "-j", str(batch)],
        env=env,
        capture_output=True, text=True, timeout=60,
    )
    logs = home / "Library/Application Support/MuseScore/MuseScore4/logs"
    log = "\n".join(path.read_text() for path in logs.glob("*.log"))
    if result.returncode:
        # Studio 4.7.4 can abort during shutdown even on vanilla conversions.
        if (result.returncode == -6 and "Goodbye!! code: 0" in log
                and "mutex lock failed: Invalid argument" in result.stderr):
            print("Warning: MuseScore aborted after successful conversion during cleanup.")
        else:
            raise RuntimeError(result.stderr[:500] + log[-12000:])
    return log


def run(home):
    jobs = []
    for case in CASES:
        # Reopen the preceding export to test serialized inline font markup.
        if case in ("preserve", "resize"):
            source = home / (case + ".mscz")
        else:
            source = home / (case + ".mscx")
            shutil.copy(HERE / "fixtures/stickings.mscx", source)
        output = {"large": "preserve", "preserve": "resize"}.get(case, case + "-out")
        jobs.append({"in": str(source), "out": str(home / (output + ".mscz"))})
    log = launch(home, jobs, (HERE / "host.qml.in").read_text())
    for (case, expected), job in zip(CASES.items(), jobs):
        assert "EzSticking passed " + case in log, log[:12000]
        verify(Path(job["out"]), *expected)
        print(case, "OK")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="ezsticking-") as directory:
        run(Path(directory))
