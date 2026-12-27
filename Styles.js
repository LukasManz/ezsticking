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
        // MuseScore can encode a size as a leading inline override. Accept
        // only that one tag and a single hand, never strip arbitrary markup.
        var match = typeof source === "string" &&
                /^(\s*)(?:<font size="(\d+(?:\.\d+)?)"\s*\/>)?(\s*)([RLrl])(\s*)$/.exec(source)
        if (!match || (match[2] && !positive(Number(match[2])))) {
            skip(result, "Unsupported sticking text or formatting")
            continue
        }
        if (mode >= 2 && row.accent !== true && row.accent !== false) {
            skip(result, row.reason || "Unresolved accent")
            continue
        }

        var lower = mode === 1 || (mode === 2 && !row.accent)
        var hand = lower ? match[4].toLowerCase() : match[4].toUpperCase()
        var text = source.replace(/[RLrl](?=\s*$)/, hand)
        var size = null
        if (baseSize !== null) {
            var target = mode === 3 && row.accent ? accentSize : baseSize
            if (match[2]) {
                if (Number(match[2]) !== target)
                    text = text.replace('size="' + match[2] + '"', 'size="' + target + '"')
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

function planStems(rows, direction) {
    var changes = []
    for (var i = 0; i < rows.length; ++i) {
        var row = rows[i]
        if (row.direction !== direction ||
                (row.beamDirection !== null && row.beamDirection !== direction))
            changes.push({ element: row.element, direction: direction })
    }
    return { changes: changes, unchanged: rows.length - changes.length, skipped: 0, reasons: {} }
}

// MuseScore's articulation anchor values: 0 above, 1 below, 2 automatic.
function planAccents(rows, anchor) {
    var changes = rows.filter(function(row) {
        return row.anchor !== anchor || row.glyph !== Direction.AUTO
    }).map(function(row) { return { element: row.element, anchor: anchor } })
    return { changes: changes, unchanged: rows.length - changes.length, skipped: 0, reasons: {} }
}
