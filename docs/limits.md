---
title: Known limits
nav_order: 15
---

# Known limits

What EzSticking 0.6.0 cannot do, and what nobody has tested yet.

## Not tested

EzSticking was tested only with MuseScore Studio 4.7.8 on macOS. These are untested:

- Windows and Linux.
- Other versions of MuseScore.
- A second monitor and switching between two open scores. These were only simulated.
- Undo after MuseScore's autosave. Undo after a normal save was tested.

## Stickings

- **Only R, L, r and l.** EzSticking cannot write `RL`, `(R)`, foot letters or a letter for both hands. Add those with **Add → Text → Sticking**.
- **No letters on grace notes** (the small notes of a flam or drag), and no separate letters for the notes of one chord. A chord gets one letter in each voice. A voice is one of up to four independent lines on a staff.
- **No left-hand lead and no rudiment patterns.** Natural follows [fixed counting rules](natural.md#counting-rules). Type other hands in [Turbo](turbo.md).
- **Extremely fast notes in tuplets** (256ths and shorter inside a quintuplet, for example) can get the wrong hand from Natural. Check them by eye.
- **Not during note input.** Finish entering notes first. Turbo tries not to start by itself during note input, but it can miss it. If it gets in the way, press Esc and turn off **Start when I select a note**.
- **Only real sticking text.** R and L written as lyrics, fingerings or staff text are ignored and cannot be converted.

## Selecting

- **Full score only.** EzSticking does not work in a part. Open the full score.
- **One block at a time.** Style, Stems, Accents and Natural need one continuous selection. They cannot use notes picked one by one or leave out a visible staff in the middle. See [Selections](selections.md).
- **No single voice.** Those four pages always take every voice on the selected staves.

## Stems and accents

- **Beams between two staves** (the bars that join short notes) accept no stem direction in MuseScore. EzSticking skips them.
- **Linked staves** (two staves that show the same music) can end up different. MuseScore copies stem directions but not the direction of a beam, so beamed stems on the copy can stay as they were. It does not copy accent positions at all. See [Linked staves](selections.md#linked-staves).
- **Undo of a stem change can, rarely, lose a stem direction you set by hand.** Check hand-set stems after such an Undo.
- **Accents moves all supported marks together.** You cannot move only the accents and leave the staccato dots. Some marks, such as staccatissimo, never move.

## Drum maps

A drum map tells MuseScore which line and notehead each drum uses.

- EzSticking finds [drum map conflicts](drum-map.md) but cannot repair them.
- It cannot see every change of a custom notehead. If the line stays the same but the symbol changes, there may be no warning.

## Window and keyboard

- **Text sizes need a point.** Type `9.5`, not `9,5`.
- **R and L need a keyboard layout with Latin letters.** With a Russian or Greek layout, for example, the keys do nothing in Turbo and there is no message.
- **The Tab key reaches only the ? button.** Use the mouse for the other controls.
- **Light theme:** some page names and the **Start** button can be hard to read. This was seen after changing MuseScore's theme while the window was open.
- **Undo and Redo on the last note in Turbo:** the last letter can lose its protection if the note had two stickings. If the frame does not say "Last note reached.", the next letter replaces it.
- **Coming back to Turbo on the last note:** if you switch to another app and return, the last letter is no longer protected. The next letter you type replaces it.
- **Hidden side panel:** the window then covers the left edge of the page. Drag it away.

Something missing here? [Report it](report-a-bug.md).
