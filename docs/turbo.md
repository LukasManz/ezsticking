---
title: "Turbo: type stickings"
nav_order: 4
---

# Turbo: type stickings

Turbo lets you type stickings (the R and L hand letters) with one key per note. Each letter goes on the selected note and moves you to the next note. You can also [enter notes](#enter-notes) with their stickings.

Before:

![A 4/4 bar of 16th notes without stickings](assets/images/turbo-before.png){: width="500" }

After typing `RLRRLRLLRLRRLRLL`:

![The same bar with R L R R L R L L written twice under the notes](assets/images/turbo-after.png){: width="500" }

## Type a sticking

1. Open the full score and choose **Plugins → Composing/arranging tools → EzSticking**. It opens on the **Turbo** page.
2. Click one note in the score. The frame becomes thick and highlighted and shows "Typing:" with the staff name and measure number.
3. Type. For a paradiddle, hold **Shift** and press R L R R L R L L. Without Shift you get small letters. Do not press Space between letters.
4. Press **Esc** to stop.

![The Turbo page waiting for a selection](assets/images/turbo-waiting.png){: width="300" }
![The Turbo page while typing. The frame is thick and blue and says: Typing: Snare Drum, m. 1](assets/images/turbo-typing.png){: width="300" }

Turbo works on any staff, drums or not.

## Enter notes

Select one note or rest. Wait for "Typing:" or click **Start**. Choose **Right** or **Left** under **Lead**, shared with [Natural](natural.md#options). Press a key or click its button.

| Key | Button | Note |
| --- | --- | --- |
| 5 | **5 = 1/4** | Quarter |
| 4 | **4 = 1/8** | Eighth |
| 3 | **3 = 1/16** | 16th |
| 2 | **2 = 1/32** | 32nd |

Turbo writes the note with a capital R or L from the [rhythm](natural.md#counting-rules). It selects the next note or rest. R and L do nothing on a rest.

You get the selected note's sound. On a rest, Turbo uses the last note in the same voice (line of music). If the drum map lacks the selected note's sound, Turbo enters nothing and says so. With no earlier note, it tries snare, then the first drum with a normal notehead. On a pitched staff it uses middle C.

MuseScore decides which notes the new note replaces. Their stickings go too. If you enter a short note over a longer one, MuseScore keeps the rest of the long note as extra notes. They get stickings too. A shorter note can change the count in the bar. Turbo updates single letters that matched the old count and leaves other hands alone. Press **⌘Z** (**Ctrl+Z** outside macOS) to undo the note, its sticking and these changes together.

Use MuseScore for rests, dots and tuplets. There are no Turbo keys for them. For triplets, make the triplet in MuseScore first. Select its first rest and enter the three notes in Turbo.

## Keys

| Key | What it does |
| --- | --- |
| 5, 4, 3, 2 | [Enter a note](#enter-notes) with its sticking |
| R, L | Writes the letter, or replaces the sticking that is there, and moves on |
| Space or → | Moves on. An existing sticking stays |
| ← | Moves back. An existing sticking stays |
| Backspace | Goes back one note and deletes its sticking. At "Last note reached" it deletes the sticking of the current note. Otherwise it does nothing if there is no note before |
| ⌘Z (macOS), Ctrl+Z (elsewhere) | Undoes one step |
| Esc | Stops typing |

[Keyboard shortcuts](shortcuts.md) lists every key, including the ones that do nothing.

**Capital or small letters:** Turbo writes what you type. Press Shift+R for R, or R alone for r. You can also type either one and change them all later on the [Style](style.md) page.

**Only R and L work as letters.** For feet, both hands (such as RL) or any other label, select the note and use MuseScore's own **Add → Text → Sticking**.

**Holding a key** does not fill a roll or erase a run. A held letter or Backspace counts once. Space and the arrow keys do repeat.

## Correct a mistake

- **The last letter you typed:** press Backspace, then type the right letter.
- **An earlier letter:** click that note, or go back with ←, and type the right letter over it.
- **Undo:** press ⌘Z (Ctrl+Z outside macOS). Each letter that changes something is one step, and so is each deletion. One typo does not cost you the whole line. Moving adds no step. Typing the same letter again adds one only if it changes the text, removes formatting or clears extra stickings. ⇧⌘Z redoes on macOS.

Undo here is MuseScore's own Undo. If you keep pressing it, it goes on to edits you made before Turbo.

## Delete stickings

Click the note **after** the one with the wrong letter and press Backspace while the frame is thick. Keep pressing it to delete more letters backwards, one note at a time. On the last note, type its letter again and then press Backspace. EzSticking has no button that deletes many stickings at once.

## R repeated my music

Then the score had the keyboard, not EzSticking. In the score, R is MuseScore's shortcut for repeating the selection. Undo it in MuseScore.

Before you type, look at the frame. If it is **thick and highlighted**, your keys go to EzSticking. Look for "Typing:". If it is thin, they do not write stickings.

## Start, stop and start again

**Start when I select a note** is on at first. With it on, clicking a note or rest in the score while the Turbo page is open starts typing and moves the keyboard to EzSticking. EzSticking remembers your choice.

- **Stop the window from taking the keyboard:** press **Esc**, then clear **Start when I select a note**. Do this when you want to edit the score with the window open.
- **Start with the option off:** select one note or rest, then click **Start** or the frame above it.
- **Start again after Esc:** click a different note or rest, or click **Start**. Right after Esc you can also press Space. Clicking the same note or rest does nothing, because the selection has not changed.
- **Leave Turbo:** press **Esc** to stop typing. To close EzSticking, use the close button of the window itself. The Turbo page has no **Close** button. You can also switch to another page.

If one note or rest is already selected when you open the Turbo page or turn the option on, typing starts there right away.

### Why typing does not start

- **Nothing, a range or several notes are selected.** Select exactly one note or rest.
- **You are entering notes.** Note input is MuseScore's mode for adding notes. Turbo tries not to start by itself there. Press Esc in the score to leave note input, then click a note.
- **You are dragging a note.** Turbo waits until you release the mouse button.
- **You see a drum map warning.** Turbo does not type until it is solved. See [Drum map conflicts](drum-map.md).
- **You are in a part, not the full score.** Open the full score.
- **Your keyboard layout has no R or L.** Turbo needs the Latin letters R and L. On a Russian or Greek layout, for example, those keys produce other letters and nothing happens. Switch to a layout with Latin letters.

## Which notes Turbo visits

Turbo stays on the staff and voice of the selected note or rest and goes on across bar lines. A voice is one of up to four independent lines on a staff.

- **Rests** are skipped when you type letters. Note entry stops on rests.
- **Other voices** are skipped. To write on another voice, click one of its notes.
- **Tied notes** (a held note, not struck again) do get a stop. Press Space to pass one without a letter.
- **Chords** get one sticking for the whole chord, not one per note.
- **Grace notes** (the small notes of a flam or drag) are skipped. If you select one, the letter goes on its main note.

If the staff has a linked copy, MuseScore changes the copy too. See [linked staves](selections.md#linked-staves).

## If a note already has a sticking

R or L replaces it. If the note has two or more stickings in the same voice, one letter replaces them all, and Backspace deletes them all. The new letter keeps the text size at the start of the old sticking, or of the first one if there are several. Other formatting inside the text, such as bold, is lost.

## The last note

After you type on the last note of the staff and voice, it stays selected and the frame says "Last note reached. Press ← to go back."

![The Turbo page at the end of the score. The blue frame says: Last note reached. Press ← to go back.](assets/images/turbo-end.png){: width="300" }

More letters and [new notes](#enter-notes) are ignored so that you do not overwrite the last one by accident. To correct it, press Backspace to delete it, or press ← once, and type the new letter. The first ← stays on the last note, the next one moves back.

The same goes for a note that you [entered](#enter-notes) and that is tied over the last bar line. If you type letters instead, Turbo also stops on the tied part. This protection ends when you leave the EzSticking window and come back. It can also be missing after Undo and Redo. So look at the frame: if it does not say "Last note reached", the next letter replaces the last one.

## "MuseScore could not select the note."

Typing has stopped, and the letter you just typed was not written. Check the highlighted note and its sticking. Then select the note you want and click **Start**. For other messages, see [Troubleshooting](troubleshooting.md).

## Undo

While typing, press ⌘Z or Ctrl+Z. See [Correct a mistake](#correct-a-mistake). The **Undo** button on the other pages does not cover Turbo. See [Undo](apply-undo.md#undo).
