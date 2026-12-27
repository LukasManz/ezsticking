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

function stickingAt(place) {
    var annotations = place.segment.annotations
    for (var i = 0; i < annotations.length; ++i)
        if (annotations[i].type === Element.STICKING && annotations[i].track === place.track)
            return annotations[i]
    return null
}

// Chords cannot be selected, so select a note of the chord.
function select(score, place) {
    var note = place.segment.elementAt(place.track).notes[0]
    if (!score.selection.select(note)) throw new Error("MuseScore could not select the note.")
    return note
}

// Set the sticking at a place, or delete it if text is empty, then select
// target. All of it is one undo command. Without an edit, MuseScore drops
// the command, so moving adds nothing to undo. The caller must have checked
// the drum maps, since layout runs after the edit. Returns the selected note.
function edit(score, api, place, text, target) {
    score.startCmd("Turbo sticking")
    var rollback = true
    try {
        var element = stickingAt(place)
        if (!text) {
            if (element) api.removeElement(element)
        } else if (!element) {
            element = api.newElement(Element.STICKING)
            element.text = text
            var cursor = score.newCursor()
            cursor.track = place.track
            cursor.rewindToTick(place.segment.tick)
            cursor.add(element)
        } else if (element.text !== text) {
            element.text = text
        }
        var written = stickingAt(place)
        if (text ? !written || written.text !== text : written)
            throw new Error("MuseScore could not update the sticking.")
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
