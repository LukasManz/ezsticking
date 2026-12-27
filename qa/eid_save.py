"""Show that an unsaved score has placeholder eids and that saving assigns real ones."""
import tempfile
from pathlib import Path
from zipfile import ZipFile
import re
import probe, fixtures

qml = (probe.HERE / "probe.qml.in").read_text()
with tempfile.TemporaryDirectory(prefix="ez-qa-") as d:
    home = Path(d)
    out = home / "eid-out.mscz"
    probe.launch(home, [{"in": str(fixtures.write(home, "eid")), "out": str(out)}],
                 "import QtQuick\nimport MuseScore 3.0\nMuseScore { title: 'noop'; onRun: {} }")
    xml = ZipFile(out).read("eid-out.mscx").decode()
    print("eids in source file:", fixtures.CASES["eid"].count("<eid>"))
    print("sticking eids after save:", re.findall(r"<Sticking>\s*<eid>(.*?)</eid>", xml)[:3])
