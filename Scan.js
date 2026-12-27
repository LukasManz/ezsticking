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
            entries.push({ element: element, tick: segment.tick, accent: accent, marcato: marcato, reason: reason })
        }
    }
    return entries
}

function stems(score) {
    var rows = []
    function visit(chord, tick) {
        var grace = chord.graceNotes
        for (var g = 0; g < grace.length; ++g)
            visit(grace[g], tick)
        // Count one stem per chord, including chords without sticking text.
        if (chord.noStem || !chord.stem) return
        var beam = chord.beam
        rows.push({ element: chord, tick: tick, direction: chord.stemDirection,
                    beamDirection: beam ? beam.stemDirection : null })
    }
    for (var segment = score.firstSegment(); segment; segment = segment.next) {
        for (var track = 0; track < score.ntracks; ++track) {
            var chord = segment.elementAt(track)
            if (chord && chord.type === Element.CHORD)
                visit(chord, segment.tick)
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
    function visit(chord, tick) {
        var grace = chord.graceNotes
        for (var g = 0; g < grace.length; ++g)
            visit(grace[g], tick)
        var marks = chord.articulations
        if (!marks || typeof marks.length !== "number")
            throw new Error("Accent position is unavailable. This MuseScore version does not expose articulations.")
        for (var i = 0; i < marks.length; ++i) {
            var mark = marks[i]
            var known = typeof mark.symbol === "number"
            if (known && symbols.indexOf(mark.symbol) < 0) continue
            var readable = known && typeof mark.articulationAnchor === "number"
                    && typeof mark.direction === "number"
            rows.push({ element: mark, tick: tick,
                        anchor: readable ? mark.articulationAnchor : null,
                        glyph: readable ? mark.direction : null,
                        reason: readable ? "" : "Cannot read articulation" })
        }
    }
    for (var segment = score.firstSegment(); segment; segment = segment.next) {
        for (var track = 0; track < score.ntracks; ++track) {
            var chord = segment.elementAt(track)
            if (chord && chord.type === Element.CHORD)
                visit(chord, segment.tick)
        }
    }
    return rows
}
