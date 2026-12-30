"""Run python3 tests/regress.py [case ...] to check past bugs in real MuseScore windows.

Each case is one measure and a script that runs inside the production dialog.
Unlike the CLI tests, these use MuseScore's own Undo and Redo.
"""

from concurrent.futures import ThreadPoolExecutor, wait
from pathlib import Path
import sys
import tempfile
import time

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

TURBO = """
function letters() {
    return chords().map(function(c) { return Turbo.stickingsAt({ segment: c.parent, track: 0 }).map(function(s) { return s.text }).join("+") || "." }).join(" ")
}
function type(text, key) { typeKey({ key: key || 0, text: text, modifiers: 0, isAutoRepeat: false, matches: function() { return false } }) }
function start(index) {
    tabs.currentIndex = 3
    curScore.startCmd("Click a note")
    curScore.selection.select(chords()[index].notes[0])
    curScore.endCmd()
    startTurbo()
}
// One undo step returns the exact stickings and lengths, and redo repeats them.
function undoes(before, name) {
    var after = shape()
    undo()
    check(shape() === before, name + " undo " + shape())
    redo()
    check(shape() === after, name + " redo " + shape())
}
function shape() { return letters() + chords().map(function(c) { return " " + c.actualDuration.ticks + (c.notes[0].tieBack ? "~" : "") }).join("") }
"""


def bar(length):
    return f'</voice></Measure><Measure len="{length}"><voice>'


def tied(side):
    sign = "" if side == "next" else "-"
    return chord().replace("</Note>", '<Spanner type="Tie">' + ("<Tie/>" if side == "next" else "")
                           + f"<{side}><location><fractions>{sign}1/8</fractions></location></{side}></Spanner></Note>")


def stale(gui):
    gui.js(HELPERS + "entireScore.checked = true; applyButton.clicked()" + CHECK_STALE % (0, "false"))
    gui.raise_("stalepreview")
    gui.js('cmd("action://notation/undo")')
    gui.raise_("EzSticking")
    time.sleep(0.6)
    gui.js(HELPERS + CHECK_STALE % (1, "true"))


CHECK_STALE = """
check(preview.changes.length === %d && applyButton.enabled === %s, "preview " + preview.changes.length)
"""


def sticking(text):
    return f"<Sticking><text>{text}</text></Sticking>"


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
    # The dialog's Undo only undoes its own last command, whatever the letters say.
    "undoempty": (sticking("r") + chord(kind="quarter") * 2 + REST, """
        curScore.startCmd("Stem")
        chords()[0].stemDirection = Direction.DOWN
        curScore.endCmd()
        entireScore.checked = true
        applyButton.clicked()
        modeChoices.itemAt(1).clicked()
        applyButton.clicked()
        check(showingResult && Scan.scan(curScore)[0].element.text === "r", "applied twice")
        for (var i = 0; i < 3; ++i) undo()
        undoButton.clicked()
        check(notice.indexOf("Use Undo in MuseScore") > 0 && directions() === "00", "redid a stem " + directions())
        for (i = 0; i < 3; ++i) redo()
        check(Scan.scan(curScore)[0].element.text === "r" && directions() === "20", "redo is complete")
        """),
    "undoother": (sticking("r") + chord(kind="quarter") * 2 + REST, """
        entireScore.checked = true
        applyButton.clicked()
        undo()
        curScore.startCmd("Same letter and a stem")
        Scan.scan(curScore)[0].element.text = "R"
        chords()[0].stemDirection = Direction.DOWN
        curScore.endCmd()
        undoButton.clicked()
        check(notice.indexOf("Use Undo in MuseScore") > 0 && directions() === "20", "undid a stem " + directions())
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
    # MuseScore does not note a new size in text on a hidden staff, which
    # breaks a later undo.
    "hiddensize": (
        sticking("r") + chord(kind="quarter") + sticking("<i>l</i>")
        + chord(kind="quarter") + REST, """
        // A size tag in the text wins over the property.
        function sizes() {
            return Scan.scan(curScore).map(function(r) {
                var tag = /size="([^"]*)"/.exec(r.element.text)
                return r.element.text.replace(/<[^>]*>/g, "") + (tag ? tag[1] : r.element.fontSize)
            }).join(" ")
        }
        entireScore.checked = true
        resizeBox.checked = true
        baseField.text = "9"
        applyButton.clicked()
        check(sizes() === "R9 L9", "first " + sizes())
        baseField.text = "11"
        applyButton.clicked()
        check(sizes() === "R11 L11", "second " + sizes())
        undo()
        check(sizes() === "R9 L9", "undo " + sizes())
        redo()
        check(sizes() === "R11 L11", "redo " + sizes())
        undoButton.clicked()
        check(notice === "Last Apply undone." && sizes() === "R9 L9", "dialog undo " + sizes())
        undoButton.clicked()
        check(notice === "Last Apply undone." && sizes() === "r10 l10", "second dialog undo " + sizes())
        """, "hidden"),
    # Turbo sticking on notes that already have two stickings each.
    "turbotwo": (
        (sticking("R") + sticking("L") + chord(kind="quarter")) * 2 + REST, """
        function letters() { return Scan.scan(curScore).map(function(r) { return r.tick + r.element.text }).join(" ") }
        tabs.currentIndex = 3
        curScore.startCmd("Click a note")
        curScore.selection.select(chords()[0].notes[0])
        curScore.endCmd()
        startTurbo()
        typeKey({ key: 0, text: "r", modifiers: 0, isAutoRepeat: false, matches: function() { return false } })
        check(!notice && letters() === "0r 480R 480L", "letter " + letters())
        typeKey({ key: 0, text: "l", modifiers: 0, isAutoRepeat: false, matches: function() { return false } })
        undo()
        check(letters() === "0r 480R 480L", "undo " + letters())
        atEnd = true
        typeKey({ key: Qt.Key_Backspace, text: "", modifiers: 0, isAutoRepeat: false, matches: function() { return false } })
        check(!notice && letters() === "0r", "backspace " + letters())
        """),
    # Undoing a deletion returns the sticking at the end of MuseScore's list.
    "undoorder": (
        sticking("r") + chord(kind="half") + REST + "</voice><voice>" + sticking("l") + chord(kind="half") + REST, """
        entireScore.checked = true
        applyButton.clicked()
        check(showingResult, "apply")
        curScore.startCmd("Delete a sticking")
        removeElement(Scan.scan(curScore)[0].element)
        curScore.endCmd()
        undo()
        undoButton.clicked()
        check(notice === "Last Apply undone.", "dialog undo")
        check(Scan.scan(curScore).map(function(r) { return r.track + r.element.text }).join() === "0r,1l", "letters")
        """),
    # With several voices on a pitched staff, an automatic beam goes by voice
    # and ignores its chords.
    "voicebeam": (
        (chord() + chord(MID) * 3 + REST) + "</voice><voice>" + (chord() + chord(MID) * 3 + REST), """
        curScore.startCmd("Set the chords, not the beam")
        chords().forEach(function(c) { c.stemDirection = Direction.DOWN })
        curScore.endCmd()
        check(chords()[0].up, "start")
        entireScore.checked = true
        tabs.currentIndex = 1
        down.checked = true
        check(preview.changes.length === 8, "counts " + preview.changes.length)
        applyButton.clicked()
        check(showingResult && !chords()[0].up, "down")
        """, "pitched"),
    # MuseScore refuses a direction for a beam between two staves.
    "crossbeam": (
        chord() + chord("<staffMove>1</staffMove>" + MID) + chord(MID) + chord(MID) + chord(kind="quarter") * 2, """
        entireScore.checked = true
        tabs.currentIndex = 1
        check(preview.changes.length === 2 && preview.skipped === 4, "preview")
        check(previewLabel.text.indexOf("4 × Beam crosses staves") > 0, previewLabel.text)
        applyButton.clicked()
        check(showingResult && notice.indexOf("2 changed") === 0 && directions() === "000011", directions())
        """, "grand"),
    # The preview follows edits made in the score while the dialog is open.
    "stalepreview": (sticking("r") + chord(kind="half") + sticking("L") + chord(kind="half"), stale),
    # Redoing the last letter protects it again.
    "turboredo": (
        sticking("r") + chord(kind="half") + chord(kind="half"), """
        function type(letter) { typeKey({ key: 0, text: letter, modifiers: 0, isAutoRepeat: false, matches: function() { return false } }) }
        function letters() { return Scan.scan(curScore).map(function(r) { return r.element.text }).join("") }
        tabs.currentIndex = 3
        curScore.startCmd("Click a note")
        curScore.selection.select(chords()[1].notes[0])
        curScore.endCmd()
        startTurbo()
        type("R")
        type("L")
        check(atEnd && letters() === "rR", "protected " + letters())
        undoTurbo("undo")
        check(!atEnd && letters() === "r", "undo " + letters())
        undoTurbo("redo")
        type("L")
        check(atEnd && letters() === "rR", "redo " + letters())
        // A redo with nothing left to redo changes nothing.
        undoTurbo("redo")
        type("L")
        check(atEnd && letters() === "rR", "empty redo " + letters())
        """),
    # A note, its sticking and everything it overwrites are one undo step.
    "entryundo": (
        sticking("R") + chord(kind="16th") + sticking("L") + chord(kind="16th") + chord(kind="eighth")
        + "<Rest><durationType>quarter</durationType></Rest>" + REST, """
        function type(letter) { typeKey({ key: 0, text: letter, modifiers: 0, isAutoRepeat: false, matches: function() { return false } }) }
        function shape() {
            var result = ""
            for (var s = curScore.firstSegment(); s; s = s.next) {
                var e = s.elementAt(0)
                if (!e || e.type !== Element.CHORD && e.type !== Element.REST) continue
                var sticking = Turbo.stickingAt({ segment: s, track: 0 })
                result += (e.type === Element.REST ? "-" : sticking ? sticking.text : ".") + e.actualDuration.ticks / 60 + " "
            }
            return result
        }
        var start = shape()
        curScore.startCmd("Click a note")
        curScore.selection.select(chords()[0].notes[0])
        curScore.endCmd()
        tabs.currentIndex = 3
        startTurbo()
        startButton.forceActiveFocus()
        lengths.itemAt(0).clicked()
        check(typing, "a length button starts typing")
        check(!notice && shape() === "R8 -8 -16 ", "quarter " + shape())
        type("3")
        type("2")
        check(shape() === "R8 R2 L1 -1 -4 -16 ", "more " + shape())
        undoTurbo("undo")
        check(shape() === "R8 R2 -2 -4 -16 " || shape() === "R8 R2 -6 -16 ", "undo one " + shape())
        // Typing goes on where the undone note was.
        type("2")
        type("2")
        check(!notice && shape() === "R8 R2 R1 L1 -4 -16 ", "goes on after undo " + notice + shape())
        for (var i = 0; i < 4; ++i) undoTurbo("undo")
        check(shape() === start, "undo all " + shape())
        undoTurbo("redo")
        check(shape() === "R8 -8 -16 " && !atEnd, "redo " + shape())
        """),
    # Breaking a tie turns its second note into a new one. Its own sticking stays.
    "entrytie": (
        sticking("L") + chord() + sticking("L") + tied("next") + sticking("RL") + tied("prev") + chord() + REST, TURBO + """
        start(0)
        var before = shape()
        type("5")
        check(!notice && letters() === "R RL .", "entered " + shape())
        undoes(before, "entry")
        """),
    # The last note stays protected when it is tied over a bar line.
    "entryend": (
        (sticking("L") + chord()) * 8 + bar("1/8") + sticking("L") + chord(), TURBO + """
        start(7)
        var before = shape()
        type("5")
        check(atEnd && letters() === "L L L L L L L R .", "entered " + shape())
        undoes(before, "entry")
        type("L")
        check(atEnd && letters() === "L L L L L L L R .", "protected " + letters())
        type("", Qt.Key_Backspace)
        check(!atEnd && letters() === "L L L L L L L . .", "backspace " + letters())
        """),
    # A quarter over three short bars takes the stickings of all of them away.
    "entryshortbars": (
        "<Rest><dots>1</dots><durationType>half</durationType></Rest>" + (sticking("r") + chord(kind="16th")) * 4
        + (bar("1/16") + sticking("r") + chord(kind="16th")) * 5, TURBO + """
        start(3)
        var before = shape()
        type("5")
        check(!notice && letters() === "r r r L . . . r r", "entered " + shape())
        undoes(before, "entry")
        """),
    # Also if the note under it was tied before.
    "entrytiedover": (
        "<Rest><dots>1</dots><durationType>half</durationType></Rest><Rest><durationType>eighth</durationType></Rest>"
        + chord(kind="16th") + tied("next").replace("eighth", "16th").replace("1/8", "1/16") + "</voice></Measure><Measure><voice>"
        + sticking("RL") + tied("prev").replace("1/8", "1/16") + chord() + "<Rest><durationType>quarter</durationType></Rest>" + REST, TURBO + """
        check(chords()[2].notes[0].tieBack, "tied at the start")
        start(0)
        var before = shape()
        type("5")
        check(!notice && letters().split(" ")[1] === "." && letters().indexOf("RL") < 0, "entered " + shape())
        undoes(before, "entry")
        """),
    # A drum that the map lacks must not turn into another one.
    "entryunmapped": (
        chord().replace("<pitch>38</pitch>", "<pitch>72</pitch>") + chord() * 3 + REST, TURBO + """
        start(0)
        check(!notice && !mapWarning, "starts " + mapWarning)
        var before = shape()
        type("5")
        check(notice.indexOf("does not have this sound") > 0, "refused")
        check(shape() === before && chords()[0].notes[0].pitch === 72, "unchanged " + shape())
        """),
    # The same counts can stand for other stems once the beams change.
    "beamswap": (
        chord() + chord(MID) + chord("<BeamMode>begin</BeamMode>") + chord(MID) + REST, """
        function beams(modes) {
            curScore.startCmd("Beams")
            chords().forEach(function(c, i) { c.beamMode = modes[i] })
            curScore.endCmd()
        }
        beams([Beam.NONE, Beam.NONE, Beam.BEGIN, Beam.MID])
        tabs.currentIndex = 1
        select(240, 720, 0, 1)
        check(preview.changes.length === 1 && preview.skipped === 1, "start " + previewLabel.text)
        beams([Beam.BEGIN, Beam.MID, Beam.NONE, Beam.NONE])
        applyButton.clicked()
        check(!hasApplied && notice.indexOf("Review") > 0 && preview.changes.length === 1 && directions() === "0000", "review again")
        applyButton.clicked()
        check(showingResult && directions() === "0010", "the previewed stem " + directions())
        """),
    # Turbo's own moves are not a new selection, but another note of the chord is.
    "turboseen": (
        GRACE + "<Chord><durationType>half</durationType><Note><pitch>38</pitch><tpc>16</tpc></Note>"
        "<Note><pitch>40</pitch><tpc>18</tpc></Note></Chord>" + chord(kind="half"), """
        function pick(note) {
            curScore.startCmd("Click a note")
            curScore.selection.select(note)
            curScore.endCmd()
        }
        function poll() { followSelection(); return typing }
        var notes = chords()[0].notes
        tabs.currentIndex = 3
        pick(notes[0])
        check(poll(), "starts")
        typeKey({ key: 0, text: "R", modifiers: 0, isAutoRepeat: false, matches: function() { return false } })
        startButton.forceActiveFocus()
        check(!poll(), "leaving right after a letter stays stopped")
        pick(notes[0])
        check(poll(), "starts again")
        stopTurbo("")
        check(!poll(), "stopped")
        pick(notes[1])
        check(poll(), "another note of the same chord starts")
        stopTurbo("")
        pick(chords()[0].graceNotes[0].notes[0])
        check(poll(), "its grace note starts")
        """, "pitched"),
    # One undo command, and every replaced sticking comes back.
    "naturalundo": (
        sticking("<b>l</b>") + chord() + sticking("R") + sticking("x") + sticking("l") + chord() + chord() + chord() + REST, """
        function letters() {
            return chords().map(function(c) {
                return Turbo.stickingsAt({ segment: c.parent, track: 0 }).map(function(s) { return s.text }).join("+")
            }).join(" ")
        }
        var start = letters()
        tabs.currentIndex = 4
        entireScore.checked = true
        applyButton.clicked()
        check(showingResult && letters() === "<b>l</b> R+x+l R R", "kept " + letters())
        replaceBox.checked = true
        applyButton.clicked()
        check(showingResult && letters() === "R R R R", "replaced " + letters())
        undo()
        check(letters() === "<b>l</b> R+x+l R R", "undo " + letters())
        redo()
        check(letters() === "R R R R", "redo " + letters())
        tabs.currentIndex = 0
        modeChoices.itemAt(1).clicked()
        applyButton.clicked()
        check(showingResult && letters() === "r r r r", "styled afterwards " + letters())
        for (var expected of ["R R R R", "<b>l</b> R+x+l R R", start]) {
            undoButton.clicked()
            check(notice === "Last Apply undone." && letters() === expected, "dialog undo " + letters() + notice)
        }
        check(tabs.currentIndex === 4, "undo shows the page it undid")
        """),
    # Changing one chord makes a linked automatic beam agree with its chords.
    "linkedagree": (
        chord() + chord(MID) + chord(MID) + chord(MID) + REST, """
        curScore.startCmd("Link a staff")
        curScore.appendLinkedStaff(curScore.staves[0], curScore.parts[0])
        curScore.endCmd()
        tabs.currentIndex = 1
        select(0, 1920, 0, 1)
        applyButton.clicked()
        check(showingResult && notice.indexOf("4 changed") === 0, "up")
        curScore.startCmd("Set one chord")
        chords()[1].stemDirection = Direction.DOWN
        curScore.endCmd()
        loadScore()
        check(preview.changes.length === 1, "one to change " + preview.changes.length)
        applyButton.clicked()
        check(showingResult && notice.indexOf("1 changed") === 0, "one changed")
        """),
}


def part(number, show, kind="drums"):
    drums = kind == "drums"
    staff = ('<StaffType group="percussion"><name>perc5Line</name></StaffType><defaultClef>PERC</defaultClef>' if drums
             else '<StaffType group="pitched"><name>stdNormal</name></StaffType>')
    kit = ('<useDrumset>1</useDrumset><Drum pitch="38"><head>normal</head><line>3</line><voice>0</voice>'
           '<name>Snare</name><stem>1</stem></Drum>' if drums else "")
    staves = "".join(f'<Staff id="{number + i}">{staff}</Staff>' for i in range(2 if kind == "grand" else 1))
    return (f'<Part>{staves}<trackName>{kind} {number}</trackName><show>{show}</show>'
            f'<Instrument id="{"drumset" if drums else "piano"}"><trackName>{kind}</trackName>{kit}</Instrument></Part>')


def write(home, name):
    body, _, kind = (*CASES[name], "drums")[:3]
    # A hidden case gets its notes on a hidden second part.
    bodies = [REST * 2, body] if kind == "hidden" else [body, REST * 2] if kind == "grand" else [body]
    parts = part(1, 1) + part(2, 0) if kind == "hidden" else part(1, 1, kind)
    # MuseScore reads a folder of .mscx files as one project, so never share one.
    path = home / name / (name + ".mscx")
    path.parent.mkdir()
    path.write_text(
        '<?xml version="1.0" encoding="UTF-8"?><museScore version="4.60"><Score><Division>480</Division>'
        + parts
        + "".join(f'<Staff id="{i + 1}"><Measure><voice><TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig>'
                  f"{notes}</voice></Measure></Staff>" for i, notes in enumerate(bodies))
        + "</Score></museScore>")
    return path


def run(name, home):
    with Gui(write(home, name)) as gui:
        script = CASES[name][1]
        script(gui) if callable(script) else gui.js(HELPERS + script)


def main(names):
    failed = 0
    with tempfile.TemporaryDirectory(prefix="ezsticking-regress-") as home, ThreadPoolExecutor(3) as pool:
        # Cases that switch windows need the screen to themselves, so they run last.
        alone = [name for name in names if callable(CASES[name][1])]
        jobs = [(name, pool.submit(run, name, Path(home))) for name in names if name not in alone]
        wait([job for _, job in jobs])
        for name, job in jobs + [(name, None) for name in alone]:
            job = job or pool.submit(run, name, Path(home))
            error = job.exception()
            failed += bool(error)
            print(name, f"FAILED {type(error).__name__} {str(error)[:900]}" if error else "OK")
    return failed


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:] or CASES))
