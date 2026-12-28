"""Time natural sticking on a large score: python3 -B qa/natural_speed.py [staves] [measures]"""
from pathlib import Path
import re
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tests"))
from fixtures import big
from host import launch

QML = """
import MuseScore 3.0
import "Natural.js" as Natural
import "Scan.js" as Scan
import "Styles.js" as Styles
import "Batch.js" as Batch
import "Turbo.js" as Turbo
MuseScore {
    id: root
    onRun: {
        function time(name, run) {
            var start = Date.now(), result = run()
            console.log("SPEED " + name + " " + (Date.now() - start) + " ms")
            return result
        }
        time("scan stickings", function() { return Scan.scan(curScore) })
        time("scan stems", function() { return Scan.stems(curScore, null) })
        time("check maps", function() { Batch.checkDrumMaps(curScore) })
        var rows = time("scan natural", function() { return Natural.scan(curScore) })
        var plan = Styles.planNatural(rows, true)
        time("write " + plan.changes.length, function() {
            Batch.apply(curScore, plan.changes, function(c) { Turbo.write(curScore, root, c.place, c.hand) })
        })
    }
}"""
if __name__ == "__main__":
    staves, measures = map(int, sys.argv[1:] or (20, 100))
    with tempfile.TemporaryDirectory(prefix="ez-speed-") as home:
        path = Path(home) / "big.mscx"
        path.write_text(big(staves, measures))
        print("\n".join(re.findall(r"SPEED (.*)", launch(Path(home), [{"in": str(path), "out": str(path) + ".mscz"}], QML))))
