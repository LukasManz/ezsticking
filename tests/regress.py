"""Run python3 tests/regress.py [case ...] to check past bugs in real MuseScore windows.

Each case is one measure and a script that runs inside the production dialog.
Unlike the CLI tests, these use MuseScore's own Undo and Redo.
"""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import sys
import tempfile

from window import Gui


def chord(before="", after="", kind="eighth"):
    return (f"<Chord>{before}<durationType>{kind}</durationType>{after}"
            "<Note><pitch>38</pitch><tpc>16</tpc></Note></Chord>")


def stem(direction):
    return f"<StemDirection>{direction}</StemDirection>"


MID = "<BeamMode>mid</BeamMode>"
REST = "<Rest><durationType>half</durationType></Rest>"
GRACE = "<Chord><grace16/><durationType>16th</durationType><Note><pitch>38</pitch><tpc>16</tpc></Note></Chord>"

HELPERS = """
function check(ok, name) { if (!ok) throw new Error("check failed: " + name + " | " + issue + notice) }
function undo() { cmd("action://notation/undo") }
function redo() { cmd("action://notation/redo") }
function select(from, to, first, last) {
    curScore.startCmd("Select range")
    curScore.selection.selectRange(from, to, first, last)
    curScore.endCmd()
    loadScore()
}
function chords() {
    var result = []
    for (var s = curScore.firstSegment(); s; s = s.next) {
        var chord = s.elementAt(0)
        if (chord && chord.type === Element.CHORD) result.push(chord)
    }
    return result
}
function directions() { return chords().map(function(c) { return c.stemDirection }).join("") }
"""

CASES = {
    # MuseScore's undo of a beam edit wipes the directions of its chords.
    "stemundo": (
        chord(after=stem("up")) + chord(MID) + chord(MID, stem("down"))
        + chord("<noStem>1</noStem>" + MID, stem("up")) + REST, """
        entireScore.checked = true
        tabs.currentIndex = 1
        check(directions() === "1021", "start " + directions())
        applyButton.clicked()
        check(showingResult && directions() === "1111", "up " + directions())
        undoButton.clicked()
        check(notice === "Last Apply undone." && directions() === "1021", "dialog undo " + directions())
        down.checked = true
        applyButton.clicked()
        undo()
        check(directions() === "1021", "undo " + directions())
        redo()
        check(directions() === "2222", "redo " + directions())
        undo()
        check(directions() === "1021", "second undo " + directions())
        """),
    # Joining a beam with nothing before it. MuseScore rebuilds that beam in
    # every layout, without its direction. The chords keep theirs.
    "openbeam": (
        chord(MID) + chord(MID) + chord(MID) + chord(MID) + REST, """
        entireScore.checked = true
        tabs.currentIndex = 1
        applyButton.clicked()
        check(showingResult && notice.indexOf("4 changed") === 0 && directions() === "1111", "up " + directions())
        check(!preview.changes.length, "settled")
        autoStems.checked = true
        applyButton.clicked()
        check(showingResult && directions() === "0000", "automatic " + directions())
        """),
    # Beamed grace notes only follow their beam, never their chords.
    "gracebeam": (
        GRACE + GRACE + chord(kind="half") + REST, """
        var graces = Array.from(chords()[0].graceNotes)
        curScore.startCmd("Set the chords, not the beam")
        graces.forEach(function(c) { c.stemDirection = Direction.DOWN })
        curScore.endCmd()
        check(graces[0].beam && graces[0].up, "start")
        entireScore.checked = true
        tabs.currentIndex = 1
        down.checked = true
        check(preview.changes.length === 3, "counts " + preview.changes.length)
        applyButton.clicked()
        check(showingResult && !graces[0].up && !graces[1].up, "down")
        """),
    # MuseScore copies chord directions to a linked staff, but not the beam's.
    "linkedbeam": (
        chord() + chord(MID) + chord(MID) + chord(MID) + REST, """
        curScore.startCmd("Link a staff")
        curScore.appendLinkedStaff(curScore.staves[0], curScore.parts[0])
        curScore.endCmd()
        entireScore.checked = true
        tabs.currentIndex = 1
        applyButton.clicked()
        check(showingResult && notice.indexOf("8 changed") === 0, "both staves up")
        selectionOnly.checked = true
        select(0, 1920, 0, 1)
        for (var button of [down, autoStems]) {
            button.checked = true
            applyButton.clicked()
            check(showingResult && notice.indexOf("4 changed") === 0, "one staff " + direction)
            check(directions() === String(direction).repeat(4), directions())
        }
        """),
}


def write(home, name):
    # MuseScore reads a folder of .mscx files as one project, so never share one.
    path = home / name / (name + ".mscx")
    path.parent.mkdir()
    path.write_text(
        '<?xml version="1.0" encoding="UTF-8"?><museScore version="4.60"><Score><Division>480</Division>'
        '<Part><Staff id="1"><StaffType group="percussion"><name>perc5Line</name></StaffType>'
        '<defaultClef>PERC</defaultClef></Staff><trackName>Drums</trackName><Instrument id="drumset">'
        '<trackName>Drums</trackName><useDrumset>1</useDrumset><Drum pitch="38"><head>normal</head><line>3</line>'
        '<voice>0</voice><name>Snare</name><stem>1</stem></Drum></Instrument></Part><Staff id="1"><Measure><voice>'
        "<TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig>" + CASES[name][0]
        + "</voice></Measure></Staff></Score></museScore>")
    return path


def run(name, home):
    with Gui(write(home, name)) as gui:
        gui.js(HELPERS + CASES[name][1])


def main(names):
    failed = 0
    with tempfile.TemporaryDirectory(prefix="ezsticking-regress-") as home, ThreadPoolExecutor(3) as pool:
        for name, job in [(name, pool.submit(run, name, Path(home))) for name in names]:
            error = job.exception()
            failed += bool(error)
            print(name, f"FAILED {type(error).__name__} {str(error)[:900]}" if error else "OK")
    return failed


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:] or CASES))
