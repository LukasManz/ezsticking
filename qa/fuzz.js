// Sent to the dialog by fuzz.py, which runs qa.run(seed, steps). The checks
// here deliberately share no planning code with the plugin.
qa.names = { dirs: [Direction.UP, Direction.DOWN, Direction.AUTO] }
qa.marks = ["Accent", "Marcato", "Staccato", "Tenuto", "AccentStaccato", "TenutoAccent", "MarcatoStaccato", "MarcatoTenuto", "TenutoStaccato"]
    .reduce(function(all, n) { return all.concat([SymId["artic" + n + "Above"], SymId["artic" + n + "Below"]]) }, [])
// Everything the plugin may touch, plus what it must leave alone.
qa.state = function() {
    var out = { chords: [], sticks: [] }
    for (var seg = curScore.firstSegment(); seg; seg = seg.next) {
        for (var i = 0; i < seg.annotations.length; ++i) {
            var a = seg.annotations[i], c = seg.elementAt(a.track)
            var syms = c && c.type === Element.CHORD ? Array.from(c.articulations).map(function(x) { return x.symbol }) : null
            if (a.type === Element.STICKING) out.sticks.push({ tick: seg.tick, track: a.track, text: a.text.replace(/<font size="[^"]*"\/>/, ""), size: Number((/size="([^"]*)"/.exec(a.text) || [0, a.fontSize])[1]),
                hit: !syms ? null : syms.some(function(s) { return qa.marks.indexOf(s) >= 0 && qa.marks.indexOf(s) < 4 }) })
        }
        for (var t = 0; t < curScore.ntracks; ++t) {
            var e = seg.elementAt(t)
            if (!e || e.type !== Element.CHORD) continue
            Array.from(e.graceNotes).concat([e]).forEach(function(c) {
                var b = c.beam
                out.chords.push({ tick: seg.tick, track: t, dir: c.stemDirection, up: c.stem ? c.up : null, beam: b ? b.stemDirection : null, noStem: c.noStem, lone: !b && c.beamMode !== 0, // MuseScore redraws a chord joined to nothing late, also for its own Flip command.
                    span: b ? Array.from(b.elements).map(function(m) { var p = m.parent; while (p.tick === undefined) p = p.parent; return [p.tick, m.track] }) : null,
                    trem: !!c.tremoloTwoChord, cross: !!b && Array.from(b.elements).some(function(m) { return m.type === Element.CHORD && m.staffMove !== c.staffMove }),
                    notes: Array.from(c.notes).map(function(n) { return [n.pitch, n.line, n.headGroup] }),
                    marks: Array.from(c.articulations).map(function(m) { return { s: qa.marks.indexOf(m.symbol) >> 1, sym: m.symbol, a: m.articulationAnchor, d: m.direction } }) })
            })
        }
    }
    return out
}
// MuseScore only redraws some things in a later layout, whoever edits the
// score: beams over a barline, notes joined to nothing, and the glyph of an
// automatic mark. Leave those derived values out of a comparison.
qa.late = function(c) { return c.lone || !!c.span && c.span.some(function(p) { return Math.floor(p[0] / 1920) !== Math.floor(c.span[0][0] / 1920) }) }
qa.settled = function(c, other) {
    var out = JSON.parse(JSON.stringify(c))
    if (qa.late(c) || qa.late(other)) out.up = out.beam = out.span = out.lone = null
    out.marks.forEach(function(m) { if (m.a === 2 && m.s >= 0) m.sym = m.s })
    return out
}
qa.groups = function() { return Scan.linkGroups(curScore) }
qa.differs = function(a, b) { a = JSON.parse(a); b = JSON.parse(b); return a.map(function(x, i) { return [x, b[i]] }).filter(function(p) { return JSON.stringify(p[0]) !== JSON.stringify(p[1]) }) }
qa.pick = function(list) { return list[Math.floor(qa.rnd() * list.length)] }
qa.fail = function(what, detail) { throw new Error("FUZZ " + what + " " + JSON.stringify(detail).slice(0, 1500) + " history " + JSON.stringify(qa.history.slice(-8))) }
// Undoing a deletion puts the sticking back at the end of its segment.
qa.sorted = function(state) {
    return { chords: state.chords, sticks: state.sticks.map(function(x) { return [x.tick * 1000 + x.track, JSON.stringify(x), x] })
        .sort(function(a, b) { return a[0] - b[0] || (a[1] < b[1] ? -1 : 1) }).map(function(x) { return x[2] }) }
}
qa.same = function(a, b, what) {
    a = qa.sorted(a); b = qa.sorted(b);
    ["chords", "sticks"].forEach(function(k) {
        if (a[k].length !== b[k].length) qa.fail(what + " count " + k, [a[k].length, b[k].length])
        a[k].forEach(function(x, i) {
            var y = b[k][i], chord = k === "chords"
            if (JSON.stringify(chord ? qa.settled(x, y) : x) !== JSON.stringify(chord ? qa.settled(y, x) : y)) qa.fail(what, [x, y])
        })
    })
}
// Check one Apply: what had to change did, and nothing else.
qa.check = function(old, now, op, range) {
    var groups = qa.groups(), staves = curScore.staves
    function inside(x) {
        if (!range) return true
        var s = x.track >> 2
        return x.tick >= range[0] && x.tick < range[1] && s >= range[2] && s < range[3] && staves[s].show && staves[s].part.show
    }
    function copied(x) { // On a linked staff whose twin is in range.
        var s = x.track >> 2
        return groups.some(function(g, i) { return i !== s && g === groups[s] && inside({ tick: x.tick, track: i * 4 + x.track % 4 }) })
    }
    if (old.sticks.length !== now.sticks.length || old.chords.length !== now.chords.length) qa.fail("element count", op)
    old.sticks.forEach(function(x, i) {
        var y = now.sticks[i], bare = x.text.replace(/<[^>]*>/g, ""), want = JSON.parse(JSON.stringify(x))
        var hand = /^\s*[RLrl]\s*$/.test(bare)
        if (op.tab === 0 && hand && (inside(x) || copied(x)) && !(op.mode >= 2 && x.hit === null)) {
            want.text = op.mode === 1 || (op.mode === 2 && !x.hit) ? bare.toLowerCase() : bare.toUpperCase()
            if (op.size !== null) want.size = op.mode === 3 && x.hit ? Math.round((op.size + op.extra) * 10) / 10 : op.size
            if (y.text.replace(/<[^>]*>/g, "") !== want.text || Math.abs(y.size - want.size) > .001) qa.fail("sticking", [x, y, want, op])
            // Tags other than size must survive.
            var tags = function(s) { return (s.match(/<[^>]*>/g) || []).filter(function(t) { return t.indexOf("size") < 0 }).join("") }
            if (tags(x.text) !== tags(y.text)) qa.fail("markup", [x, y])
        } else if (JSON.stringify(x) !== JSON.stringify(y)) qa.fail("sticking out of scope", [x, y, op])
    })
    var skipped = 0
    old.chords.forEach(function(x, i) {
        var y = now.chords[i]
        if (JSON.stringify([x.notes, x.noStem, x.tick, x.track]) !== JSON.stringify([y.notes, y.noStem, y.tick, y.track])) qa.fail("music", [x, y])
        if (op.tab === 1 && (inside(x) || copied(x)) && !x.noStem) {
            var cut = x.cross || x.span && !x.span.every(function(p) { return inside({ tick: p[0], track: p[1] }) || copied({ tick: p[0], track: p[1] }) })
            if (y.dir !== op.value) {
                if (!cut && !x.trem && x.up !== null) qa.fail("stem", [x, y, op])
                ++skipped
                if (x.dir !== y.dir || !qa.late(x) && x.up !== y.up) qa.fail("skipped stem moved", [x, y, op])
            } else if (inside(x) && !cut && !qa.late(x) && !qa.late(y) && op.value !== Direction.AUTO && y.up !== null && y.up !== (op.value === Direction.UP)) qa.fail("stem side", [x, y, op])
        } else if (op.tab === 1 && x.noStem && x.span) { // Follows its beam, with nothing visible to change.
            if (y.dir !== x.dir && y.dir !== op.value) qa.fail("stemless", [x, y, op])
        } else if (x.dir !== y.dir || !(qa.late(x) || qa.late(y)) && (x.up !== y.up || x.beam !== y.beam)) qa.fail("stem out of scope", [x, y, op])
        x.marks.forEach(function(m, j) {
            var n = y.marks[j]
            if (op.tab === 2 && inside(x) && m.s >= 0) {
                if (n.s !== m.s || n.a !== op.value || n.d !== Direction.AUTO) qa.fail("mark", [m, n, op])
            } else if (n.a !== m.a || n.d !== m.d || n.s !== m.s) qa.fail("mark out of scope", [m, n, op])
        })
    })
}
// Natural sticking adds and removes stickings, so compare them per place. The
// hands themselves are checked by natural_fuzz.py.
qa.bare = function(s) { return s.text.replace(/<[^>]*>/g, "").trim() }
qa.checkNatural = function(old, now, op, range, rows) {
    var groups = qa.groups(), staves = curScore.staves, want = {}
    old.sticks.forEach(function(s) { var k = s.tick + "," + s.track; (want[k] = want[k] || []).push(qa.bare(s)) })
    rows.forEach(function(r) {
        var staff = r.track >> 2
        if (range ? !(r.tick >= range[0] && r.tick < range[1] && staff >= range[2] && staff < range[3] && staves[staff].show && staves[staff].part.show) : !r.percussion) return
        if (r.texts.length && !op.replace || r.texts.length === 1 && (op.replace ? r.texts[0].replace(/^<font size="[^"]*"\s*\/>/, "")
                : r.texts[0].replace(/<[^>]*>/g, "").trim().toUpperCase()) === r.hand) return
        groups.forEach(function(g, i) { if (g === groups[staff]) want[r.tick + "," + (i * 4 + r.track % 4)] = [r.hand] })
    })
    var got = {}
    now.sticks.forEach(function(s) { var k = s.tick + "," + s.track; (got[k] = got[k] || []).push(qa.bare(s)) })
    Object.keys(Object.assign({}, want, got)).forEach(function(k) {
        if (JSON.stringify((want[k] || []).sort()) !== JSON.stringify((got[k] || []).sort())) qa.fail("natural", [k, want[k], got[k], op])
    })
    qa.same({ chords: old.chords, sticks: [] }, { chords: now.chords, sticks: [] }, "natural music")
}
qa.select = function() {
    var ticks = [], last = curScore.lastSegment.tick
    for (var s = curScore.firstSegment(); s; s = s.next) if (s.segmentType === Segment.ChordRest && ticks[ticks.length - 1] !== s.tick) ticks.push(s.tick)
    var a = Math.floor(qa.rnd() * ticks.length), b = a + 1 + Math.floor(qa.rnd() * (ticks.length - a)), end = b < ticks.length ? ticks[b] : last + 1
    var s0 = Math.floor(qa.rnd() * curScore.nstaves), s1 = s0 + 1 + Math.floor(qa.rnd() * (curScore.nstaves - s0))
    curScore.startCmd("select"); curScore.selection.selectRange(ticks[a], end, s0, s1); curScore.endCmd()
    if (!curScore.selection.isRange) return null
    return [ticks[a], end, s0, s1]
}
qa.run = function(seed, steps) {
    var x = seed * 7919 + 13
    qa.rnd = function() { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648 }
    qa.history = []
    applied = []
    var stack = [], pos = 0, count = 0, tainted = false   // our model of the undo stack
    var until = Date.now() + 8000
    for (var n = 0; n < steps && Date.now() < until; ++n) {
        var kind = qa.rnd()
        if (kind < .55) {
            var op = { tab: qa.pick([0, 1, 2, 4]), size: null }
            tabs.currentIndex = op.tab
            op.entire = qa.rnd() < .3
            if (op.entire) entireScore.checked = true; else selectionOnly.checked = true
            var range = op.entire ? null : qa.select()
            if (!op.entire && !range) continue
            if (op.tab === 0) {
                op.mode = Math.floor(qa.rnd() * 4); modeChoices.itemAt(op.mode).clicked()
                resizeBox.checked = qa.rnd() < .4
                op.extra = qa.pick([.1, .5, 1, 4]); extraField.text = String(op.extra)
                baseField.text = String(op.base = qa.pick([1, 8.5, 9, 10, 12, 33.3]))
                op.size = op.mode === 3 || resizeBox.checked ? op.base : null
            } else if (op.tab === 4) replaceBox.checked = op.replace = qa.rnd() < .5
            else {
                op.v = Math.floor(qa.rnd() * 3)
                if (op.tab === 1) { op.value = qa.names.dirs[op.v]; [root.stemUp, down, autoStems][op.v].checked = true }
                else { op.value = op.v; [root.markAbove, below, autoAnchor][op.v].checked = true }
            }
            op.range = range
            qa.history.push(op)
            root.loadScore()
            if (issue) qa.fail("issue " + issue, op)
            if (!preview || !preview.changes.length) continue
            var before = qa.state()
            var rows = op.tab === 4 ? Natural.scan(curScore).map(function(r) { return { tick: r.place.segment.tick, track: r.track, hand: r.hand, texts: r.texts, percussion: r.percussion } }) : null
            applyButton.clicked()
            var after = qa.state()
            // A pitched beam joined to nothing goes by voice and refuses a
            // direction. The dialog must then say that the result differs.
            var refused = op.tab === 1 && op.value && after.chords.some(function(c) { return c.beam === 0 && !c.cross && c.dir === op.value && c.up !== null && c.up !== (op.value === Direction.UP) && !qa.late(c) })
            if (refused && !showingResult) return count
            if (rows) qa.checkNatural(before, after, op, range, rows)
            else qa.check(before, after, op, range)
            if (issue || !showingResult) qa.fail("apply said: " + issue + notice, [op, qa.differs(qa.compared[0], qa.compared[1]).filter(function(d) { return op.tab !== 1 || d[1][2] !== op.value || d[0][2] === op.value })])
            if (preview && preview.changes.length) qa.fail("not idempotent", preview.changes.length)
            stack.length = pos; stack.push([before, after]); ++pos; ++count
        } else if (kind < .7 && pos) {
            qa.history.push("cmd undo"); cmd("action://notation/undo"); --pos; qa.same(stack[pos][0], qa.state(), "undo")
            tainted = true   // The dialog's history may now be stale, so it may refuse.
        } else if (kind < .82 && pos < stack.length) {
            qa.history.push("cmd redo"); cmd("action://notation/redo"); qa.same(stack[pos][1], qa.state(), "redo"); ++pos
            tainted = true   // The dialog's history may now be stale, so it may refuse.
        } else if (undoButton.enabled) {
            qa.history.push("dialog undo")
            var was = qa.state(), entry = applied[applied.length - 1]
            tabs.currentIndex = entry.tab
            var differs = qa.differs(entry.after, Batch.snapshot(root.readScore()))
            undoApply()
            if (notice === "Last Apply undone.") { --pos; qa.same(stack[pos][0], qa.state(), "dialog undo") }
            else { if (!tainted) qa.fail("dialog undo refused", [differs.slice(0, 3), entry.tab]); qa.same(was, qa.state(), "refused undo") }
            if (!applied.length) tainted = false
        }
    }
    while (pos) { cmd("action://notation/undo"); --pos }
    if (stack.length) qa.same(stack[0][0], qa.state(), "unwind")
    return count
}
// Random keys on the Turbo tab, against a model of the letters per note.
qa.turbo = function(seed, steps) {
    var x = seed * 104729 + 7
    qa.rnd = function() { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648 }
    qa.history = []
    tabs.currentIndex = 3
    var stack = [], pos = 0, edits = 0, places = [], at = 0, end = false
    // Undo keys need real focus, so they are sent as commands here.
    function press(key, text) {
        typeKey({ key: key, text: text || "", modifiers: 0, isAutoRepeat: false, accepted: false,
                  matches: function() { return false } })
    }
    function here() {
        var p = Turbo.position(curScore)
        return p ? places.findIndex(function(q) { return q[0] === p.segment.tick && q[1] === p.track }) : -1
    }
    function start() {
        var notes = []
        for (var s = curScore.firstSegment(); s; s = s.next) for (var t = 0; t < curScore.ntracks; ++t) {
            var c = s.elementAt(t), st = curScore.staves[t >> 2]
            if (c && c.type === Element.CHORD && st.show && st.part.show) notes.push([c, t])
        }
        if (!notes.length) return false
        var pick = qa.pick(notes), track = pick[1]
        places = []
        for (s = curScore.firstSegment(); s; s = s.next) { c = s.elementAt(track); if (c && c.type === Element.CHORD) places.push([s.tick, track]) }
        curScore.startCmd("click"); curScore.selection.select(qa.pick(Array.from(pick[0].notes))); curScore.endCmd()
        startTurbo()
        at = here(); end = false
        if (notice || at < 0) qa.fail("turbo start " + notice, at)
        return true
    }
    if (!start()) return 0
    var until = Date.now() + 8000
    for (var n = 0; n < steps && Date.now() < until; ++n) {
        var kind = qa.rnd(), old = qa.state(), want = JSON.parse(JSON.stringify(old)), next = at, edited = false, was = end
        var linked = qa.groups()
        function twin(s) { return places[at] && s.track % 4 === places[at][1] % 4 && linked[s.track >> 2] === linked[places[at][1] >> 2] }
        function write(i, letter) { // Expected letters at a place and its linked copies.
            var tick = places[i][0], seen = {}
            want.sticks = want.sticks.filter(function(s) {
                if (s.tick !== tick || !twin(s)) return true
                if (!letter || seen[s.track]) return false
                return seen[s.track] = true
            })
            want.sticks.forEach(function(s) { if (s.tick === tick && twin(s)) s.text = letter })
            return !!Object.keys(seen).length || !letter
        }
        var fresh = false
        if (kind < .5) {
            var letter = qa.pick(["R", "L", "r", "l"])
            qa.history.push(letter)
            if (!(end && at === places.length - 1 && old.sticks.some(function(s) { return s.tick === places[at][0] && s.track === places[at][1] }))) {
                fresh = !write(at, letter); edited = true
                end = at === places.length - 1
                next = Math.min(at + 1, places.length - 1)
            }
            press(0, letter)
        } else if (kind < .62) { qa.history.push("back"); if (end) { write(at, ""); edited = true } else if (at) { write(at - 1, ""); next = at - 1; edited = true } end = false; press(Qt.Key_Backspace) }
        else if (kind < .7) { qa.history.push("left"); if (!end) next = Math.max(0, at - 1); end = false; press(Qt.Key_Left) }
        else if (kind < .78) { qa.history.push("right"); if (at < places.length - 1) { ++next; end = false } press(Qt.Key_Right) }
        else if (kind < .88 && pos) { qa.history.push("undo"); cmd("action://notation/undo"); --pos; qa.same(stack[pos][0], qa.state(), "turbo undo"); start(); continue }
        else if (kind < .94 && pos < stack.length) { qa.history.push("redo"); cmd("action://notation/redo"); qa.same(stack[pos][1], qa.state(), "turbo redo"); ++pos; start(); continue }
        else { qa.history.push("click"); start(); continue }
        var now = qa.state()
        if (notice) qa.fail("turbo stopped: " + notice, [places[at], old.sticks.filter(function(s) { return s.tick === places[at][0] })])
        if (here() !== next) qa.fail("turbo position", [at, next, here(), places.length])
        var plain = function(s) { return s.map(function(x) { return [x.tick, x.track, x.text].join() }).sort() }
        if (fresh) { // A new sticking, on every linked staff.
            var added = now.sticks.filter(function(s) { return s.tick === places[at][0] && twin(s) })
            if (!added.length || added.some(function(s) { return s.text !== letter })) qa.fail("turbo new letter", [letter, added])
            now = { chords: now.chords, sticks: now.sticks.filter(function(s) { return added.indexOf(s) < 0 }) }
        }
        if (JSON.stringify(plain(now.sticks)) !== JSON.stringify(plain(want.sticks))) qa.fail("turbo letters", [places[at], plain(now.sticks).filter(function(s) { return plain(want.sticks).indexOf(s) < 0 }), plain(want.sticks).filter(function(s) { return plain(now.sticks).indexOf(s) < 0 })])
        qa.same({ chords: old.chords, sticks: [] }, { chords: now.chords, sticks: [] }, "turbo music")
        var full = qa.state()
        if (JSON.stringify(full.sticks) !== JSON.stringify(old.sticks)) { stack.length = pos; stack.push([old, full]); ++pos; ++edits }
        at = next
    }
    while (pos) { cmd("action://notation/undo"); --pos }
    if (stack.length) qa.same(stack[0][0], qa.state(), "turbo unwind")
    return edits
}
return "ready"
