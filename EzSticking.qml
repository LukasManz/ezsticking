import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import MuseScore 3.0
import "Scan.js" as Scan
import "Styles.js" as Styles
import "Batch.js" as Batch
import "Turbo.js" as Turbo
import "Natural.js" as Natural

MuseScore {
    id: root
    title: "EzSticking"
    description: "Type, generate and style percussion stickings, set stem direction or position accents."
    version: "0.6.0"
    pluginType: "dialog"
    categoryCode: "composing-arranging-tools"
    requiresScore: true
    // MuseScore resizes the window to the implicit size. It shares the screen
    // with the score, so it only takes the room it needs, and is no wider than
    // MuseScore's side panel.
    implicitWidth: 300
    implicitHeight: Math.min(pane.implicitHeight, 560, Math.max(300, Screen.desktopAvailableHeight - 60))
    width: implicitWidth
    height: implicitHeight

    property int tab: 3
    readonly property bool stems: tab === 1
    readonly property bool accents: tab === 2
    readonly property bool turbo: tab === 3
    readonly property bool natural: tab === 4
    readonly property bool typing: turbo && pad.activeFocus
    // Set after a letter lands on the last note. The next one would replace it.
    property bool atEnd: false
    property var turboScore: null
    property string turboPlace: ""
    readonly property string selectNote: autoStart.checked ? "Select one note or rest in the score to start typing."
        : "Select one note or rest in the score, then click Start."
    // The place that auto-start saw last, so that only a new selection starts it.
    property string seenPlace: ""
    property var inputBar: null
    property var undoHistory: null
    // Lives in MuseScore's score view, so remove it with this window.
    property var mouse: null
    Component.onDestruction: if (mouse && mouse.destroy) mouse.destroy()
    // How far the window moved up to fit a taller page on the screen.
    property real lifted: 0
    onHeightChanged: {
        var host = Window.window
        if (!host) return
        var top = host.y + lifted
        lifted = overhang(top, Screen)
        host.y = top - lifted
    }
    readonly property int anchor: autoAnchor.checked ? 2 : below.checked ? 1 : 0
    onAnchorChanged: notice = ""
    readonly property int direction: autoStems.checked ? Direction.AUTO : down.checked ? Direction.DOWN : Direction.UP
    onDirectionChanged: notice = ""
    readonly property bool leftHanded: leftLead.checked
    onLeftHandedChanged: notice = ""
    property int mode: 0
    property var sourceScore: null
    property var scope: null
    readonly property bool needsRange: !entireScore.checked && !scope
    property var rows: []
    property string snapshot: ""
    // One { score, tab, before, after, command } per Apply. Reassign it, since push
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
    readonly property bool resizeText: mode === 3 || resizeBox.checked
    readonly property real base: Number(baseField.text)
    readonly property real extra: Number(extraField.text)
    readonly property string validation: {
        if (tab !== 0 || !resizeText) return ""
        if (!validSize(baseField.text, 1)) return "Enter a base size from 1 to 100 pt, such as 9 or 9.5."
        if (mode === 3 && (!validSize(extraField.text, 0.1) || base + extra > 100))
            return "Enter an increase from 0.1 pt, such as 1 or 1.5, up to 100 pt in total."
        return ""
    }
    readonly property var preview: {
        if (needsRange || issue || validation || !rows.length) return null
        return makePlan(rows)
    }

    function makePlan(current) {
        if (stems) return Styles.planStems(current, direction, scope ? inside : null)
        if (accents) return Styles.planAccents(current, anchor)
        if (natural) return Styles.planNatural(current, replaceBox.checked, leftHanded)
        return Styles.plan(current, mode, resizeText ? base : null, extra)
    }

    function validSize(value, minimum) {
        return /^\d+(\.\d)?$/.test(value) && Number(value) >= minimum && Number(value) <= 100
    }

    function readScore() {
        if (!curScore) throw new Error("Open a score to use EzSticking.")
        if (Scan.isPart(curScore)) throw new Error("Open the full score to use EzSticking.")
        if (turbo) return []
        if (natural) return Natural.scan(curScore, Scan.linkGroups(curScore))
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
        if (!entireScore.checked) return current.filter(inside)
        // Nobody wants hands on every flute part.
        return natural ? current.filter(function(row) { return row.percussion }) : current
    }

    function refresh(current) {
        issue = ""
        sourceScore = curScore
        scope = readScope()
        snapshot = Batch.snapshot(current)
        rows = plainRows(current)
    }

    // New beams change what a stem edit skips, but not the snapshot, so
    // compare the previewed rows too.
    function isStale(current) {
        return changed() || snapshot !== Batch.snapshot(current) || JSON.stringify(rows) !== JSON.stringify(plainRows(current))
    }

    // Bind controls to plain values. The host properties lack change
    // signals, and live wrappers may expire before the next preview.
    function plainRows(current) {
        return targets(current).map(function(row) {
            if (stems) return { beamSpan: row.beamSpan, tremoloSpan: row.tremoloSpan, track: row.track, tick: row.tick,
                                direction: row.direction, beamDirection: row.beamDirection, crossStaff: row.crossStaff }
            if (natural) return { hand: row.hand, texts: row.texts, uneven: row.uneven }
            if (accents) return { anchor: row.anchor, glyph: row.glyph, reason: row.reason }
            return { element: { text: row.element.text, fontSize: row.element.fontSize },
                     accent: row.accent, marcato: row.marcato, reason: row.reason }
        })
    }

    onRun: {
        loadScore()
        dock()
    }

    // Open at the top left of MuseScore, over its side panel and below the
    // toolbars. Without these internals the window stays in the center.
    function dock() {
        try {
            var view = findItem(ui.rootItem, "MainNotationView")
            var corner = ui.rootItem.mapToGlobal(0, 0)
            var middle = ui.rootItem.mapToGlobal(ui.rootItem.width / 2, ui.rootItem.height / 2)
            var screen = Array.from(Qt.application.screens).find(function(s) {
                return middle.x >= s.virtualX && middle.x < s.virtualX + s.width && middle.y >= s.virtualY && middle.y < s.virtualY + s.height
            }) || Screen
            var top = Math.max(screen.virtualY + 60, view.mapToGlobal(0, 0).y + 40)
            Window.window.x = Math.max(screen.virtualX, Math.min(corner.x, screen.virtualX + screen.width - root.width))
            lifted = overhang(top, screen)
            Window.window.y = top - lifted
        } catch (error) {
            console.log("EzSticking could not move its window:", error)
        }
    }

    // How far a window with this top must move up to fit the screen. Its title
    // bar must stay below the menu bar.
    function overhang(top, screen) {
        var bottom = screen.virtualY + Math.min(screen.height, screen.desktopAvailableHeight)
        return Math.max(0, Math.min(top + height - bottom, top - screen.virtualY - 60))
    }

    function findItem(item, name) {
        if (item.objectName === name) return item
        for (var i = 0; i < item.children.length; ++i) {
            var found = findItem(item.children[i], name)
            if (found) return found
        }
        return null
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
            if (issue || mapWarning || isStale(readScore())) loadScore()
        } catch (error) {
            // Remember the score that failed, so that switching back clears the message.
            loadScore()
        }
    }

    function applyStyle() {
        if (!preview || !preview.changes.length) return
        try {
            var current = readScore()
            if (isStale(current)) {
                refresh(current)
                checkMap()
                showingResult = false
                notice = "Score or selection changed. Review the updated counts before applying."
                return
            }
            var plan = makePlan(targets(current))
            var count
            try {
                count = Batch.apply(curScore, plan.changes, function(change) {
                    Turbo.write(curScore, root, change.place, change.hand)
                })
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
                applied = applied.concat([{ score: curScore, tab: tab, before: before, after: snapshot, command: lastCommand() }])
            } catch (error) {
                applied = []
                rows = []
                issue = "The edit was applied, but EzSticking could not check the result. "
                    + "Review the score and use Undo if needed.\n" + error.message
                return
            }
            showingResult = verified
            notice = verified
                ? count + " changed · " + plan.unchanged + " unchanged · " + plan.skipped + " skipped"
                : "The edit was applied, but the score does not match the preview. "
                    + "Review the score and use Undo if needed. The counts now show the current score."
        } catch (error) {
            // Reload once another score is active.
            sourceScore = curScore
            issue = error.message
        }
    }

    // MuseScore's last command, as its place in the undo history and its name.
    // Null if this MuseScore does not tell. The same model fills its History panel.
    function lastCommand() {
        if (!undoHistory) {
            try {
                undoHistory = Qt.createQmlObject("import MuseScore.NotationScene; UndoHistoryModel {}", root)
            } catch (error) {
                undoHistory = { rowCount: function() { return 0 } }
            }
        }
        if (!undoHistory.rowCount()) return null
        var at = undoHistory.currentIndex
        return at + " " + undoHistory.data(undoHistory.index(at, 0), 0)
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
            // The rows alone can look the same after other edits, or with nothing left to undo.
            if (lastCommand() === entry.command && Batch.snapshot(readScore()) === entry.after) {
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
        // Turbo's own moves are not a new selection.
        seenPlace = placeKey(place)
    }

    // MuseScore sends plugins no signal for a new selection.
    Timer {
        interval: 150
        repeat: true
        running: root.turbo && autoStart.checked
        onRunningChanged: root.seenPlace = ""
        onTriggered: root.followSelection()
    }

    function placeKey(place) {
        if (!place) return ""
        // Another note of the same chord or its grace notes is a new selection too.
        var note = curScore.selection.elements[0]
        if (note.type === Element.REST) return [curScore.scoreName, Scan.exactTick(place.segment), place.track, "rest"].join()
        var chord = note.parent
        function indexIn(list, item) { return Array.from(list).findIndex(function(other) { return other.is(item) }) }
        var grace = chord.parent.type === Element.CHORD ? indexIn(chord.parent.graceNotes, chord) : -1
        return [curScore.scoreName, Scan.exactTick(place.segment), place.track, grace, indexIn(chord.notes, note)].join()
    }

    // Start typing when a different note or rest is selected in the score.
    function followSelection() {
        // Taking the keyboard during a drag would cancel it.
        if (isMouseDown()) return
        var place = curScore && Turbo.position(curScore)
        var seen = placeKey(place)
        if (seen === seenPlace) return
        seenPlace = seen
        if (!place || typing || isNoteInput(place)) return
        // Do not take the keyboard just to repeat a warning.
        if (issue || mapWarning || !sourceScore || !curScore.is(sourceScore)) {
            mapScore = null
            loadScore()
            if (issue || mapWarning) return
        }
        Window.window.requestActivate()
        pad.forceActiveFocus()
    }

    // A PointHandler only watches. It becomes null if MuseScore drops the view.
    function isMouseDown() {
        if (!mouse) {
            try {
                mouse = Qt.createQmlObject("import QtQuick; PointHandler {}", findItem(ui.rootItem, "MainNotationView"))
            } catch (error) {
                mouse = { active: false }
            }
        }
        return mouse.active
    }

    // The plugin API does not tell. MuseScore's toolbar shows it, but leaves
    // out hidden buttons. The input position is also ahead of a note just entered.
    function isNoteInput(place) {
        if (!inputBar) {
            try {
                inputBar = Qt.createQmlObject("import MuseScore.NotationScene; NoteInputBarModel {}", root)
            } catch (error) {
                inputBar = { items: [] }
            }
        }
        if (inputBar.items.some(function(item) { return /^note-input/.test(item.code) && item.checked })) return true
        var cursor = curScore.newCursor()
        cursor.inputStateMode = Cursor.INPUT_STATE_SYNC_WITH_SCORE
        return !!cursor.segment && (cursor.tick !== place.segment.tick || cursor.track !== place.track)
    }

    function stopTurbo(message) {
        startButton.forceActiveFocus()
        notice = message
        // The last letter may have moved the selection since the last poll.
        seenPlace = placeKey(curScore && Turbo.position(curScore))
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
    // selection. Claim every key that could edit the score. It also takes Tab,
    // which reaches the Docs button here, and Space and Enter, which press it.
    function claimKey(event) {
        event.accepted = turbo && !!undoKey(event)
            || (turbo || docsButton.activeFocus || event.key === Qt.Key_Tab)
                && !(event.modifiers & (Qt.ControlModifier | Qt.AltModifier | Qt.MetaModifier))
    }

    function undoTurbo(action) {
        var last = Turbo.lastPlace(curScore)
        var before = last && Turbo.stickingAt(last)
        var text = before ? before.text : ""
        cmd("action://notation/" + action)
        var after = last && Turbo.stickingAt(last)
        // Redoing the letter on the last note protects it again.
        var place = Turbo.position(curScore)
        atEnd = action === "redo" && !!after && (atEnd || after.text !== text) && !!place && place.segment.is(last.segment)
        // Undo selects the note again, unless the edit was not a turbo one.
        if (place) showTurbo(curScore.selection.elements[0])
    }

    // Enter a note, 1/length long, at the selected note or rest.
    function enterNote(length) {
        try {
            var place = curScore && curScore.is(turboScore) && Turbo.position(curScore)
            if (!place) {
                stopTurbo(selectNote)
                return
            }
            // Do not overwrite the last note.
            if (atEnd && Turbo.stickingAt(place)) return
            var tick = Scan.exactTick(place.segment)
            var measure = place.segment.parent
            // Notes last longer or shorter in a local time signature.
            var end = tick + 1920 / length / Natural.meter(curScore.staves[Math.floor(place.track / 4)], measure).stretch
            var bar = { track: place.track, measure: measure, end: end }
            showTurbo(Turbo.enter(curScore, root, place, length, end, function() {
                var rows = Natural.scan(curScore, null, bar)
                if (leftHanded) rows.forEach(function(row) { row.hand = row.hand === "R" ? "L" : "R" })
                return rows
            }))
            atEnd = Scan.exactTick(Turbo.position(curScore).segment) === tick
        } catch (error) {
            stopTurbo(error.message)
        }
    }

    function typeKey(event) {
        claimKey(event)
        if (!event.accepted) return
        var letter = /^[RLrl]$/.test(event.text) ? event.text : ""
        var erase = event.key === Qt.Key_Backspace
        // The same keys as in MuseScore.
        var length = { "5": 4, "4": 8, "3": 16, "2": 32 }[event.text]
        // A held key must not run through the score.
        if (event.isAutoRepeat && (letter || erase || length)) return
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
            if (length) {
                enterNote(length)
                return
            }
            var next = Turbo.step(place, true)
            // Undo can clear the last sticking again.
            var ended = atEnd && Turbo.isLast(place) && !!Turbo.stickingAt(place)
            if (letter) {
                if (ended || place.segment.elementAt(place.track).type === Element.REST) return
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

    // MuseScore reads the title and category up to the first brace, so keep this below them.
    component Hint: Label {
        Layout.fillWidth: true
        wrapMode: Text.Wrap
        font.pixelSize: 11
    }

    Settings {
        category: "EzSticking"
        property alias startOnSelection: autoStart.checked
    }

    Pane {
        id: pane
        anchors.fill: parent
        focus: true
        KeyNavigation.tab: docsButton
        // MuseScore's theme leaves these two to the system. Unselected tabs and Start use them.
        palette.dark: root.palette.windowText
        palette.brightText: root.palette.window
        onActiveFocusChanged: if (activeFocus && root.sourceScore) returnTimer.restart()
        // Covers this tab before Start and while paused.
        Keys.onShortcutOverride: function(event) { root.claimKey(event) }
        padding: 8
        ColumnLayout {
            id: frame
            anchors.fill: parent
            spacing: 6
            RowLayout {
                Layout.fillWidth: true
                spacing: 4
                TabBar {
                    id: tabs
                    Layout.fillWidth: true
                    Layout.preferredHeight: 32
                    currentIndex: 3
                    Repeater {
                        model: ["Style", "Stems", "Accents", "Turbo", "Natural"]
                        delegate: TabButton {
                            required property string modelData
                            text: modelData
                            height: 32
                            horizontalPadding: 1
                        }
                    }
                    onCurrentIndexChanged: {
                        // Each tab reads different rows. Drop the old ones first.
                        root.rows = []
                        root.tab = currentIndex
                        // An issue on one tab must not disable the others.
                        if (root.sourceScore || root.issue) root.loadScore()
                    }
                }
                RoundButton {
                    id: docsButton
                    // A click must not take the keyboard from the pad.
                    focusPolicy: Qt.TabFocus
                    Keys.onTabPressed: focus = false
                    Keys.onReturnPressed: clicked()
                    Keys.onEnterPressed: clicked()
                    Layout.preferredWidth: 22
                    Layout.preferredHeight: 22
                    // The tab bar draws its tabs 4 px low.
                    Layout.topMargin: 8
                    padding: 0
                    flat: true
                    text: "?"
                    Accessible.name: "Docs"
                    contentItem: Label {
                        text: docsButton.text
                        horizontalAlignment: Text.AlignHCenter
                        verticalAlignment: Text.AlignVCenter
                    }
                    background: Rectangle {
                        radius: height / 2
                        color: "transparent"
                        border.width: docsButton.visualFocus ? 2 : 1
                        border.color: docsButton.visualFocus ? palette.highlight : palette.windowText
                    }
                    ToolTip {
                        visible: docsButton.hovered
                        text: "Docs"
                        y: docsButton.height + 4
                        palette.toolTipBase: docsButton.palette.window
                        palette.toolTipText: docsButton.palette.windowText
                    }
                    onClicked: Qt.openUrlExternally("https://lukasmanz.github.io/ezsticking/")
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
                    spacing: 6
                    ColumnLayout {
                        visible: !root.turbo
                        Layout.fillWidth: true
                        spacing: 2
                        RowLayout {
                            spacing: 12
                            RadioButton {
                                id: selectionOnly
                                padding: 0
                                text: "Selection"
                                checked: true
                            }
                            RadioButton {
                                id: entireScore
                                padding: 0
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
                            text: entireScore.checked ? (root.natural ? "All unpitched percussion staves" : "All staves and voices")
                                : root.scope ? root.scope.label + (root.scope.linked && !root.accents ? " + linked staves" : "")
                                : "Select measures, or choose Entire score."
                        }
                    }
                    ColumnLayout {
                        visible: !!root.mapWarning
                        Layout.fillWidth: true
                        // Keep it clear of the outer scroll bar.
                        Layout.rightMargin: 14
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
                        RowLayout {
                            spacing: 12
                            RadioButton { text: "Up"; Accessible.name: "Stems up"; padding: 0; checked: true }
                            RadioButton { id: down; text: "Down"; Accessible.name: "Stems down"; padding: 0 }
                            RadioButton { id: autoStems; text: "Automatic"; Accessible.name: "Automatic stems"; padding: 0 }
                        }
                        Hint { text: "Includes beamed notes and grace notes, with or without stickings. Up and Down also set automatic stems. Automatic returns stems to MuseScore's own placement." }
                    }
                    ColumnLayout {
                        visible: root.accents
                        enabled: !root.issue
                        Layout.fillWidth: true
                        RowLayout {
                            spacing: 12
                            RadioButton { text: "Above"; Accessible.name: "All above staff"; padding: 0; checked: true }
                            RadioButton { id: below; text: "Below"; Accessible.name: "All below staff"; padding: 0 }
                            RadioButton { id: autoAnchor; text: "Automatic"; Accessible.name: "Automatic position"; padding: 0 }
                        }
                        Hint { text: "Moves accents, marcatos, staccatos, tenutos and their combinations, on grace notes too, with or without stickings. Staccatos and tenutos stay close to the note, so they can sit inside the staff. Automatic returns marks to MuseScore's own placement." }
                    }
                    ColumnLayout {
                        visible: root.natural
                        enabled: !root.issue
                        Layout.fillWidth: true
                        Hint { text: "Writes R or L on every note from its place in the beat. Rests and missing notes never shift the hands. Triplets in a row keep alternating, in 6/8 and 12/8 too. Tied notes and grace notes get no sticking." }
                        GridLayout {
                            columns: 4
                            columnSpacing: 12
                            rowSpacing: 2
                            Repeater {
                                model: ["1 e & a", "R L R L", "2 triplets", "RLR LRL", "1 e a", "R L L", "1 &", "R R"]
                                delegate: Label {
                                    required property int index
                                    required property string modelData
                                    text: root.leftHanded && index % 2 ? modelData.replace(/[RL]/g, function(hand) { return hand === "R" ? "L" : "R" }) : modelData
                                    font.bold: index % 2 === 1
                                }
                            }
                        }
                        CheckBox {
                            id: replaceBox
                            padding: 0
                            text: "Replace existing stickings (all capitals)"
                            onCheckedChanged: root.notice = ""
                        }
                    }
                    ColumnLayout {
                        visible: root.turbo
                        Layout.fillWidth: true
                        spacing: 6
                        Rectangle {
                            id: pad
                            Layout.fillWidth: true
                            implicitHeight: padLabel.implicitHeight + 16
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
                                anchors.left: parent.left
                                anchors.right: parent.right
                                anchors.verticalCenter: parent.verticalCenter
                                anchors.margins: 8
                                horizontalAlignment: Text.AlignHCenter
                                wrapMode: Text.Wrap
                                textFormat: Text.PlainText
                                font.bold: root.typing
                                text: !root.typing ? root.notice || root.selectNote
                                    : root.atEnd ? "Last note reached. Press \u2190 to go back."
                                    : "Typing: " + root.turboPlace
                            }
                        }
                        Label {
                            Layout.fillWidth: true
                            horizontalAlignment: Text.AlignHCenter
                            wrapMode: Text.Wrap
                            font.pixelSize: 11
                            text: "<b>R L</b> write &nbsp; <b>Space</b> skip &nbsp; <b>\u2190 \u2192</b> move<br><b>Backspace</b> delete last &nbsp; <b>"
                                + (Qt.platform.os === "osx" ? "\u2318Z" : "Ctrl+Z") + "</b> undo &nbsp; <b>Esc</b> stop"
                        }
                        RowLayout {
                            Layout.fillWidth: true
                            spacing: 4
                            Repeater {
                                id: lengths
                                model: [4, 8, 16, 32]
                                delegate: Button {
                                    required property int index
                                    required property int modelData
                                    // A click must not take the keyboard from the pad.
                                    focusPolicy: Qt.TabFocus
                                    Layout.fillWidth: true
                                    Layout.preferredHeight: 28
                                    padding: 0
                                    text: (5 - index) + " = 1/" + modelData
                                    Accessible.name: "Enter a 1/" + modelData + " note"
                                    onClicked: {
                                        pad.forceActiveFocus()
                                        // Starting can be refused.
                                        if (pad.activeFocus) root.enterNote(modelData)
                                    }
                                }
                            }
                        }
                        RowLayout {
                            Layout.fillWidth: true
                            CheckBox {
                                id: autoStart
                                // A click must not take the keyboard from the pad.
                                focusPolicy: Qt.TabFocus
                                checked: true
                                padding: 0
                                text: "Start when I select a note"
                            }
                            Item { Layout.fillWidth: true }
                            Button {
                                id: startButton
                                Layout.preferredWidth: 60
                                Layout.preferredHeight: 30
                                text: "Start"
                                highlighted: true
                                onClicked: pad.forceActiveFocus()
                            }
                        }
                    }
                    RowLayout {
                        visible: root.turbo || root.natural
                        spacing: 12
                        Label { text: "Lead" }
                        RadioButton { text: "Right"; Accessible.name: "Right-hand lead"; focusPolicy: Qt.TabFocus; padding: 0; checked: true }
                        RadioButton { id: leftLead; text: "Left"; Accessible.name: "Left-hand lead"; focusPolicy: Qt.TabFocus; padding: 0 }
                    }
                    ColumnLayout {
                        visible: root.tab === 0
                        Layout.fillWidth: true
                        spacing: 2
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
                                Layout.preferredHeight: 34
                                padding: 0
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
                                            width: 24
                                            Label {
                                                anchors.horizontalCenter: parent.horizontalCenter
                                                text: parent.accent ? ">" : " "
                                                font.bold: true
                                                font.pixelSize: 11
                                                height: 11
                                            }
                                            Label {
                                                anchors.horizontalCenter: parent.horizontalCenter
                                                text: ["RLRL", "rlrl", "RlrL", "RLRL"][choice.index][index]
                                                font.pixelSize: choice.index === 3 && parent.accent
                                                    ? (root.validation || !root.base || !root.extra ? 17 : Math.min(22, 15 * (1 + root.extra / root.base))) : 15
                                                height: 23
                                                verticalAlignment: Text.AlignVCenter
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        Hint {
                            text: root.mode < 2 ? "Accents make no difference."
                                : "Accents (>) and marcatos (^) " + (root.mode === 2 || root.validation ? "count."
                                    : "will be " + (root.base + root.extra).toFixed(1) + " pt.")
                        }
                        // Always the same height, so that no choice moves the buttons.
                        RowLayout {
                            Layout.fillWidth: true
                            CheckBox {
                                id: resizeBox
                                visible: root.mode !== 3
                                padding: 0
                                text: "Set a common text size"
                            }
                            Label { visible: root.mode === 3; text: "Base" }
                            TextField {
                                id: baseField
                                property var enteredSize: null
                                enabled: root.resizeText
                                text: enteredSize === null ? (root.mode === 3 ? "9" : "10") : enteredSize
                                onTextEdited: enteredSize = text
                                onTextChanged: root.notice = ""
                                Accessible.name: "Base size in points"
                                Layout.preferredWidth: 48
                                Layout.preferredHeight: 28
                                selectByMouse: true
                            }
                            Label { text: "pt" }
                            Item { Layout.fillWidth: true }
                            Label { visible: root.mode === 3; text: "Accents +" }
                            TextField {
                                id: extraField
                                visible: root.mode === 3
                                text: "1"
                                onTextChanged: root.notice = ""
                                Accessible.name: "Accent increase in points"
                                selectByMouse: true
                                Layout.preferredWidth: 48
                                Layout.preferredHeight: 28
                            }
                            Label { visible: root.mode === 3; text: "pt" }
                        }
                    }
                }
            }
            Label {
                id: message
                Layout.fillWidth: true
                wrapMode: Text.Wrap
                visible: text.length > 0
                text: root.issue || [root.turbo ? "" : root.notice, root.validation].filter(Boolean).join("\n") || (root.turbo || root.needsRange || root.rows.length ? "" :
                    root.natural ? (entireScore.checked ? "No notes found on unpitched percussion staves. For other staves, use Selection." : "No notes found.") :
                    root.stems ? "No stems found." : root.accents ? "No accents, marcatos, staccatos or tenutos found." : "No stickings found. Select a note and choose Add → Text → Sticking.")
                font.bold: true
            }
            Label {
                id: previewLabel
                Layout.fillWidth: true
                wrapMode: Text.Wrap
                // Keeps its line without a range, so that selecting does not move the buttons.
                visible: !root.turbo && !root.showingResult && (!!root.preview || !message.visible)
                text: {
                    var p = root.preview
                    if (!p) return " "
                    var lines = [p.changes.length + " to change · " + p.unchanged + " unchanged · " + p.skipped + " skipped"]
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
                visible: !root.turbo
                Layout.fillWidth: true
                Button {
                    id: undoButton
                    Layout.preferredWidth: 64
                    Layout.preferredHeight: 30
                    text: "Undo"
                    enabled: root.applied.length > 0
                    onClicked: root.undoApply()
                }
                Item { Layout.fillWidth: true }
                Button {
                    Layout.preferredWidth: 64
                    Layout.preferredHeight: 30
                    text: root.hasApplied || root.issue ? "Close" : "Cancel"
                    onClicked: quit()
                }
                Button {
                    id: applyButton
                    Layout.preferredWidth: 80
                    Layout.preferredHeight: 30
                    visible: !root.issue
                    enabled: !!root.preview && root.preview.changes.length > 0
                    text: "Apply"
                    highlighted: enabled
                    onClicked: root.applyStyle()
                }
            }
        }
    }
}
