---
title: "Accents: move marks above or below"
nav_order: 8
---

# Accents: move marks above or below

The **Accents** page puts accents and similar marks above or below the staff, or lets MuseScore decide again. It works with or without stickings.

Before:

![Before: four accented notes, with accents above notes 1 and 3 and below notes 2 and 4](assets/images/accents-before.png){: width="340" }

After **Above**:

![After: all four accents are above the staff](assets/images/accents-after.png){: width="340" }

## Move the marks

1. [Select the passage](selections.md#select-a-passage) in your score.
2. Choose **Plugins → Composing/arranging tools → EzSticking** and click **Accents**.
3. Keep **Selection**, or choose **Entire score**.
4. Choose **Above**, **Below** or **Automatic**.
5. Check the [counts](apply-undo.md) and click **Apply**.

![The Accents page with Above chosen. The counts say 4 to change, 0 unchanged, 0 skipped](assets/images/accents-page.png){: width="300" }

To go back, click **Undo**. See [Undo](apply-undo.md#undo).

## Above, Below and Automatic

| Option | What it does |
| --- | --- |
| **Above** | Fixes every mark above |
| **Below** | Fixes every mark below |
| **Automatic** | Lets MuseScore choose the side again, even for marks you set to above or below by hand |

If you moved a mark a little by hand, that offset stays with all three options. **Automatic** does not remove it.

## Which marks move

- Accents (**>**)
- Marcatos (**^**), a stronger accent
- Staccatos (dots)
- Tenutos (short lines)
- Combinations of these in one mark, such as accent with staccato

Marks on grace notes (the small notes before a main note) move too. So do marks in all voices, the independent lines on a staff.

You cannot move only one kind. To move the **>** marks but not the dots, select only passages without dots, or move the marks by hand.

Other marks, such as staccatissimo (a wedge), stay where they are and are not counted.

## Why a staccato is still inside the staff

MuseScore keeps staccatos and tenutos close to the note. **Above** puts them above the note, but that can still be inside the staff.

## Why Above shows changes when marks are already above

Those marks are probably automatic: MuseScore chose above, and may choose differently later, for example when you flip the stems. **Above** fixes them there. The score can look the same afterwards. **Below** works the same way.

A mark also counts if somebody fixed the direction of its symbol by hand. **Apply** lets the symbol follow the position again.

## Linked staves

[Linked staves](selections.md#linked-staves) show the same music, but MuseScore does not copy accent positions between them. To move the marks on both, select both staves.

## What gets skipped

"Cannot read articulation" means that MuseScore did not tell EzSticking what the mark is, where it sits or which way it points. An articulation is a mark that says how to play a note. EzSticking leaves that mark alone and moves the others. Move it by hand if needed.

A message that starts with "Accent position is unavailable." means that your MuseScore version lacks something this page needs. The other pages may still work.
