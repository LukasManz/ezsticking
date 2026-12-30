// Turbo sticking keeps no cursor. The selected note in the score is the
// position, so clicks and undo can never leave the two out of step.

// The selected rest or the selected note's main chord as { segment, track }, or null.
function position(score) {
    var selection = score.selection
    var elements = selection && !selection.isRange ? selection.elements : null
    if (!elements || elements.length !== 1) return null
    if (elements[0].type === Element.REST) return { segment: elements[0].parent, track: elements[0].track }
    if (elements[0].type !== Element.NOTE) return null
    var chord = elements[0].parent
    // A grace chord hangs off its main chord, not off a segment.
    if (chord.parent.type === Element.CHORD) chord = chord.parent
    return { segment: chord.parent, track: chord.track }
}

// The nearest chord before or after a place in the same voice, or null. Rests
// count too if asked.
function step(place, forward, rests) {
    var segment = place.segment
    while ((segment = forward ? segment.next : segment.prev)) {
        var element = segment.elementAt(place.track)
        if (element && (element.type === Element.CHORD || rests && element.type === Element.REST))
            return { segment: segment, track: place.track }
    }
    return null
}

// Whether no struck chord follows. A tie over the last bar line does not count.
function isLast(place) {
    while ((place = step(place, true)))
        if (!isTied(place.segment.elementAt(place.track))) return false
    return true
}

// The selected note's place if it is the last one, or null.
function lastPlace(score) {
    var place = position(score)
    return place && isLast(place) ? place : null
}

// A note can have several stickings.
function stickingsAt(place) {
    var annotations = place.segment.annotations
    var result = []
    for (var i = 0; i < annotations.length; ++i)
        if (annotations[i].type === Element.STICKING && annotations[i].track === place.track)
            result.push(annotations[i])
    return result
}

function stickingAt(place) {
    return stickingsAt(place)[0] || null
}

// Chords cannot be selected, so select a note of the chord.
function select(score, place) {
    var element = place.segment.elementAt(place.track)
    var note = element.type === Element.CHORD ? element.notes[0] : element
    if (!score.selection.select(note)) throw new Error("MuseScore could not select the note.")
    return note
}

function cursorAt(score, place) {
    var cursor = score.newCursor()
    cursor.track = place.track
    cursor.rewindToTick(place.segment.tick)
    // Another voice's tuplet can round to the same tick. Start earlier then.
    if (!cursor.segment || !cursor.segment.is(place.segment)) {
        cursor.rewindToTick(Math.max(0, place.segment.tick - 2))
        while (cursor.segment && !cursor.segment.is(place.segment) && cursor.tick <= place.segment.tick) cursor.next()
        if (!cursor.segment || !cursor.segment.is(place.segment)) throw new Error("MuseScore could not find the note.")
    }
    return cursor
}

// Set the only sticking at a place, or delete all if text is empty. Call it
// inside an undo command and roll that back if this throws.
function write(score, api, place, text) {
    var elements = stickingsAt(place)
    // Undo adds them back in reverse, so start at the end to keep their order.
    for (var i = elements.length - 1; i >= (text ? 1 : 0); --i) api.removeElement(elements[i])
    var element = elements[0]
    if (!text) {
        // Nothing to write.
    } else if (!element) {
        element = api.newElement(Element.STICKING)
        element.text = text
        cursorAt(score, place).add(element)
    } else {
        // MuseScore forgets a size on undo unless the text states it. The last
        // size before the first letter counts.
        var sizes = /^(?:\s|<[^>]*>)*/.exec(element.text)[0].match(/<font size="[^"]*"\s*\/>/g)
        if (sizes) text = sizes.pop() + text
        if (element.text !== text) element.text = text
    }
    var written = stickingsAt(place)
    if (text ? written.length !== 1 || written[0].text !== text : written.length)
        throw new Error("MuseScore could not update the sticking.")
}

// Write at a place, then select target. All of it is one undo command. Without an edit, MuseScore drops
// the command, so moving adds nothing to undo. The caller must have checked
// the drum maps, since layout runs after the edit. Returns the selected note.
function edit(score, api, place, text, target) {
    score.startCmd("Turbo sticking")
    var rollback = true
    try {
        write(score, api, place, text)
        var note = select(score, target)
        rollback = false
        return note
    } finally {
        score.endCmd(rollback)
    }
}

// Move without editing. Returns the selected note.
function move(score, target) {
    score.startCmd("Turbo sticking")
    try {
        return select(score, target)
    } finally {
        // Also redraws the selection.
        score.endCmd()
    }
}

// The sound to enter at a place: that of the selected note or the nearest earlier chord,
// else a snare or the first plain sound of the drum map, else middle C.
function pitchAt(score, place) {
    var drums = score.staves[Math.floor(place.track / 4)].part.instrumentAtTick(place.segment.tick).drumset
    var element = place.segment.elementAt(place.track)
    if (element.type !== Element.CHORD) {
        var before = step(place, false)
        element = before && before.segment.elementAt(place.track)
    }
    var voice = place.track % 4
    var note = element && element.notes[0]
    var selected = score.selection.elements[0]
    // A selected grace note stands for its main chord.
    if (selected.type === Element.NOTE && selected.parent.parent.type !== Element.CHORD) note = selected
    if (note && (!drums || drums.isValid(note.pitch))) {
        var pitch = note.pitch
        // MuseScore enters each drum in the voice that the map names.
        if (drums && drums.voice(pitch) !== voice)
            throw new Error("The drum map puts this sound in voice " + (drums.voice(pitch) + 1) + ". Select a note or rest there.")
        return pitch
    }
    if (place.segment.elementAt(place.track).type === Element.CHORD)
        throw new Error("The drum map does not have this sound. Select another note or a rest.")
    if (!drums) return 60
    var found = -1
    for (var i = 127; i >= 0; --i)
        if (drums.isValid(i) && drums.voice(i) === voice
                && (found < 0 || drums.noteHead(i) === NoteHeadGroup.HEAD_NORMAL || drums.noteHead(found) !== NoteHeadGroup.HEAD_NORMAL))
            found = i
    if (drums.isValid(38) && drums.voice(38) === voice) found = 38
    if (found < 0) throw new Error("The drum map has no sound for voice " + (voice + 1) + ".")
    return found
}

// Enter a note, 1/length long, with its natural sticking and select what
// follows it. All of it is one undo command. End is the exact tick where the note
// ends. Read returns the natural hands of the voice as far as the note can change
// them. Returns the selected note or rest.
function enter(score, api, place, length, end, read) {
    var pitch = pitchAt(score, place)
    score.startCmd("Turbo note")
    var rollback = true
    try {
        var hands = {}
        read().forEach(function(row) { hands[row.tick] = row.hand })
        var fraction = place.segment.fraction
        // Up to the end of the last bar that the note reaches, since it can break up a tuplet there.
        var old = []
        for (var at = place; at; at = step(at, true)) {
            var first = at.segment.parent.firstSegment.fraction
            if (!at.segment.parent.is(place.segment.parent) && 1920 * first.numerator / first.denominator >= end) break
            at.wasTied = isTied(at.segment.elementAt(at.track))
            old.push(at)
        }
        var cursor = cursorAt(score, place)
        cursor.setDuration(1, length)
        cursor.addNote(pitch)
        // MuseScore leaves the stickings of overwritten notes behind.
        old.slice(1).forEach(function(other) {
            var element = other.segment.elementAt(other.track)
            if (!element || element.type !== Element.CHORD || (isTied(element) && !other.wasTied)) write(score, api, other, "")
        })
        // MuseScore can replace the segment, so find it again.
        var entered = null
        read().forEach(function(row) {
            var at = row.place.segment.fraction
            var isNew = at.numerator * fraction.denominator === fraction.numerator * at.denominator
            if (isNew) entered = row
            // A shorter note leaves the rest of a longer one as notes of their own. Finer notes
            // change the count around them, but leave stickings that did not follow it.
            if (isNew || (!hands[row.tick] && !row.texts.length) || (row.texts.length === 1 && hands[row.tick] !== row.hand
                    && row.texts[0].replace(/<[^>]*>/g, "").trim().toUpperCase() === hands[row.tick]))
                write(score, api, row.place, row.hand)
        })
        if (!entered || entered.element.notes[0].pitch !== pitch) throw new Error("MuseScore could not enter the note.")
        var target = step(entered.place, true, true)
        // The rest of this note after a bar line is not a new one.
        while (target && isTied(target.segment.elementAt(target.track))) target = step(target, true, true)
        var selected = select(score, target || entered.place)
        rollback = false
        return selected
    } finally {
        score.endCmd(rollback)
    }
}

function isTied(element) {
    return element.type === Element.CHORD && Array.from(element.notes).every(function(note) { return note.tieBack })
}
