---
title: Troubleshooting
nav_order: 13
---

# Troubleshooting

Find what you see in this list. If the window shows a message, search this page for its words.

- [EzSticking is not in the menu](#ezsticking-is-not-in-the-menu)
- [The window asks for a score](#the-window-asks-for-a-score)
- [Apply is grey](#apply-is-grey)
- [Apply reported a problem](#apply-reported-a-problem)
- [Turbo does not type](#turbo-does-not-type)
- [R repeated my music](#r-repeated-my-music)
- [Something was skipped](#something-was-skipped)
- [The result looks wrong](#the-result-looks-wrong)
- [Undo does not work](#undo-does-not-work)
- [Drum map warning](#drum-map-warning)
- [MuseScore version messages](#musescore-version-messages)
- [Lines that are not errors](#lines-that-are-not-errors)
- [Any other message](#any-other-message)

Numbers, staff names and measures in the examples are different in your score.

## EzSticking is not in the menu

- Look in **Plugins → Composing/arranging tools → EzSticking**, not directly under **Plugins**.
- Go to **Home → Plugins**, click **Reload plugins** and look under **Disabled**. Click EzSticking, then **Enable**.
- If it is not there, check that all six files are together in one folder in the right place. See [Install](install.md).

**You choose it and nothing opens.** MuseScore's **Home** tab is probably showing, or the window is already open. Go to the score and look at the top left, then choose EzSticking again.

**The window has disappeared or moved.** It opens at the top left of MuseScore, over the left panel. It changes its height when you switch pages and moves up if a tall page does not fit. See [Where is the window?](quick-start.md#where-is-the-window). Choosing it again while it is open does not open a second one.

## The window asks for a score

### "Open a score to use EzSticking."

No score is active. Open one or go back to its tab. The message goes away by itself.

### "Open the full score to use EzSticking."

You are looking at a part, which is the separate sheet for one player. EzSticking only works in the full score. Open the tab of the full score and select your passage there.

## Apply is grey

### "Select measures, or choose Entire score."

There is no range. One note, or several notes picked one by one, is not enough. Click the first measure, then hold **Shift** and click the last one. See [Select a passage](selections.md#select-a-passage).

### "0 to change · 12 unchanged · 0 skipped"

Nothing is left to change. Everything already matches or is skipped. If most of it is skipped, see [Something was skipped](#something-was-skipped).

### "No stickings found. Select a note and choose Add → Text → Sticking."

Style found no stickings in the passage. Letters written as lyrics, fingerings or staff text do not count, even if they look the same. Write stickings with [Turbo](turbo.md) or [Natural](natural.md), or with MuseScore's **Add → Text → Sticking**.

### "No notes found on unpitched percussion staves. For other staves, use Selection."

Natural with **Entire score** only writes on drums and other unpitched percussion, and found no notes there. For a marimba, xylophone or other pitched instrument, choose **Selection** and select the notes.

### "No notes found."

Natural found no note that is struck in the passage. Rests, grace notes and notes that only continue a tie get no letter.

### "No stems found."

The passage has no notes with stems, for example only rests or whole notes.

### "No accents, marcatos, staccatos or tenutos found."

The passage has none of the marks that Accents can move. Others, such as staccatissimo, do not count. See [Accents](accents.md).

### "Enter a base size from 1 to 100 pt, such as 9 or 9.5."

The text size on the Style page is not valid. Type only a number, with a point and not a comma, and at most one digit after it: `9.5`, not `9,5` or `9.25`.

### "Enter an increase from 0.1 pt, such as 1 or 1.5, up to 100 pt in total."

The number in **Accents +** is not valid. Use at least `0.1`, with the zero in front. Base size and increase together can be at most 100 pt.

## Apply reported a problem

### "Score or selection changed. Review the updated counts before applying."

Nothing was edited. The score or your selection was different from the preview. Check the new counts and click **Apply** again.

### "No changes made. Resolve the percussion warning above first."

Nothing was edited. Usually the drum map does not match the notes: follow [Fix the drum map](drum-map.md#fix-the-drum-map). If the warning starts with "Warning: This MuseScore version does not expose", see [MuseScore version messages](#musescore-version-messages).

### "The edit was applied, but the score does not match the preview. Review the score and use Undo if needed. The counts now show the current score."

The edit is in the score, but something came out differently. Look at the passage. If it is wrong, click **Undo** in the window.

### "The edit was applied, but EzSticking could not check the result. Review the score and use Undo if needed."

The edit is in the score, but EzSticking could not read the score afterwards. A second line gives the cause. Look at the passage. If it is wrong, click the score and use MuseScore's own Undo. The **Undo** button in the window is grey in this case.

### "MuseScore could not update a sticking."

MuseScore refused one change on the Style page. EzSticking then cancels that whole edit, so it does not stay half done. Check the score, select the passage again and retry. If it keeps happening, [report it](report-a-bug.md).

### "MuseScore could not update a stem."

MuseScore refused one change on the Stems page. The whole edit is cancelled, so no stems stay half done. Check the score, select the passage again and retry.

### "MuseScore could not move an articulation."

MuseScore refused one change on the Accents page. The whole edit is cancelled. Check the score, select the passage again and retry. An articulation is a playing mark such as an accent or a staccato dot.

### "MuseScore could not update the sticking."

MuseScore refused one change in Natural or Turbo. In Natural, the whole edit is cancelled. In Turbo, typing stops. Check the highlighted note and its sticking. Then select the note you want and click **Start**.

### "MuseScore could not find the note."

EzSticking could not reach a note in Natural or Turbo, so it wrote nothing. Select the passage or the note again and retry.

### "The drum map puts this sound in voice 2. Select a note or rest there."

The number can differ. When you [enter notes](turbo.md#enter-notes), MuseScore puts each drum in the voice that its drum map names. Nothing was written. Select a note or rest in that voice, or enter the note in MuseScore.

### "The drum map has no sound for voice 2."

The number can differ. The selected voice has no earlier note to copy, and the drum map puts all its drums in other voices. Nothing was written. Select a note or rest in another voice.

### "The drum map does not have this sound. Select another note or a rest."

When you [enter notes](turbo.md#enter-notes), Turbo copies the sound of the selected note. The drum map has no entry for this one, so MuseScore cannot enter it. Nothing was written. Select another note or a rest.

### "MuseScore could not enter the note."

Nothing was written. Select the note or rest again and retry, or enter the note in MuseScore.

### "MuseScore could not select the note."

Only in Turbo. Typing stops and the letter you just typed is not written. Check the highlighted note and its sticking. Then select the note you want and click **Start**.

## Turbo does not type

A thick, highlighted frame means that Turbo has the keyboard. Look for "Typing:" before you enter letters, for example "Typing: Snare Drum, m. 1". If the frame is thin, select one note or rest and click **Start**.

### "Select one note or rest in the score to start typing."

Click one notehead or rest. A whole measure, several notes or a letter does not start Turbo. You also see this after **Esc** and after you change to another score.

### "Select one note or rest in the score, then click Start."

**Start when I select a note** is off. Click one notehead or rest, then **Start** or the frame.

### "Last note reached. Press ← to go back."

You have written the last note in this voice. More letters are ignored so that the last one is not replaced by mistake. To correct it, press **←** once, then type the right letter. The message can be gone after you come back to Turbo or use Undo and Redo. The next letter then replaces the last one.

### Other causes

| What you see | Why, and what to do |
| --- | --- |
| Clicking the same note after **Esc** does nothing | Turbo waits for a different selection. Click another note or rest, or click **Start**. |
| Nothing starts while you enter notes | Turbo tries not to start by itself during note input, MuseScore's mode for adding notes. Press **Esc** in the score to leave it, then click a note. |
| A drum map warning | Typing is blocked until you [fix the drum map](drum-map.md#fix-the-drum-map). |
| The frame says "Typing:", but the letters do nothing | R and L do nothing on a rest. On a note, your keyboard must produce the Latin letters R and L. Change the keyboard layout. |
| Holding a key writes only one letter | This is on purpose. Press the key once for each note. |
| It skips a note | When typing letters, Turbo follows one voice and passes over rests and grace notes. Click the note you want. |
| It stops on a tied note | Press **Space** to pass it. |

See [Turbo](turbo.md) for all keys.

## R repeated my music

In MuseScore, **R** repeats the selection. The score had the keyboard, not Turbo.

1. Click the score and press **⌘Z** on a Mac or **Ctrl+Z** elsewhere until the extra music is gone.
2. Click one note and wait for the thick frame and "Typing:".
3. Then type.

Turn on **Start when I select a note** so that clicking a note or rest starts Turbo by itself. After **Esc**, the keys belong to MuseScore again as soon as you click the score.

## Something was skipped

The window lists the reason with a number, for example "4 × Already has another sticking". Unchanged items already match. Skipped items are left alone. See also [Unchanged and skipped](apply-undo.md#unchanged-and-skipped).

### Skipped, with no reason shown

This happens on the Style page. Two reasons are only counted. The window never shows their names:

- **Unsupported sticking text or formatting:** the sticking is not a single R or L, for example "RL" or "(R)", or it has formatting that Style cannot keep, such as two text sizes, a symbol or raised text. Change it by hand.
- **No matching chord:** an accent style found no note for the letter, for example above a rest. Use **All uppercase** or **All lowercase**.

### "Already has another sticking"

Natural: the note has a different letter, several letters or another label. Check **Replace existing stickings** to overwrite it.

### "Linked staves have different stickings"

Natural: [linked staves](selections.md#linked-staves) show the same music, but their stickings on this note differ. A different case or format is enough. Delete the stickings on this note on both staves, then apply again. **Replace existing stickings** does not help.

### "Cannot read articulations"

Style, accent styles: EzSticking could not read the marks on the note, so it does not know if there is an accent. Use **All uppercase** or **All lowercase**, or change the letter by hand.

### "Cannot identify marcatos"

Style, accent styles: EzSticking could not tell if the note has a marcato (^), a strong accent. Use **All uppercase** or **All lowercase**, or change the letter by hand.

### "This MuseScore version does not identify regular accents"

The accent styles cannot work in this version of MuseScore. Use **All uppercase** or **All lowercase**. See also [MuseScore version messages](#musescore-version-messages).

### "Unavailable font size"

Style: EzSticking could not read the current size of the letter. Choose one of the first three styles with **Set a common text size** off.

### "Beam extends outside the selection"

Stems: a beam joins short notes, and all its stems turn together. Part of this one is not selected. Select every note of the beam, also across the bar line.

### "Tremolo extends outside the selection"

Stems: the two notes of a two-note tremolo share a stem side, and only one is selected. Select both.

### "Beam crosses staves"

Stems: the beam joins notes on two staves. MuseScore accepts no direction for it, so it is always skipped, also with **Entire score**.

### "Cannot read beam"

Stems: EzSticking could not find out which notes the beam joins. Set these stems by hand in MuseScore. Or use **Entire score**, which does not need this check but sets the chosen direction on all stems in the score that can be changed.

### "Cannot read articulation"

Accents: EzSticking could not read the mark, its position or its direction. Move it by hand in MuseScore.

## The result looks wrong

| What you see | Why, and what to do |
| --- | --- |
| Natural gives R R for two eighths | Each half beat starts with the right hand. See the [counting rules](natural.md#counting-rules). |
| Triplets or 6/8 stay R L R, R L R | They are probably old letters. Turn on [**Replace existing stickings**](natural.md#skipped-and-unchanged) and apply again. New ones [alternate](natural.md#triplets-and-other-tuplets): R L R, L R L. |
| A lowercase r stays after Natural | Turn on [**Replace existing stickings**](natural.md#skipped-and-unchanged) for plain capitals. Use [Style](style.md) to change case alone. |
| Letters have different sizes after you changed the case | Case styles keep the sizes. Check **Set a common text size** and apply again. |
| An accented letter did not get bigger | Only a separate accent (>) or marcato (^) on the same note and voice counts. A combined sign, such as accent with staccato in one symbol, does not. See [Style](style.md). |
| Stems shows changes, but the stems already point up | They point up automatically. **Up** makes the direction fixed. See [Stems](stems.md). |
| Beamed stems on a linked staff did not turn | MuseScore does not copy the direction of beams. Select the linked staff and apply there too. |
| Staccato dots are still inside the staff after **Above** | MuseScore keeps staccatos and tenutos close to the note. See [Accents](accents.md). |
| Another staff changed too | It is a linked staff, or it shows notes that belong to the staff you selected. See [Selections](selections.md). |
| Drum notes moved or have other noteheads | The drum map is wrong. Do not save. See [Drum map conflicts](drum-map.md). |

## Undo does not work

### "The score changed since the last Apply. Use Undo in MuseScore instead."

The last Apply is no longer MuseScore's newest edit. Something else was edited after it, or you already undid it in MuseScore. EzSticking left the score as it was, and its **Undo** button is now grey. Click the score and press **⌘Z** or **Ctrl+Z**. MuseScore takes back the newest edit first.

### "The last Apply was in another score. Open that score to undo it."

Go back to the tab of the full score where you clicked **Apply**, then click **Undo** again.

### Undo is grey

You have not applied anything since you opened the window, you have undone it all, or one of the messages on this page cleared the list. Use MuseScore's own Undo.

### ⌘Z or Ctrl+Z does nothing

Click the score first. The EzSticking window only passes these keys on while Turbo is typing.

More: [Undo](apply-undo.md#undo).

## Drum map warning

### "Warning: The active drum map does not match 16 notes in this score, so any edit could move or redraw them."

The message goes on: "To fix this, open the percussion panel, choose Customize kit → Load… and pick the original kit's .drm file. Then run EzSticking again. Do not save over this score before restoring the map."

The drum map says on which line each drum is written. It no longer fits the notes. Do not save, and follow [Fix the drum map](drum-map.md#fix-the-drum-map). For a single note the message says "1 note".

### Lines in Show details

The button shows how many lines there are, for example "Show details (1)" or "Hide details (1)". Staff, MIDI number, line numbers, count and measure vary.

| Line | Meaning |
| --- | --- |
| "Staff 1, MIDI 38: staff line 3 would become 1 (16×, first in measure 1)" | The next edit would move these notes. |
| "Staff 1, MIDI 38: notehead would change (16×, first in measure 1)" | The next edit would change their noteheads. |
| "Staff 1, MIDI 38: staff line 3 would become 1, notehead would change (16×, first in measure 1)" | Both. |
| "Staff 1, MIDI 38: missing from the map (16×, first in measure 1)" | The map has no entry for this drum sound. |

The fix is the same for all of them. [Read Show details](drum-map.md#read-show-details) explains the numbers.

## MuseScore version messages

EzSticking could not get something it needs from your version of MuseScore. No setting in the score fixes this. EzSticking needs MuseScore Studio 4.7 or later and was tested with 4.7.8. On macOS, **MuseScore Studio → About MuseScore Studio** shows yours. If you have the tested version, [report it](report-a-bug.md).

| Message | What does not work |
| --- | --- |
| "This MuseScore version does not expose native stickings." | The Style page |
| "This MuseScore version does not expose what natural sticking needs." | The Natural page |
| "Accent position is unavailable. This MuseScore version does not expose automatic direction." | The Accents page |
| "Accent position is unavailable. This MuseScore version does not expose articulations." | The Accents page |
| "Accent position is unavailable. This MuseScore version does not identify: articAccentAbove, articAccentBelow." | The Accents page. The names vary, see below. |
| "Warning: This MuseScore version does not expose drum maps, so EzSticking cannot check that percussion notes stay in place." | **Apply** on every page, and typing in Turbo. The words "drum maps" vary, see below. |

The message about accent position can name one or more of these marks. They are MuseScore's internal names. You do not need to understand them, only to copy them into a report:

- `articAccentAbove`, `articAccentBelow`
- `articMarcatoAbove`, `articMarcatoBelow`
- `articStaccatoAbove`, `articStaccatoBelow`
- `articTenutoAbove`, `articTenutoBelow`
- `articAccentStaccatoAbove`, `articAccentStaccatoBelow`
- `articTenutoAccentAbove`, `articTenutoAccentBelow`
- `articMarcatoStaccatoAbove`, `articMarcatoStaccatoBelow`
- `articMarcatoTenutoAbove`, `articMarcatoTenutoBelow`
- `articTenutoStaccatoAbove`, `articTenutoStaccatoBelow`

The message about percussion notes can name one of these instead of "drum maps":

- "chords"
- "parts"
- "instruments"
- "part tracks"
- "instrument changes"
- "element types"
- "drum map entries"
- "notehead groups"
- "grace notes"
- "chord notes"
- "note pitches, staff lines and noteheads"

## Lines that are not errors

| Line | Meaning |
| --- | --- |
| "12 to change · 0 unchanged · 0 skipped" | The preview. Nothing has been edited yet. |
| "12 changed · 0 unchanged · 0 skipped" | **Apply** worked. |
| "Last Apply undone." | **Undo** worked. |
| "Typing: Snare Drum, m. 1" | Turbo is ready for the note at this place. |
| "Snare Drum – Bass Drum, m. 1–4" | The staves and measures that **Apply** will change. |
| "Snare Drum, m. 1–4 + linked staves" | MuseScore can copy the edit to a [linked staff](selections.md#linked-staves) outside your selection. |
| "All staves and voices" | **Entire score** is on. |
| "All unpitched percussion staves" | **Entire score** is on in Natural. |
| "Accents make no difference." | This Style option treats all letters the same. |
| "Accents (>) and marcatos (^) count." | These marks decide which letters are capitals. |
| "Accents (>) and marcatos (^) will be 10.0 pt." | The size of accented letters: base size plus increase. |

## Any other message

A text that is not on this page comes from an unexpected error. Nothing on this page explains it. Copy the exact words and [report it](report-a-bug.md).

"EzSticking could not move its window: …", with the cause at the end, appears only in MuseScore's log, not in the window. EzSticking then opens in the center instead of at the top left. You can move it by hand.

These texts are safety checks that you should never see. If one appears, please report it.

- "Choose a sticking style."
- "Enter a positive text size."
- "Larger accents require a base size and a positive increase."
- "Unresolved accent"
