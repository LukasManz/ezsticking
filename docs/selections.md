---
title: Selections, voices and staves
nav_order: 9
---

# Selections, voices and staves

**Style**, **Stems**, **Accents** and **Natural** change the measures you select, on the staves you select. Choose **Entire score** to change everything at once. [Turbo](turbo.md) is different: it starts from one selected note or rest.

![MuseScore with measure 1 of the snare drum and bass drum inside one blue box. The EzSticking window shows the line "Snare Drum – Bass Drum, m. 1".](assets/images/selection.png){: width="700" }

## Select a passage

1. In the score, click an empty spot in the first measure.
2. Hold **Shift** and click the last measure. To include more staves, click the last measure on the lowest staff you want. One blue box in the score must surround the whole passage.
3. In EzSticking, leave **Selection** on.
4. Check the line below it. It names the staves and measures, for example "Snare Drum – Bass Drum, m. 1–4".
5. Check the counts and click **Apply**.

This is how you change only the drumline for four bars.

You can leave the window open and select the next passage. The line and the counts follow within about a third of a second. Changing between the four pages keeps the selection too.

## Apply is grey or no range is found

"Select measures, or choose Entire score." means that there is no blue box around any notes. One clicked note is not enough, and neither are several notes picked one by one. Click the first note, then hold **Shift** and click the last one.

If the line does name your measures and **Apply** is still grey, see [Apply is grey](troubleshooting.md#apply-is-grey).

## Part of a measure

A selection can start and end anywhere in a measure. Click the first note, then hold **Shift** and click the last note you want. The next downbeat stays as it is unless it is inside the box.

- Grace notes (the small notes before a main note) go with their main note.
- [Natural](natural.md#counting-rules) counts notes outside the selection too, so a selection that starts on the "e" does not start on the wrong hand.
- [Stems](stems.md) skips a beam, the bar that joins short notes, if part of it is outside the selection.

## Staves that are not next to each other

The box always includes the visible staves in between. To change the snare and bass drums but not the tenors between them, select the snare and click **Apply**, then select the bass drums and click **Apply**.

## Voices

A voice is one of up to four independent lines on the same staff. A selection always includes every voice on its staves, so you cannot format only voice 2. To type letters for one voice, use [Turbo](turbo.md). It stays in the voice of the note or rest you selected.

## Entire score

**Entire score** ignores the selection. The line below it says what is included:

| Page | Line | Included |
| --- | --- | --- |
| Style, Stems, Accents | "All staves and voices" | Every staff, also pitched instruments such as flute or piano |
| Natural | "All unpitched percussion staves" | Only drums and other unpitched percussion. Select the notes for a marimba or another pitched instrument. |

The choice also stays when you change pages. If you used **Entire score** in Natural and then open Stems, **Apply** there also changes your pitched instruments. The window starts with **Selection** each time you open it.

## Hidden staves

- **Selection** leaves hidden staves inside the box alone.
- **Entire score** changes hidden staves too.

A hidden staff can also change if it is [linked](#linked-staves) to one that you edit.

## Linked staves

A linked staff is a second staff that shows the same music as another one, such as a second notation of the same drum.

MuseScore copies stickings and stem directions to linked staves, even outside your selection. EzSticking then adds **+ linked staves** to the line, for example "Snare Drum, m. 1–4 + linked staves".

- You see it whenever such a second staff is not part of your selection, even if nothing needs to change. The second staff can be a hidden one.
- The counts include only the staves you selected, not the copies.
- Accent positions are not copied, so the Accents page does not show this addition. Select both staves to move the marks on both.
- Beamed notes on the linked staff can keep their old stem direction. See [Stems](stems.md).

## The line shows only one name

If all selected staves have the same instrument name, that name appears once. With different names you see the first and the last, for example "Snare Drum – Bass Drum". A staff without a name appears as "Staff 2". Staves are counted from the top.

## Notes moved to another staff

Notes can be moved so that they are printed on the staff above or below. They still belong to the staff they came from. If selecting the staff where you see them does nothing, select the staff they came from. It also works the other way round: if you select the staff they came from, they change too, although you see them on the other staff.

## Repeats

EzSticking changes the written music once. A repeated passage does not get a second set of letters for the second time through.
