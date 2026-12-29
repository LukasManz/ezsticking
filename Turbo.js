// Turbo sticking keeps no cursor. The selected note in the score is the
// position, so clicks and undo can never leave the two out of step.

// The selected note's main chord as { segment, track }, or null.
function position(score) {
    var selection = score.selection
    var elements = selection && !selection.isRange ? selection.elements : null
    if (!elements || elements.length !== 1 || elements[0].type !== Element.NOTE) return null
    var chord = elements[0].parent
    // A grace chord hangs off its main chord, not off a segment.
    if (chord.parent.type === Element.CHORD) chord = chord.parent
    return { segment: chord.parent, track: chord.track }
}

// The nearest chord before or after a place in the same voice, or null.
function step(place, forward) {
    var segment = place.segment
    while ((segment = forward ? segment.next : segment.prev)) {
        var element = segment.elementAt(place.track)
        if (element && element.type === Element.CHORD)
            return { segment: segment, track: place.track }
    }
    return null
}

// The selected note's place if no chord follows it, or null.
function lastPlace(score) {
    var place = position(score)
    return place && !step(place, true) ? place : null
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
    var note = place.segment.elementAt(place.track).notes[0]
    if (!score.selection.select(note)) throw new Error("MuseScore could not select the note.")
    return note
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
        var cursor = score.newCursor()
        cursor.track = place.track
        cursor.rewindToTick(place.segment.tick)
        // Another voice's tuplet can round to the same tick. Start earlier then.
        if (!cursor.segment || !cursor.segment.is(place.segment)) {
            cursor.rewindToTick(Math.max(0, place.segment.tick - 2))
            while (cursor.segment && !cursor.segment.is(place.segment) && cursor.tick <= place.segment.tick) cursor.next()
            if (!cursor.segment || !cursor.segment.is(place.segment)) throw new Error("MuseScore could not find the note.")
        }
        cursor.add(element)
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
