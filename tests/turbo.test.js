// Run with node --test tests/turbo.test.js. Load exactly the JS used by QML.
const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const vm = require("node:vm")
const { position, step, stickingAt, edit, move, isLast } = vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "..", "Turbo.js"), "utf8") +
    "\n({ position, step, stickingAt, edit, move, isLast })",
    { Element: { NOTE: 5, CHORD: 7, STICKING: 8 } }
)
const NOTE = 5
const CHORD = 7
const STICKING = 8
function chord(segment, track) {
    const c = { type: CHORD, track, parent: segment, notes: [{ type: NOTE, parent: null }] }
    c.notes[0].parent = c
    return c
}
function graceChord(main, track) {
    const c = { type: CHORD, track, parent: main, notes: [{ type: NOTE, parent: null }] }
    c.notes[0].parent = c
    return c
}
function segment(tick) {
    return { tick, annotations: [], elementAt: () => null }
}
function link(segments) {
    segments.forEach((segment, i) => {
        segment.next = segments[i + 1] || null
        segment.prev = segments[i - 1] || null
    })
    return segments
}
function selection({ isRange = false, elements = [], selectResult = true } = {}) {
    const sel = { isRange, elements, selected: null, calls: 0, selectResult }
    sel.select = note => { sel.selected = note; ++sel.calls; return sel.selectResult }
    return sel
}
function makeScore({ sel = selection(), insertInto } = {}) {
    const score = {
        selection: sel, commands: [], cursors: [],
        startCmd(name) { score.commands.push({ name }) },
        endCmd(rollback) { score.commands.push({ rollback }) },
        add(element) {},
        insertInto,
        newCursor() {
            const cursor = { track: null, tick: null, added: [], segment: { is: () => true } }
            cursor.rewindToTick = tick => { cursor.tick = tick }
            cursor.add = element => {
                cursor.added.push(element)
                element.track = cursor.track
                if (score.insertInto) score.insertInto(element)
            }
            score.cursors.push(cursor)
            return cursor
        }
    }
    return score
}
function makeApi({ removeFrom } = {}) {
    return {
        added: [], removed: [],
        newElement(type) { const element = { type, text: null }; this.added.push(element); return element },
        removeElement(element) { this.removed.push(element); if (removeFrom) removeFrom(element) }
    }
}
function at(seg, track = 0) { return { segment: seg, track } }
function readySeg(tick = 480) {
    const seg = segment(tick)
    const c = chord(seg, 0)
    seg.elementAt = track => track === 0 ? c : null
    return { seg, c }
}
test("position returns the segment and track of a single selected note", () => {
    const seg = segment(0)
    const c = chord(seg, 0)
    const result = position({ selection: selection({ elements: [c.notes[0]] }) })
    assert.equal(result.segment, seg)
    assert.equal(result.track, 0)
})
test("a grace note resolves to its main chord", () => {
    const seg = segment(0)
    const main = chord(seg, 0)
    const grace = graceChord(main, 0)
    const result = position({ selection: selection({ elements: [grace.notes[0]] }) })
    assert.equal(result.segment, seg)
    assert.equal(result.track, 0)
})
test("a range selection has no position", () => {
    const c = chord(segment(0), 0)
    assert.equal(position({ selection: selection({ isRange: true, elements: [c.notes[0]] }) }), null)
})
test("an empty selection has no position", () => {
    assert.equal(position({ selection: selection({ elements: [] }) }), null)
})
test("a multiple selection has no position", () => {
    const c = chord(segment(0), 0)
    assert.equal(position({ selection: selection({ elements: [c.notes[0], c.notes[0]] }) }), null)
})
test("a non-note selection has no position", () => {
    const seg = segment(0)
    assert.equal(position({ selection: selection({ elements: [chord(seg, 0)] }) }), null)
})
test("step skips rests and segments without an element in the track", () => {
    const s0 = segment(0)
    const s1 = segment(480)
    const s2 = segment(960)
    const a = chord(s0, 0)
    const b = chord(s2, 0)
    s0.elementAt = track => track === 0 ? a : null
    s1.elementAt = () => null
    s2.elementAt = track => track === 0 ? b : null
    link([s0, s1, s2])
    const forward = step(at(s0, 0), true)
    assert.equal(forward.segment, s2)
    assert.equal(forward.track, 0)
    const back = step(at(s2, 0), false)
    assert.equal(back.segment, s0)
    assert.equal(back.track, 0)
})
test("step stays in its own track when another voice has notes in between", () => {
    const s0 = segment(0)
    const s1 = segment(480)
    const s2 = segment(960)
    const a = chord(s0, 0)
    const x = chord(s1, 4)
    const b = chord(s2, 0)
    s0.elementAt = track => track === 0 ? a : null
    s1.elementAt = track => track === 4 ? x : null
    s2.elementAt = track => track === 0 ? b : null
    link([s0, s1, s2])
    const result = step(at(s0, 0), true)
    assert.equal(result.segment, s2)
    assert.equal(result.track, 0)
})
test("step walks across many segments and returns null past either end", () => {
    const list = link(Array.from({ length: 6 }, (_, i) => {
        const s = segment(i * 480)
        const c = chord(s, 0)
        s.elementAt = track => track === 0 ? c : null
        return s
    }))
    let place = at(list[0], 0)
    for (let i = 1; i < 6; ++i) {
        place = step(place, true)
        assert.equal(place.segment, list[i])
        assert.equal(place.track, 0)
    }
    assert.equal(step(place, true), null)
    place = at(list[5], 0)
    for (let i = 4; i >= 0; --i) {
        place = step(place, false)
        assert.equal(place.segment, list[i])
        assert.equal(place.track, 0)
    }
    assert.equal(step(place, false), null)
})
test("only tied notes after a note leave it the last one", () => {
    const list = link([0, 480, 960].map(tick => {
        const s = segment(tick)
        const c = chord(s, 0)
        s.elementAt = track => track === 0 ? c : null
        return s
    }))
    assert.equal(isLast(at(list[1])), false)
    list[2].elementAt(0).notes[0].tieBack = {}
    assert.equal(isLast(at(list[1])), true)
    assert.equal(isLast(at(list[0])), false)
})
test("stickingAt returns the sticking on the segment's track", () => {
    const seg = segment(0)
    const r = { type: STICKING, track: 0, text: "R" }
    const l = { type: STICKING, track: 4, text: "L" }
    seg.annotations = [r, l]
    assert.equal(stickingAt(at(seg, 0)), r)
    assert.equal(stickingAt(at(seg, 4)), l)
})
test("stickingAt ignores other tracks", () => {
    const seg = segment(0)
    seg.annotations = [{ type: STICKING, track: 4, text: "L" }]
    assert.equal(stickingAt(at(seg, 0)), null)
})
test("stickingAt ignores other annotation types", () => {
    const seg = segment(0)
    seg.annotations = [{ type: 99, track: 0, text: "x" }]
    assert.equal(stickingAt(at(seg, 0)), null)
})
test("edit adds a sticking on the right track and tick and selects the target note", () => {
    const { seg, c } = readySeg()
    const sel = selection()
    const score = makeScore({ sel })
    score.insertInto = element => seg.annotations.push(element)
    const api = makeApi()
    const note = edit(score, api, at(seg, 0), "R", at(seg, 0))
    assert.equal(note, c.notes[0])
    assert.equal(sel.selected, c.notes[0])
    assert.equal(sel.calls, 1)
    assert.equal(seg.annotations.length, 1)
    assert.equal(seg.annotations[0].text, "R")
    assert.equal(seg.annotations[0].track, 0)
    assert.equal(api.added.length, 1)
    assert.equal(api.added[0].type, STICKING)
    assert.equal(score.cursors[0].track, 0)
    assert.equal(score.cursors[0].tick, 480)
    assert.deepEqual(score.commands, [{ name: "Turbo sticking" }, { rollback: false }])
})
test("edit replaces the text of an existing sticking without adding a second", () => {
    const { seg } = readySeg()
    const existing = { type: STICKING, track: 0, text: "r" }
    seg.annotations = [existing]
    const sel = selection()
    const score = makeScore({ sel })
    const api = makeApi()
    edit(score, api, at(seg, 0), "R", at(seg, 0))
    assert.equal(existing.text, "R")
    assert.equal(seg.annotations.length, 1)
    assert.equal(api.added.length, 0)
    assert.equal(score.cursors.length, 0)
    assert.deepEqual(score.commands, [{ name: "Turbo sticking" }, { rollback: false }])
})
test("edit writes nothing when the text is unchanged", () => {
    const { seg } = readySeg()
    let writes = 0
    const existing = { type: STICKING, track: 0, get text() { return "R" }, set text(value) { ++writes } }
    seg.annotations = [existing]
    const sel = selection()
    const score = makeScore({ sel })
    const api = makeApi()
    edit(score, api, at(seg, 0), "R", at(seg, 0))
    assert.equal(writes, 0)
    assert.equal(seg.annotations.length, 1)
    assert.equal(api.added.length, 0)
    assert.deepEqual(score.commands, [{ name: "Turbo sticking" }, { rollback: false }])
})
test("edit deletes an existing sticking when the text is empty", () => {
    const { seg } = readySeg()
    const existing = { type: STICKING, track: 0, text: "R" }
    seg.annotations = [existing]
    const sel = selection()
    const score = makeScore({ sel })
    const api = makeApi({ removeFrom: element => {
        const index = seg.annotations.indexOf(element)
        if (index >= 0) seg.annotations.splice(index, 1)
    } })
    edit(score, api, at(seg, 0), "", at(seg, 0))
    assert.equal(seg.annotations.length, 0)
    assert.equal(api.removed.length, 1)
    assert.equal(api.removed[0], existing)
    assert.deepEqual(score.commands, [{ name: "Turbo sticking" }, { rollback: false }])
})
test("edit deletes nothing when there is no sticking", () => {
    const { seg } = readySeg()
    const sel = selection()
    const score = makeScore({ sel })
    const api = makeApi()
    edit(score, api, at(seg, 0), "", at(seg, 0))
    assert.equal(seg.annotations.length, 0)
    assert.equal(api.removed.length, 0)
    assert.equal(api.added.length, 0)
    assert.deepEqual(score.commands, [{ name: "Turbo sticking" }, { rollback: false }])
})
test("a rejected write throws and rolls back", () => {
    const { seg } = readySeg()
    const existing = { type: STICKING, track: 0, get text() { return "r" }, set text(value) {} }
    seg.annotations = [existing]
    const sel = selection()
    const score = makeScore({ sel })
    const api = makeApi()
    assert.throws(() => edit(score, api, at(seg, 0), "R", at(seg, 0)), /could not update/)
    assert.equal(existing.text, "r")
    assert.deepEqual(score.commands, [{ name: "Turbo sticking" }, { rollback: true }])
})
test("an add that does nothing throws and rolls back", () => {
    const { seg } = readySeg()
    const sel = selection()
    const score = makeScore({ sel })
    const api = makeApi()
    assert.throws(() => edit(score, api, at(seg, 0), "R", at(seg, 0)), /could not update/)
    assert.equal(api.added.length, 1)
    assert.equal(seg.annotations.length, 0)
    assert.deepEqual(score.commands, [{ name: "Turbo sticking" }, { rollback: true }])
})
test("a select that returns false throws and rolls back", () => {
    const { seg } = readySeg()
    const sel = selection({ selectResult: false })
    const score = makeScore({ sel })
    score.insertInto = element => seg.annotations.push(element)
    const api = makeApi()
    assert.throws(() => edit(score, api, at(seg, 0), "R", at(seg, 0)), /could not select the note/)
    assert.deepEqual(score.commands, [{ name: "Turbo sticking" }, { rollback: true }])
})
test("move selects and returns the target's note with one undo command and no edits", () => {
    const { seg, c } = readySeg()
    const sel = selection()
    const score = makeScore({ sel })
    const annotations = seg.annotations
    const note = move(score, at(seg, 0))
    assert.equal(note, c.notes[0])
    assert.equal(sel.selected, c.notes[0])
    assert.equal(sel.calls, 1)
    assert.equal(seg.annotations, annotations)
    assert.equal(seg.annotations.length, 0)
    assert.deepEqual(score.commands, [{ name: "Turbo sticking" }, { rollback: undefined }])
})
test("a new letter keeps the size in the text, or a later undo would lose it", () => {
    const { seg } = readySeg()
    const existing = { type: STICKING, track: 0, text: '<b><font size="12"/>r</b>' }
    seg.annotations = [existing]
    edit(makeScore(), makeApi(), at(seg, 0), "L", at(seg, 0))
    assert.equal(existing.text, '<font size="12"/>L')
    existing.text = '<font size="13"/><font size="17"/>L<font size="9"/>'
    edit(makeScore(), makeApi(), at(seg, 0), "R", at(seg, 0))
    assert.equal(existing.text, '<font size="17"/>R')
})
test("extra stickings are removed from the end, so undo restores their order", () => {
    const { seg } = readySeg()
    const all = seg.annotations = ["a", "b", "c"].map(text => ({ type: STICKING, track: 0, text }))
    const api = makeApi({ removeFrom: element => { seg.annotations = seg.annotations.filter(a => a !== element) } })
    edit(makeScore(), api, at(seg, 0), "R", at(seg, 0))
    assert.deepEqual(api.removed.map(element => all.indexOf(element)), [2, 1])
})
