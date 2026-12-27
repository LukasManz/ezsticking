const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const vm = require("node:vm")
const { apply, snapshot } = vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "..", "Batch.js"), "utf8") +
    "\n({ apply, snapshot })", { Element: { CHORD: 7 } }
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
    const right = { get text() { return "R" },
        set text(value) { assert.fail("unexpected text write") }, fontSize: 10 }
    assert.equal(apply(host, [
        { element: left, text: "L", size: null },
        { element: right, text: "R", size: 15 }
    ]), 2)
    assert.equal(left.text, "L")
    assert.equal(right.fontSize, 15)
    assert.deepEqual(host.commands, ["start", "commit"])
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
        instruments: [{ drumset: null }, { drumset }],
        startTrack: 4, endTrack: 8,
        instrumentAtTick(tick) {
            assert.equal(tick, 960)
            return { drumset }
        }
    }]
    host.firstSegment = () => ({ tick: 960, elementAt: track => track === 6 ? main : null })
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

test("fixed percussion notes can intentionally differ from the map", () => {
    const host = percussionScore(Object.freeze({ pitch: 37, fixed: true, headGroup: 0, line: 0 }))
    const element = { text: "l" }
    apply(host, [{ element, text: "L", size: null }])
    assert.equal(element.text, "L")
    assert.deepEqual(host.commands, ["start", "commit"])
})

test("shared beam and both stems change in one undo command", () => {
    const host = score()
    let writes = 0, direction = 1
    const beam = {
        get stemDirection() { return direction },
        set stemDirection(value) { ++writes; direction = value }
    }
    const chords = [0, 1].map(stemDirection => ({ stemDirection, beam }))
    assert.equal(apply(host, chords.map(element => ({ element, direction: 2 }))), 2)
    assert.equal(writes, 1)
    assert.equal(beam.stemDirection, 2)
    assert.deepEqual(chords.map(c => c.stemDirection), [2, 2])
    assert.deepEqual(host.commands, ["start", "commit"])
})

test("a rejected stem direction rolls back the batch", () => {
    const host = score()
    const element = { get stemDirection() { return 0 }, set stemDirection(value) {} }
    assert.throws(() => apply(host, [{ element, direction: 1 }]), /update a stem/)
    assert.deepEqual(host.commands, ["start", "rollback"])
})
