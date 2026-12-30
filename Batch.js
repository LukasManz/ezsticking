// Keep one undo command for the whole operation. A rejected property write
// may be silent in QML, so verify the results before committing.
// Changes with a hand are written by the caller's write function.
function apply(score, changes, write) {
    if (!changes.length) return 0
    checkDrumMaps(score)
    score.startCmd("EzSticking")
    var rollback = true
    try {
        var beams = beamsToWrite(changes)
        beams.forEach(recordMembers)
        for (var i = 0; i < changes.length; ++i) {
            var change = changes[i]
            var element = change.element
            if (change.hand !== undefined) {
                write(change)
                continue
            }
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
            if (change.size !== null) {
                element.fontSize = change.size
                // MuseScore notes the size in the text, but not on a hidden
                // staff. Undoing a later edit would then lose this size.
                if (element.text === change.text)
                    element.text = change.text.replace(/[RLrl](?=(?:\s|<\/[bius]>)*$)/, '<font size="' + change.size + '"/>$&')
            }
            if (!stickingMatches(element, change))
                throw new Error("MuseScore could not update a sticking.")
        }
        beams.forEach(recordMembers)
        rollback = false
    } finally {
        score.endCmd(rollback)
    }
    return changes.length
}

// Each beam whose direction the changes replace, once, as { beam, direction }.
function beamsToWrite(changes) {
    var result = []
    var last = {}
    for (var i = 0; i < changes.length; ++i) {
        var chord = changes[i].element
        var direction = changes[i].direction
        var beam = direction !== undefined && chord.beam
        if (!beam || beam.stemDirection === direction) continue
        var isGrace = chord.parent && chord.parent.type === Element.CHORD
        var key = (isGrace ? "grace" : "") + chord.track
        if (last[key] && beam.is(last[key])) continue
        last[key] = beam
        result.push({ beam: beam, direction: direction })
    }
    return result
}

// Undoing or redoing a beam's direction also overwrites its chords, without a
// record. Layout can also reuse a beam for other chords.
// So record every chord before the first beam, for undo, and after the last
// one, for redo. Writing an equal value records nothing, so go through another.
function recordMembers(write) {
    var members = write.beam.elements
    for (var i = 0; i < members.length; ++i) {
        var chord = members[i]
        if (chord.type !== Element.CHORD) continue
        if (chord.stemDirection === write.direction)
            chord.stemDirection = write.direction === Direction.AUTO ? Direction.UP : Direction.AUTO
        chord.stemDirection = write.direction
    }
}

// Resizing can also reorder nested tags, like <i><b> to <b><i>, and drop a
// font face that a later one replaces.
function sameText(one, other) {
    function parts(text) {
        text = text.replace(/<font face="[^"]*"\s*\/>(?=[\s\S]*<font face=)/g, "")
        var hand = text.search(/[RLrl](?=(?:\s|<\/[bius]>)*$)/)
        return [text.replace(/<[^>]*>/g, "")].concat([text.slice(0, hand), text.slice(hand)].map(function(side) {
            return (side.match(/<[^>]*>/g) || []).sort().join("")
        })).join("|")
    }
    return parts(one) === parts(other)
}

function stickingMatches(element, change) {
    var actual = element.text
    if (typeof actual !== "string") return false
    if (change.size === null) return actual === change.text
    // Resizing can materialize an inline size tag immediately, inside any
    // other formatting.
    actual = actual.replace(/<font size="([0-9.]+)"\s*\/>/, function(tag, size) {
        return Math.abs(Number(size) - change.size) <= 0.001 ? "" : tag
    })
    return sameText(actual, change.text) && Math.abs(element.fontSize - change.size) <= 0.001
}

// Compare a fresh scan with the edit, since layout inside endCmd can still
// alter it. Before is the snapshot taken before writing, rows the scan that
// produced the changes. Rows without a change must be exactly as they were,
// unless they copy a change at the same place on a linked staff. Links holds
// one group number per staff.
function verify(before, rows, changes, after, links) {
    var old = JSON.parse(before)
    var now = JSON.parse(snapshot(after))
    if (now.length !== old.length) return false

    // MuseScore copies a stem direction to linked chords, but not to their beam.
    function matches(i, change, copy) {
        var row = after[i]
        if (change.direction !== undefined)
            return row.direction === change.direction &&
                (copy || row.beamDirection === null || row.beamDirection === change.direction)
        if (change.hand !== undefined)
            // A replaced sticking only keeps its size.
            return row.texts.length === 1 && row.texts[0].replace(/^<font size="[^"]*"\s*\/>/, "") === change.hand
        if (change.anchor !== undefined)
            return row.anchor === change.anchor && row.glyph === Direction.AUTO
        return stickingMatches(row.element, change) &&
            // An inline tag in the text already states the size.
            (change.size !== null || change.text.indexOf("<font size=") >= 0 || now[i][3] === old[i][3])
    }
    function isLinked(i) {
        var staff = Math.floor(now[i][1] / 4)
        return !!links && links.some(function(group, other) { return other !== staff && group === links[staff] })
    }
    function place(i) {
        return [links[Math.floor(now[i][1] / 4)], now[i][0], now[i][1] % 4].join()
    }

    var planned = []
    var copied = {}
    var next = 0
    for (var i = 0; i < now.length; ++i) {
        if (now[i][0] !== old[i][0] || now[i][1] !== old[i][1]) return false
        if (next >= changes.length || changes[next].element !== rows[i].element) continue
        planned[i] = changes[next++]
        if (links) copied[place(i)] = (copied[place(i)] || []).concat([{ change: planned[i], track: now[i][1] }])
    }
    if (next !== changes.length) return false
    for (i = 0; i < now.length; ++i) {
        if (planned[i]) {
            if (!matches(i, planned[i])) return false
        } else if (JSON.stringify(now[i]) !== JSON.stringify(old[i])) {
            // Layout can beam a neighbour differently. Next to a copied chord,
            // a linked beam can also start to agree with its chords.
            if (after[i].direction !== undefined && now[i][2] === old[i][2]
                    && (now[i][3] === Direction.AUTO || isLinked(i))) continue
            if (!links || !(copied[place(i)] || []).some(function(copy) {
                return copy.track !== now[i][1] && matches(i, copy.change, true)
            })) return false
        }
    }
    return true
}

// Snapshot values, since MuseScore's element wrappers reflect live edits.
// Leave out eid: saving assigns it, which is not an edit.
function snapshot(rows) {
    return JSON.stringify(rows.map(function(row) {
        if (row.hand !== undefined)
            return [row.tick, row.track, row.hand, row.texts, row.percussion, row.uneven]
        if (row.direction !== undefined)
            // Layout can regroup automatic beams, which is not an edit either.
            return [row.tick, row.element.track, row.direction, row.beamDirection || Direction.AUTO]
        if (row.anchor !== undefined)
            return [row.tick, row.element.track, row.anchor, row.glyph, row.reason]
        return [row.tick, row.element.track, row.element.text,
                row.element.fontSize, row.accent, row.marcato, row.reason]
    }))
}

// Missing API data must block an edit. Treating it as safe would let layout
// redraw notes that were never checked.
function need(available, name) {
    if (!available)
        throw new Error("This MuseScore version does not expose " + name
            + ", so EzSticking cannot check that percussion notes stay in place.")
}

// Layout skips a part only when all its staves are hidden. Unknown means shown.
function isHidden(part) {
    var staves = part.staves
    if (!staves || !staves.length) return false
    for (var i = 0; i < staves.length; ++i)
        if (!staves[i] || staves[i].show !== false) return false
    return true
}

// During layout MuseScore derives percussion heads and staff lines from the
// current drum map, even after a text-only change. MuseScore 4.7 also swaps
// the map without a layout when a sound is missing, so notes on screen can
// still follow the old map. Detect conflicts BEFORE startCmd: layout itself
// can run during endCmd, too late for rollback. The error's details list
// every conflict, one per entry.
function checkDrumMaps(score) {
    need(typeof Element.CHORD === "number", "chords")
    var parts = score.parts
    need(parts && typeof parts.length === "number", "parts")
    var percussion = []
    for (var i = 0; i < parts.length; ++i) {
        var part = parts[i]
        if (isHidden(part)) continue
        var instruments = part.instruments
        need(instruments && instruments.length, "instruments")
        for (var j = 0; j < instruments.length; ++j) {
            // Pitched instruments report null. Undefined means unreadable.
            need(instruments[j].drumset !== undefined, "drum maps")
            if (instruments[j].drumset) {
                need(typeof part.startTrack === "number" && typeof part.endTrack === "number", "part tracks")
                need(typeof part.instrumentAtTick === "function", "instrument changes")
                percussion.push(part)
                break
            }
        }
    }
    if (!percussion.length) return

    var conflicts = {}
    for (var seg = score.firstSegment(); seg; seg = seg.next) {
        for (var p = 0; p < percussion.length; ++p) {
            var current = percussion[p]
            var map = undefined
            for (var track = current.startTrack; track < current.endTrack; ++track) {
                var chord = seg.elementAt(track)
                if (!chord) continue
                need(typeof chord.type === "number", "element types")
                if (chord.type !== Element.CHORD) continue
                if (map === undefined) {
                    var instrument = current.instrumentAtTick(seg.tick)
                    map = instrument ? instrument.drumset : undefined
                    need(map !== undefined, "drum maps")
                    need(!map || (typeof map.isValid === "function" && typeof map.line === "function"
                        && typeof map.noteHead === "function"), "drum map entries")
                }
                if (!map) break
                checkChord(chord, map, track, seg, conflicts)
            }
        }
    }

    var keys = Object.keys(conflicts)
    if (!keys.length) return
    var total = 0
    var lines = []
    for (var k = 0; k < keys.length; ++k) {
        var row = conflicts[keys[k]]
        total += row.count
        lines.push(keys[k] + " (" + row.count + "×, first in measure " + row.measure + ")")
    }
    var error = new Error("The active drum map does not match " + total
        + (total === 1 ? " note" : " notes") + " in this score, so any edit could move or redraw them.\n"
        + "To fix this, open the percussion panel, choose Customize kit → Load… and pick the original kit's .drm file. "
        + "Then run EzSticking again. Do not save over this score before restoring the map.")
    error.details = lines
    throw error
}

// The plugin API does not name the custom group. It leaves out some others too,
// like the Swiss rudiments, so those also count as custom here. That can block
// an edit that is safe, but never lets an unsafe one through.
function isCustomHead(group) {
    need(typeof NoteHeadGroup !== "undefined" && typeof NoteHeadGroup.HEAD_NORMAL === "number", "notehead groups")
    for (var name in NoteHeadGroup)
        if (name !== "HEAD_CUSTOM" && NoteHeadGroup[name] === group) return false
    return true
}

function checkChord(chord, map, track, segment, conflicts) {
    var grace = chord.graceNotes
    need(grace && typeof grace.length === "number", "grace notes")
    for (var g = 0; g < grace.length; ++g)
        checkChord(grace[g], map, track, segment, conflicts)
    var notes = chord.notes
    need(notes && typeof notes.length === "number", "chord notes")
    for (var n = 0; n < notes.length; ++n) {
        var note = notes[n]
        var pitch = note.pitch
        need(typeof pitch === "number" && typeof note.line === "number"
            && typeof note.headGroup === "number", "note pitches, staff lines and noteheads")
        var problem = ""
        if (!map.isValid(pitch)) {
            // Layout moves unmapped notes to line 0 unless fixed. Custom head
            // symbols live in the map, so losing the entry redraws them anywhere.
            if (isCustomHead(note.headGroup) || (!note.fixed && note.line !== 0))
                problem = "missing from the map"
        } else if (!note.fixed) {
            if (note.line !== map.line(pitch))
                problem = "staff line " + note.line + " would become " + map.line(pitch)
            if (note.headGroup !== map.noteHead(pitch))
                problem += (problem ? ", " : "") + "notehead would change"
        }
        if (!problem) continue
        var key = "Staff " + (Math.floor(track / 4) + 1) + ", MIDI " + pitch + ": " + problem
        if (!conflicts[key]) conflicts[key] = { count: 0, measure: segment.parent.no + 1 }
        ++conflicts[key].count
    }
}
