import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import MuseScore 3.0
import "Scan.js" as Scan
import "Styles.js" as Styles
import "Batch.js" as Batch
import "Turbo.js" as Turbo

MuseScore {
    id: root
    title: "EzSticking"
    description: "Style and type percussion stickings, set stem direction or position accents."
    version: "0.6.0"
    pluginType: "dialog"
    categoryCode: "composing-arranging-tools"
    requiresScore: true
    width: 500
    // Keep this constant. MuseScore sizes the window once, when the plugin loads.
    height: 560

    property int tab: 0
    readonly property bool stems: tab === 1
    readonly property bool accents: tab === 2
    readonly property bool turbo: tab === 3
    readonly property bool typing: turbo && pad.activeFocus
    // Set after a letter lands on the last note. The next one would replace it.
    property bool atEnd: false
    property var turboScore: null
    property string turboPlace: ""
    readonly property string selectNote: "Select one note in the score first, then click Start."
    readonly property int anchor: autoAnchor.checked ? 2 : below.checked ? 1 : 0
    onAnchorChanged: notice = ""
    readonly property int direction: autoStems.checked ? Direction.AUTO : down.checked ? Direction.DOWN : Direction.UP
    onDirectionChanged: notice = ""
    property int mode: 0
    property var sourceScore: null
    property var scope: null
    readonly property bool needsRange: !entireScore.checked && !scope
    property var rows: []
    property string snapshot: ""
    // One { score, tab, before, after } per Apply. Reassign it, since push
    // does not notify bindings.
    property var applied: []
    property string issue: ""
    property string notice: ""
    property string mapWarning: ""
    property var mapDetails: []
    property var mapScore: null
    property bool hasApplied: false
    property bool showingResult: false
    onNoticeChanged: if (!notice) showingResult = false
    onModeChanged: notice = ""
    onResizeTextChanged: notice = ""
    onBaseChanged: notice = ""
    onExtraChanged: notice = ""
    readonly property bool resizeText: mode === 3 || resizeBox.checked
    readonly property real base: Number(baseField.text)
    readonly property real extra: Number(extraField.text)
    readonly property string validation: {
        if (tab !== 0 || !resizeText) return ""
        if (!validSize(baseField.text, 1)) return "Enter a base size from 1 to 100 pt, in tenths of a point."
        if (mode === 3 && (!validSize(extraField.text, 0.1) || base + extra > 100))
            return "Enter an increase of at least 0.1 pt in tenths, up to 100 pt total."
        return ""
    }
    readonly property var preview: {
        if (needsRange || issue || validation || !rows.length) return null
        return makePlan(rows)
    }

    function makePlan(current) {
        if (stems) return Styles.planStems(current, direction, scope ? inside : null)
        if (accents) return Styles.planAccents(current, anchor)
        return Styles.plan(current, mode, resizeText ? base : null, extra)
    }

    function validSize(value, minimum) {
        return /^\d+(\.\d)?$/.test(value) && Number(value) >= minimum && Number(value) <= 100
    }

    function readScore() {
        if (!curScore) throw new Error("Open a score to use EzSticking.")
        if (Scan.isPart(curScore)) throw new Error("Open the full score to use EzSticking.")
        if (turbo) return []
        return stems ? Scan.stems(curScore, readScope()) : accents ? Scan.accents(curScore) : Scan.scan(curScore)
    }

    // Only warns. Batch.apply repeats the check and blocks the edit.
    function checkMap() {
        mapScore = curScore
        mapWarning = ""
        mapDetails = []
        try {
            Batch.checkDrumMaps(curScore)
        } catch (error) {
            mapDetails = error.details || []
            mapWarning = error.message
        }
    }

    function readScope() {
        return curScore && !entireScore.checked ? Scan.selectionScope(curScore) : null
    }

    function changed() {
        return curScore ? !sourceScore || !curScore.is(sourceScore)
            || JSON.stringify(scope) !== JSON.stringify(readScope()) : !!sourceScore
    }

    function inside(row) {
        return Scan.inScope(row, scope)
    }

    function targets(current) {
        if (entireScore.checked) return current
        return current.filter(inside)
    }

    function refresh(current) {
        issue = ""
        sourceScore = curScore
        scope = readScope()
        snapshot = Batch.snapshot(current)
        // Bind controls to plain values. The host properties lack change
        // signals, and live wrappers may expire before the next preview.
        rows = targets(current).map(function(row) {
            if (stems) return { beamSpan: row.beamSpan, tremoloSpan: row.tremoloSpan, track: row.track, tick: row.tick,
                                direction: row.direction, beamDirection: row.beamDirection, crossStaff: row.crossStaff }
            if (accents) return { anchor: row.anchor, glyph: row.glyph, reason: row.reason }
            return { element: { text: row.element.text, fontSize: row.element.fontSize },
                     accent: row.accent, marcato: row.marcato, reason: row.reason }
        })
    }

    onRun: {
        loadScore()
    }

    Timer {
        id: selectionTimer
        interval: 330
        repeat: true
        // An issue can clear once the right score is active again.
        running: !entireScore.checked || !!root.issue
        onTriggered: {
            try {
                if (root.changed()) root.loadScore()
            } catch (error) {
                root.issue = error.message
            }
        }
    }

    function loadScore() {
        // The map check is slow. A new selection cannot change its result.
        var recheck = mapWarning || !curScore || !mapScore || !curScore.is(mapScore)
        rows = []
        sourceScore = curScore
        scope = null
        notice = ""
        issue = ""
        if (recheck) mapWarning = ""
        try {
            // Keep the range even if the scan fails, or the timer retries forever.
            scope = readScope()
            refresh(readScore())
            if (recheck) checkMap()
        } catch (error) {
            issue = error.message
        }
    }

    // The click that brings this window back can be on Apply, which must still
    // ask for a review. Let that click finish first.
    Timer {
        id: returnTimer
        interval: 330
        onTriggered: applyButton.down ? restart() : root.returned()
    }

    // Edits in the score, like undo or loading a drum map, send no signal.
    // Check for them when the user comes back to this window.
    function returned() {
        if (turbo) return
        try {
            if (issue || mapWarning || changed() || snapshot !== Batch.snapshot(readScore())) loadScore()
        } catch (error) {
            issue = error.message
        }
    }

    function applyStyle() {
        if (!preview || !preview.changes.length) return
        try {
            var current = readScore()
            if (changed() || snapshot !== Batch.snapshot(current)) {
                refresh(current)
                checkMap()
                showingResult = false
                notice = "Score or selection changed. Review the updated counts before applying."
                return
            }
            var plan = makePlan(targets(current))
            var count
            try {
                count = Batch.apply(curScore, plan.changes)
            } catch (error) {
                // Nothing was committed. Keep the preview so Apply can be retried.
                showingResult = false
                checkMap()
                notice = mapWarning ? "No changes made. Resolve the percussion warning above first." : error.message
                return
            }
            // The edit is committed from here on, whatever the checks find.
            hasApplied = true
            mapWarning = ""
            notice = ""
            // Re-read the actual markup written by MuseScore. A size edit
            // can add inline tags that the next pass needs to preserve.
            var verified
            var before = snapshot
            try {
                var after = readScore()
                verified = Batch.verify(snapshot, current, plan.changes, after, Scan.linkGroups(curScore))
                refresh(after)
                applied = applied.concat([{ score: curScore, tab: tab, before: before, after: snapshot }])
            } catch (error) {
                applied = []
                rows = []
                issue = "The edit was applied, but EzSticking could not check the result. "
                    + "Review the score and use Undo if needed.\n" + error.message
                return
            }
            showingResult = verified
            notice = verified
                ? count + " changed   ·   " + plan.unchanged + " unchanged   ·   " + plan.skipped + " skipped"
                : "The edit was applied, but the score does not match the preview. "
                    + "Review the score and use Undo if needed. The counts now show the current score."
        } catch (error) {
            // Reload once another score is active.
            sourceScore = curScore
            issue = error.message
        }
    }

    function undoApply() {
        var entry = applied[applied.length - 1]
        showingResult = false
        if (!curScore || !curScore.is(entry.score)) {
            notice = "The last Apply was in another score. Open that score to undo it."
            return
        }
        tabs.currentIndex = entry.tab
        try {
            if (Batch.snapshot(readScore()) === entry.after) {
                cmd("action://notation/undo")
                var current = readScore()
                if (Batch.snapshot(current) === entry.before) {
                    applied = applied.slice(0, -1)
                    hasApplied = applied.length > 0
                    refresh(current)
                    notice = "Last Apply undone."
                    return
                }
                // That was a newer edit outside these rows. Put it back.
                cmd("action://notation/redo")
            }
            applied = []
            loadScore()
            notice = "The score changed since the last Apply. Use Undo in MuseScore instead."
        } catch (error) {
            applied = []
            issue = error.message
        }
    }

    // Scroll to the selected note and name its place.
    function showTurbo(note) {
        curScore.showElementInScore(note)
        var place = Turbo.position(curScore)
        var staff = curScore.staves[Math.floor(place.track / 4)]
        turboPlace = ((staff.part && staff.part.partName) || "Staff " + (Math.floor(place.track / 4) + 1))
            + ", m. " + Scan.measureNumber(place.segment)
    }

    function stopTurbo(message) {
        startButton.forceActiveFocus()
        notice = message
    }

    // Runs whenever the pad gains focus, so also on returning from the score,
    // where the user may have edited the map or switched scores.
    function startTurbo() {
        atEnd = false
        turboScore = curScore
        mapScore = null
        loadScore()
        if (issue || mapWarning) stopTurbo("")
        else if (!Turbo.position(curScore)) stopTurbo(selectNote)
        else showTurbo(curScore.selection.elements[0])
    }

    function undoKey(event) {
        return !typing ? "" : event.matches(StandardKey.Undo) ? "undo" : event.matches(StandardKey.Redo) ? "redo" : ""
    }

    // MuseScore registers its shortcuts application-wide, and R repeats the
    // selection. Claim every key that could edit the score.
    function claimKey(event) {
        event.accepted = turbo && (!!undoKey(event)
            || !(event.modifiers & (Qt.ControlModifier | Qt.AltModifier | Qt.MetaModifier)))
    }

    function undoTurbo(action) {
        var last = Turbo.lastPlace(curScore)
        var before = last && Turbo.stickingAt(last)
        var text = before ? before.text : ""
        cmd("action://notation/" + action)
        var after = last && Turbo.stickingAt(last)
        // Redoing the letter on the last note protects it again.
        atEnd = action === "redo" && !!after && after.text !== text
        // Undo selects the note again, unless the edit was not a turbo one.
        if (Turbo.position(curScore)) showTurbo(curScore.selection.elements[0])
    }

    function typeKey(event) {
        claimKey(event)
        if (!event.accepted) return
        var letter = /^[RLrl]$/.test(event.text) ? event.text : ""
        var erase = event.key === Qt.Key_Backspace
        // A held key must not run through the score.
        if (event.isAutoRepeat && (letter || erase)) return
        try {
            // The menu bar can switch scores without taking the focus.
            if (!curScore || !curScore.is(turboScore)) {
                stopTurbo(selectNote)
                return
            }
            // The score's own undo shortcut does not reach this window.
            var action = undoKey(event)
            if (action) {
                undoTurbo(action)
                return
            }
            if (event.key === Qt.Key_Escape) {
                stopTurbo("")
                return
            }
            var place = Turbo.position(curScore)
            if (!place) {
                stopTurbo(selectNote)
                return
            }
            var next = Turbo.step(place, true)
            // Undo can clear the last sticking again.
            var ended = atEnd && !next && !!Turbo.stickingAt(place)
            if (letter) {
                if (ended) return
                showTurbo(Turbo.edit(curScore, root, place, letter, next || place))
                atEnd = !next
            } else if (event.key === Qt.Key_Left || erase) {
                var previous = ended ? place : Turbo.step(place, false)
                atEnd = false
                if (!previous) return
                showTurbo(erase ? Turbo.edit(curScore, root, previous, "", previous) : Turbo.move(curScore, previous))
            } else if ((event.key === Qt.Key_Right || event.key === Qt.Key_Space) && next) {
                atEnd = false
                showTurbo(Turbo.move(curScore, next))
            }
        } catch (error) {
            stopTurbo(error.message)
        }
    }

    Pane {
        anchors.fill: parent
        focus: true
        onActiveFocusChanged: if (activeFocus && root.sourceScore) returnTimer.restart()
        // Covers this tab before Start and while paused.
        Keys.onShortcutOverride: function(event) { root.claimKey(event) }
        padding: 20
        ColumnLayout {
            id: frame
            anchors.fill: parent
            spacing: 12
            TabBar {
                id: tabs
                Layout.fillWidth: true
                TabButton { text: "Sticking style" }
                TabButton { text: "Stem direction" }
                TabButton { text: "Accent position" }
                TabButton { text: "Turbo sticking" }
                onCurrentIndexChanged: {
                    // Each tab reads different rows. Drop the old ones first.
                    root.rows = []
                    root.tab = currentIndex
                    // An issue on one tab must not disable the others.
                    if (root.sourceScore || root.issue) root.loadScore()
                }
            }
            ScrollView {
                id: scroller
                Layout.fillWidth: true
                Layout.fillHeight: true
                contentWidth: availableWidth
                ScrollBar.vertical.policy: contentHeight > height ? ScrollBar.AlwaysOn : ScrollBar.AlwaysOff
                ColumnLayout {
                    width: scroller.availableWidth
                    spacing: 12
                    ColumnLayout {
                        visible: !root.turbo
                        Layout.fillWidth: true
                        spacing: 2
                        RowLayout {
                            Label { text: "Apply to" }
                            RadioButton {
                                id: selectionOnly
                                text: "Selection"
                                checked: true
                            }
                            RadioButton {
                                id: entireScore
                                text: "Entire score"
                                onCheckedChanged: root.loadScore()
                            }
                        }
                        Label {
                            id: rangeLabel
                            Layout.fillWidth: true
                            wrapMode: Text.Wrap
                            textFormat: Text.PlainText
                            visible: !root.issue
                            text: entireScore.checked ? "All staves and voices"
                                : root.scope ? root.scope.label + (root.scope.linked && !root.accents ? " + linked staves" : "")
                                : "Select measures in the score, or choose Entire score."
                        }
                    }
                    ColumnLayout {
                        visible: !!root.mapWarning
                        Layout.fillWidth: true
                        Label {
                            Layout.fillWidth: true
                            wrapMode: Text.Wrap
                            textFormat: Text.PlainText
                            text: "Warning: " + root.mapWarning
                        }
                        Button {
                            id: detailsButton
                            visible: root.mapDetails.length > 0
                            checkable: true
                            text: (checked ? "Hide details" : "Show details") + " (" + root.mapDetails.length + ")"
                        }
                        ScrollView {
                            id: detailsView
                            visible: detailsButton.visible && detailsButton.checked
                            Layout.fillWidth: true
                            // Keep its scroll bar clear of the outer one.
                            Layout.rightMargin: 14
                            Layout.preferredHeight: 120
                            ScrollBar.vertical.policy: contentHeight > height ? ScrollBar.AlwaysOn : ScrollBar.AlwaysOff
                            TextArea {
                                id: detailsText
                                readOnly: true
                                selectByMouse: true
                                wrapMode: TextArea.Wrap
                                rightPadding: 14
                                textFormat: TextEdit.PlainText
                                text: root.mapDetails.join("\n")
                                Accessible.name: "Drum map conflicts"
                            }
                        }
                    }
                    ColumnLayout {
                        visible: root.stems
                        enabled: !root.issue
                        Layout.fillWidth: true
                        RadioButton { text: "Stems up"; checked: true }
                        RadioButton { id: down; text: "Stems down" }
                        RadioButton { id: autoStems; text: "Automatic (MuseScore default)" }
                        Label {
                            Layout.fillWidth: true
                            wrapMode: Text.Wrap
                            text: "Includes beamed notes and grace notes, with or without stickings. Stems up and Stems down also set automatic stems. Automatic returns stems to MuseScore's own placement."
                        }
                    }
                    ColumnLayout {
                        visible: root.accents
                        enabled: !root.issue
                        Layout.fillWidth: true
                        RadioButton { text: "All above staff"; checked: true }
                        RadioButton { id: below; text: "All below staff" }
                        RadioButton { id: autoAnchor; text: "Automatic (MuseScore default)" }
                        Label {
                            Layout.fillWidth: true
                            wrapMode: Text.Wrap
                            text: "Includes accents, marcatos, staccatos, tenutos and their combinations, on grace notes too, with or without stickings. MuseScore keeps staccatos and tenutos close to the note, so they can sit inside the staff. Automatic returns marks to MuseScore's own placement."
                        }
                    }
                    ColumnLayout {
                        visible: root.turbo
                        enabled: !root.issue
                        Layout.fillWidth: true
                        spacing: 12
                        Label {
                            Layout.fillWidth: true
                            wrapMode: Text.Wrap
                            text: "Select a note in the score, then click Start. Each letter moves on to the next note, skipping rests."
                        }
                        Button {
                            id: startButton
                            text: "Start"
                            highlighted: true
                            onClicked: pad.forceActiveFocus()
                        }
                        Rectangle {
                            id: pad
                            Layout.fillWidth: true
                            implicitHeight: 64
                            radius: 4
                            color: "transparent"
                            border.width: root.typing ? 3 : 1
                            border.color: root.typing ? palette.highlight : palette.mid
                            Accessible.role: Accessible.StaticText
                            Accessible.name: padLabel.text
                            onActiveFocusChanged: if (activeFocus) root.startTurbo()
                            Keys.onShortcutOverride: function(event) { root.claimKey(event) }
                            Keys.onPressed: function(event) { root.typeKey(event) }
                            MouseArea {
                                anchors.fill: parent
                                onClicked: pad.forceActiveFocus()
                            }
                            Label {
                                id: padLabel
                                anchors.fill: parent
                                anchors.margins: 8
                                horizontalAlignment: Text.AlignHCenter
                                verticalAlignment: Text.AlignVCenter
                                wrapMode: Text.Wrap
                                textFormat: Text.PlainText
                                font.bold: root.typing
                                text: !root.typing ? "Not typing"
                                    : root.atEnd ? "Last note reached. Press \u2190 to go back."
                                    : "Typing: " + root.turboPlace
                            }
                        }
                        GridLayout {
                            columns: 2
                            columnSpacing: 16
                            Repeater {
                                model: ["R  L", "Write the letter and move on", "Space", "Leave the note blank",
                                        "\u2190  \u2192", "Move without changing anything",
                                        "Backspace", "Go back and delete that sticking", "\u2318Z", "Undo", "Esc", "Stop typing"]
                                delegate: Label {
                                    required property int index
                                    required property string modelData
                                    text: modelData === "\u2318Z" && Qt.platform.os !== "osx" ? "Ctrl+Z" : modelData
                                    font.bold: index % 2 === 0
                                }
                            }
                        }
                        Label {
                            Layout.fillWidth: true
                            wrapMode: Text.Wrap
                            text: "Clicking the score pauses typing. Typing on a note that has a sticking replaces it."
                        }
                    }
                    ColumnLayout {
                        visible: root.tab === 0
                        Layout.fillWidth: true
                        spacing: 4
                        enabled: !root.issue
                        Repeater {
                            id: modeChoices
                            model: ["All uppercase", "All lowercase", "Uppercase accents", "Larger accents"]
                            delegate: RadioButton {
                                id: choice
                                readonly property alias samples: samplesRepeater
                                required property int index
                                required property string modelData
                                Layout.fillWidth: true
                                Layout.preferredHeight: 48
                                text: modelData
                                checked: root.mode === index
                                onClicked: root.mode = index
                                Row {
                                    anchors.right: parent.right
                                    anchors.verticalCenter: parent.verticalCenter
                                    Repeater {
                                        id: samplesRepeater
                                        model: 4
                                        delegate: Column {
                                            required property int index
                                            readonly property bool accent: index === 0 || index === 3
                                            width: 36
                                            Label {
                                                anchors.horizontalCenter: parent.horizontalCenter
                                                text: parent.accent ? ">" : " "
                                                font.bold: true
                                                font.pixelSize: 12
                                            }
                                            Label {
                                                anchors.horizontalCenter: parent.horizontalCenter
                                                text: ["RLRL", "rlrl", "RlrL", "RLRL"][choice.index][index]
                                                font.pixelSize: choice.index === 3 && parent.accent
                                                    ? (root.validation || !root.base || !root.extra ? 18 : Math.min(28, 16 * (1 + root.extra / root.base))) : 16
                                                height: 30
                                                verticalAlignment: Text.AlignVCenter
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        Label {
                            visible: root.mode >= 2
                            text: "Regular accents (>) and marcatos (^) count."
                        }
                        ToolSeparator { orientation: Qt.Horizontal; Layout.fillWidth: true }
                        CheckBox {
                            id: resizeBox
                            visible: root.mode !== 3
                            text: "Set a common text size"
                        }
                        RowLayout {
                            Layout.fillWidth: true
                            visible: root.resizeText
                            Label { text: "Base (pt)" }
                            TextField {
                                id: baseField
                                property var enteredSize: null
                                text: enteredSize === null ? (root.mode === 3 ? "9" : "10") : enteredSize
                                onTextEdited: enteredSize = text
                                Accessible.name: "Base size in points"
                                Layout.preferredWidth: 70
                                selectByMouse: true
                            }
                            Item { Layout.fillWidth: true }
                            Label { visible: root.mode === 3; text: "Accent increase (pt)" }
                            TextField {
                                id: extraField
                                visible: root.mode === 3
                                text: "1"
                                Accessible.name: "Accent increase in points"
                                selectByMouse: true
                                Layout.preferredWidth: 70
                            }
                        }
                        Label {
                            visible: root.mode === 3 && !root.validation
                            text: "Accented letters will be " + (root.base + root.extra).toFixed(1) + " pt."
                        }
                    }
                }
            }
            Label {
                Layout.fillWidth: true
                wrapMode: Text.Wrap
                visible: text.length > 0
                text: root.issue || root.validation || root.notice || (root.turbo || root.needsRange || root.rows.length ? "" :
                    root.stems ? "No stems found." : root.accents ? "No accents, marcatos, staccatos or tenutos found." : "No stickings found. Select a note and choose Add → Text → Sticking.")
                font.bold: true
            }
            Label {
                id: previewLabel
                Layout.fillWidth: true
                wrapMode: Text.Wrap
                visible: !!root.preview && !root.showingResult
                text: {
                    var p = root.preview
                    if (!p) return ""
                    var lines = [p.changes.length + " to change   ·   " + p.unchanged + " unchanged   ·   " + p.skipped + " skipped"]
                    for (var reason in p.reasons) {
                        // Expected exclusions are already in the skipped count.
                        if (reason === "No matching chord" || reason === "Unsupported sticking text or formatting")
                            continue
                        lines.push(p.reasons[reason] + " × " + reason)
                    }
                    return lines.join("\n")
                }
            }
            RowLayout {
                id: buttons
                Layout.fillWidth: true
                Button {
                    id: undoButton
                    visible: !root.turbo
                    text: "Undo"
                    enabled: root.applied.length > 0
                    onClicked: root.undoApply()
                }
                Item { Layout.fillWidth: true }
                Button {
                    text: root.turbo || root.hasApplied || root.issue ? "Close" : "Cancel"
                    onClicked: quit()
                }
                Button {
                    id: applyButton
                    visible: !root.issue && !root.turbo
                    enabled: !!root.preview && root.preview.changes.length > 0
                    text: "Apply"
                    highlighted: true
                    onClicked: root.applyStyle()
                }
            }
        }
    }
}
