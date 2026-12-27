// Keep one undo command for the whole operation. A rejected property write
// may be silent in QML, so verify the results before committing.
function apply(score, changes) {
    if (!changes.length) return 0
    checkDrumMaps(score)
    score.startCmd("EzSticking")
    var rollback = true
    try {
        for (var i = 0; i < changes.length; ++i) {
            var change = changes[i]
            var element = change.element
            if (change.direction !== undefined) {
                // An explicit beam direction overrides its chords. Shared
                // beams need just one write, even across multiple stems.
                var beam = element.beam
                if (beam && beam.stemDirection !== change.direction)
                    beam.stemDirection = change.direction
                if (element.stemDirection !== change.direction)
                    element.stemDirection = change.direction
                if (element.stemDirection !== change.direction ||
                        (beam && beam.stemDirection !== change.direction))
                    throw new Error("MuseScore could not update a stem.")
                continue
            }
            if (change.anchor !== undefined) {
                // The anchor moves the mark. Direction only swaps its glyph,
                // so set it to auto and let the glyph follow the anchor.
                element.articulationAnchor = change.anchor
                element.direction = Direction.AUTO
                if (element.articulationAnchor !== change.anchor || element.direction !== Direction.AUTO)
                    throw new Error("MuseScore could not move an articulation.")
                continue
            }
            if (element.text !== change.text) element.text = change.text
            if (change.size !== null) element.fontSize = change.size
            // Resizing can materialize an inline size tag immediately.
            var actual = element.text
            if (change.size !== null)
                actual = actual.replace(/^<font size="([0-9.]+)"\s*\/>/, function(tag, size) {
                    return Math.abs(Number(size) - change.size) <= 0.001 ? "" : tag
                })
            if (actual !== change.text ||
                (change.size !== null && (!isFinite(element.fontSize) || Math.abs(element.fontSize - change.size) > 0.001))) {
                throw new Error("MuseScore could not update a sticking.")
            }
        }
        rollback = false
    } finally {
        score.endCmd(rollback)
    }
    return changes.length
}

// Snapshot values, since MuseScore's element wrappers reflect live edits.
function snapshot(rows) {
    return JSON.stringify(rows.map(function(row) {
        if (row.direction !== undefined)
            return [row.element.eid, row.tick, row.element.track, row.direction, row.beamDirection]
        if (row.anchor !== undefined)
            return [row.element.eid, row.tick, row.element.track, row.anchor, row.glyph]
        return [row.element.eid, row.tick, row.element.track, row.element.text,
                row.element.fontSize, row.accent, row.reason]
    }))
}

// During layout MuseScore derives percussion heads and staff lines from the
// current drum map, even after a text-only change. Detect conflicts BEFORE
// startCmd: layout itself can run during endCmd, too late for rollback.
function checkDrumMaps(score) {
    var parts = score.parts
    var percussion = []
    for (var i = 0; i < parts.length; ++i) {
        var part = parts[i]
        var instruments = part.instruments
        for (var j = 0; j < instruments.length; ++j) {
            if (instruments[j].drumset) {
                percussion.push(part)
                break
            }
        }
    }
    if (!percussion.length) return

    for (var seg = score.firstSegment(); seg; seg = seg.next) {
        for (var p = 0; p < percussion.length; ++p) {
            var current = percussion[p]
            var map = undefined
            for (var track = current.startTrack; track < current.endTrack; ++track) {
                var chord = seg.elementAt(track)
                if (!chord || chord.type !== Element.CHORD) continue
                if (map === undefined)
                    map = current.instrumentAtTick(seg.tick).drumset
                if (!map) break
                checkChord(chord, map, track, seg.tick)
            }
        }
    }
}

function checkChord(chord, map, track, tick) {
    var grace = chord.graceNotes
    for (var g = 0; g < grace.length; ++g)
        checkChord(grace[g], map, track, tick)
    var notes = chord.notes
    for (var n = 0; n < notes.length; ++n) {
        var note = notes[n]
        var pitch = note.pitch
        var unsafe = map.isValid(pitch)
            ? !note.fixed && (note.headGroup !== map.noteHead(pitch) || note.line !== map.line(pitch))
            : note.line !== 0
        if (unsafe) {
            throw new Error("No changes made. The drum map could change a notehead or staff position on staff "
                + (Math.floor(track / 4) + 1) + " at tick " + tick + " (MIDI " + pitch
                + "). Check the percussion mapping before applying.")
        }
    }
}
