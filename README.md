<img src="assets/icon.svg" width="64" height="64" alt="">

# EzSticking

EzSticking 0.6.0 restyles native percussion stickings, sets stem direction or positions accents in a selected passage or an entire MuseScore Studio 4 score. It also types new stickings with one key per note, or writes them all from the rhythm.

## Install

1. Create an `EzSticking` folder inside the plugins location shown in **Preferences → Folders**.
2. Copy `EzSticking.qml`, `Scan.js`, `Styles.js`, `Batch.js`, `Turbo.js` and `Natural.js` into that folder together.
3. In **Home → Plugins**, choose **Reload plugins**, select **EzSticking** and click **Enable**.

## Type stickings with one key per note

1. Open the full score and choose **Plugins → EzSticking**. The **Turbo** page opens in a small window at the top left, over the palettes. The other pages keep that width and only change the height.
2. Click a note in the score. Typing starts there at once.
3. Type **R** and **L**. Each letter is written in the case you type and moves on to the next note.

| Key | Action |
| --- | --- |
| R, L | Write the sticking, or replace the one that is there, and move on |
| Space | Leave the note blank and move on |
| ← → | Move without changing anything |
| Backspace | Go back one note and delete its sticking |
| ⌘Z, ⇧⌘Z | Undo or redo one step in MuseScore |
| Esc | Stop typing |

Turbo stays in the staff and voice of the selected note and skips rests and grace notes. Tied notes get a stop, so press Space to pass them. After the last note it ignores letters, so nothing is overwritten by accident.

The blue frame means EzSticking is listening. **Start when I select a note** is on at first, so selecting a note in the score moves the keyboard to EzSticking. Turn it off to edit the score with the window open. EzSticking remembers your choice. Typing then only starts when you click **Start** or the frame.

After **Esc**, or with the option off, MuseScore's own shortcuts apply in the score: **R repeats the selection**. Nothing starts by itself during note input, for several selected notes, or on the other pages. Other labels, such as RL, still need **Add → Text → Sticking**.

## Write natural sticking from the rhythm

The **Natural** page gives every note the hand that belongs to its place in the beat.

| Count | Hands |
| --- | --- |
| 1 e & a | R L R L |
| 1 trip let | R L R |
| 1 e a | R L L |
| 1 & | R R |

1. Choose **Plugins → EzSticking → Natural** and select a range in the score, or choose **Entire score** for all unpitched percussion.
2. Review the counts and click **Apply**. One Undo removes everything again.

Rests and missing notes never shift the hands, and a selection can start anywhere in a bar. Tied notes and grace notes get no sticking. Notes that already have a sticking keep it, unless you check **Replace existing stickings**. A sticking that already names the right hand counts as unchanged, whatever its case or size. Notes whose linked staves have different stickings are skipped.

- **32nds and faster** alternate within their half beat: 32nds are R L R L. Notes shorter than a 256th share the hand of their 256th.
- **Other tuplets** alternate from their first note. Duplets and quadruplets count like 1 & and 1 e & a.
- **6/8, 9/8, 12/8** and other meters in threes count like triplets: R L R per beat, or R L R L R L for 16ths. In **2/2** the eighths are 1 e & a.
- **A pickup bar** counts backwards from the bar line, so a single 16th pickup is an "a": L.

The letters are uppercase. Use the **Style** page to change their case or size.

## Format just the drumline

1. Open the full score and choose **Plugins → EzSticking**, then the **Style**, **Stems** or **Accents** page. Leave **Selection** active.
2. In the score, select a range across the drumline staves and measures. Check the staff names, measures and counts in the dialog.
3. Pick a tab and formatting option, then click **Apply**. Keep the window open to select another passage or switch tabs.

The three formatting tabs use the same range, including all voices and partial measures. Hidden staves are skipped. For nonadjacent staves, apply once per block. A single note or a list of notes leaves **Apply** disabled. Choose **Entire score** to include every staff, even hidden ones. MuseScore copies stickings and stem directions to linked staves, so on those tabs the range ends with **+ linked staves** when a linked staff outside the selection will change too. Accent positions are not copied.

## Set stems up or down

Open the full score and choose **Plugins → EzSticking → Stems**. Choose **Up**, **Down** or **Automatic**, review the count and click **Apply**. One Undo restores the previous directions.

This tab works even without stickings and leaves all text alone. It counts one stem per chord, including grace notes and beamed notes. Rests and stemless chords are excluded. If a beam crosses the selection boundary, the preview counts its selected stems as skipped. Select the whole beam to change it. The two chords of a two-note tremolo share a stem side, so select both to change them. Beams between two staves are always skipped. **Up** and **Down** make automatic directions explicit, even when a stem already points the chosen way. **Automatic** clears explicit stem and beam directions, including ones set by hand, so MuseScore decides again.

## Put accents and other articulations above or below the staff

Open the full score and choose **Plugins → EzSticking → Accents**. Choose **Above**, **Below** or **Automatic**, review the count and click **Apply**. One Undo restores the previous positions.

This tab works even without stickings. It moves accents (**>**), marcatos, staccatos, tenutos and their combinations, in every voice and on grace notes. Other articulations, such as staccatissimo, stay in place. MuseScore keeps staccatos and tenutos close to the note, so they can sit above or below it inside the staff. **Above** and **Below** make automatic positions explicit, so marks stay put if you flip stems later. **Automatic** clears those positions, including ones set by hand, so MuseScore decides again. Manual offsets stay.

## Style stickings

Open the full score and choose **Plugins → EzSticking → Style**. The examples below use regular accents on the first and fourth notes.

| Mode | Result |
| --- | --- |
| All uppercase | R L R L |
| All lowercase | r l r l |
| Uppercase accents | R l r L |
| Larger accents | R L R L at 10, 9, 9 and 10 pt by default |

**Uppercase accents** and **Larger accents** both count regular accents and marcatos (^), above or below the matching chord. Combined glyphs and tenutos do not trigger emphasis.

The first three modes preserve existing sizes unless you check **Set a common text size**. **Larger accents** starts at 9 pt plus an editable increase. A base size you enter carries across modes. The default increase is 1 pt. For a subtler difference, enter 0.5 pt or as little as 0.1 pt. Sizes accept tenths of a point. Reapplying a style never adds the increase twice.

Review the counts and choose **Apply**. The dialog stays open so you can change the style or sizes and apply again. Each Apply creates one undo command. EzSticking then reads the score again and reports success only if it matches the preview. If it cannot confirm the result, it says so. The edit is already in the score at that point, so review it and undo if needed. **Undo** reverses the last Apply made in this dialog, one Apply per click. If the score has changed since then, it leaves everything alone and points you to Undo in MuseScore. Saving does not count as a change. If another score or a part is active, Undo waits until you return to the score. Close leaves applied edits in place. Save the score when ready.

MuseScore can reset percussion noteheads and staff positions to the active drum map during layout. A conflict anywhere in the score can block Apply, even outside the selection. EzSticking warns about conflicts as soon as the dialog opens or you switch scores. **Show details** lists every affected staff and MIDI pitch with its note count and first measure. Previews and choices stay available, but Apply checks again and stops before editing until the map matches. EzSticking never rewrites the drum map or notes.

### If the drum map does not match

MuseScore 4.7 replaces a kit's drum map when the score's original sound is missing, for example when a Tapspace sound falls back to MS Basic. The notes look right until the next edit, which moves them to the new map's lines. Saving also stores the new map. To recover:

1. Avoid editing or saving over the score. Keep a copy of the original file.
2. Open the percussion panel, choose **Customize kit → Load…** and pick a `.drm` file of the original kit. Click **OK**, not **Cancel**, which lays the notes out with the wrong map.
3. Check the noteheads and positions, then run EzSticking again.

To get a `.drm` file, open the score where the original sound is installed and use **Customize kit → Save as…**. EzSticking cannot detect a custom notehead symbol that changed while its staff line stayed the same.

Use **Add → Text → Sticking** for individual R and L letters. Bold, italic, underlined or struck-through letters and custom fonts keep their formatting. The plugin skips grouped hands and symbols. It ignores lyrics and staff text. See the [specification](SPEC.md) for the full rules.

## Tests

The JavaScript tests use Node.js. The Python scripts launch MuseScore Studio 4.7.8 on macOS with temporary profiles. The first six verify exported scores. `regress.py` and `follow.py` open real windows, so they need an unlocked screen and accessibility permission for the terminal. `follow.py` also moves the mouse. MuseScore runs in a macOS sandbox that keeps the tests away from your own settings and scores. Set the `MSCORE` environment variable to override the executable path.

```sh
node --test tests/*.test.js
python3 -B tests/host.py
python3 -B tests/dialog.py
python3 -B tests/drums.py
python3 -B tests/accents.py
python3 -B tests/turbo.py
python3 -B tests/natural.py
python3 -B tests/regress.py
python3 -B tests/follow.py
```

GitHub Actions runs the JavaScript tests on every push and pull request. The Python scripts need MuseScore Studio, so run them locally.

For a desktop check, open a copy of the [reference score](tests/fixtures/stickings.mscx). Select the first measure on the upper staff, then the lower staff. Check that the range label follows and that clearing the selection disables Apply. Choose **Entire score**, then **Larger accents** with an 11 pt base and +4 pt increase. Expect six changes and one skipped RL. The top staff should read R L R L at 15, 15, 11 and 15 pt. Close the dialog, undo once to restore the mixed case and sizes, then redo once to restore the styled result.
