# Answer key

References use repository-relative paths. Installation and host menu instructions come from the README. Update and removal are inferred from the manual installation and native score format.

## Getting started

Q1. Type your own hands in Turbo or generate them from rhythm in Natural. Stems and Accents also work on unlettered music. EzSticking.qml:13-18 EzSticking.qml:640-674

Q2. The documented test target is MuseScore Studio 4.7.8 on macOS. Other versions, Windows and Linux are unverified. EzSticking.qml:1-9 SPEC.md:3 qa/REPORT.md:65-70

Q3. Under the plugins location in Preferences → Folders, create EzSticking and put EzSticking.qml, Scan.js, Styles.js, Batch.js, Turbo.js and Natural.js together there. EzSticking.qml:1-9 README.md:7-11

Q4. In Home → Plugins, reload plugins, select EzSticking and enable it. Open a score, then choose Plugins → EzSticking. EzSticking.qml:13-18 README.md:9-16

Q5. Close the dialog and replace all six files together in the same folder. Reload plugins and check that it’s enabled. This follows the manual install procedure. EzSticking.qml:5-16 README.md:7-11

Q6. Disable it in Home → Plugins. For manual removal, take its six files out of the plugins folder and reload. Saved letters are native score elements. EzSticking.qml:5-9 Turbo.js:62-74 README.md:7-11

Q7. The dialog has no active score. Open one or switch back to it. EzSticking.qml:105-110 EzSticking.qml:212-223

Q8. Linked parts are blocked. Open the full score and select the snare passage there. EzSticking.qml:105-110 Scan.js:3-11

Q9. Look over the left panel below the toolbars. Taller pages can move up to fit. Scroll inside if necessary. EzSticking.qml:19-25 EzSticking.qml:47-53 EzSticking.qml:177-201 EzSticking.qml:566-571

## Choosing music

Q10. Select a continuous range across those staves and bars, leave Selection on, check the names, measures and counts, then Apply. EzSticking.qml:575-603 EzSticking.qml:857-903 Scan.js:22-55

Q11. The batch pages need a range or Entire score. A list of notes doesn’t qualify. Apply also needs valid settings and at least one proposed change. Scan.js:22-33 EzSticking.qml:89-92 EzSticking.qml:899-903

Q12. Use separate ranges and Apply once per block. The range includes intervening visible staves. Scan.js:35-44 Scan.js:93-99

Q13. Yes. The start is included and the end excluded. A range with no end segment runs to score end. Scan.js:25-33 Scan.js:93-99

Q14. Batch ranges take every voice on each included staff. Turbo follows one voice for entry. Scan.js:93-99 Turbo.js:15-24

Q15. Selection excludes hidden staves and hidden parts as direct targets. Entire score includes hidden staves subject to Natural’s instrument filter. Linked copies can still change. Scan.js:35-44 Scan.js:57-64 EzSticking.qml:139-143

Q16. The label collapses identical visible part names. Otherwise it shows the first and last names, with staff numbers as fallbacks. Scan.js:35-55

Q17. A linked staff lies outside the direct range. MuseScore can copy sticking or chord direction edits there. The counts cover direct targets. Accents omits this warning. Scan.js:57-84 EzSticking.qml:139-143 EzSticking.qml:600-602 Batch.js:108-115

Q18. Cross-staff music belongs to its original staff and voice. Check the source staff and any links. Scan.js:93-99 Scan.js:245-249 qa/REPORT.md:263-275

Q19. No. The scans follow written measures or segments once, independent of playback. Natural.js:102-122 Scan.js:136-144 Turbo.js:16-23

Q20. No. The four batch pages share scope. Check Entire score carefully because Stems includes pitched instruments too. EzSticking.qml:126-143 EzSticking.qml:558-563 EzSticking.qml:575-603

Q21. Yes. Selection is checked about every third of a second. Wait for the range and counts to update. EzSticking.qml:212-243

## Turbo

Q22. Open Turbo, select one note, wait for Typing, then type RLRRLRLL. Each letter advances. EzSticking.qml:382-399 EzSticking.qml:499-505 EzSticking.qml:721-723

Q23. Look for the bold Typing display and thick highlighted border. With the score focused, MuseScore’s R shortcut can repeat a selection. E32 EzSticking.qml:452-457 EzSticking.qml:700-723

Q24. Clear Start when I select a note. This preference persists. Press Esc to stop an active session. EzSticking.qml:364-370 EzSticking.qml:490-493 EzSticking.qml:527-530 EzSticking.qml:736-743

Q25. Select a single note and click Start or the framed area. EzSticking.qml:438-445 EzSticking.qml:707-710 EzSticking.qml:745-751

Q26. Esc remembers that selection. Choose a different notehead or click Start. EzSticking.qml:372-390 EzSticking.qml:429-434

Q27. Auto-start waits for mouse release and checks for note input. Detection depends on MuseScore’s toolbar and input cursor. EzSticking.qml:383-390 EzSticking.qml:401-427

Q28. Only R, L, r and l are written, exactly as typed. Use MuseScore’s Add → Text → Sticking for other labels. EzSticking.qml:471-477 EzSticking.qml:502-505 README.md:27-35

Q29. Turbo checks the actual Latin character produced. Switch to a layout that produces those letters and check typing focus. EzSticking.qml:471-477 EzSticking.qml:704-706

Q30. Repeated letter and Backspace events are ignored. Navigation can repeat. EzSticking.qml:474-477 EzSticking.qml:506-514

Q31. Turbo skips rests and other voices, following main chords on the starting staff and voice across barlines. Turbo.js:5-23

Q32. Turbo writes at the main chord in that voice. Even selecting a grace note targets its main chord. Turbo.js:5-13 Turbo.js:33-39

Q33. Turbo visits tied chords too. Press Space or Right to pass one. Turbo.js:16-23 EzSticking.qml:511-514

Q34. No. Space and Right advance without editing. Left normally moves back without editing. EzSticking.qml:506-514 Turbo.js:103-112

Q35. Backspace returns to the previous chord and removes all its stickings. Retype there. At the first chord there’s no previous chord. EzSticking.qml:506-510 Turbo.js:55-61

Q36. Typing replaces the first native sticking and removes the others in that voice. The first entry’s last leading size tag survives, other inline styling can disappear. Turbo.js:33-39 Turbo.js:55-84

Q37. Further letters are blocked. The first Left unlocks that same note for correction. Backspace there deletes its sticking. Restarting typing resets protection. EzSticking.qml:438-445 EzSticking.qml:499-514 EzSticking.qml:721-723

Q38. Use the standard Undo shortcut while typing, then Redo if needed. Each actual edit is one command. Moving adds none. EzSticking.qml:448-469 Turbo.js:87-112

Q39. Esc stops typing. Use the window close control to exit or switch to a batch page for Cancel or Close. EzSticking.qml:490-493 EzSticking.qml:876-894

Q40. Typing stops. A failed selection during a write rolls that command back. Check the highlighted note and select a single note again. Turbo.js:46-50 Turbo.js:90-100 EzSticking.qml:515-517

## Natural

Q41. Choose Natural, Entire score, review the counts and Apply. It writes uppercase hands on struck unpitched percussion chords. EzSticking.qml:139-143 EzSticking.qml:600-602 Natural.js:120-141 EzSticking.qml:265-281

Q42. Entire score checks for a drumset at the note, including instrument changes. Select a range on the pitched staff instead. EzSticking.qml:139-143 Natural.js:93-99 Natural.js:125-127 E853

Q43. Each half beat starts right. Sixteenths on 1 e & a give R L R L. Natural.js:10-15 Natural.js:35-46 E674

Q44. The missing & still has its rhythmic place. Rests don’t shift the remaining strokes. Natural.js:35-46 Natural.js:120-122 E674

Q45. Normally L in straight 4/4 sixteenths. Natural calculates the whole bar before filtering the range. Natural.js:102-141 E109 EzSticking.qml:139-150

Q46. An attack between slots subdivides that window for the entire voice there. Straight 32nds alternate within that half beat. Natural.js:35-46 Natural.js:136-141 Natural.js:146-165

Q47. In ordinary straight 4/4 the grid stops at a 256th. Finer attacks share that slot’s hand. Natural.js:5-7 Natural.js:35-46

Q48. Groups of three eighths give R L R per dotted beat. Straight sixteenths give R L R L R L. Natural.js:10-15 Natural.js:35-46

Q49. Straight eighths are all R in 5/8 and 7/8. In 2/2 they alternate R L R L per half note. Natural.js:10-15 Natural.js:35-46

Q50. It inherits the hand at its start, then alternates. A beat triplet missing its first attack gives L R. Natural.js:18-23 Natural.js:35-46 Natural.js:57-64 Natural.js:150-159

Q51. Quintuplets alternate from the inherited hand. Powers of two use half-group windows, so a downbeat duplet gives R R and a quadruplet R L R L. Nested groups inherit recursively. Natural.js:18-23 Natural.js:35-46 Natural.js:150-159

Q52. A short opening bar ends at the barline. In 4/4 that sixteenth lands on a. Natural.js:69-75 Natural.js:108-115

Q53. Yes if they complete one bar in the same meter and the first started on beat one. Otherwise later short bars start on beat one. Natural.js:69-75

Q54. Natural reads each staff’s local meter and stretch and works voice by voice. Natural.js:107-115 Natural.js:136-141 Natural.js:148-149

Q55. One fresh notehead makes the main chord a strike. Fully tied continuations and grace notes get no new letters. Existing marks there are left alone. Natural.js:49-55 Natural.js:117-128

Q56. Natural has no lead or pattern selector. Use Turbo for custom hands. Natural.js:35-46 EzSticking.qml:664-688 EzSticking.qml:471-505

Q57. Replacement is off by default. Any existing native entry other than a single matching hand is skipped. Enable replacement to reduce it to one generated letter. EzSticking.qml:683-688 Styles.js:117-130 Turbo.js:55-84

Q58. A single matching hand counts as unchanged regardless of case, surrounding spaces or markup. Use Style to change its appearance. Styles.js:121-129

Q59. Natural compares the lists of stored texts, including inline formatting and case. Reconcile the copies first. Replacement won’t override this skip. Natural.js:129-135 Styles.js:121-127

## Style

Q60. Style only reads native stickings. Add those through the indicated command, Turbo or Natural. Lyrics, fingerings and staff text don’t count. Scan.js:126-146 E854

Q61. No. All uppercase and All lowercase change case without changing the written hand or requiring an accent match. Styles.js:39-53

Q62. Choose Uppercase accents. Standalone accents and marcatos get capitals and other eligible strokes get lowercase. Scan.js:153-160 Styles.js:49-52

Q63. Only standalone regular accents and marcatos above or below count. A separate accent alongside another mark works. Scan.js:109-123 Scan.js:156-158

Q64. Style checks the main chord at the sticking’s exact staff, voice and position. Scan.js:144-160

Q65. Uniform case modes can. Accent modes skip it because there’s no matching chord. Scan.js:151-152 Styles.js:39-45

Q66. Style accepts one R or L in either case with optional whitespace and limited formatting. Other native labels count as skips. Styles.js:29-37

Q67. Style preserves supported bold, italic, underline, strike, face and surrounding spaces. More than one size tag is skipped. Replacement in Turbo or Natural has different rules. Styles.js:29-36 Styles.js:49-64 Turbo.js:75-81

Q68. Choose Larger accents, enter 10 for Base and 1.5 for Accents +. All eligible letters become uppercase. Styles.js:49-63 EzSticking.qml:805-842

Q69. Larger accents uses 9 pt plus 1 pt. Common sizing starts at 10 pt. A typed base carries across modes. EzSticking.qml:812-837

Q70. Use a decimal point, as in 9.5. Enter digits with at most one decimal place and no units. EzSticking.qml:82-87 EzSticking.qml:101-103

Q71. Use at least 0.1 with a leading digit. Base plus increase must stay at or below 100 pt. EzSticking.qml:82-87 EzSticking.qml:101-103

Q72. No. Each target comes from the base plus the increase. Matches count as unchanged. Styles.js:21-24 Styles.js:54-70

Q73. Case alone keeps sizes. Check Set a common text size and apply to equalize them. EzSticking.qml:79-81 EzSticking.qml:94-99 Styles.js:54-70

Q74. Unsupported text or formatting and missing chord matches appear only in the skipped total. Other reasons appear below the preview. EzSticking.qml:866-873

Q75. Yes. Use a uniform case style. Accent modes skip unresolved entries unless a regular accent is already confirmed for the marcato check. Styles.js:39-51 Scan.js:153-160

## Stems

Q76. Yes. Each eligible chord counts once, including grace and beamed chords. Rests and stemless chords are excluded. Scan.js:202-208 Scan.js:225-249

Q77. Automatic settings can look identical. Up and Down set explicit chord and beam directions. Styles.js:91-95 Batch.js:17-30

Q78. Choose Automatic and Apply. This also clears hand-set directions on eligible chords and beams. E56 EzSticking.qml:646-650 Batch.js:17-29

Q79. Include every member of the beam, even across barlines. A hidden member can also put it outside the range. Scan.js:172-186 Scan.js:93-99 Styles.js:85-90

Q80. MuseScore doesn’t accept a direction for those beams. They’re always skipped. Scan.js:216-223 Styles.js:79-85

Q81. Include both chords of the two-note tremolo. They share a stem side. Scan.js:233-239 Styles.js:89-90

Q82. MuseScore copies chord directions but may leave the linked beam’s own direction alone. Check both staves. Batch.js:18-26 Batch.js:108-113

## Accents

Q83. There’s no individual mark filter. Above, Below and Automatic cover accents, marcatos, staccatos, tenutos and five supported combinations, including grace notes. EzSticking.qml:658-662 Scan.js:257-278

Q84. It isn’t in the supported list. Known unrelated symbols are ignored. Scan.js:257-266 Scan.js:283-288

Q85. MuseScore keeps dots and tenutos close to the note. Above selects the side. E662 Batch.js:32-38

Q86. It restores automatic anchoring and glyph direction. Manual offsets remain. E54 Batch.js:32-38

Q87. The anchor must match and the glyph direction must be automatic. A forced glyph direction alone can require an edit. Styles.js:100-110 Batch.js:32-38

Q88. No. Select both copies if both need moving. EzSticking.qml:600-602 qa/REPORT.md:166

Q89. An unreadable symbol, position or direction is skipped. Missing required symbol definitions can disable the whole Accents page. Scan.js:267-297 Styles.js:103-108

## Applying and undoing

Q90. Unchanged entries already match. Skipped entries are excluded by a rule or unreadable. The first count changes from proposed to completed edits after verification. Styles.js:65-71 Styles.js:117-130 EzSticking.qml:309-313 EzSticking.qml:866-873

Q91. No edit yet. Check the refreshed range and counts and click Apply again if correct. EzSticking.qml:265-281

Q92. The batch requests rollback of the whole command. Check the score and preview before retrying. Batch.js:17-30 Batch.js:52-55 EzSticking.qml:282-287

Q93. The change is already committed. Review the score and current counts. Undo if needed. EzSticking.qml:289-313

Q94. Inspect the score and use MuseScore Undo if needed. The dialog cleared its history and preview because it couldn’t verify the result. EzSticking.qml:297-307

Q95. Yes. Each Apply is one command. The dialog’s Undo returns to the last applied page and works backwards in this session. Batch.js:4-9 Batch.js:52-56 E301 EzSticking.qml:321-339

Q96. It couldn’t safely match that Apply. It attempts to redo an unrelated undo and clears dialog history. Use MuseScore’s history carefully. EzSticking.qml:328-349

Q97. Return to the original full score. The dialog retains that entry while a different score or part is active. EzSticking.qml:321-330

Q98. Saving alone shouldn’t invalidate dialog Undo. Save again after undoing if you want that state on disk. Batch.js:154-167 EzSticking.qml:330-338 qa/REPORT.md:115-130

Q99. Both quit the dialog. Applied edits and Turbo letters stay in the score. Save in MuseScore to keep them. EzSticking.qml:889-894 Batch.js:52-56 Turbo.js:90-100

## Drum maps

Q100. Any edit can trigger layout and redraw percussion. The check covers the score beyond the selection, skipping parts with every staff hidden. Batch.js:178-201 Batch.js:217-235

Q101. Yes. It looks up the instrument at the chord’s position and checks grace chords recursively. Batch.js:226-235 Batch.js:264-275

Q102. Preview remains available. Apply checks again before opening an edit command. Turbo also checks when typing gains focus. EzSticking.qml:113-124 EzSticking.qml:282-287 EzSticking.qml:438-445 Batch.js:4-8

Q103. It counts groups by staff, MIDI pitch and problem. Each line gives occurrences and first measure. The warning totals occurrences. EzSticking.qml:616-636 Batch.js:239-252 Batch.js:289-291

Q104. A missing sound can cause MuseScore to substitute a different map before redrawing the score. The next layout may reveal the change. Batch.js:187-192

Q105. Keep the original unsaved and work from a copy. In the percussion panel use Customize kit → Load… with the original .drm, confirm with OK, check the notes and rerun. Export via Save as… where the original kit works. Batch.js:248-251 README.md:94-105

Q106. It only checks. Unmapped custom heads are flagged. A changed custom symbol with unchanged line and head group can escape detection. Batch.js:256-289

Q107. The host didn’t provide required map data. Editing is blocked because the plugin can’t verify safety. Check with the tested MuseScore version. Batch.js:172-176 Batch.js:201-206 Batch.js:226-231 SPEC.md:3

## Mismatches

1. README.md:22 says Space leaves a blank. It preserves any existing entry (EzSticking.qml:511-514, Turbo.js:103-112).
2. README.md:28 and docs/designs/turbo-sticking.md:44 describe final-note protection without a focus limit. Starting again resets it (EzSticking.qml:438-445). The actual prompt also includes a Left instruction (EzSticking.qml:722).
3. README.md:48 simplifies ties. A chord with even one untied head receives a hand (Natural.js:49-55,120-128).
4. README.md:51 describes alternation from the first note. The tuplet’s first slot, even a rest, inherits the enclosing position’s hand (Natural.js:35-46,57-64,150-159).
5. README.md:63 suggests the linked suffix predicts an actual edit. It reports links even with zero proposed changes. Linked beam directions need not follow chord directions (Scan.js:57-64, EzSticking.qml:601, Batch.js:108-113).
6. README.md:106’s formatting and grouped-label protections apply to Style. Turbo and Natural replacement can reduce multiple or grouped entries to one letter and discard inline formatting apart from size (Turbo.js:55-84, Styles.js:121-129).
7. SPEC.md:46 inserts “To add one,” in the empty Style message. The actual second sentence starts “Select a note” (EzSticking.qml:854).
8. docs/designs/selection-scope.md:32 includes “in the score” in the range prompt. The dialog omits those words (EzSticking.qml:602).
9. docs/designs/turbo-sticking.md:19-30,89 shows four long labels, 500 px and a Close button. The current window is 300 wide with five short labels and no Turbo footer (EzSticking.qml:22,550,876-894).
10. docs/designs/turbo-sticking.md:45 promises a paused label. The inactive frame uses a notice or selection prompt, and a new selection can restart typing (EzSticking.qml:383-399,721).
11. qa/REPORT.md:23 says another head in the chord won’t restart Turbo. The selection key now includes notehead and grace indices (EzSticking.qml:372-390).
12. SPEC.md:11 excludes an already selected note from auto-start. Starting the polling timer clears its memory, so a preselected note can qualify on opening, returning to Turbo or enabling the option (EzSticking.qml:364-390).

## Suspected bugs

These are review findings, with no changes to plugin code or new host tests.

1. Rare loss of a manual stem direction on Undo when MuseScore reuses a beam. Already observed in qa/REPORT.md:67, seed 1013. See Batch.js:17-29,59-71 and EzSticking.qml:330-345.
2. Preselected notes may unexpectedly take keyboard focus after changing tabs or enabling automatic start. Test with a single note already selected before opening Turbo (EzSticking.qml:364-399, SPEC.md:11).
3. Redo protection may fail if the last edit only removed a duplicate sticking while leaving the first text identical. Undo clears the flag and Redo compares only the first text (Turbo.js:42-44,55-59, EzSticking.qml:459-466,499-505).
4. A keyboard Undo can invalidate the saved segment used for the last-note comparison. Test undoing creation of the selected final chord with Turbo active (EzSticking.qml:459-468, Turbo.js:26-44).
5. The minimum subdivision can be crossed in tuplets. For a 480-tick quintuplet, a 96-tick slot can halve through 12 to 6 when an attack lies between slots. The loop tests the old size against 7.5 before halving (Natural.js:5-7,18-22,35-46). Compare docs/designs/natural-sticking.md:16-20.

## Inventory

Braces denote substitutions. Each line in a code block is a separate string unless marked as a continuation. Literal \n denotes a line break. Host exception messages are open-ended. No custom ToolTip is declared. The explanatory hints below are inline labels.

### Window, scope and actions

EzSticking.qml:13-18,27-32,544-564,575-603,876-903. The fourth tab opens first. Selection defaults on. Undo, Cancel or Close, and Apply are on the four batch pages. The host supplies the window controls. The undo command names are EzSticking and Turbo sticking (Batch.js:7, Turbo.js:91,105).

```text
EzSticking
Type, generate and style percussion stickings, set stem direction or position accents.
0.6.0
Style
Stems
Accents
Turbo
Natural
Selection
Entire score
All unpitched percussion staves
All staves and voices
Select measures, or choose Entire score.
{scope.label}
{scope.label} + linked staves
Undo
Cancel
Close
Apply
```

Scan.js:35-63,87-90 builds the label from these pieces. The second name is optional, as are the measure suffix and its final number. Turbo uses the same staff fallback.

```text
Staff {staffIndex + 1}
{firstName} – {lastName}, m. {from}–{to}
{firstName}, m. {from}
```

### Turbo

EzSticking.qml:37-38,353-360,690-754. The clickable pad repeats its label for accessibility. Auto-start defaults on and is saved (EzSticking.qml:527-530).

```text
Select one note in the score to start typing.
Select one note in the score, then click Start.
Typing: {staffName}, m. {measureNumber}
Last note reached. Press ← to go back.
Start when I select a note
Start
<b>R L</b> write &nbsp; <b>Space</b> skip &nbsp; <b>← →</b> move<br><b>Backspace</b> delete last &nbsp; <b>{undoKey}</b> undo &nbsp; <b>Esc</b> stop
```

The legend substitutes ⌘Z on macOS and Ctrl+Z elsewhere. Keyboard handling (EzSticking.qml:448-518,537-538,704-706,739, Turbo.js:15-24,55-84) covers the following.

- R, L, r, l by typed character, including Shift-produced capitals. Write and advance. Ignore auto-repeat.
- Space or Right Arrow advances without editing. Left Arrow backs up or unlocks the final note.
- Backspace backs up and clears all native stickings there, or clears the protected final note. Ignore auto-repeat.
- Escape stops typing. StandardKey.Undo and StandardKey.Redo forward MuseScore commands while typing, including ⌘Z and ⇧⌘Z on macOS. Other platforms use Qt’s standard bindings.
- Turbo claims shortcut overrides without Control, Alt or Meta, including Shift alone, even before Start. Other claimed keys have no assigned typing action. Modified shortcuts outside standard Undo and Redo pass through. Tab focus on the checkbox and normal control navigation are handled by Qt.

### Natural, Stems and Accents

EzSticking.qml:640-689. Replacement defaults off. Up and Above default on. The last three lines in each direction group are accessibility names.

```text
Writes R or L on every note from its place in the beat. Rests and missing notes never shift the hands. Tied notes and grace notes get no sticking.
1 e & a
R L R L
1 trip let
R L R
1 e a
R L L
1 &
R R
Replace existing stickings
Up
Down
Automatic
Includes beamed notes and grace notes, with or without stickings. Up and Down also set automatic stems. Automatic returns stems to MuseScore's own placement.
Stems up
Stems down
Automatic stems
Above
Below
Automatic
Moves accents, marcatos, staccatos, tenutos and their combinations, on grace notes too, with or without stickings. Staccatos and tenutos stay close to the note, so they can sit inside the staff. Automatic returns marks to MuseScore's own placement.
All above staff
All below staff
Automatic position
```

### Style

EzSticking.qml:58,79-87,755-843. The first option defaults on. Samples display one character per column with > above the first and fourth and spaces elsewhere. Common sizing defaults off. Base defaults to 10 or 9 in Larger accents, increase to 1. Both fields have pt labels. The total shows one decimal place.

```text
All uppercase
All lowercase
Uppercase accents
Larger accents
>
RLRL
rlrl
RlrL
RLRL
Accents make no difference.
Accents (>) and marcatos (^) count.
Accents (>) and marcatos (^) will be {(base + extra).toFixed(1)} pt.
Set a common text size
Base
Base size in points
pt
Accents +
Accent increase in points
Enter a base size from 1 to 100 pt, in tenths.
Enter an increase from 0.1 pt, in tenths, up to 100 pt in total.
```

### Dialog messages and counts

EzSticking.qml:105-110,265-318,321-349,847-874. Preview reasons follow on separate lines. Notices and validation can also be joined by a newline. The empty preview reserves a single space.

```text
Open a score to use EzSticking.
Open the full score to use EzSticking.
Score or selection changed. Review the updated counts before applying.
No changes made. Resolve the percussion warning above first.
The edit was applied, but EzSticking could not check the result. Review the score and use Undo if needed.\n{error.message}
{count} changed · {plan.unchanged} unchanged · {plan.skipped} skipped
The edit was applied, but the score does not match the preview. Review the score and use Undo if needed. The counts now show the current score.
The last Apply was in another score. Open that score to undo it.
Last Apply undone.
The score changed since the last Apply. Use Undo in MuseScore instead.
No unpitched percussion found. Select the notes instead.
No notes found.
No stems found.
No accents, marcatos, staccatos or tenutos found.
No stickings found. Select a note and choose Add → Text → Sticking.
{p.changes.length} to change · {p.unchanged} unchanged · {p.skipped} skipped
{p.reasons[reason]} × {reason}
{error.message}
```

### Skip reasons and planner safeguards

Scan.js:151-160,297, Styles.js:12-19,35-60,79-96,101-108,121-127. The final two reasons are counted silently (EzSticking.qml:868-870). Unresolved accent is a fallback. The first three strings are defensive errors normally prevented by the controls.

```text
Choose a sticking style.
Enter a positive text size.
Larger accents require a base size and a positive increase.
This MuseScore version does not identify regular accents
Cannot read articulations
Unresolved accent
Cannot identify marcatos
Unavailable font size
Beam crosses staves
Cannot read beam
Beam extends outside the selection
Tremolo extends outside the selection
Cannot read articulation
Linked staves have different stickings
Already has another sticking
No matching chord
Unsupported sticking text or formatting
```

### Host capabilities and edit failures

Scan.js:126-132,257-281, Natural.js:90-92, Batch.js:29,38,50, Turbo.js:49,72,84. The last two sticking errors have different articles.

```text
This MuseScore version does not expose native stickings.
This MuseScore version does not expose what natural sticking needs.
Accent position is unavailable. This MuseScore version does not identify: {missing.join(", ")}.
Accent position is unavailable. This MuseScore version does not expose automatic direction.
Accent position is unavailable. This MuseScore version does not expose articulations.
MuseScore could not update a stem.
MuseScore could not move an articulation.
MuseScore could not update a sticking.
MuseScore could not select the note.
MuseScore could not find the note.
MuseScore could not update the sticking.
```

Possible missing symbols, in display order (Scan.js:258-266) are

```text
articAccentAbove, articAccentBelow, articMarcatoAbove, articMarcatoBelow, articStaccatoAbove, articStaccatoBelow, articTenutoAbove, articTenutoBelow, articAccentStaccatoAbove, articAccentStaccatoBelow, articTenutoAccentAbove, articTenutoAccentBelow, articMarcatoStaccatoAbove, articMarcatoStaccatoBelow, articMarcatoTenutoAbove, articMarcatoTenutoBelow, articTenutoStaccatoAbove, articTenutoStaccatoBelow
```

### Drum map warnings and details

EzSticking.qml:114-124,605-638, Batch.js:172-175,193-235,239-253,256-291. Details are selectable, read-only and newline-separated. The accessible name is Drum map conflicts. The singular uses “note” for one and “notes” otherwise.

```text
Warning: {root.mapWarning}
Show details ({root.mapDetails.length})
Hide details ({root.mapDetails.length})
Drum map conflicts
This MuseScore version does not expose {name}, so EzSticking cannot check that percussion notes stay in place.
The active drum map does not match {total} {note|notes} in this score, so any edit could move or redraw them.\nTo fix this, open the percussion panel, choose Customize kit → Load… and pick the original kit's .drm file. Then run EzSticking again. Do not save over this score before restoring the map.
Staff {Math.floor(track / 4) + 1}, MIDI {pitch}: {problem} ({row.count}×, first in measure {row.measure})
missing from the map
staff line {note.line} would become {map.line(pitch)}
notehead would change
staff line {note.line} would become {map.line(pitch)}, notehead would change
```

Possible values of {name} are

```text
chords
parts
instruments
drum maps
part tracks
instrument changes
element types
drum map entries
notehead groups
grace notes
chord notes
note pitches, staff lines and noteheads
```

The only explicit console diagnostic is separate from the dialog (EzSticking.qml:191-193).

```text
EzSticking could not move its window: {error}
```
