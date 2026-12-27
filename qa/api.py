"""Log raw plugin API answers for a few fixtures."""
import tempfile
from pathlib import Path
import probe, fixtures

with tempfile.TemporaryDirectory(prefix="ez-qa-") as d:
    home = Path(d)
    jobs = [{"in": str(fixtures.write(home, n)), "out": str(home / f"{n}-o.mscz")} for n in ("linked", "tremolo", "grace", "texts", "hidden")]
    for line in probe.launch(home, jobs, (probe.HERE / "api.qml.in").read_text()).splitlines():
        if "QA " in line or "Error" in line:
            print(line.split("|")[-1].strip())
