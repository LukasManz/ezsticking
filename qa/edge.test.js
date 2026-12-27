// Edge cases for the bug fixes: node --test qa/edge.test.js
const test = require("node:test"), assert = require("node:assert/strict")
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm")
const source = ["Scan.js", "Styles.js", "Batch.js"].map(n => fs.readFileSync(path.join(__dirname, "..", n), "utf8")).join("\n")
const { plan, planStems, inScope, linkGroups, hasStem, stems, snapshot, verify } = vm.runInNewContext(
    source + "\n({ plan, planStems, inScope, linkGroups, hasStem, stems, snapshot, verify })",
    { Element: { CHORD: 7, STICKING: 8 }, Direction: { AUTO: 0 } })
const row = text => ({ element: { text, fontSize: 10 }, accent: true, marcato: false })
const at = (track, text, tick = 0) => ({ element: { track, text, fontSize: 10 }, tick, accent: true, reason: "" })

test("odd text is skipped or kept intact", () => {
    for (const text of ["<b>r</b>x", "r<font size=\"9\"/>", "Я", "ｒ", "r\u0301", "<b/>r", "<sub>r</sub>", "<font size=\"9\" face=\"x\"/>r", "r r"])
        assert.equal(plan([row(text)], 0, null).skipped, 1, text)
    for (const [text, upper] of [["<b>r", "<b>R"], ["<b> <i>r</i> </b>", "<b> <i>R</i> </b>"], ["\u00a0r", "\u00a0R"]])
        assert.equal(plan([row(text)], 0, null).changes[0].text, upper)
})
test("very long near-matches stay fast", () => {
    const start = Date.now()
    for (const text of [" ".repeat(1e5) + "x", "<b>".repeat(5e4) + "x", "r" + " ".repeat(1e5) + "x", '<font face="' + "a".repeat(1e5), '<font size="1"/>'.repeat(2e4) + "x"])
        assert.equal(plan([row(text)], 0, null).skipped, 1)
    assert.ok(Date.now() - start < 1000, String(Date.now() - start))
})
test("verify with three linked staves, stacked marks and unanchored stickings", () => {
    const rows = [at(0, "r"), at(4, "r"), at(8, "r"), at(-1, "l")]
    const changes = [{ element: rows[0].element, text: "R", size: null }]
    const go = (texts, links) => verify(snapshot(rows), rows, changes, texts.map((t, i) => at([0, 4, 8, -1][i], t)), links)
    assert.equal(go(["R", "R", "R", "l"], [0, 0, 0]), true)
    assert.equal(go(["R", "R", "R", "L"], [0, 0, 0]), false)
    const mark = (track, anchor) => ({ element: { track }, tick: 0, anchor, glyph: 0, reason: "" })
    const marks = [mark(0, 2), mark(0, 2), mark(4, 2), mark(4, 2)]
    const edit = marks.slice(0, 2).map(m => ({ element: m.element, anchor: 1 }))
    assert.equal(verify(snapshot(marks), marks, edit, [mark(0, 1), mark(0, 1), mark(4, 1), mark(4, 2)], [0, 0]), true)
    assert.equal(verify(snapshot(marks), marks, edit, [mark(0, 1), mark(0, 2), mark(4, 1), mark(4, 1)], [0, 0]), false)
})
test("link groups without staves or primaries", () => {
    assert.equal(linkGroups({ staves: [] }).length, 0)
    assert.deepEqual(Array.from(linkGroups({ staves: [{}, { primaryStaff: null }] })), [0, 1])
})
test("a stem needs a stem object, or a hidden staff and a readable short duration", () => {
    for (const [chord, expected] of [[{}, false], [{ staff: null }, false], [{ staff: { show: false } }, false],
        [{ staff: { show: false }, duration: null }, false], [{ staff: { show: undefined }, duration: { ticks: 1 } }, false],
        [{ staff: { show: false }, duration: { ticks: 480 } }, true], [{ stem: {}, noStem: true }, false], [{ stem: {} }, true]])
        assert.equal(hasStem(chord), expected)
})
test("a beamed tremolo is skipped once, and grace notes never join its span", () => {
    const scope = { startTick: 0, endTick: 480, startStaff: 0, endStaff: 1, hidden: [] }
    const inside = m => inScope(m, scope)
    const both = { element: {}, direction: 0, beamDirection: 0, beamSpan: [{ tick: 0, track: 0 }, { tick: 480, track: 0 }], tremoloSpan: [{ tick: 0, track: 0 }, { tick: 480, track: 0 }] }
    const result = planStems([both], 1, inside)
    assert.equal(result.skipped, 1)
    assert.equal(planStems([{ ...both, beamSpan: [{ tick: 0, track: 0 }] }], 1, inside).skipped, 1)
    const chord = (id, grace = []) => ({ type: 7, stem: {}, stemDirection: 0, graceNotes: grace, tremoloTwoChord: id && { id, is: o => o.id === id } })
    const segs = [chord(1), chord(1, [chord(null)])].map((c, i) => ({ tick: i * 480, elementAt: () => c }))
    segs[0].next = segs[1]
    assert.deepEqual(Array.from(stems({ ntracks: 1, firstSegment: () => segs[0] }, scope), r => !!r.tremoloSpan), [true, false, true])
})
