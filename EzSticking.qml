import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import MuseScore 3.0
import "Scan.js" as Scan
import "Styles.js" as Styles
import "Batch.js" as Batch

MuseScore {
    id: root
    title: "EzSticking"
    description: "Style percussion stickings, set stem direction or position accents across a score."
    version: "0.3.1"
    pluginType: "dialog"
    categoryCode: "composing-arranging-tools"
    requiresScore: true
    width: 460
    height: Math.max(500, content.implicitHeight + 40)

    property int tab: 0
    readonly property bool stems: tab === 1
    readonly property bool accents: tab === 2
    readonly property int anchor: below.checked ? 1 : 0
    onAnchorChanged: notice = ""
    readonly property int direction: down.checked ? Direction.DOWN : Direction.UP
    onDirectionChanged: notice = ""
    property int mode: 0
    property var sourceScore: null
    property var rows: []
    property string snapshot: ""
    property string issue: ""
    property string notice: ""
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
        if (issue || validation || !rows.length) return null
        return makePlan(rows)
    }

    function makePlan(current) {
        if (stems) return Styles.planStems(current, direction)
        if (accents) return Styles.planAccents(current, anchor)
        return Styles.plan(current, mode, resizeText ? base : null, extra)
    }

    function validSize(value, minimum) {
        return /^\d+(\.\d)?$/.test(value) && Number(value) >= minimum && Number(value) <= 100
    }

    function readScore() {
        if (!curScore) throw new Error("Open a score to use EzSticking.")
        if (Scan.isPart(curScore)) throw new Error("Open the full score to edit all staves.")
        return stems ? Scan.stems(curScore) : accents ? Scan.accents(curScore) : Scan.scan(curScore)
    }

    function refresh(current) {
        sourceScore = curScore
        snapshot = Batch.snapshot(current)
        // Bind controls to plain values. The host properties lack change
        // signals, and live wrappers may expire before the next preview.
        rows = current.map(function(row) {
            if (stems) return { direction: row.direction, beamDirection: row.beamDirection }
            if (accents) return { anchor: row.anchor, glyph: row.glyph }
            return { element: { text: row.element.text, fontSize: row.element.fontSize },
                     accent: row.accent, reason: row.reason }
        })
    }

    onRun: {
        loadScore()
    }

    function loadScore() {
        notice = ""
        issue = ""
        try {
            refresh(readScore())
        } catch (error) {
            issue = error.message
        }
    }

    function applyStyle() {
        if (!preview || !preview.changes.length) return
        try {
            var current = readScore()
            if (!curScore.is(sourceScore) || snapshot !== Batch.snapshot(current)) {
                refresh(current)
                showingResult = false
                notice = "Score changed. Review the updated counts before applying."
                return
            }
            var plan = makePlan(current)
            var count = Batch.apply(curScore, plan.changes)
            // Re-read the actual markup written by MuseScore. A size edit
            // can add inline tags that the next pass needs to preserve.
            refresh(readScore())
            hasApplied = true
            showingResult = true
            notice = count + " changed   ·   " + plan.unchanged + " unchanged   ·   " + plan.skipped + " skipped"
        } catch (error) {
            issue = error.message
        }
    }

    Pane {
        anchors.fill: parent
        padding: 20
        ColumnLayout {
            id: content
            width: parent.width
            height: parent.height
            spacing: 12
            TabBar {
                id: tabs
                Layout.fillWidth: true
                TabButton { text: "Sticking style" }
                TabButton { text: "Stem direction" }
                TabButton { text: "Accent position" }
                onCurrentIndexChanged: {
                    // Each tab reads different rows. Drop the old ones first.
                    root.rows = []
                    root.tab = currentIndex
                    if (root.sourceScore) root.loadScore()
                }
            }
            Label { text: "Entire score  ·  All staves and voices" }
            ColumnLayout {
                visible: root.stems
                enabled: !root.issue
                Layout.fillWidth: true
                RadioButton { text: "Stems up"; checked: true }
                RadioButton { id: down; text: "Stems down" }
                Label {
                    Layout.fillWidth: true
                    wrapMode: Text.Wrap
                    text: "Includes beamed notes and grace notes, with or without stickings. Automatic stems will be set to the chosen direction."
                }
            }
            ColumnLayout {
                visible: root.accents
                enabled: !root.issue
                Layout.fillWidth: true
                RadioButton { text: "All above staff"; checked: true }
                RadioButton { id: below; text: "All below staff" }
                Label {
                    Layout.fillWidth: true
                    wrapMode: Text.Wrap
                    text: "Includes accents, marcatos, staccatos, tenutos and their combinations, on grace notes too, with or without stickings. MuseScore keeps staccatos and tenutos close to the note, so they can sit inside the staff."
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
                Label { text: "Only a regular accent (>) counts." }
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
                        text: "10"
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
            Label {
                Layout.fillWidth: true
                wrapMode: Text.Wrap
                visible: text.length > 0
                text: root.issue || root.validation || root.notice || (root.rows.length ? "" :
                    root.stems ? "No stems found." : root.accents ? "No accents, marcatos, staccatos or tenutos found." : "No stickings found. Select a note and choose Add → Text → Sticking.")
                font.bold: true
            }
            Label {
                Layout.fillWidth: true
                wrapMode: Text.Wrap
                visible: !!root.preview && !root.showingResult
                text: {
                    var p = root.preview
                    if (!p) return ""
                    var lines = [p.changes.length + " to change   ·   " + p.unchanged + " unchanged   ·   " + p.skipped + " skipped"]
                    for (var reason in p.reasons) lines.push(p.reasons[reason] + " × " + reason)
                    return lines.join("\n")
                }
            }
            Item { Layout.fillHeight: true }
            RowLayout {
                Layout.fillWidth: true
                Item { Layout.fillWidth: true }
                Button {
                    text: root.hasApplied || root.issue ? "Close" : "Cancel"
                    onClicked: quit()
                }
                Button {
                    id: applyButton
                    visible: !root.issue
                    enabled: !!root.preview && root.preview.changes.length > 0
                    text: "Apply"
                    highlighted: true
                    onClicked: root.applyStyle()
                }
            }
        }
    }
}
