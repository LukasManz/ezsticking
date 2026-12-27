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

function regularAccent(chord) {
    var marks = chord.articulations
    if (!marks || typeof SymId === "undefined"
            || typeof SymId.articAccentAbove !== "number"
            || typeof SymId.articAccentBelow !== "number")
        return null

    var result = false
    for (var i = 0; i < marks.length; ++i) {
        var symbol = marks[i].symbol
        // Match only the two standalone glyphs, never combined articulations.
        if (symbol === SymId.articAccentAbove || symbol === SymId.articAccentBelow)
            return true
        if (typeof symbol !== "number")
            result = null
    }
    return result
}

function scan(score) {
    if (typeof Element.STICKING !== "number")
        throw new Error("This MuseScore version does not expose native stickings.")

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
            var reason = ""
            if (!chord || chord.type !== Element.CHORD)
                reason = "No matching chord"
            else {
                accent = regularAccent(chord)
                if (accent === null)
                    reason = "Cannot read articulations"
            }
            entries.push({ element: element, tick: segment.tick, accent: accent, reason: reason })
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
function accents(score) {
    var symbols = [SymId.articAccentAbove, SymId.articAccentBelow,
                   SymId.articMarcatoAbove, SymId.articMarcatoBelow,
                   SymId.articStaccatoAbove, SymId.articStaccatoBelow,
                   SymId.articTenutoAbove, SymId.articTenutoBelow,
                   SymId.articAccentStaccatoAbove, SymId.articAccentStaccatoBelow,
                   SymId.articTenutoAccentAbove, SymId.articTenutoAccentBelow,
                   SymId.articMarcatoStaccatoAbove, SymId.articMarcatoStaccatoBelow,
                   SymId.articMarcatoTenutoAbove, SymId.articMarcatoTenutoBelow,
                   SymId.articTenutoStaccatoAbove, SymId.articTenutoStaccatoBelow]
    var rows = []
    function visit(chord, tick) {
        var grace = chord.graceNotes
        for (var g = 0; g < grace.length; ++g)
            visit(grace[g], tick)
        var marks = chord.articulations
        for (var i = 0; i < marks.length; ++i) {
            var mark = marks[i]
            if (symbols.indexOf(mark.symbol) >= 0)
                rows.push({ element: mark, tick: tick, anchor: mark.articulationAnchor,
                            glyph: mark.direction })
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
