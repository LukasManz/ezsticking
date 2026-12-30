---
title: Drum map conflicts
nav_order: 11
---

# Drum map conflicts

If EzSticking warns about the drum map, do not save over your score. Load the original drum map in MuseScore and click **OK**: see [Fix the drum map](#fix-the-drum-map).

![The EzSticking window with the drum map warning. Below it, the open details say "Staff 1, MIDI 38: staff line 3 would become 1 (16×, first in measure 1)".](assets/images/drum-map-warning.png){: width="300" }

## What a drum map is

A drum map is a table inside a percussion instrument. For each drum sound it says which line of the staff the note sits on and which notehead it has. MuseScore calls the drum map a kit and saves it in `.drm` files.

## Why the warning appears

The notes in the score do not match the drum map that is active now. This can happen when the score was made with a sound that is missing on your computer, for example a Tapspace sound. MuseScore 4.7 then replaces the drum map with another one.

**The notes can still look right.** MuseScore only redraws them at the next edit, and then they move to the lines of the new map. This is true for any edit, not only for edits by EzSticking. Saving also stores the new map in the score.

So EzSticking makes no edits until the map matches. You can still choose options, see the counts and click **Apply**, but nothing is written. You then see "No changes made. Resolve the percussion warning above first."

The whole score is checked, not only your selection, because one edit can redraw all of it. Only an instrument whose staves are all hidden is left out. A bass drum problem can therefore stop you from editing snare letters. Grace notes, such as in flams, and kit changes in the middle of the piece are checked too.

## Read Show details

Click **Show details** to see what does not match. Example:

`Staff 1, MIDI 38: staff line 3 would become 1 (16×, first in measure 1)`

| Part | Meaning |
| --- | --- |
| Staff 1 | The staff, counted from the top. Hidden staves count too. |
| MIDI 38 | The number of the drum sound. It is the **No.** column in **Customize kit**. |
| staff line 3 would become 1 | The next edit would move the note. The count starts at 0 on the top line and includes the spaces: 1 is the space below the top line, 2 the second line, 3 the next space. |
| notehead would change | The next edit would give the note another notehead. |
| missing from the map | The active map has no entry for this sound. |
| 16×, first in measure 1 | How many notes have this problem, and where the first one is. |

The number on the button counts the lines in the list, not the notes. In the picture, one line stands for 16 notes. The warning itself gives the number of notes.

## Fix the drum map

The safest way is a `.drm` file of the original kit. If you do not have one, see [Get a .drm file](#get-a-drm-file) or [Fix it without a .drm file](#fix-it-without-a-drm-file).

1. Do not save over the score. Make a copy of the file on your computer and keep it safe.
2. In MuseScore, click a note on the staff named in **Show details**.
3. Press **N**. This starts note input, MuseScore's mode for adding notes, and opens the percussion panel with the drum sounds. Do not type anything else in the score.
4. Click **Customize kit**.
5. Click **Load…** and choose the `.drm` file.
6. Click **OK**. Do not click **Cancel**. You do not need **Apply**.
7. Check that the notes are still on the right lines and have the right noteheads.
8. Press **Esc** to leave note input. Close EzSticking and open it again. The warning is gone if every note matches.

You can save the score when the notes look right **and** the warning is gone.

If the list names more staves, do the same for each of them.

![MuseScore's Customize kit window. The sound with No. 38, Snare, is selected and has staff line 3. Load… and Save as… are at the bottom left, Cancel and OK at the bottom right.](assets/images/customize-kit.png){: width="700" }

{: .warning }
**Cancel** also makes the warning go away, but for the wrong reason: the notes have moved to the lines of the wrong map, so the two match again. Always look at the notes, not only at the warning.

### Fix it without a .drm file

This works if **Show details** lists only lines such as "staff line 3 would become 1". The first number is the line you want back.

1. Do steps 1 to 4 above to open **Customize kit**.
2. Click the sound whose **No.** is the MIDI number in the list, for example 38.
3. Type the first number, here 3, in **Staff line** and click another field.
4. Do the same for every other sound in the list, then click **OK**.
5. Check the notes, then close EzSticking and open it again.

If the list says "notehead would change" or "missing from the map", you need the `.drm` file. EzSticking cannot tell you the old settings.

### You clicked Cancel, or the notes have moved

Close the score without saving. Open it again and repeat the steps with **OK**.

### You already saved the score with the wrong drum map

**If the warning still appears,** some notes still do not match the active drum map. Follow [Fix the drum map](#fix-the-drum-map) as usual.

**If there is no warning and the notes look wrong,** they have moved. EzSticking is silent because the notes and the wrong map match. **Show details** is not there either.

1. Close EzSticking. Otherwise clicking a note can start Turbo, and Turbo catches the **N** key.
2. Click a note of the drums that look wrong.
3. Do steps 3 to 7 of [Fix the drum map](#fix-the-drum-map) with the original `.drm` file. The notes go back to their lines and noteheads.
4. Press **Esc** to leave note input, then open EzSticking again. Save when the notes look right and EzSticking shows no warning.

If you have no `.drm` file, use an older copy of the score, or ask the person who made it for the file. Without either, EzSticking cannot tell you how the notes looked before.

## Get a .drm file

Do this on a computer where the kit works, with the original sound installed. If somebody else made the score, ask them to do it.

1. Open the score. Check that the notes look right and that EzSticking shows no warning.
2. Close EzSticking, because Turbo can catch the **N** key.
3. Click a note of the kit and press **N**. The percussion panel opens.
4. Click **Customize kit**, then **Save as…**.
5. Save the `.drm` file and copy it to your computer.

## What is not detected

The drum map check only compares the staff line and the type of notehead. It never changes the drum map or the notes.

- If a custom notehead symbol changed but the staff line did not, there may be no warning. Check special noteheads yourself.
- A note can be fixed to one line in MuseScore, so that the map does not move it. Such a note is not compared with the map if the map has its sound.
- A sound that is missing from the map does not always give a warning. There is none if its notes have a normal type of notehead and are fixed to a line or sit on the top line.
- Other kit settings, such as names, shortcuts and stem directions, are not compared.
- An instrument is not checked while all its staves are hidden.

## "This MuseScore version does not expose drum maps"

The full message is "Warning: This MuseScore version does not expose drum maps, so EzSticking cannot check that percussion notes stay in place." The words "drum maps" can be different, for example "grace notes". EzSticking could not read what it needs for the check, so it blocks the edit to be safe. Loading a kit does not help. See [MuseScore version messages](troubleshooting.md#musescore-version-messages).
