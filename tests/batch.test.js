const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const vm = require("node:vm")
const { apply, snapshot, verify } = vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "..", "Batch.js"), "utf8") +
    "\n({ apply, snapshot, verify })", { Direction: { AUTO: 0 }, Element: { CHORD: 7 }, NoteHeadGroup: { HEAD_NORMAL: 0, HEAD_CROSS: 1 } }
)

function score() {
    return {
        parts: [],
        commands: [],
        startCmd() { this.commands.push("start") },
        endCmd(rollback) { this.commands.push(rollback ? "rollback" : "commit") }
    }
}

test("no changes create no undo entry", () => {
    const host = score()
    assert.equal(apply(host, []), 0)
    assert.deepEqual(host.commands, [])
})

test("one undo command combines size-only and case-only changes", () => {
    const host = score()
    const left = { text: "l", get fontSize() { return 10 },
        set fontSize(value) { assert.fail("unexpected size write") } }
    // MuseScore notes the new size in the text by itself.
    const right = { get text() { return this.fontSize === 10 ? "R" : '<font size="15"/>R' },
        set text(value) { assert.fail("unexpected text write") }, fontSize: 10 }
    assert.equal(apply(host, [
        { element: left, text: "L", size: null },
        { element: right, text: "R", size: 15 }
    ]), 2)
    assert.equal(left.text, "L")
    assert.equal(right.fontSize, 15)
    assert.deepEqual(host.commands, ["start", "commit"])
})

test("note the size in text that MuseScore leaves alone, as on hidden staves", () => {
    for (const [text, expected] of [["r", '<font size="12.5"/>r'], ["<b><i> l</i></b>", '<b><i> <font size="12.5"/>l</i></b>'],
                                    ['<font face="Leland"/>R ', '<font face="Leland"/><font size="12.5"/>R ']]) {
        const element = { text, fontSize: 10 }
        assert.equal(apply(score(), [{ element, text, size: 12.5 }]), 1)
        assert.deepEqual(element, { text: expected, fontSize: 12.5 })
    }
})

test("resizing may reorder nested formatting, but not lose any", () => {
    for (const [written, ok] of [['<b><i><font size="12.5"/>R</i></b>', true], ['<b><font size="12.5"/>R</b>', false],
                                 ['<b></b><i></i><font size="12.5"/>R', false], ['<i><b></i></b><font size="12.5"/>R', false]]) {
        const element = { text: "<i><b>r</b></i>", get fontSize() { return 12.5 }, set fontSize(size) { this.text = written } }
        const run = () => apply(score(), [{ element, text: "<i><b>R</b></i>", size: 12.5 }])
        if (ok) assert.equal(run(), 1)
        else assert.throws(run, /could not update a sticking/)
    }
    // Only the last font face counts.
    for (const [face, ok] of [["Times", true], ["Arial", false]]) {
        const text = '<font face="Arial"/><font face="Times"/>R'
        const element = { text, get fontSize() { return 12.5 }, set fontSize(size) { this.text = `<font size="12.5"/><font face="${face}"/>R` } }
        const run = () => apply(score(), [{ element, text, size: 12.5 }])
        if (ok) assert.equal(run(), 1)
        else assert.throws(run, /could not update a sticking/)
    }
})

test("accept a matching inline tag automatically inserted by MuseScore", () => {
    const host = score()
    const element = {
        text: "l",
        set fontSize(size) { this.text = '<font size="' + size + '"/>' + this.text },
        get fontSize() { return 12.5 }
    }
    assert.equal(apply(host, [{ element, text: "L", size: 12.5 }]), 1)
    assert.deepEqual(host.commands, ["start", "commit"])
})

for (const [label, element] of [
    ["thrown setter", { set text(value) { throw new Error("write failed") } }],
    ["ignored text write", Object.freeze({ text: "r", fontSize: 10 })],
    ["ignored size write", Object.freeze({ text: "R", fontSize: 10 })],
    ["unreadable size", Object.freeze({ text: "R", fontSize: NaN })],
    ["mismatched tag", { get text() { return '<font size="9"/>R' }, set text(value) {} }]
]) {
    test(label + " requests rollback of the entire batch", () => {
        const host = score()
        assert.throws(() => apply(host, [
            { element: { text: "l" }, text: "L", size: null },
            { element, text: "R", size: 12 }
        ]), /write failed|could not update/)
        assert.deepEqual(host.commands, ["start", "rollback"])
    })
}

test("snapshot captures values independent of mutable score objects", () => {
    const rows = [{ element: { eid: "a", track: 1, text: "r", fontSize: 10 },
        accent: true, reason: "" }]
    const before = snapshot(rows)
    assert.equal(before, snapshot(structuredClone(rows)))
    rows[0].accent = false
    assert.notEqual(before, snapshot(rows))
    rows[0].accent = true
    rows[0].element.text = "R"
    assert.notEqual(before, snapshot(rows))
})

test("saving a score only assigns element ids, which is not an edit", () => {
    const row = eid => [{ element: { eid, track: 1, text: "r", fontSize: 10 }, tick: 0, accent: true, reason: "" }]
    assert.equal(snapshot(row("//////////P_//////////P")), snapshot(row("real_id")))
})

function percussionScore(note, grace = false) {
    const host = score()
    const drumset = {
        isValid: pitch => pitch === 37,
        noteHead: () => 1,
        line: () => 4
    }
    const chord = { type: 7, notes: [note], graceNotes: [] }
    const main = grace ? { type: 7, notes: [], graceNotes: [chord] } : chord
    host.parts = [{
        staves: [{ show: true }],
        instruments: [{ drumset: null }, { drumset }],
        startTrack: 4, endTrack: 8,
        instrumentAtTick(tick) {
            assert.equal(tick, 960)
            return { drumset }
        }
    }]
    host.firstSegment = () => ({ tick: 960, parent: { no: 2 }, elementAt: track => track === 6 ? main : null })
    return host
}

for (const [name, props] of [
    ["shot", { headGroup: 0 }],
    ["staff position", { line: 5 }],
    ["unmapped pitch", { pitch: 39 }],
    ["grace note", { line: 3 }]
]) {
    test(name + " conflict stops before the first write or undo command", () => {
        const note = Object.freeze({ pitch: 37, headGroup: 1, line: 4, ...props })
        const host = percussionScore(note, name === "grace note")
        const element = { text: "l" }
        assert.throws(() => apply(host, [{ element, text: "L", size: null }]), /drum map/)
        assert.equal(element.text, "l")
        assert.deepEqual(host.commands, [])
    })
}

test("conflicts are grouped by pitch with counts, measure and a fix", () => {
    const host = percussionScore(null)
    host.firstSegment().elementAt(6).notes = [5, 5, 5].map(line => ({ pitch: 37, headGroup: 1, line }))
        .concat({ pitch: 39, headGroup: 0, line: 4 })
    assert.throws(() => apply(host, [{ element: { text: "l" }, text: "L", size: null }]), error => {
        assert.match(error.message, /does not match 4 notes/)
        assert.deepEqual(Array.from(error.details), [
            "Staff 2, MIDI 37: staff line 5 would become 4 (3×, first in measure 3)",
            "Staff 2, MIDI 39: missing from the map (1×, first in measure 3)"
        ])
        assert.match(error.message, /Customize kit → Load…/)
        return true
    })
    assert.deepEqual(host.commands, [])
})

test("details list every conflict beyond the first four", () => {
    const host = percussionScore(null)
    host.firstSegment().elementAt(6).notes = [40, 41, 42, 43, 44, 45].map(pitch => ({ pitch, headGroup: 0, line: 4 }))
    assert.throws(() => apply(host, [{ element: { text: "l" }, text: "L", size: null }]), error => {
        assert.equal(error.details.length, 6)
        assert.match(error.details[5], /MIDI 45/)
        return true
    })
})

test("hidden parts are never laid out, so they cannot block an edit", () => {
    const host = percussionScore(Object.freeze({ pitch: 37, headGroup: 0, line: -10000 }))
    host.parts[0].staves = [{ show: false }]
    apply(host, [{ element: { text: "l" }, text: "L", size: null }])
    assert.deepEqual(host.commands, ["start", "commit"])
})

test("fixed percussion notes can intentionally differ from the map", () => {
    const host = percussionScore(Object.freeze({ pitch: 37, fixed: true, headGroup: 0, line: 0 }))
    const element = { text: "l" }
    apply(host, [{ element, text: "L", size: null }])
    assert.equal(element.text, "L")
    assert.deepEqual(host.commands, ["start", "commit"])
})

for (const [name, staves] of [
    ["one shown staff", [{ show: false }, { show: true }]],
    ["unreadable visibility", [{ show: false }, {}]],
    ["no staves", []],
    ["unavailable staves", undefined]
]) {
    test(name + " keeps a part protected", () => {
        const host = percussionScore({ pitch: 37, headGroup: 0, line: 4 })
        host.parts[0].staves = staves
        assert.throws(() => apply(host, [{ element: { text: "l" }, text: "L", size: null }]), /drum map/)
        assert.deepEqual(host.commands, [])
    })
}

for (const [name, sabotage, message] of [
    ["parts", host => { delete host.parts }, /expose parts/],
    ["instruments", host => { delete host.parts[0].instruments }, /expose instruments/],
    ["drumset", host => { host.parts[0].instruments = [{}] }, /expose drum maps/],
    ["tracks", host => { delete host.parts[0].endTrack }, /expose part tracks/],
    ["current map", host => { host.parts[0].instrumentAtTick = () => ({}) }, /expose drum maps/],
    ["map lookup", host => { host.parts[0].instrumentAtTick = () => ({ drumset: {} }) }, /expose drum map entries/],
    ["element type", host => { delete host.firstSegment().elementAt(6).type }, /expose element types/],
    ["grace notes", host => { delete host.firstSegment().elementAt(6).graceNotes }, /expose grace notes/],
    ["pitch", host => { delete host.firstSegment().elementAt(6).notes[0].pitch }, /expose note pitches/],
    ["notehead", host => { delete host.firstSegment().elementAt(6).notes[0].headGroup }, /expose note pitches/]
]) {
    test("unavailable " + name + " stops before editing", () => {
        const host = percussionScore({ pitch: 37, headGroup: 1, line: 4 })
        sabotage(host)
        const element = { text: "l" }
        assert.throws(() => apply(host, [{ element, text: "L", size: null }]), message)
        assert.equal(element.text, "l")
        assert.deepEqual(host.commands, [])
    })
}

test("unmapped heads on line zero only conflict when custom", () => {
    const change = () => [{ element: { text: "l" }, text: "L", size: null }]
    for (const fixed of [true, false, undefined]) {
        const note = { pitch: 39, fixed, headGroup: 0, line: 0 }
        assert.equal(apply(percussionScore(note), change()), 1)
        const host = percussionScore({ ...note, headGroup: 74 })
        assert.throws(() => apply(host, change()), error => /MIDI 39: missing from the map/.test(error.details[0]))
        assert.deepEqual(host.commands, [])
    }
})

test("fixed notes on unmapped pitches only conflict with custom heads", () => {
    const change = () => [{ element: { text: "l" }, text: "L", size: null }]
    const note = { pitch: 39, fixed: true, headGroup: 0, line: -10000 }
    assert.equal(apply(percussionScore(note), change()), 1)
    assert.throws(() => apply(percussionScore({ ...note, headGroup: 74 }), change()), /drum map/)
})

test("shared beam and both stems change in one undo command", () => {
    const host = score()
    let writes = 0, direction = 1
    const beam = {
        get stemDirection() { return direction },
        set stemDirection(value) { ++writes; direction = value },
        is(other) { return other === beam }
    }
    const chords = [0, 1].map(stemDirection => ({ type: 7, stemDirection, beam }))
    beam.elements = [chords[0], { type: 25 }, chords[1]]
    assert.equal(apply(host, chords.map(element => ({ element, direction: 2 }))), 2)
    assert.equal(writes, 1)
    assert.equal(beam.stemDirection, 2)
    assert.deepEqual(chords.map(c => c.stemDirection), [2, 2])
    assert.deepEqual(host.commands, ["start", "commit"])
})

test("every chord is recorded before the first and after the last beam", () => {
    // Undoing or redoing a beam overwrites chords that layout has since moved to it.
    const log = []
    const logged = (name, object) => {
        let direction = 0
        return Object.defineProperty(object, "stemDirection", {
            get: () => direction, set(value) { log.push(name); direction = value } })
    }
    const chords = ["a", "b"].map(name => {
        const beam = logged("beam", { is: other => other === beam })
        const chord = logged(name, { type: 7, track: 0, beam })
        beam.elements = [chord]
        return chord
    })
    apply(score(), chords.map(element => ({ element, direction: 2 })))
    assert.match(log.join(" "), /^a b beam beam( a)+( b)+$/)
})

test("a rejected stem direction rolls back the batch", () => {
    const host = score()
    const element = { get stemDirection() { return 0 }, set stemDirection(value) {} }
    assert.throws(() => apply(host, [{ element, direction: 1 }]), /update a stem/)
    assert.deepEqual(host.commands, ["start", "rollback"])
})

// Each case holds an edited row and a row the edit must leave alone.
const sticking = (eid, text, fontSize) => ({ element: { eid, track: 0, text, fontSize }, tick: 0, accent: true, reason: "" })
const stem = (eid, direction, beamDirection) => ({ element: { eid, track: 0 }, tick: 0, direction, beamDirection })
const mark = (eid, anchor, glyph) => ({ element: { eid, track: 0 }, tick: 0, anchor, glyph, reason: "" })
for (const [name, rows, change, good, bad] of [
    ["sticking case", () => [sticking("a", "l", 10), sticking("b", "R", 10)], { text: "L", size: null },
        [sticking("a", "L", 10)], [sticking("a", "l", 10), sticking("a", "L", 12)]],
    ["sticking size", () => [sticking("a", "l", 10), sticking("b", "R", 10)], { text: "L", size: 12.5 },
        [sticking("a", "L", 12.5), sticking("a", '<font size="12.5"/>L', 12.5)],
        [sticking("a", "L", 10), sticking("a", '<font size="9"/>L', 12.5), sticking("a", "L", undefined)]],
    ["stem", () => [stem("a", 1, 1), stem("b", 2, null)], { direction: 2 },
        [stem("a", 2, 2), stem("a", 2, null)], [stem("a", 1, 2), stem("a", 2, 1)]],
    ["articulation", () => [mark("a", 0, 1), mark("b", 1, 0)], { anchor: 1 },
        [mark("a", 1, 0)], [mark("a", 0, 0), mark("a", 1, 1)]]
]) {
    test("verify compares every " + name + " row with the intended edit", () => {
        const before = rows()
        const old = snapshot(before)
        const changes = [{ element: before[0].element, ...change }]
        const check = after => verify(old, before, changes, after)
        for (const row of good) assert.equal(check([row, rows()[1]]), true)
        for (const row of bad) assert.equal(check([row, rows()[1]]), false)
        // An untouched row that changed, a missing row and an extra row.
        assert.equal(check([good[0], { ...rows()[1], tick: 9 }]), false)
        assert.equal(check([good[0]]), false)
        assert.equal(check([good[0], rows()[1], rows()[1]]), false)
    })
}

test("verify accepts copies of an edit on linked staves only", () => {
    const at = (track, text, tick = 0) => ({ element: { track, text, fontSize: 10 }, tick, accent: true, reason: "" })
    const rows = [at(0, "r"), at(4, "r"), at(8, "r")]
    const changes = [{ element: rows[0].element, text: "R", size: null }]
    const old = snapshot(rows)
    const check = (texts, links) => verify(old, rows, changes, texts.map((text, i) => at(i * 4, text)), links)
    assert.equal(check(["R", "R", "r"], [0, 0, 2]), true)
    assert.equal(check(["R", "r", "r"], [0, 0, 2]), true)
    assert.equal(check(["R", "R", "r"]), false)
    assert.equal(check(["R", "r", "R"], [0, 0, 2]), false) // not linked
    assert.equal(check(["R", "X", "r"], [0, 0, 2]), false) // not the same edit
    assert.equal(check(["r", "R", "r"], [0, 0, 2]), false) // the edit itself is missing
    const elsewhere = [at(0, "r"), at(4, "r", 480), at(5, "r")]
    const moved = [at(0, "R"), at(4, "R", 480), at(5, "r")]
    const edit = [{ element: elsewhere[0].element, text: "R", size: null }]
    assert.equal(verify(snapshot(elsewhere), elsewhere, edit, moved, [0, 0]), false) // another tick
    const voice = [at(0, "R"), at(4, "r", 480), at(5, "R")]
    assert.equal(verify(snapshot(elsewhere), elsewhere, edit, voice, [0, 0]), false) // another voice
})

test("verify refuses a change to another sticking on the same note", () => {
    const before = [sticking("a", "r", 10), sticking("b", "RL", 10)]
    const after = [sticking("a", "R", 10), sticking("b", "R", 10)]
    const changes = [{ element: before[0].element, text: "R", size: null }]
    assert.equal(verify(snapshot(before), before, changes, after, [0]), false)
})

test("verify only accepts a plain natural sticking", () => {
    const row = text => ({ element: {}, track: 0, tick: 0, hand: "R", texts: [text], percussion: true, uneven: false })
    const before = [row('<font size="14"/>l')]
    const check = text => verify(snapshot(before), before, [{ element: before[0].element, hand: "R" }], [row(text)], [0])
    assert.equal(check('<font size="14"/>R'), true)
    assert.equal(check("<b>R</b>"), false)
})

test("a neighbour that MuseScore beams differently is no mismatch, a turned stem is", () => {
    const before = [stem("a", 1, null), stem("b", 0, 0)]
    const changes = [{ element: before[0].element, direction: 2 }]
    const after = (direction, beamDirection) => [stem("a", 2, null), stem("b", direction, beamDirection)]
    const check = rows => verify(snapshot(before), before, changes, rows)
    assert.equal(snapshot(after(0, null)), snapshot(after(0, 0)))
    assert.equal(check(after(0, null)), true)
    assert.equal(check(after(0, 0)), true)
    assert.equal(check(after(0, 2)), false)
    assert.equal(check(after(2, null)), false)
})
