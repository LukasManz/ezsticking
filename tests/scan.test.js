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
    return vm.runInNewContext(source + "\n({ isPart, selectionScope, linkGroups, inScope, scan, stems, accents, plan, planStems, planAccents })",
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

test("marks keep their order when MuseScore restores a deleted one last", () => {
    const { accents } = load(ids())
    const accent = mark({ symbol: 101 }), marcato = mark({ symbol: 102 })
    for (const marks of [[accent, marcato], [marcato, accent]])
        assert.deepEqual(Array.from(accents(score(marks)), row => row.element), [accent, marcato])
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
    const annotations = [-1, 0, 1, 2, 4, 5, 8].map(track => sticking(track))
    // MuseScore's order can change after an undo. Rows are always by track.
    const shuffled = [3, 0, 6, 1, 5, 4, 2].map(i => annotations[i])
    // Tracks 0 and 1 share a staff. Track 2 holds a rest and 5 is empty.
    const rows = scan(tracks({ annotations: [...shuffled, { type: 10, track: 0, text: "l" }],
        items: { 0: chord({ articulations: [mark()] }), 1: chord(), 2: rest, 4: chord({ articulations: [mark({ symbol: 101 })] }) } }))
    same(rows, annotations)
    assert.deepEqual(Array.from(rows, row => row.accent), [null, true, false, null, true, null, null])
    const result = plan(rows, 2, null)
    same(result.changes, [annotations[1], annotations[4]])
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

// Four measures of two segments, 480 ticks each, over four staves.
function selected(from, to, props = {}, shown = [true, true, true, true]) {
    const list = Array.from({ length: 8 }, (_, i) => ({ tick: i * 480, parent: { no: Math.floor(i / 2) } }))
    list.forEach((segment, i) => { segment.prev = list[i - 1] || null })
    return { lastSegment: list[7], staves: shown.map((show, i) =>
        ({ show, part: { show: true, partName: ["Flute", "Snare Line", "Bass Line", "Cymbal Line"][i] } })),
        selection: { isRange: true, startStaff: 1, endStaff: 4, startSegment: list[from],
            endSegment: to === null ? null : list[to], ...props } }
}
const plain = value => JSON.parse(JSON.stringify(value))

test("a range becomes a plain scope with exclusive ends and a label", () => {
    const { selectionScope } = load(ids())
    assert.deepEqual(plain(selectionScope(selected(2, 6))), { startTick: 960, endTick: 2880,
        startStaff: 1, endStaff: 4, hidden: [], linked: false, label: "Snare Line \u2013 Cymbal Line, m. 2\u20133" })
    assert.equal(selectionScope(selected(2, 3, { endStaff: 2 })).label, "Snare Line, m. 2")
    const open = selectionScope(selected(6, null))
    assert.equal(open.endTick, Infinity)
    assert.equal(open.label, "Snare Line \u2013 Cymbal Line, m. 4")
})

test("the label never hides a different staff between two that share a name", () => {
    const { selectionScope } = load(ids())
    const host = selected(2, 4)
    host.staves[3].part.partName = "Snare Line"
    assert.equal(selectionScope(host).label, "Snare Line \u2013 Snare Line, m. 2")
    host.staves[2].part.partName = "Snare Line"
    assert.equal(selectionScope(host).label, "Snare Line, m. 2")
})

test("an end segment behind a clef change does not add a measure to the label", () => {
    const { selectionScope } = load(ids())
    const host = selected(2, 4)
    const end = host.selection.endSegment
    end.prev = { tick: end.tick, parent: end.parent, prev: end.prev }
    assert.match(selectionScope(host).label, /m\. 2$/)
})

test("hidden staves and hidden parts are listed and left out of the label", () => {
    const { selectionScope } = load(ids())
    const host = selected(2, 4, {}, [false, true, false, true])
    host.staves[3].part.show = false
    const scope = selectionScope(host)
    assert.deepEqual(plain(scope.hidden), [2, 3])
    assert.equal(scope.label, "Snare Line, m. 2")
    assert.equal(selectionScope(selected(2, 4, {}, [true, false, false, false])), null)
})

test("missing, note-only, empty and unreadable selections have no scope", () => {
    const { selectionScope } = load(ids())
    for (const props of [{ isRange: false }, { isRange: undefined }, { startSegment: null },
        { endSegment: undefined }, { endSegment: {} }, { startStaff: undefined }, { endStaff: 1 }, { endStaff: 5 }])
        assert.equal(selectionScope(selected(2, 4, props)), null, Object.keys(props)[0])
    assert.equal(selectionScope(selected(4, 4)), null)
    assert.equal(selectionScope(selected(2, 4, {}, [true, true, undefined, true])), null)
    for (const missing of ["selection", "staves"])
        assert.equal(selectionScope({ ...selected(2, 4), [missing]: undefined }), null)
})

test("rows are in scope by start tick and visible staff only", () => {
    const { inScope } = load(ids())
    const scope = { startTick: 480, endTick: 960, startStaff: 1, endStaff: 4, hidden: [2] }
    for (const [tick, track, expected] of [[480, 4, true], [959, 7, true], [479, 4, false], [960, 4, false],
        [480, 3, false], [480, 8, false], [480, 12, true], [480, 16, false], [480, -1, false],
        [undefined, 4, false], [480, undefined, false]])
        assert.equal(inScope({ tick, track }, scope), expected, tick + ":" + track)
    assert.equal(inScope({ tick: 480, track: 4 }, null), false)
})

test("every scan carries tracks, including grace notes", () => {
    const { scan, stems, accents } = load(ids())
    const host = tracks({ annotations: [sticking(5)], items: { 5: chord({ articulations: [mark()],
        graceNotes: [chord({ articulations: [mark()] })] }) } })
    assert.equal(scan(host)[0].track, 5)
    for (const rows of [stems(host), accents(host)])
        assert.deepEqual(Array.from(rows, row => row.track), [5, 5])
})

test("beam spans list every member, resolve grace parents and fail safely", () => {
    const { stems, planStems, inScope } = load(ids())
    const segment = tick => ({ tick })
    const scope = { startTick: 0, endTick: 480, startStaff: 0, endStaff: 1, hidden: [] }
    const span = elements => stems(tracks({ items: [chord({ beam: { stemDirection: 0, elements } })] }), scope)[0].beamSpan
    assert.deepEqual(plain(span([{ track: 0, parent: segment(0) }, { track: 4, parent: segment(240) }])),
        [{ tick: 0, track: 0 }, { tick: 240, track: 4 }])
    assert.deepEqual(plain(span([{ track: 1, parent: { parent: segment(480) } }])), [{ tick: 480, track: 1 }])
    for (const elements of [undefined, [], [null], [{ track: 0 }], [{ parent: segment(0) }]])
        assert.equal(span(elements), null)
    assert.equal(stems(tracks({ items: [chord()] }), scope)[0].beamSpan, null)

    const unreadable = stems(tracks({ items: [chord({ beam: { stemDirection: 0 } })] }), scope)
    assert.equal(planStems(unreadable, 1, member => inScope(member, scope)).reasons["Cannot read beam"], 1)
    assert.equal(planStems(unreadable, 1, null).changes.length, 1)
})

test("both chords of a two-note tremolo share a span", () => {
    const { stems } = load(ids())
    // MuseScore wraps the same tremolo in different objects.
    const half = id => chord({ tremoloTwoChord: { id, is: other => other.id === id } })
    const host = tracks({ items: { 0: half(1), 4: chord() } }, { items: { 0: half(1) } },
        { items: { 0: half(2) } }, { items: { 0: half(2) } })
    const scope = { startTick: 0, endTick: 480, startStaff: 0, endStaff: 1, hidden: [] }
    assert.deepEqual(plain(Array.from(stems(host, scope), row => row.tremoloSpan && row.tremoloSpan.map(m => m.tick))),
        [[0, 480], null, [0, 480], [960, 1440], [960, 1440]])
    assert.ok(stems(host, null).every(row => row.tremoloSpan === null))

    // The stemless second chord has no row, but still ties the first to it.
    const bare = tracks({ items: { 0: half(1) } }, { items: { 0: chord({ tremoloTwoChord: half(1).tremoloTwoChord, noStem: true }) } })
    assert.deepEqual(plain(Array.from(stems(bare, scope), row => row.tremoloSpan.map(m => m.tick))), [[0, 480]])
})

test("stems on hidden staves count by duration, since none are drawn", () => {
    const { stems } = load(ids())
    const bare = (show, ticks, props) => chord({ stem: null, staff: { show }, duration: { ticks }, ...props })
    const quarter = bare(false, 480), dotted = bare(false, 1680)
    same(stems(tracks({ items: [quarter, dotted, bare(false, 1920), bare(false, 480, { noStem: true })] })), [quarter, dotted])
    assert.equal(stems(tracks({ items: [bare(true, 480)] })).length, 0)
})

test("a scope tells when linked staves outside it change too", () => {
    const { selectionScope, linkGroups } = load(ids())
    const host = selected(2, 3, { endStaff: 2 })
    const staff = id => ({ id, is: other => other.id === id })
    assert.deepEqual(plain(linkGroups(host)), [0, 1, 2, 3])
    // Every staff of a score with parts has a primary, usually itself.
    host.staves.forEach((item, i) => { item.primaryStaff = staff(i) })
    assert.equal(selectionScope(host).linked, false)
    host.staves[3].primaryStaff = staff(1)
    assert.deepEqual(plain(linkGroups(host)), [0, 1, 2, 1])
    assert.equal(selectionScope(host).linked, true)
    host.selection.endStaff = 4
    assert.equal(selectionScope(host).linked, false)
    host.staves[3].show = false
    assert.equal(selectionScope(host).linked, true)
})

test("a range edge between two segments at the same rounded tick stays exact", () => {
    const { selectionScope, inScope } = load(ids())
    const host = selected(2, 4)
    host.selection.startSegment.fraction = { numerator: 481, denominator: 960 }
    const scope = selectionScope(host)
    assert.equal(scope.startTick, 962)
    assert.equal(inScope({ tick: 961.7, track: 4 }, scope), false)
    assert.equal(inScope({ tick: 962, track: 4 }, scope), true)
})
