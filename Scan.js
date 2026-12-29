// MuseScore wraps the same score in different QML objects. Compare their
// underlying identities, including when the active score is a linked part.
function isPart(score) {
    var excerpts = score.excerpts
    for (var i = 0; i < excerpts.length; ++i) {
        var part = excerpts[i].partScore
        if (part && score.is(part))
            return true
    }
    return false
}

// A segment's exact position in ticks. MuseScore rounds segment.tick, so two
// tuplets can have different segments at the same rounded tick.
function exactTick(segment) {
    var at = segment.fraction
    return at ? 1920 * at.numerator / at.denominator : segment.tick
}

// The selected range as plain values, or null without a readable one, so an
// unknown range never edits anything. End bounds are exclusive.
function selectionScope(score) {
    var selection = score.selection
    var staves = score.staves
    if (!selection || selection.isRange !== true || !staves) return null
    var first = selection.startSegment
    var end = selection.endSegment
    // A null end segment is the end of the score. Undefined is unreadable.
    if (!first || end === undefined) return null
    var scope = { startTick: exactTick(first), endTick: end ? exactTick(end) : Infinity,
                  startStaff: selection.startStaff, endStaff: selection.endStaff, hidden: [], linked: false, label: "" }
    if (typeof scope.startStaff !== "number" || typeof scope.endStaff !== "number"
            || typeof scope.startTick !== "number" || !(scope.startTick < scope.endTick)) return null

    var names = []
    for (var i = scope.startStaff; i < scope.endStaff; ++i) {
        var staff = staves[i]
        if (!staff || typeof staff.show !== "boolean") return null
        if (!staff.show || (staff.part && staff.part.show === false))
            scope.hidden.push(i)
        else
            names.push((staff.part && staff.part.partName) || "Staff " + (i + 1))
    }
    if (!names.length) return null
    scope.label = names[0]
    // Shared names collapse only if nothing else lies between them.
    if (names.some(function(name) { return name !== names[0] })) scope.label += " \u2013 " + names[names.length - 1]

    // The end segment can follow a clef or key change in its own measure, so
    // step back to the last segment that is really inside the range.
    var last = end || score.lastSegment
    while (last && exactTick(last) >= scope.endTick) last = last.prev
    var from = measureNumber(first)
    var to = measureNumber(last)
    if (from !== null) scope.label += ", m. " + from + (to !== null && to !== from ? "\u2013" + to : "")

    // MuseScore copies sticking and stem edits to linked staves, even ones
    // the range leaves out.
    function edited(i) { return i >= scope.startStaff && i < scope.endStaff && scope.hidden.indexOf(i) < 0 }
    var groups = linkGroups(score)
    scope.linked = groups.some(function(group, i) {
        return !edited(i) && groups.some(function(other, j) { return other === group && edited(j) })
    })
    return scope
}

// One number per staff. Staves linked within this score share a number.
function linkGroups(score) {
    var staves = score.staves
    var groups = []
    var primaries = []
    for (var i = 0; i < staves.length; ++i) {
        var primary = staves[i].primaryStaff
        var group = i
        for (var j = 0; primary && j < i; ++j) {
            if (primaries[j] && primary.is(primaries[j])) {
                group = groups[j]
                break
            }
        }
        primaries.push(primary)
        groups.push(group)
    }
    return groups
}

function measureNumber(segment) {
    var measure = segment && segment.parent
    return measure && typeof measure.no === "number" ? measure.no + 1 : null
}

// Unreadable positions compare as false, so they are never in scope.
function inScope(row, scope) {
    if (!scope) return false
    var staff = Math.floor(row.track / 4)
    return row.tick >= scope.startTick && row.tick < scope.endTick
        && staff >= scope.startStaff && staff < scope.endStaff
        && scope.hidden.indexOf(staff) < 0
}

// Names from SymId that this MuseScore version lacks. An undefined entry
// would otherwise match any mark whose symbol is unreadable.
function missingSymbols(names) {
    return names.filter(function(name) {
        return typeof SymId === "undefined" || typeof SymId[name] !== "number"
    })
}

function hasMark(chord, above, below) {
    var marks = chord.articulations
    if (!marks || typeof marks.length !== "number")
        return null

    var result = false
    for (var i = 0; i < marks.length; ++i) {
        var symbol = marks[i].symbol
        // Match only the two standalone glyphs, never combined articulations.
        if (symbol === above || symbol === below)
            return true
        if (typeof symbol !== "number")
            result = null
    }
    return result
}

function scan(score) {
    if (typeof Element.STICKING !== "number")
        throw new Error("This MuseScore version does not expose native stickings.")

    // Only the accent modes need these. The uniform modes stay available.
    var noAccents = missingSymbols(["articAccentAbove", "articAccentBelow"]).length > 0
    var noMarcatos = missingSymbols(["articMarcatoAbove", "articMarcatoBelow"]).length > 0
    var entries = []
    // Annotations belong to a segment. Walking it once avoids counting a
    // sticking again for every voice, staff or notehead at the same tick.
    for (var segment = score.firstSegment(); segment; segment = segment.next) {
        var annotations = segment.annotations
        var start = entries.length
        for (var i = 0; i < annotations.length; ++i) {
            var element = annotations[i]
            if (element.type !== Element.STICKING)
                continue

            // A native sticking inherits its chord/rest's exact track.
            // Never borrow a chord from a different voice on the same staff.
            var track = element.track
            var chord = track >= 0 && track < score.ntracks ? segment.elementAt(track) : null
            var accent = null
            var marcato = null
            var reason = ""
            if (!chord || chord.type !== Element.CHORD)
                reason = "No matching chord"
            else if (noAccents)
                reason = "This MuseScore version does not identify regular accents"
            else {
                accent = hasMark(chord, SymId.articAccentAbove, SymId.articAccentBelow)
                if (!noMarcatos)
                    marcato = hasMark(chord, SymId.articMarcatoAbove, SymId.articMarcatoBelow)
                if (accent === null)
                    reason = "Cannot read articulations"
            }
            // Undoing a deletion puts an element last. Sort by track, so that
            // the score still compares as unchanged.
            var at = entries.length
            while (at > start && entries[at - 1].track > track) --at
            entries.splice(at, 0, { element: element, tick: exactTick(segment), track: track, accent: accent, marcato: marcato, reason: reason })
        }
    }
    return entries
}

// Position of every beam member, or null if any cannot be read. All members
// matter, since a beam can pass through a hidden staff between its ends.
function beamSpan(beam) {
    var elements = beam.elements
    if (!elements || !elements.length) return null
    var span = []
    for (var i = 0; i < elements.length; ++i) {
        var element = elements[i]
        // A grace chord's parent is its main chord, whose parent is the segment.
        var parent = element && element.parent
        while (parent && typeof parent.tick !== "number") parent = parent.parent
        if (!parent || typeof element.track !== "number") return null
        span.push({ tick: exactTick(parent), track: element.track })
    }
    return span
}

// MuseScore can drop a beam's own direction when it rebuilds the beam. An
// automatic beam has the direction of its chords if they all agree and it is
// really drawn that way. Grace notes and extra voices can ignore their chords.
function beamDirection(beam, chord) {
    var own = beam.stemDirection
    var elements = beam.elements
    if (own !== Direction.AUTO || chord.stemDirection === Direction.AUTO || !elements
            || chord.up !== (chord.stemDirection === Direction.UP)) return own
    for (var i = 0; i < elements.length; ++i)
        if (elements[i].type === Element.CHORD && elements[i].stemDirection !== chord.stemDirection) return own
    return chord.stemDirection
}

// MuseScore creates no stems on staves that were hidden when the score opened.
function hasStem(chord) {
    if (chord.noStem) return false
    if (chord.stem) return true
    var staff = chord.staff
    return !!staff && staff.show === false && !!chord.duration && chord.duration.ticks < 1920
}

// Spans are only read for rows in scope, since they are slow and only a
// scoped plan needs them.
function stems(score, scope) {
    var rows = []
    var tremolos = {}
    var beams = {}
    // MuseScore gives a beam between two staves no direction. Flag its rows
    // as soon as two members of the last beam seen are on different staves.
    function flagCrossing(beam, chord, row, key) {
        var last = beams[key]
        if (!last || !beam.is(last.beam)) last = beams[key] = { beam: beam, move: chord.staffMove, crosses: false, rows: [] }
        last.rows.push(row)
        if (chord.staffMove !== last.move) last.crosses = true
        if (last.crosses) last.rows.forEach(function(member) { member.crossStaff = true })
    }
    function visit(chord, tick, track, isGrace) {
        var grace = chord.graceNotes
        for (var g = 0; g < grace.length; ++g)
            visit(grace[g], tick, track, true)
        var beam = chord.beam
        var row = { element: chord, tick: tick, track: track, direction: chord.stemDirection,
                    beamDirection: beam ? beamDirection(beam, chord) : null, beamSpan: null, tremoloSpan: null, crossStaff: false }
        if (beam) flagCrossing(beam, chord, row, isGrace ? "grace" + track : track)
        // Both chords of a two-note tremolo share it, and their stem side,
        // even if one of them has no stem.
        var tremolo = scope && chord.tremoloTwoChord
        var first = tremolo && tremolos[track]
        if (first && tremolo.is(first.tremolo))
            row.tremoloSpan = first.row.tremoloSpan = [{ tick: first.row.tick, track: track }, { tick: tick, track: track }]
        if (tremolo) tremolos[track] = { tremolo: tremolo, row: row }
        // Count one stem per chord, including chords without sticking text.
        if (!hasStem(chord)) return
        if (beam && inScope(row, scope)) row.beamSpan = beamSpan(beam)
        rows.push(row)
    }
    for (var segment = score.firstSegment(); segment; segment = segment.next) {
        for (var track = 0; track < score.ntracks; ++track) {
            var chord = segment.elementAt(track)
            if (chord && chord.type === Element.CHORD)
                visit(chord, exactTick(segment), track)
        }
    }
    return rows
}

// Position accents, marcatos, staccatos, tenutos and their combined glyphs.
// Marks that cannot be read carry a reason and are never edited.
function accents(score) {
    var names = ["articAccentAbove", "articAccentBelow",
                 "articMarcatoAbove", "articMarcatoBelow",
                 "articStaccatoAbove", "articStaccatoBelow",
                 "articTenutoAbove", "articTenutoBelow",
                 "articAccentStaccatoAbove", "articAccentStaccatoBelow",
                 "articTenutoAccentAbove", "articTenutoAccentBelow",
                 "articMarcatoStaccatoAbove", "articMarcatoStaccatoBelow",
                 "articMarcatoTenutoAbove", "articMarcatoTenutoBelow",
                 "articTenutoStaccatoAbove", "articTenutoStaccatoBelow"]
    var missing = missingSymbols(names)
    if (missing.length)
        throw new Error("Accent position is unavailable. This MuseScore version does not identify: "
            + missing.join(", ") + ".")
    if (typeof Direction === "undefined" || typeof Direction.AUTO !== "number")
        throw new Error("Accent position is unavailable. This MuseScore version does not expose automatic direction.")
    var symbols = names.map(function(name) { return SymId[name] })
    var rows = []
    function visit(chord, tick, track) {
        var grace = chord.graceNotes
        for (var g = 0; g < grace.length; ++g)
            visit(grace[g], tick, track)
        var marks = chord.articulations
        if (!marks || typeof marks.length !== "number")
            throw new Error("Accent position is unavailable. This MuseScore version does not expose articulations.")
        var start = rows.length
        for (var i = 0; i < marks.length; ++i) {
            var mark = marks[i]
            var known = typeof mark.symbol === "number"
            if (known && symbols.indexOf(mark.symbol) < 0) continue
            var readable = known && typeof mark.articulationAnchor === "number"
                    && typeof mark.direction === "number"
            // Undoing a deletion puts a mark last. Sort by kind, above and
            // below alike, so that the score still compares as unchanged.
            var kind = symbols.indexOf(mark.symbol) >> 1
            var at = rows.length
            while (at > start && rows[at - 1].kind > kind) --at
            rows.splice(at, 0, { element: mark, tick: tick, track: track, kind: kind,
                                 anchor: readable ? mark.articulationAnchor : null,
                                 glyph: readable ? mark.direction : null,
                                 reason: readable ? "" : "Cannot read articulation" })
        }
    }
    for (var segment = score.firstSegment(); segment; segment = segment.next) {
        for (var track = 0; track < score.ntracks; ++track) {
            var chord = segment.elementAt(track)
            if (chord && chord.type === Element.CHORD)
                visit(chord, exactTick(segment), track)
        }
    }
    return rows
}
