// Run with node --test tests/natural.test.js. Load exactly the JS used by QML.
const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const vm = require("node:vm")

const CHORD = 7, STICKING = 8, REST = 9, TUPLET = 10
const read = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8")
const { scan, planNatural, apply, snapshot, verify } = vm.runInNewContext(
    ["Natural.js", "Styles.js", "Batch.js"].map(read).join("\n") + "\n({ scan, planNatural, apply, snapshot, verify })",
    { Element: { CHORD, STICKING, REST, TUPLET }, Direction: { AUTO: 0 } })

const frac = (numerator, denominator) => ({ numerator, denominator, ticks: Math.round(1920 * numerator / denominator) })

// A bar is a list of [denominator or [n, d], kind] and { of: [actual, normal, unit], notes }.
// Kinds: x struck, - rest, t tied, T tied with two noteheads, p partly tied.
function makeScore(bars, { stickings = {}, drumset = {}, local = null } = {}) {
    const measures = []
    let tick = 0
    for (const { sig, notes } of bars) {
        const measure = { tick: { ticks: tick }, timesigNominal: frac(...sig), nextMeasure: null }
        const segments = []
        let at = tick
        const walk = (items, tuplet, scale) => items.map(item => {
            if (item.of) {
                const [actual, normal, unit] = item.of
                const own = { type: TUPLET, tuplet, actualNotes: actual, globalDuration: frac(normal * scale, unit) }
                // MuseScore can wrap one element in several objects.
                own.is = other => other.id === own.id
                own.id = own
                own.elements = walk(item.notes, own, scale * normal / actual)
                return own
            }
            const [length, kind] = item
            const [n, d] = Array.isArray(length) ? length : [1, length]
            const tied = { x: [false], t: [true], p: [true, false], T: [true, true] }[kind]
            const segment = { tick: Math.round(at), fraction: frac(at, 1920), annotations: [] }
            const element = { type: kind === "-" ? REST : CHORD, parent: segment, actualDuration: frac(n, d), notes: (tied || []).map(back => ({ tieBack: back ? {} : null })) }
            Object.defineProperty(element, "tuplet", { get: () => tuplet && Object.assign({}, tuplet) })
            segment.elementAt = track => track === 0 ? element : null
            segments.push(segment)
            at += 1920 * n / d * scale
            return element
        })
        walk(notes, null, 1)
        segments.forEach((segment, i) => { segment.nextInMeasure = segments[i + 1] || null })
        measure.firstSegment = segments[0]
        measure.ticks = frac(at - tick, 1920)
        if (measures.length) measures.at(-1).nextMeasure = measure
        measure.prevMeasure = measures.at(-1) || null
        measure.lastSegment = segments.at(-1)
        segments.forEach((segment, i) => { segment.prevInMeasure = segments[i - 1] || null })
        measures.push(measure)
        tick = at
    }
    const score = { ntracks: 4, firstMeasure: measures[0], staves: [{
        part: { instruments: [{ drumset }], instrumentAtTick: () => ({ drumset }) },
        timeSig: () => local && { timesig: frac(...local.sig) },
        timeStretch: () => local ? frac(...local.stretch) : frac(1, 1)
    }] }
    let n = 0
    for (let m = measures[0]; m; m = m.nextMeasure)
        for (let s = m.firstSegment; s; s = s.nextInMeasure, ++n)
            if (stickings[n]) s.annotations = stickings[n].map(text => ({ type: STICKING, track: 0, text }))
    return score
}

const hands = (bars, options) => scan(makeScore(bars, options)).map(row => row.hand).join("")
const x = (length, count = 1) => Array.from({ length: count }, () => [length, "x"])
// One letter per 16th: x struck, . rest.
const beat = (pattern, unit = 16) => [...pattern].map(c => [unit, c === "x" ? "x" : "-"])
const trip = (pattern, unit = 8) => ({ of: [3, 2, unit], notes: beat(pattern, unit) })
const check = (name, sig, notes, expected) => test(name, () => assert.equal(hands([{ sig, notes }]), expected))

test("every 16th pattern keeps 1 R, e L, & R, a L", () => {
    for (let bits = 1; bits < 16; ++bits) {
        const pattern = [...bits.toString(2).padStart(4, ".")].map(c => c === "1" ? "x" : ".").join("")
        const expected = [..."RLRL"].filter((_, i) => pattern[i] === "x").join("")
        assert.equal(hands([{ sig: [1, 4], notes: beat(pattern) }]), expected, pattern)
    }
})
test("every triplet pattern keeps 1 R, trip L, let R", () => {
    for (const [pattern, expected] of Object.entries({ xxx: "RLR", "x.x": "RR", "xx.": "RL", ".xx": "LR", "x..": "R", ".x.": "L", "..x": "R" }))
        assert.equal(hands([{ sig: [1, 4], notes: [trip(pattern)] }]), expected, pattern)
})
check("held notes count like rests", [2, 4], [[[3, 16], "x"], [16, "x"], [8, "x"], [8, "x"]], "RLRR")
check("a shuffle triplet with a quarter", [1, 4], [{ of: [3, 2, 8], notes: [[4, "x"], [8, "x"]] }], "RR")
check("quarters and eighths are all right hand", [4, 4], [...x(4, 2), ...x(8, 4)], "RRRRRR")
check("straight 32nds alternate", [1, 4], x(32, 8), "RLRLRLRL")
check("32nds only change their own half beat", [1, 4], [[16, "x"], [32, "x"], [32, "x"], [16, "x"], [16, "x"]], "RRLRL")
check("a 32nd rest does not count, a 32nd after it does", [1, 4], [...beat(".x", 32), ...beat("xx.", 16)], "LRR")
check("notes finer than a 256th share its hand", [1, 4], [...x(512, 4), [128, "x"]], "RRLLR")
check("64ths alternate", [1, 4], x(64, 16), "RL".repeat(8))
check("a triplet on the & starts with the right hand", [2, 4], [[8, "x"], { of: [3, 2, 8], notes: x(8, 3) }, [8, "x"]], "RRLRR")
check("two 16th triplets in a beat", [1, 4], [trip("xxx", 16), trip(".xx", 16)], "RLRRL")
check("a triplet on an e starts with the left hand", [1, 4], [[16, "x"], trip("xxx", 16), [16, "x"]], "RLRLL")
check("a triplet off the 16th grid halves its window", [1, 4], [[32, "x"], trip("xxx", 32), [32, "x"], [8, "x"]], "RLRLLR")
check("a triplet alone can halve its window", [1, 4], [[32, "x"], trip("xxx", 64), [16, "x"], [8, "x"]], "RLRLRR")
check("a triplet of rests changes nothing around it", [1, 4], [[32, "-"], trip("...", 32), [32, "-"], [8, "x"]], "R")
check("sextuplets alternate", [1, 4], [{ of: [6, 4, 16], notes: beat("xx.xxx") }], "RLLRL")
check("quintuplets alternate", [1, 4], [{ of: [5, 4, 16], notes: beat("xxxxx") }], "RLRLR")
check("septuplets survive rounded ticks", [1, 4], [{ of: [7, 4, 16], notes: beat("xxxxx.x") }], "RLRLRR")
check("a split triplet note alternates inside the triplet", [1, 4], [{ of: [3, 2, 8], notes: [[8, "x"], [16, "x"], [16, "x"], [8, "x"]] }], "RRLR")
check("nested tuplets start on their slot", [1, 4], [{ of: [3, 2, 8], notes: [[8, "x"], trip("xxx", 16), [8, "x"]] }], "RLRLR")
check("a nested tuplet can come first", [1, 4], [{ of: [3, 2, 8], notes: [trip(".xx", 16), [8, "x"], [8, "x"]] }], "LRLR")
check("6/8 eighths count as triplets", [6, 8], beat("xxxx.x", 8), "RLRLL")
check("12/8 eighths alternate like triplets", [12, 8], x(8, 12), "RLRLRLRLRLRL")
check("a dotted quarter restarts on the right", [12, 8], [...x(8, 3), [[3, 8], "x"], ...x(8, 6)], "RLR" + "R" + "RLRLRL")
check("an eighth with rests does too", [12, 8], beat("xxxx..xxx...", 8), "RLR" + "R" + "RLR")
check("a silent beat too", [12, 8], beat("xxx...xxxxxx", 8), "RLR" + "RLRLRL")
check("quarter and eighth beats", [6, 8], beat("x.xx.x", 8), "RRLL")
check("a 16th triplet belongs to its beat", [6, 8], [...x(8, 2), trip("xxx", 16), ...x(8, 3)], "RL" + "RLR" + "LRL")
check("a quintuplet takes the place of a beat", [6, 8], [...x(8, 3), { of: [5, 3, 8], notes: x(8, 5) }], "RLR" + "LRLRL")
check("docs: a run starts again after a dotted quarter", [9, 8], [...x(8, 3), [[3, 8], "x"], ...x(8, 3)], "RLR" + "R" + "RLR")
check("docs: 16ths after a triplet follow the beat", [2, 4], [trip("xxx"), ...x(16, 4)], "RLR" + "RLRL")
check("docs: a quarter after a triplet follows the beat", [2, 4], [trip("xxx"), [4, "x"]], "RLR" + "R")
test("docs: a 6/8 pickup of one eighth", () => {
    assert.equal(hands([{ sig: [6, 8], notes: x(8) }, { sig: [6, 8], notes: x(8, 6) }]), "R" + "LRL" + "RLR")
})
test("a beat cut by a split bar keeps its lead", () => {
    const first = { sig: [6, 8], notes: x(8, 4) }
    assert.equal(hands([{ sig: [6, 8], notes: x(8, 6) }, first, { sig: [6, 8], notes: x(8, 2) }]), "RLRLRL" + "RLRR" + "LR")
    // Three beats of 9/8, cut inside the second.
    assert.equal(hands([{ sig: [9, 8], notes: x(8, 9) }, { sig: [9, 8], notes: x(8, 5) }, { sig: [9, 8], notes: x(8, 4) }]),
        "RLRLRLRLR" + "LRLRL" + "RLRL")
})
test("compound runs cross bar lines and meters", () => {
    const nine = { sig: [9, 8], notes: x(8, 9) }
    assert.equal(hands([nine, nine]), "RLRLRLRLR" + "LRLRLRLRL")
    const three = { sig: [3, 8], notes: x(8, 3) }
    assert.equal(hands([three, three, three]), "RLR" + "LRL" + "RLR")
    assert.equal(hands([{ sig: [1, 4], notes: [trip("xxx")] }, three]), "RLR" + "LRL")
})
check("6/8 16ths alternate, per beat", [6, 8], [...x(16, 6), ...x(8, 3)], "RLRLRLRLR")
check("12/8 with rests", [12, 8], beat("x.x.xxxx...x", 8), "RRRLRLL")
check("3/8 is one beat", [3, 8], x(8, 3), "RLR")
check("6/16 is compound", [6, 16], x(16, 6), "RLRLRL")
check("a duplet counts 1 &", [6, 8], [{ of: [2, 3, 8], notes: x(8, 2) }, ...x(8, 3)], "RRRLR")
check("a quadruplet counts 1 e & a", [3, 8], [{ of: [4, 3, 8], notes: beat("x.xx", 8) }], "RRL")
check("a split quadruplet note only changes its half", [3, 8], [{ of: [4, 3, 8], notes: [...x(8, 2), ...x(16, 2), ...x(8)] }], "RLRLR")
check("5/8 counts eighths", [5, 8], [...x(8, 3), ...x(16, 4)], "RRRRLRL")
check("7/8 counts eighths", [7, 8], [...x(8, 5), ...x(16, 4)], "RRRRRRLRL")
check("2/2 counts eighths as 1 e & a", [2, 2], beat("xxxxx.xx", 8), "RLRLRRL")
check("2/2 16ths alternate", [2, 2], x(16, 16), "RL".repeat(8))
check("tied notes are skipped, partly tied ones are struck", [2, 4], [[16, "x"], [16, "t"], [16, "p"], [16, "x"], [8, "T"], [8, "x"]], "RRLR")
check("a tied 32nd does not halve its window", [1, 4], [[32, "x"], [32, "t"], [16, "x"], [8, "x"]], "RLR")
check("windows do not depend on earlier bars or beats", [3, 4], [trip("xx."), ...beat("x..x"), ...beat(".x.x")], "RLRLLL")

const trips = count => Array.from({ length: count }, () => trip("xxx"))
check("triplets in a row keep alternating", [4, 4], trips(4), "RLRLRLRLRLRL")
check("the beat restarts a run", [4, 4], [...trips(2), ...x(8, 2), ...trips(1)], "RLRLRL" + "RR" + "RLR")
check("a rest restarts a run", [3, 4], [...trips(1), [4, "-"], ...trips(1)], "RLRRLR")
check("a triplet of rests restarts a run", [3, 4], [...trips(1), trip("..."), ...trips(1)], "RLRRLR")
check("missing triplet notes keep a run going", [4, 4], [trip("xxx"), trip("xx."), trip(".xx"), trip("x.x")], "RLR" + "LR" + "LR" + "LL")
check("mixed tuplets keep a run going", [3, 4], [trip("xxx"), { of: [6, 4, 16], notes: x(16, 6) }, { of: [5, 4, 16], notes: x(16, 5) }],
    "RLR" + "LRLRLR" + "LRLRL")
check("a split let decides the next triplet", [2, 4], [{ of: [3, 2, 8], notes: [...x(8, 2), ...x(16, 2)] }, ...trips(1)], "RRRL" + "RLR")
check("a nested let decides the next triplet", [2, 4], [{ of: [3, 2, 8], notes: [...x(8, 2), trip("xx.", 16)] }, ...trips(1)], "RLRL" + "RLR")
check("quadruplets stay on the beat", [6, 8], [{ of: [4, 3, 8], notes: x(8, 4) }, { of: [4, 3, 8], notes: x(8, 4) }], "RLRLRLRL")
test("a run of triplets crosses the bar line", () => {
    const bar = { sig: [3, 4], notes: trips(3) }
    assert.equal(hands([bar, bar]), "RLRLRLRLR" + "LRLRLRLRL")
    // Note entry reads on while a run can go on, at least one more bar.
    const upTo = (bars, count) => {
        const score = makeScore(bars)
        let measure = score.firstMeasure
        for (let m = measure; m; m = m.nextMeasure) m.is = other => other === m
        while (--count) measure = measure.nextMeasure
        const end = measure.firstSegment.tick + measure.ticks.ticks
        return scan(score, null, { track: 0, measure, end }).map(row => row.hand).join("")
    }
    assert.equal(upTo([bar, bar, bar], 1), "RLRLRLRLR" + "LRLRLRLRL" + "RLRLRLRLR")
    // It starts at the last bar that does not depend on the ones before it.
    const plain = { sig: [3, 4], notes: x(4, 3) }
    assert.equal(upTo([bar, plain, bar, bar], 4), "RLRLRLRLR" + "LRLRLRLRL")
    assert.equal(upTo([plain, plain, { sig: [3, 4], notes: x(16, 5) }, { sig: [3, 4], notes: x(16, 7) }], 4), "RRR" + "RLRLR" + "LRLRLRL")
    assert.equal(upTo([{ sig: [3, 4], notes: x(16) }], 1), "L")
    assert.equal(upTo([plain, plain, plain, plain], 2), "RRRRRR")
    const nine = { sig: [9, 8], notes: x(8, 9) }
    const stop = { sig: [9, 8], notes: [...x(8, 3), [[3, 8], "x"], [[3, 8], "x"]] }
    assert.equal(upTo([nine, stop, nine, nine, nine, stop, nine], 4), "RLRLRLRLR" + "LRLRLRLRL" + "RLRLRLRLR" + "LRLRR")
})
test("note entry reads up to the end of a long note over short bars", () => {
    const score = makeScore(Array.from({ length: 6 }, () => ({ sig: [1, 16], notes: x(16) })))
    for (let m = score.firstMeasure; m; m = m.nextMeasure) m.is = other => other === m
    assert.equal(scan(score, null, { track: 0, measure: score.firstMeasure, end: 480 }).length, 5)
})
test("a local time signature does not cut a run short", () => {
    // Local 3/8 over 9/8: each eighth lasts three times as long in the score.
    const bar = { sig: [9, 8], notes: x([3, 8], 3) }
    const score = makeScore([bar, bar], { local: { sig: [3, 8], stretch: [1, 3] } })
    const measure = score.firstMeasure.nextMeasure
    for (let m = score.firstMeasure; m; m = m.nextMeasure) m.is = other => other === m
    assert.equal(scan(score, null, { track: 0, measure, end: 2880 }).map(row => row.hand).join(""), "RLRLRL")
})
test("a left-hand lead swaps the hands", () => {
    const rows = scan(makeScore([{ sig: [1, 4], notes: beat("xxxx") }], { stickings: { 0: ["l"], 1: ["L"] } }))
    const plan = planNatural(rows, false, true)
    assert.equal(JSON.stringify([plan.changes.map(c => c.hand), plan.unchanged, plan.skipped]), '[["L","R"],1,1]')
})
test("a pickup ends on the bar line", () => {
    const next = { sig: [4, 4], notes: x(4, 4) }
    assert.equal(hands([{ sig: [4, 4], notes: x(16) }, next]), "LRRRR")
    assert.equal(hands([{ sig: [4, 4], notes: x(16, 3) }, next]), "LRLRRRR")
    assert.equal(hands([{ sig: [6, 8], notes: x(8) }, { sig: [6, 8], notes: x(8, 6) }]), "RLRLRLR")
})
test("a bar split in two goes on counting", () => {
    const full = { sig: [2, 4], notes: x(4, 2) }
    const first = { sig: [2, 4], notes: x(16, 3) }
    const second = { sig: [2, 4], notes: x(16, 5) }
    assert.equal(hands([full, first, second, full]), "RR" + "RLR" + "LRLRL" + "RR")
    // The short last bar completes the pickup, but starts on beat 1.
    assert.equal(hands([{ sig: [2, 4], notes: x(16) }, full, { sig: [2, 4], notes: x(16, 7) }]), "LRRRLRLRLR")
    // The bar before was complete in its own meter, or short in another one.
    const odd = { sig: [2, 4], notes: x(16, 3) }
    assert.equal(hands([full, { sig: [5, 16], notes: x(16, 5) }, odd]), "RR" + "RLRLR" + "RLR")
    assert.equal(hands([full, { sig: [3, 4], notes: x(16, 5) }, odd]), "RR" + "RLRLR" + "RLR")
    // Two halves only count on once.
    assert.equal(hands([full, first, second, first]), "RR" + "RLR" + "LRLRL" + "RLR")
})
test("a local time signature uses the staff's own time", () => {
    // 6/8 against 2/4: six local eighths in the time of two quarters.
    const notes = Array.from({ length: 6 }, () => [[1, 12], "x"])
    assert.equal(hands([{ sig: [2, 4], notes }], { local: { sig: [6, 8], stretch: [3, 2] } }), "RLRLRL")
})
test("rows carry every sticking and whether the staff is percussion", () => {
    const bars = [{ sig: [1, 4], notes: beat("xxxx") }]
    const rows = scan(makeScore(bars, { stickings: { 0: ["R"], 2: ["L", "x"] } }))
    assert.equal(JSON.stringify(rows.map(row => row.texts)), '[["R"],[],["L","x"],[]]')
    assert.equal(rows.every(row => row.percussion), true)
    assert.equal(scan(makeScore(bars, { drumset: null })).some(row => row.percussion), false)
})
test("an instrument change is checked at every note", () => {
    const score = makeScore([{ sig: [2, 4], notes: x(4, 2) }])
    score.staves[0].part = { instruments: [{}, {}], instrumentAtTick: tick => ({ drumset: tick ? {} : null }) }
    assert.equal(JSON.stringify(scan(score).map(row => row.percussion)), "[false,true]")
})
test("existing stickings stay unless they are replaced", () => {
    const bars = [{ sig: [1, 4], notes: beat("xxxx") }]
    const rows = scan(makeScore(bars, { stickings: { 0: ["R"], 1: ["R"], 2: ["R", "R"] } }))
    const keep = planNatural(rows, false)
    assert.equal(JSON.stringify([keep.changes.map(c => c.hand), keep.unchanged, keep.skipped]), '[["L"],1,2]')
    assert.equal(keep.reasons["Already has another sticking"], 2)
    const replace = planNatural(rows, true)
    assert.equal(JSON.stringify([replace.changes.map(c => c.hand), replace.unchanged, replace.skipped]), '[["L","R","L"],1,0]')
})
test("an apply writes through the callback, rolls back on failure and verifies", () => {
    const score = makeScore([{ sig: [1, 4], notes: beat("x..x") }], { stickings: { 0: ["L"] } })
    const ends = []
    Object.assign(score, { parts: [], startCmd() {}, endCmd: rollback => ends.push(rollback) })
    const write = change => { change.place.segment.annotations = [{ type: STICKING, track: 0, text: change.hand }] }
    const rows = scan(score)
    const before = snapshot(rows)
    const { changes } = planNatural(rows, true)
    assert.throws(() => apply(score, changes, () => { throw new Error("no") }), /no/)
    assert.equal(apply(score, changes, write), 2)
    assert.deepEqual(ends, [true, false])
    const after = scan(score)
    assert.equal(verify(before, rows, changes, after, [0]), true)
    after[1].texts = ["R"]
    assert.equal(verify(before, rows, changes, after, [0]), false)
})
test("size, formatting and case do not make a right hand wrong", () => {
    const bars = [{ sig: [1, 4], notes: beat("xxxx") }]
    const rows = scan(makeScore(bars, { stickings: { 0: ['<font size="12"/>r'], 1: ["<b>L</b>"], 2: ['<font size="12"/>l'], 3: ["l"] } }))
    const keep = planNatural(rows, false)
    assert.equal(JSON.stringify([keep.changes.length, keep.unchanged, keep.skipped]), "[0,3,1]")
    const { changes } = planNatural(rows, true)
    // Replacing makes them all look the same.
    assert.equal(JSON.stringify(changes.map(c => c.hand)), '["R","L","R","L"]')
    const after = scan(makeScore(bars, { stickings: { 0: ['<font size="12"/>R'], 1: ["L"], 2: ['<font size="12"/>R'], 3: ["L"] } }))
    assert.equal(verify(snapshot(rows), rows, changes, after, [0]), true)
    assert.equal(planNatural(after, true).unchanged, 4)
})
test("a short bar does not continue in a meter of the same length", () => {
    const bars = [{ sig: [3, 4], notes: x(4, 3) }, { sig: [3, 4], notes: x(8) }, { sig: [6, 8], notes: x(8, 5) }]
    assert.equal(hands(bars), "RRR" + "R" + "RLRLR")
})
test("linked staves with different stickings are skipped", () => {
    const score = makeScore([{ sig: [2, 4], notes: x(4, 2) }], { stickings: { 1: ["L"] } })
    score.ntracks = 8
    score.staves.push(score.staves[0])
    for (let s = score.firstMeasure.firstSegment; s; s = s.nextInMeasure) {
        const chord = s.elementAt(0)
        s.elementAt = track => track % 4 ? null : chord
    }
    const all = scan(score, [0, 0])
    assert.equal(JSON.stringify(all.map(row => row.uneven)), "[false,false,true,true]")
    const { changes, reasons } = planNatural(all, true)
    assert.equal(changes.length, 2)
    assert.equal(reasons["Linked staves have different stickings"], 2)
    // The same count is not enough.
    score.firstMeasure.firstSegment.annotations = [[0, "r"], [4, "L"]].map(([track, text]) => ({ type: STICKING, track, text }))
    assert.equal(scan(score, [0, 0]).filter(row => row.uneven).length, 4)
    assert.equal(scan(score, [0, 1]).some(row => row.uneven), false)
})
test("a snapshot notices a staff that stops being percussion", () => {
    const score = makeScore([{ sig: [1, 4], notes: x(4) }])
    const before = snapshot(scan(score))
    score.staves[0].part.instruments[0].drumset = null
    assert.notEqual(snapshot(scan(score)), before)
})
