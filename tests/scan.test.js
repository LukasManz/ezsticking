const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const vm = require("node:vm")

const source = ["Scan.js", "Styles.js"].map(name =>
    fs.readFileSync(path.join(__dirname, "..", name), "utf8")).join("\n")
const NAMES = ["Accent", "Marcato", "Staccato", "Tenuto", "AccentStaccato", "TenutoAccent",
    "MarcatoStaccato", "MarcatoTenuto", "TenutoStaccato"]
    .flatMap(name => ["artic" + name + "Above", "artic" + name + "Below"])
const ids = () => Object.fromEntries(NAMES.map((name, i) => [name, 100 + i]))

function load(SymId, Direction = { AUTO: 0 }) {
    return vm.runInNewContext(source + "\n({ isPart, scan, stems, accents, plan, planStems, planAccents })",
        { Element: { CHORD: 7, STICKING: 8 }, SymId, Direction })
}

function score(articulations) {
    const chord = { type: 7, graceNotes: [], articulations }
    const sticking = { type: 8, track: 0, text: "l", fontSize: 10 }
    return { ntracks: 1, firstSegment: () => ({ tick: 0, annotations: [sticking], elementAt: () => chord }) }
}

const mark = props => ({ symbol: 100, articulationAnchor: 2, direction: 0, ...props })

test("every supported articulation is positioned and others are ignored", () => {
    const { accents, planAccents } = load(ids())
    const marks = NAMES.map((_, i) => mark({ symbol: 100 + i }))
    const result = planAccents(accents(score([...marks, mark({ symbol: 999 })])), 0)
    assert.deepEqual(Array.from(result.changes, change => change.element), marks)
    assert.equal(result.skipped, 0)
})

for (const name of NAMES) {
    test("missing " + name + " disables accent position by name", () => {
        const symbols = ids()
        delete symbols[name]
        assert.throws(() => load(symbols).accents(score([mark({ symbol: undefined })])),
            error => error.message.includes("Accent position is unavailable") && error.message.includes(name))
    })
}

test("other missing accent position capabilities are explained", () => {
    assert.throws(() => load(undefined).accents(score([])), /Accent position is unavailable/)
    assert.throws(() => load(ids(), {}).accents(score([])), /automatic direction/)
    assert.throws(() => load(ids()).accents(score(undefined)), /does not expose articulations/)
})

test("unreadable marks are skipped and counted, never edited", () => {
    const { accents, planAccents } = load(ids())
    const good = mark()
    const rows = accents(score([good, mark({ symbol: undefined }),
        mark({ articulationAnchor: undefined }), mark({ direction: undefined })]))
    const result = planAccents(rows, 0)
    assert.equal(result.changes.length, 1)
    assert.equal(result.changes[0].element, good)
    assert.equal(result.skipped, 3)
    assert.equal(result.reasons["Cannot read articulation"], 3)
})

test("missing accent symbols only disable accent-aware sticking modes", () => {
    const symbols = ids()
    delete symbols.articAccentBelow
    const { scan, plan } = load(symbols)
    const rows = scan(score([mark()]))
    assert.equal(plan(rows, 0, null).changes.length, 1)
    for (const mode of [2, 3]) {
        const result = plan(rows, mode, 10, 1)
        assert.equal(result.changes.length, 0)
        assert.equal(result.reasons["This MuseScore version does not identify regular accents"], 1)
    }
})

test("accents resolve only when articulations are readable", () => {
    const { scan } = load(ids())
    const accent = marks => scan(score(marks))[0].accent
    assert.equal(accent([mark()]), true)
    assert.equal(accent([]), false)
    assert.equal(accent([mark({ symbol: 102 })]), false)
    for (const marks of [undefined, {}, [mark({ symbol: undefined })]])
        assert.equal(accent(marks), null)
})

// Segments hold one item per track. MuseScore gives each staff four tracks.
const chord = props => ({ type: 7, graceNotes: [], articulations: [], stem: {}, stemDirection: 0, ...props })
const rest = { type: 9 }
const sticking = (track, text = "l") => ({ type: 8, track, text, fontSize: 10 })

function tracks(...segments) {
    const list = segments.map(({ items, annotations = [] }, i) =>
        ({ tick: i * 480, annotations, elementAt: track => items[track] || null }))
    list.forEach((segment, i) => { segment.next = list[i + 1] || null })
    return { ntracks: 8, firstSegment: () => list[0] || null }
}

// Compare identity, since separate score objects can be equal by value.
function same(rows, expected) {
    assert.equal(rows.length, expected.length)
    expected.forEach((element, i) => assert.equal(rows[i].element, element, "row " + i))
}

test("simultaneous voices and staves never borrow each other's accents", () => {
    const { scan, plan } = load(ids())
    const annotations = [0, 1, 2, 4, 5, 8, -1].map(track => sticking(track))
    // Tracks 0 and 1 share a staff. Track 2 holds a rest and 5 is empty.
    const rows = scan(tracks({ annotations: [...annotations, { type: 10, track: 0, text: "l" }],
        items: { 0: chord({ articulations: [mark()] }), 1: chord(), 2: rest, 4: chord({ articulations: [mark({ symbol: 101 })] }) } }))
    same(rows, annotations)
    assert.deepEqual(Array.from(rows, row => row.accent), [true, false, null, true, null, null, null])
    const result = plan(rows, 2, null)
    same(result.changes, [annotations[0], annotations[3]])
    assert.equal(result.unchanged, 1)
    assert.equal(result.reasons["No matching chord"], 4)
})

test("regular accent detection excludes combined glyphs and marcatos", () => {
    const { scan } = load(ids())
    const accent = (...names) => scan(score(names.map(name => mark({ symbol: ids()[name] }))))[0].accent
    for (const name of NAMES)
        assert.equal(accent(name), /^articAccent(Above|Below)$/.test(name), name)
    assert.equal(accent("articStaccatoAbove", "articAccentBelow"), true)
    assert.equal(accent("articStaccatoAbove", "articTenutoAbove"), false)
})

test("a grace note accent is positioned but never emphasizes the main note", () => {
    const { scan, accents } = load(ids())
    const graceMark = mark(), mainMark = mark({ symbol: 102 })
    const host = tracks({ annotations: [sticking(0)],
        items: { 0: chord({ graceNotes: [chord({ articulations: [graceMark] })], articulations: [mainMark] }) } })
    assert.equal(scan(host)[0].accent, false)
    same(accents(host), [graceMark, mainMark])
})

test("stems and marks cover every voice, staff, grace note and segment", () => {
    const { stems, accents } = load(ids())
    const articulations = () => [mark()]
    const grace = chord({ articulations: articulations() })
    const [a, b, c, d] = [chord({ graceNotes: [grace] }), chord(), chord(), chord()]
    for (const item of [a, b, c, d]) item.articulations = articulations()
    const host = tracks({ items: { 0: a, 1: b, 2: rest, 4: c } }, { items: { 0: rest, 7: d } })
    const order = [grace, a, b, c, d]
    same(stems(host), order)
    assert.deepEqual(Array.from(stems(host), row => row.tick), [0, 0, 0, 0, 480])
    same(accents(host), order.map(item => item.articulations[0]))
})

test("stemless chords and rests have no stem, but their grace notes and marks count", () => {
    const { stems, accents } = load(ids())
    const grace = chord()
    const hidden = mark(), whole = mark()
    const host = tracks({ items: { 0: chord({ noStem: true, graceNotes: [grace], articulations: [hidden] }),
        1: chord({ stem: null, articulations: [whole] }), 2: rest } })
    same(stems(host), [grace])
    same(accents(host), [hidden, whole])
    assert.equal(stems(tracks()).length, 0)
})

test("stem plans make automatic explicit and include a mismatched beam", () => {
    const { stems, planStems } = load(ids())
    const [up, down] = [1, 2]
    const plain = [0, up, down].map(stemDirection => chord({ stemDirection }))
    const beamed = [0, up, down].map(direction => chord({ stemDirection: up, beam: { stemDirection: direction } }))
    const rows = stems(tracks({ items: [...plain, ...beamed] }))
    const result = planStems(rows, up)
    same(result.changes, [plain[0], plain[2], beamed[0], beamed[2]])
    assert.ok(result.changes.every(change => change.direction === up))
    assert.equal(result.unchanged, 2)
    assert.equal(planStems(rows, down).unchanged, 1)
    same(planStems(rows, 0).changes, [plain[1], plain[2], ...beamed])
})

test("accent plans leave only the chosen anchor with an automatic glyph alone", () => {
    const { accents, planAccents } = load(ids())
    const marks = [[2, 0], [0, 0], [1, 0], [0, 1], [1, 2]]
        .map(([articulationAnchor, direction]) => mark({ articulationAnchor, direction }))
    const rows = accents(score(marks))
    for (const [anchor, kept] of [[0, 1], [1, 2], [2, 0]]) {
        const result = planAccents(rows, anchor)
        same(result.changes, marks.filter((_, i) => i !== kept))
        assert.ok(result.changes.every(change => change.anchor === anchor))
        assert.equal(result.unchanged, 1)
    }
})

test("a linked part is recognized by identity through different wrappers", () => {
    const { isPart } = load(ids())
    const wrap = (id, excerpts = []) => ({ id, excerpts, is: other => other.id === id })
    const excerpts = [{ partScore: null }, { partScore: wrap("snare") }, { partScore: wrap("bass") }]
    assert.equal(isPart(wrap("bass", excerpts)), true)
    assert.equal(isPart(wrap("full", excerpts)), false)
    assert.equal(isPart(wrap("full")), false)
})

test("both accent modes emphasize standalone marcatos on either side", () => {
    const { scan, plan } = load(ids())
    for (const name of NAMES) {
        const rows = scan(score([mark({ symbol: ids()[name] })]))
        rows[0].element.fontSize = 8
        const large = plan(rows, 3, 9, 1)
        const emphasized = /^artic(Accent|Marcato)(Above|Below)$/.test(name)
        assert.equal(large.changes[0].size, emphasized ? 10 : 9, name)
        assert.equal(plan(rows, 2, null).changes.length, emphasized ? 1 : 0, name)
    }
})

test("a missing marcato identifier blocks unresolved emphasis in both modes", () => {
    const symbols = ids()
    delete symbols.articMarcatoBelow
    const { scan, plan } = load(symbols)
    const rows = scan(score([]))
    assert.equal(plan(rows, 3, 9, 1).skipped, 1)
    assert.equal(plan(rows, 2, null).skipped, 1)
    assert.equal(plan(scan(score([mark()])), 3, 9, 1).skipped, 0)
})
