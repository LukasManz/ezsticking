"""Remake every image in docs/assets/images from the real plugin in real MuseScore windows.

    python3 -B qa/docs/shots.py [turbo natural style stems accents map main install]

Needs an unlocked screen, and nobody else using the mouse. See tests/window.py.
Score pictures are exported by MuseScore from scores the plugin edited and MuseScore saved.
"""
from pathlib import Path
import json
import shutil
import subprocess
import sys
import tempfile
import time
import types

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "tests"), str(ROOT / "qa")]
import window
from fixtures import note, part, score, staff, voice
from host import isolated
from window import Gui, MSCORE

OUT = ROOT / "docs/assets/images"
WORK = Path(tempfile.mkdtemp(prefix="ez-shots-"))
STYLE = ("<Style><pageWidth>{0}</pageWidth><pageHeight>4</pageHeight><pagePrintableWidth>{1}</pagePrintableWidth>"
         "<pageOddLeftMargin>0.3</pageOddLeftMargin><pageEvenLeftMargin>0.3</pageEvenLeftMargin></Style>")
JOBS = []
PAGES = {}
REST = "<Rest><durationType>{}</durationType></Rest>"
TRIPLET = "<Tuplet><normalNotes>2</normalNotes><actualNotes>3</actualNotes><baseNote>eighth</baseNote></Tuplet>"
WINDOWS = """
import CoreGraphics
for w in CGWindowListCopyWindowInfo([.optionOnScreenOnly], kCGNullWindowID) as! [[String: Any]]
where w[kCGWindowOwnerPID as String] as! Int32 == Int32(CommandLine.arguments[1])! {
    print(w[kCGWindowNumber as String]!, w[kCGWindowName as String] ?? "")
}
"""


def write(name, measures, width=5.5, parts=None, staves=None):
    """MuseScore reads a folder of .mscx files as one project, so give each its own."""
    path = WORK / name / f"{name}.mscx"
    path.parent.mkdir(exist_ok=True)
    text = score(parts or part([1], "Snare Drum"), staves or [staff(1, measures)])
    PAGES[path] = STYLE.format(width, width - 0.6)
    path.write_text(text.replace("<Division>", PAGES[path] + "<Division>"))
    return path


def window_tool(built=[]):
    if not built:
        (WORK / "windows.swift").write_text(WINDOWS)
        subprocess.run(["swiftc", "-O", "-o", str(WORK / "windows"), str(WORK / "windows.swift")], check=True)
        built.append(str(WORK / "windows"))
    return built[0]


def shot(g, name, title="EzSticking"):
    time.sleep(0.6)
    listed = subprocess.run([window_tool(), str(g.proc.pid)], capture_output=True, text=True, check=True).stdout
    number = next(line.split()[0] for line in listed.splitlines() if title in line)
    subprocess.run(["screencapture", "-x", "-o", "-l", number, str(OUT / f"{name}.png")], check=True)


def keep(g, path, name):
    """Save in MuseScore, then keep a copy to export."""
    before = path.stat().st_mtime_ns
    g.js('cmd("file-save"); return 1')
    g.wait(lambda: path.stat().st_mtime_ns != before, 10, "saved score")
    time.sleep(0.3)
    export(path, name)


def export(path, name):
    folder = WORK / f"{name}-export"
    folder.mkdir()
    text = path.read_text()
    if "<Style>" not in text:  # MuseScore saves the page size elsewhere.
        text = text.replace("<Division>", PAGES[path] + "<Division>")
    (folder / f"{name}.mscx").write_text(text)
    JOBS.append({"in": str(folder / f"{name}.mscx"), "out": str(folder / f"{name}.png")})




def finish():
    if not JOBS:
        return
    home = WORK / "home"
    home.mkdir()
    (WORK / "jobs.json").write_text(json.dumps(JOBS))
    prefix, env = isolated(home)
    subprocess.run([*prefix, MSCORE, "-r", "220", "-T", "12", "-j", str(WORK / "jobs.json")], env=env, capture_output=True, timeout=60)
    for job in JOBS:
        made = Path(job["out"])
        shutil.copy(made.with_name(made.stem + "-1.png"), OUT / made.name)


def select(g, first=0, last=None, staves=(0, 1)):
    end = "null" if last is None else last
    g.js(f"""curScore.startCmd("Select"); curScore.selection.selectRange({first}, {end if last else 'curScore.lastSegment.tick + 1'}, {staves[0]}, {staves[1]})
        curScore.endCmd(); loadScore(); return 1""")


def apply(g):
    result = g.js("applyButton.clicked(); return [showingResult, notice, issue]")
    assert result[0], result


SIXTEENTHS = note(0, "16th") * 16


def turbo():
    path = write("turbo", [voice(SIXTEENTHS)])
    export(path, "turbo-before")
    with Gui(path, page=None) as g:
        g.raise_("EzSticking")
        shot(g, "turbo-waiting")
        g.click("click", *g.note_at(0))
        g.wait(lambda: g.js("return typing"), 3, "typing")
        for letter in "RLRRLRLL":
            g.key(letter)
        shot(g, "turbo-typing")
        for letter in "RLRRLRLL":
            g.key(letter)
        shot(g, "turbo-end")
        keep(g, path, "turbo-after")


def natural():
    bar = (note(0, "16th") * 4 + note(0, "16th") * 2 + REST.format("16th") + note(0, "16th")
           + TRIPLET + note(0, "eighth") * 3 + "<endTuplet/>" + note(0, "eighth") * 2)
    path = write("natural", [voice(bar)])
    export(path, "natural-before")
    with Gui(path, page=4) as g:
        select(g)
        shot(g, "natural-page")
        apply(g)
        shot(g, "natural-result")
        keep(g, path, "natural-after")


def style():
    bar = "".join(note(0, "16th", t, "ACC" if i % 4 in (0, 3) else "") for i, t in enumerate("rLrlrLrl")) + REST.format("half")
    path = write("style", [voice(bar)], 4)
    export(path, "style-before")
    with Gui(path, page=0) as g:
        select(g)
        for mode, name in enumerate(("uppercase", "lowercase", "accents", "larger")):
            g.js(f"modeChoices.itemAt({mode}).clicked(); return 1")
            shot(g, f"style-page-{name}")
            apply(g)
            keep(g, path, f"style-{name}")
            g.js("undoButton.clicked(); return 1")
            assert g.js("return notice") == "Last Apply undone."


def stems():
    down = "<StemDirection>down</StemDirection>"
    notes = [note(0, "eighth") for _ in range(8)]
    notes = [n.replace("</durationType>", "</durationType>" + down, 1) if i in (2, 3, 6, 7) else n for i, n in enumerate(notes)]
    path = write("stems", [voice("".join(notes))], 4.5)
    export(path, "stems-before")
    with Gui(path, page=1) as g:
        select(g)
        shot(g, "stems-page")
        apply(g)
        keep(g, path, "stems-after")


def accents():
    path = write("accents", [voice("".join(note(0, "quarter", extra="ACC") for _ in range(4)))], 4)
    with Gui(path, page=2) as g:
        g.js("""curScore.startCmd("Mix"); Scan.accents(curScore).forEach(function(r, i) { if (i % 2) r.element.articulationAnchor = 1 })
            curScore.endCmd(); return 1""")
        keep(g, path, "accents-before")
        select(g)
        shot(g, "accents-page")
        apply(g)
        keep(g, path, "accents-after")


def map():
    path = write("map", [voice(SIXTEENTHS)])
    with Gui(path, page=4) as g:
        # Swap the map without a layout, as MuseScore does for a missing sound.
        g.js("""var part = curScore.parts[0], map = part.instrumentAtTick(0).cloneDrumset(); map.setLine(38, 1)
            curScore.startCmd("Swap"); curScore.replaceDrumset(part, fraction(0, 1), map)
            entireScore.checked = true; mapScore = null; loadScore(); detailsButton.checked = true; return 1""")
        shot(g, "drum-map-warning")


def main():
    staves = [staff(1, [voice(SIXTEENTHS)] * 2), staff(2, [voice(note(0, "eighth") * 8)] * 2)]
    path = write("Drumline", None, 8, part([1], "Snare Drum") + part([2], "Bass Drum"), staves)
    with Gui(path, page=None) as g:
        g.place("Drumline", 100, 60, 1200, 700)
        g.js("dock(); return 1")
        g.click("click", *g.note_at(0))
        g.wait(lambda: g.js("return typing"), 3, "typing")
        for letter in "RLRRLRLL":
            g.key(letter)
        region(g, "quick-start", "Drumline")
        g.key(53)
        # A percussion passage, then the kit editor.
        g.js("tabs.currentIndex = 4; return 1")
        select(g, 0, 1920, (0, 2))
        region(g, "selection", "Drumline")
        g.js("quit()")
        g.raise_("Drumline")
        x, y, _, height = g.bounds("Drumline")
        g.click("click", x + 700, y + height - 200)
        g.click("click", *g.point)
        g.key("n")
        time.sleep(0.8)
        g.click("click", x + 78, y + height - 49)
        shot(g, "customize-kit", "Customize kit")


def region(g, name, title):
    """The window and everything over it. MuseScore must be in front."""
    x, y, width, height = g.bounds(title)
    if not hasattr(g, "point"):
        g.point = g.note_at(480)
    time.sleep(0.6)
    subprocess.run(["screencapture", "-x", "-R", f"{x},{y},{width},{height}", str(OUT / f"{name}.png")], check=True)


def install():
    window.json = types.SimpleNamespace(loads=json.loads, dumps=lambda value: "[]")  # Not enabled yet.
    path = write("install", [voice(SIXTEENTHS)])
    with Gui(path, plugin=False, bridge=False) as g:
        g.place("install", 100, 60, 1200, 700)
        g.menu("Plugins", "Manage plugins…")
        time.sleep(1)
        g.click("click", 100 + 1046 * 0.84, 60 + 340)
        region_install = g.bounds("install")
        time.sleep(1)
        subprocess.run(["screencapture", "-x", "-R", ",".join(f"{n}" for n in region_install), str(OUT / "enable-plugin.png")], check=True)


if __name__ == "__main__":
    for name in sys.argv[1:] or ["turbo", "natural", "style", "stems", "accents", "map", "main", "install"]:
        globals()[name]()
        print(name, "done", flush=True)
    finish()
