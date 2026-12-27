// Run with node --test tests/styles.test.js. Load exactly the JS used by QML.
const test = require("node:test")
const assert = require("node:assert/strict")
const vm = require("node:vm")
const fs = require("node:fs")
const path = require("node:path")
const source = ["Scan.js", "Styles.js"].map(name =>
    fs.readFileSync(path.join(__dirname, "..", name), "utf8")).join("\n")
const { plan, planStems, inScope } = vm.runInNewContext(source + "\n({ plan, planStems, inScope })")

function row(text, accent, fontSize = 10) {
    return { element: { text, fontSize }, accent }
}

function apply(result) {
    for (const change of result.changes) {
        if (change.text !== change.element.text)
            change.element.text = change.text
        if (change.size !== null)
            change.element.fontSize = change.size
    }
}

for (const [mode, label, output] of [
    [0, "All uppercase", "RLRL"],
    [1, "All lowercase", "rlrl"],
    [2, "Uppercase accents", "RlrL"],
    [3, "Larger accents", "RLRL"]
]) {
    test(label + " uses the shared size and is repeatable", () => {
        const rows = [row("r", true), row("L", false), row("r", false), row("l", true)]
        const original = structuredClone(rows)
        const result = plan(rows, mode, 11.5, 3.5)
        assert.deepEqual(rows, original, "preview must leave the score alone")
        assert.equal(result.changes.length, 4)
        apply(result)
        assert.equal(rows.map(r => r.element.text).join(""), output)
        assert.deepEqual(rows.map(r => r.element.fontSize),
            mode === 3 ? [15, 11.5, 11.5, 15] : [11.5, 11.5, 11.5, 11.5])
        const again = plan(rows, mode, 11.5, 3.5)
        assert.equal(again.changes.length, 0)
        assert.equal(again.unchanged, 4)
    })
}

test("case-only changes retain relative sizes and whitespace", () => {
    const rows = [row("  l\t", true, 16), row("R ", false, 9)]
    for (const mode of [0, 1, 2]) {
        const result = plan(rows, mode, null)
        assert.ok(result.changes.every(change => change.size === null))
        apply(result)
    }
    assert.deepEqual(rows, [row("  L\t", true, 16), row("r ", false, 9)])
})

test("only accent-aware modes require resolved articulations", () => {
    const rows = [row("l", null), row("R", undefined), row("L", null)]
    rows[0].reason = rows[2].reason = "Ambiguous voice"
    for (const mode of [0, 1])
        assert.equal(plan(rows, mode, 12).changes.length, 3)
    for (const mode of [2, 3]) {
        const result = plan(rows, mode, 12, 2)
        assert.equal(result.changes.length, 0)
        assert.equal(result.skipped, 3)
        assert.equal(result.reasons["Ambiguous voice"], 2)
        assert.equal(result.reasons["Unresolved accent"], 1)
    }
})

test("unsupported content is never rewritten", () => {
    const rows = ["", " ", "RL", "R/L", "(R)", "x", "<b>RL</b>", "<b>R</b>L", "<sym>r</sym>",
        '<font size="0"/>R', '<font size="11"/>L<font size="12"/>', '<font size="11"/><font size="12"/>L', "&lt;b&gt;r", null]
        .map(text => row(text, true))
    const result = plan(rows, 3, 10, 4)
    assert.equal(result.skipped, rows.length)
    assert.equal(result.changes.length, 0)
})

test("inline size overrides survive a case change and repeated resizing", () => {
    const rows = [row(' <font size="9.0" /> l ', true)]
    apply(plan(rows, 0, null))
    assert.equal(rows[0].element.text, ' <font size="9.0" /> L ')
    apply(plan(rows, 3, 10, 2.5))
    assert.equal(rows[0].element.text, ' <font size="12.5" /> L ')
    assert.equal(plan(rows, 3, 10, 2.5).unchanged, 1)
})

test("a formatted hand keeps its markup in every mode", () => {
    for (const [before, upper, sized] of [
        ["<b>r</b>", "<b>R</b>"],
        ["<b><i>r</i></b> ", "<b><i>R</i></b> "],
        ["<u><s>r</s></u>", "<u><s>R</s></u>"],
        ['<font face="FreeSerif"/>r', '<font face="FreeSerif"/>R'],
        ['<b><font size="12"/>r</b>', '<b><font size="12"/>R</b>', '<b><font size="9"/>R</b>'],
        ['<font size="12"/><font face="My Font"/>r', '<font size="12"/><font face="My Font"/>R', '<font size="9"/><font face="My Font"/>R']
    ]) {
        assert.equal(plan([row(before, false)], 0, null).changes[0].text, upper)
        const change = plan([row(before, false)], 3, 9, 1).changes[0]
        assert.equal(change.text, sized || upper)
        assert.equal(change.size, sized ? null : 9)
    }
})

test("missing font size only blocks a requested size change", () => {
    const rows = [row("l", false, null)]
    assert.equal(plan(rows, 0, null).changes.length, 1)
    assert.equal(plan(rows, 0, 11).skipped, 1)
})

test("invalid modes, sizes and increments are rejected before planning", () => {
    for (const mode of [-1, 4, 1.5, "1", null])
        assert.throws(() => plan([], mode, 10, 4))
    for (const size of [0, -2, Infinity, NaN, undefined, "10"]) {
        assert.throws(() => plan([], 0, size))
        assert.throws(() => plan([], 3, 10, size))
    }
    assert.throws(() => plan([], 3, null, 4))
    assert.throws(() => plan([], 3, Number.MAX_VALUE, Number.MAX_VALUE))
})

test("decimal increments match saved inline and host sizes", () => {
    const rows = [row('<font size="10"/>R', true), row("L", true, 11.3999996)]
    const result = plan(rows, 3, 10.1, 1.3)
    assert.equal(result.unchanged, 1)
    assert.equal(result.changes[0].text, '<font size="11.4"/>R')
    apply(result)
    assert.equal(plan(rows, 3, 10.1, 1.3).unchanged, 2)
})

test("scoped stem plans skip beams that leave the selection", () => {
    const scope = { startTick: 480, endTick: 960, startStaff: 1, endStaff: 4, hidden: [2] }
    const stem = (...members) => ({ element: {}, direction: 0, beamDirection: members.length ? 0 : null,
        beamSpan: members.length ? members.map(([tick, track]) => ({ tick, track })) : null })
    const inside = [stem(), stem([480, 4], [720, 7]), stem([480, 4], [480, 12])]
    const cut = [
        stem([240, 4], [480, 4]), // starts before
        stem([720, 4], [960, 4]), // reaches the exclusive end
        stem([480, 4], [480, 0]), // staff above
        stem([480, 12], [480, 16]), // staff below
        stem([480, 4], [600, 8], [720, 12]) // only the middle member is hidden
    ]
    const rows = [...inside, ...cut]
    const result = planStems(rows, 1, member => inScope(member, scope))
    assert.deepEqual(Array.from(result.changes, change => rows.findIndex(row => row.element === change.element)), [0, 1, 2])
    assert.equal(result.skipped, cut.length)
    assert.equal(result.reasons["Beam extends outside the selection"], cut.length)
    assert.equal(planStems(rows, 1, null).changes.length, rows.length)
    assert.equal(planStems(rows, 1).skipped, 0)
})

test("scoped stem plans skip a tremolo with one chord outside", () => {
    const scope = { startTick: 0, endTick: 480, startStaff: 0, endStaff: 1, hidden: [] }
    const row = tick => ({ element: {}, direction: 0, beamDirection: null, beamSpan: null,
        tremoloSpan: [{ tick: 0, track: 0 }, { tick, track: 0 }] })
    const rows = [row(240), row(480)]
    const result = planStems(rows, 1, member => inScope(member, scope))
    assert.equal(result.changes.length, 1)
    assert.equal(result.reasons["Tremolo extends outside the selection"], 1)
    assert.equal(planStems(rows, 1, null).changes.length, 2)
})
