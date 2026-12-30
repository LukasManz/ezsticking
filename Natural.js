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
    return { start: start, window: compound ? 3 * note : beat / 2, slot: compound ? note : beat / 4, compound: compound,
             parent: null, onsets: [], first: 0 }
}

function group(start, length, notes, parent) {
    // Two or four notes count like a simple beat, "1 e & a".
    var simple = (notes & (notes - 1)) === 0
    return { start: start, window: simple ? length / 2 : length, slot: length / (simple ? Math.max(notes, 4) : notes),
             last: start + length - length / notes, end: start + length, simple: simple, parent: parent, onsets: [] }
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
    if (context.first === undefined)
        // A split bar can cut a beat in two. Both parts have the same lead.
        context.first = context.cut ? context.cut.first : context.previous && runs(context.previous) && runs(context) ? 1 - lastHand(context.previous, context.previous.last) : handAt(context.parent, context.start)
    // Notes finer than the smallest slot share its hand.
    return (context.first + Math.floor((at - from + Math.min(SLACK, slot / 2)) / slot)) % 2
}

// Whether a tuplet or compound beat keeps alternating with its neighbors. A
// beat with one note on it is like a quarter in 4/4.
function runs(context) {
    return !context.simple && (!context.beat || !!context.child || context.onsets.some(function(at) { return at - context.start > SLACK }))
}

// The hand of the last note in a tuplet, or of its last place if that is a rest.
function lastHand(context, place) {
    var at = context.onsets.reduce(function(a, b) { return Math.max(a, b) }, place)
    var inner = context.child
    return inner && inner.start > at - SLACK ? lastHand(inner, inner.start) : handAt(context, at)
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

// A bar in the staff's own time.
function meter(staff, measure) {
    var signature = staff.timeSig(measure.tick)
    var stretch = staff.timeStretch(measure.tick)
    stretch = stretch ? stretch.numerator / stretch.denominator : 1
    return { sig: signature ? signature.timesig : measure.timesigNominal, stretch: stretch, length: ticks(measure.ticks) * stretch }
}

// The latest bar whose hands do not depend on the bars before it: a full one,
// with nothing right before it that a run could come from.
function countFrom(staff, only) {
    var measure = only.measure
    for (; measure.prevMeasure; measure = measure.prevMeasure) {
        var own = meter(staff, measure)
        if (own.length < ticks(own.sig) - SLACK) continue
        if (!canRunOn(staff, measure.prevMeasure, only.track)) break
    }
    return measure
}

// Whether a run can go on after a bar. In a compound meter only a last note or
// rest that fills a beat surely ends it.
function canRunOn(staff, measure, track) {
    for (var segment = measure.lastSegment; segment; segment = segment.prevInMeasure) {
        var element = segment.elementAt(track)
        if (!element || (element.type !== Element.CHORD && element.type !== Element.REST)) continue
        if (element.tuplet) return true
        var own = meter(staff, measure)
        var root = bar(own.sig, 0)
        return root.compound && ticks(element.actualDuration) * own.stretch < root.window - SLACK
    }
    return false
}

// One row per struck main chord, in score order. Links holds one group number
// per staff. Only limits it to the { track, measure, end } of note entry: one track,
// from the bar that its count depends on to the last bar that depends on it. End
// is the exact tick where the note ends, which can be several bars later.
function scan(score, links, only) {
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
    var reached = false
    // The latest tuplet per track, since a run can cross a bar line.
    var latest = {}
    var firstTrack = only ? only.track : 0
    var endTrack = only ? only.track + 1 : score.ntracks
    for (var measure = only ? countFrom(staves[Math.floor(firstTrack / 4)], only) : score.firstMeasure; measure; measure = measure.nextMeasure) {
        var start = segmentTick(measure.firstSegment)
        var bars = []
        var tracks = {}
        for (s = Math.floor(firstTrack / 4); s < endTrack / 4; ++s) {
            var own = meter(staves[s], measure)
            own.shift = shift(own.length, own.sig, before[s])
            before[s] = own
            bars[s] = { sig: own.sig, stretch: own.stretch, start: -own.shift }
        }
        for (var segment = measure.firstSegment; segment; segment = segment.nextInMeasure) {
            var texts = null
            var copies = {}
            for (var track = firstTrack; track < endTrack; ++track) {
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
                addNote(tracks[track], row, start, latest)
            }
        }
        for (var key in tracks)
            tracks[key].notes.forEach(function(note) { note.row.hand = handAt(note.context, note.at) ? "L" : "R" })
        // The note can start or stop a run that goes on in the next bars.
        if (reached && !canRunOn(staves[Math.floor(only.track / 4)], measure, only.track)) break
        if (only && start + ticks(measure.ticks) >= only.end - SLACK) reached = true
    }
    return rows
}

// Every onset must be known before the first hand, since a later note can
// halve the slots of its window.
function addNote(voice, row, start, latest) {
    function local(tick) { return (tick - start) * voice.bar.stretch }
    // Each beat of a compound bar counts like a triplet.
    function beatAt(at) {
        var start = voice.root.start + Math.floor((at - voice.root.start + SLACK) / voice.root.window) * voice.root.window
        var latestBeat = voice.beat
        if (latestBeat && Math.abs(latestBeat.start - start) <= SLACK) return latestBeat
        voice.root.onsets.push(start)
        voice.beat = group(start, voice.root.window, 3, voice.root)
        voice.beat.beat = true
        return follow(voice.beat)
    }
    // A tuplet right after another one goes on alternating.
    function follow(context) {
        var parent = context.parent
        context.from = start + context.start / voice.bar.stretch
        context.to = start + context.end / voice.bar.stretch
        var previous = parent === voice.root ? latest[row.track] : parent.child
        if (previous && Math.abs(previous.to - context.from) <= SLACK) context.previous = previous
        if (previous && previous.beat && context.beat && Math.abs(previous.from - context.from) <= SLACK) context.cut = previous
        if (parent === voice.root) latest[row.track] = context
        parent.child = context
        return context
    }
    function contextOf(element, at, length) {
        var tuplet = element.tuplet
        if (!tuplet) {
            if (!voice.root.compound) return voice.root
            var offset = (at - voice.root.start) % voice.root.window
            var onBeat = Math.min(offset, voice.root.window - offset) <= SLACK
            return onBeat && length >= voice.root.window - SLACK ? voice.root : beatAt(at)
        }
        for (var i = voice.tuplets.length - 1; i >= 0; --i)
            if (tuplet.is(voice.tuplets[i].tuplet)) return voice.tuplets[i].context
        var first = local(tupletTick(tuplet))
        var own = ticks(tuplet.globalDuration)
        var parent = contextOf(tuplet, first, own)
        parent.onsets.push(first)
        var context = follow(group(first, own, tuplet.actualNotes, parent))
        voice.tuplets.push({ tuplet: tuplet, context: context })
        return context
    }
    var at = local(row.tick)
    // Only a tuplet can take the place of a beat.
    var context = contextOf(row.element, at, 0)
    context.onsets.push(at)
    voice.notes.push({ row: row, context: context, at: at })
}
