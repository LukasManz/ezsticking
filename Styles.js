// Pure change planning shared by the QML preview and Apply. Never edit the
// score here. A null size in a change means leave element.fontSize alone.
function positive(value) {
    return typeof value === "number" && isFinite(value) && value > 0
}

function skip(result, reason) {
    result.skipped++
    result.reasons[reason] = (result.reasons[reason] || 0) + 1
}

function plan(rows, mode, baseSize, accentDelta) {
    if ([0, 1, 2, 3].indexOf(mode) < 0)
        throw new Error("Choose a sticking style.")
    if (baseSize !== null && !positive(baseSize))
        throw new Error("Enter a positive text size.")
    if (mode === 3 && (!positive(baseSize) || !positive(accentDelta)
                       || !isFinite(baseSize + accentDelta)))
        throw new Error("Larger accents require a base size and a positive increase.")

    // Both dialog inputs are in tenths of a point. Avoid serializing a
    // floating-point tail when adding the accent increment to an inline size.
    var accentSize = mode === 3 ? Math.round((baseSize + accentDelta) * 10) / 10 : null
    var result = { changes: [], unchanged: 0, skipped: 0, reasons: {} }
    for (var i = 0; i < rows.length; i++) {
        var row = rows[i]
        var element = row.element
        var source = element.text
        // MuseScore encodes formatting as inline tags. Accept a single hand
        // inside simple ones and at most one size, never strip markup.
        var match = typeof source === "string" &&
                /^((?:\s|<[bius]>|<font (?:size="\d+(?:\.\d+)?"|face="[^"<>]*")\s*\/>)*)([RLrl])((?:\s|<\/[bius]>)*)$/.exec(source)
        var sizes = match ? match[1].match(/size="[^"]*"/g) || [] : []
        var inline = sizes.length ? Number(sizes[0].slice(6, -1)) : null
        if (!match || sizes.length > 1 || (inline !== null && !positive(inline))) {
            skip(result, "Unsupported sticking text or formatting")
            continue
        }
        if (mode >= 2 && row.accent !== true && row.accent !== false) {
            skip(result, row.reason || "Unresolved accent")
            continue
        }

        if (mode >= 2 && !row.accent && row.marcato === null) {
            skip(result, "Cannot identify marcatos")
            continue
        }

        var emphasized = row.accent || row.marcato
        var lower = mode === 1 || (mode === 2 && !emphasized)
        var hand = lower ? match[2].toLowerCase() : match[2].toUpperCase()
        var text = match[1] + hand + match[3]
        var size = null
        if (baseSize !== null) {
            var target = mode === 3 && emphasized ? accentSize : baseSize
            if (inline !== null) {
                if (inline !== target)
                    text = text.replace(sizes[0], 'size="' + target + '"')
            } else if (!positive(element.fontSize)) {
                skip(result, "Unavailable font size")
                continue
            } else if (Math.abs(element.fontSize - target) > 0.00001) {
                size = target
            }
        }

        if (text === source && size === null)
            result.unchanged++
        else
            result.changes.push({ element: element, text: text, size: size })
    }
    return result
}

// Changing one chord flips its whole beam, so a scoped plan skips beams with
// members elsewhere. The same goes for the two chords of a tremolo. Without
// an inside check, plan the entire score. A beam between two staves accepts no
// direction at all.
function planStems(rows, direction, inside) {
    var result = { changes: [], unchanged: 0, skipped: 0, reasons: {} }
    for (var i = 0; i < rows.length; ++i) {
        var row = rows[i]
        if (row.crossStaff)
            skip(result, "Beam crosses staves")
        else if (inside && row.beamDirection !== null && !row.beamSpan)
            skip(result, "Cannot read beam")
        else if (inside && row.beamSpan && !row.beamSpan.every(inside))
            skip(result, "Beam extends outside the selection")
        else if (inside && row.tremoloSpan && !row.tremoloSpan.every(inside))
            skip(result, "Tremolo extends outside the selection")
        else if (row.direction !== direction ||
                (row.beamDirection !== null && row.beamDirection !== direction))
            result.changes.push({ element: row.element, direction: direction })
        else
            result.unchanged++
    }
    return result
}

// MuseScore's articulation anchor values: 0 above, 1 below, 2 automatic.
function planAccents(rows, anchor) {
    var result = { changes: [], unchanged: 0, skipped: 0, reasons: {} }
    for (var i = 0; i < rows.length; ++i) {
        var row = rows[i]
        if (row.reason)
            skip(result, row.reason)
        else if (row.anchor !== anchor || row.glyph !== Direction.AUTO)
            result.changes.push({ element: row.element, anchor: anchor })
        else
            result.unchanged++
    }
    return result
}

// Existing stickings stay unless replace is set. Then all become plain capitals,
// except for their size. Left swaps the hands for a left-hand lead.
function planNatural(rows, replace, left) {
    var result = { changes: [], unchanged: 0, skipped: 0, reasons: {} }
    for (var i = 0; i < rows.length; ++i) {
        var row = rows[i]
        var hand = left ? (row.hand === "R" ? "L" : "R") : row.hand
        var text = row.texts[0]
        if (row.uneven)
            // MuseScore can add, change or delete on the linked staves too.
            skip(result, "Linked staves have different stickings")
        else if (row.texts.length === 1 && (replace ? text.replace(/^<font size="[^"]*"\s*\/>/, "")
                : text.replace(/<[^>]*>/g, "").trim().toUpperCase()) === hand)
            result.unchanged++
        else if (row.texts.length && !replace)
            skip(result, "Already has another sticking")
        else
            result.changes.push({ element: row.element, place: row.place, hand: hand })
    }
    return result
}
