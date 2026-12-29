// Natural sticking: the hand follows a note's place in the beat, so rests and
// missing notes never shift it. Never edits the score. The rules are in
// docs/designs/natural-sticking.md. Positions are in exact ticks, 480 per quarter.

// Allow for rounding when comparing.
var SLACK = 1.5
var SMALLEST = 7.5

// A bar or a tuplet: hands alternate over its slots, starting again in each window.
function bar(sig, start) {
    var note = 1920 / sig.denominator
    var compound = sig.denominator >= 8 && sig.numerator % 3 === 0
    var beat = Math.max(note, 480)
    return { start: start, window: compound ? 3 * note : beat / 2, slot: compound ? note : beat / 4,
             parent: null, onsets: [] }
}

function group(start, length, notes, parent) {
    // Two or four notes count like a simple beat, "1 e & a".
    var simple = (notes & (notes - 1)) === 0
    return { start: start, window: simple ? length / 2 : length, slot: length / (simple ? Math.max(notes, 4) : notes),
             parent: parent, onsets: [] }
}

// MuseScore rounds its ticks. Fractions stay exact.
function ticks(fraction) {
    return 1920 * fraction.numerator / fraction.denominator
}

function segmentTick(segment) {
    return segment.fraction ? ticks(segment.fraction) : segment.tick
}

// 0 for the right hand, 1 for the left.
function handAt(context, at) {
    var from = context.start + Math.floor((at - context.start + SLACK) / context.window) * context.window
    var slot = context.slot
    function between(onset) {
        var offset = onset - from
        return offset > -SLACK && offset < context.window - SLACK
            && Math.abs(offset - Math.round(offset / slot) * slot) > SLACK
    }
    while (slot > SMALLEST && context.onsets.some(between)) slot /= 2
    var first = context.parent ? handAt(context.parent, context.start) : 0
    // Notes finer than the smallest slot share its hand.
    return (first + Math.floor((at - from + Math.min(SLACK, slot / 2)) / slot)) % 2
}

// Tied noteheads are not struck again. One new notehead is enough.
function isStruck(chord) {
    var notes = chord.notes
    for (var i = 0; i < notes.length; ++i)
        if (!notes[i].tieBack) return true
    return false
}

function tupletTick(tuplet) {
    var first = Infinity
    var elements = tuplet.elements
    for (var i = 0; i < elements.length; ++i) {
        var element = elements[i]
        first = Math.min(first, element.type === Element.TUPLET ? tupletTick(element) : segmentTick(element.parent))
    }
    return first
}

// How far into its time signature a short bar starts. A pickup ends on the
// bar line, and the second half of a split bar goes on counting.
function shift(length, sig, previous) {
    var full = ticks(sig)
    if (length >= full - SLACK) return 0
    if (!previous) return full - length
    return previous.sig.numerator === sig.numerator && previous.sig.denominator === sig.denominator && previous.shift === 0
        && Math.abs(previous.length + length - full) <= SLACK ? previous.length : 0
}

// Read once per segment, since every staff's stickings are in one list.
function stickingTexts(segment) {
    var texts = {}
    var annotations = segment.annotations
    for (var i = 0; i < annotations.length; ++i) {
        var element = annotations[i]
        if (element.type === Element.STICKING) (texts[element.track] = texts[element.track] || []).push(element.text)
    }
    return texts
}

// One row per struck main chord, in score order. Links holds one group number
// per staff.
function scan(score, links) {
    if (typeof Element.STICKING !== "number" || typeof Element.TUPLET !== "number")
        throw new Error("This MuseScore version does not expose what natural sticking needs.")
    var staves = score.staves
    var drums = []
    for (var s = 0; s < staves.length; ++s) {
        var instruments = staves[s].part.instruments
        // Undefined: the instrument changes, so ask at every note.
        drums.push(instruments.length === 1 ? !!instruments[0].drumset : undefined)
    }
    var rows = []
    var before = []
    for (var measure = score.firstMeasure; measure; measure = measure.nextMeasure) {
        var start = segmentTick(measure.firstSegment)
        var tick = measure.tick
        var bars = []
        var tracks = {}
        for (s = 0; s < staves.length; ++s) {
            var signature = staves[s].timeSig(tick)
            var sig = signature ? signature.timesig : measure.timesigNominal
            var stretch = staves[s].timeStretch(tick)
            stretch = stretch ? stretch.numerator / stretch.denominator : 1
            var length = ticks(measure.ticks) * stretch
            var moved = shift(length, sig, before[s])
            before[s] = { length: length, sig: sig, shift: moved }
            bars.push({ sig: sig, stretch: stretch, start: -moved })
        }
        for (var segment = measure.firstSegment; segment; segment = segment.nextInMeasure) {
            var texts = null
            var copies = {}
            for (var track = 0; track < score.ntracks; ++track) {
                var chord = segment.elementAt(track)
                if (!chord || chord.type !== Element.CHORD || !isStruck(chord)) continue
                if (!texts) texts = stickingTexts(segment)
                var staff = Math.floor(track / 4)
                var row = { element: chord, place: { segment: segment, track: track }, tick: segmentTick(segment), track: track, hand: "", uneven: false,
                            texts: texts[track] || [], percussion: drums[staff] === undefined
                                ? !!staves[staff].part.instrumentAtTick(segment.tick).drumset : drums[staff] }
                rows.push(row)
                if (links) {
                    // Linked copies normally have the same stickings.
                    var copy = links[staff] + "," + track % 4
                    var group = copies[copy] = (copies[copy] || []).concat([row])
                    if (JSON.stringify(row.texts) !== JSON.stringify(group[0].texts)) group[0].uneven = true
                    if (group[0].uneven) group.forEach(function(other) { other.uneven = true })
                }
                if (!tracks[track]) tracks[track] = { bar: bars[staff], root: bar(bars[staff].sig, bars[staff].start), tuplets: [], notes: [] }
                addNote(tracks[track], row, start)
            }
        }
        for (var key in tracks)
            tracks[key].notes.forEach(function(note) { note.row.hand = handAt(note.context, note.at) ? "L" : "R" })
    }
    return rows
}

// Every onset must be known before the first hand, since a later note can
// halve the slots of its window.
function addNote(voice, row, start) {
    function local(tick) { return (tick - start) * voice.bar.stretch }
    function contextOf(element) {
        var tuplet = element.tuplet
        if (!tuplet) return voice.root
        for (var i = voice.tuplets.length - 1; i >= 0; --i)
            if (tuplet.is(voice.tuplets[i].tuplet)) return voice.tuplets[i].context
        var parent = contextOf(tuplet)
        var at = local(tupletTick(tuplet))
        parent.onsets.push(at)
        var context = group(at, ticks(tuplet.globalDuration), tuplet.actualNotes, parent)
        voice.tuplets.push({ tuplet: tuplet, context: context })
        return context
    }
    var context = contextOf(row.element)
    var at = local(row.tick)
    context.onsets.push(at)
    voice.notes.push({ row: row, context: context, at: at })
}
