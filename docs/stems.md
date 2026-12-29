---
title: "Stems: point stems up or down"
nav_order: 7
---

# Stems: point stems up or down

The **Stems** page points all stems in a passage up or down, or lets MuseScore decide again. It works with or without stickings.

Before:

![Before: eight eighth notes with stems and beams pointing down](assets/images/stems-before.png){: width="390" }

After **Up**:

![After: the same eight notes with stems and beams pointing up](assets/images/stems-after.png){: width="390" }

## Change the stems

1. [Select the passage](selections.md#select-a-passage) in your score.
2. Choose **Plugins → Composing/arranging tools → EzSticking** and click **Stems**.
3. Keep **Selection**, or choose **Entire score**.
4. Choose **Up**, **Down** or **Automatic**.
5. Check the [counts](apply-undo.md) and click **Apply**.

![The Stems page with Up chosen. The counts say 8 to change, 0 unchanged, 0 skipped](assets/images/stems-page.png){: width="300" }

To go back, click **Undo**. See [Undo](apply-undo.md#undo).

## Up, Down and Automatic

| Option | What it does |
| --- | --- |
| **Up** | Fixes every stem pointing up |
| **Down** | Fixes every stem pointing down |
| **Automatic** | Lets MuseScore choose again. This also clears directions you set by hand |

Each stem counts once, however many notes share it. Grace notes (the small notes before a main note) are included. Rests and notes without a stem, such as whole notes, are not counted.

{: .note }
The change applies to all voices in the passage. A voice is one of up to four independent lines on a staff. If hands and feet are in separate voices, **Up** turns both up. See [Selections, voices and staves](selections.md).

## Why Up shows changes when stems already point up

Those stems are probably automatic: MuseScore chose up, and may choose differently later. **Up** fixes them in that direction. The score can look the same afterwards. **Down** works the same way.

## Beams and tremolos

A beam is the bar that joins short notes. All its stems change together, so EzSticking skips a beam if only part of it is selected.

A two-note tremolo is a fast alternation between two notes, drawn with bars between them. Its two stems also change together.

| Reason shown | What to do |
| --- | --- |
| "Beam extends outside the selection" | Select every note under the beam, even if it continues in the next measure. Notes on [hidden staves](selections.md#hidden-staves) count as outside |
| "Tremolo extends outside the selection" | Select both notes of the tremolo |
| "Beam crosses staves" | Nothing helps here, not even **Entire score**. MuseScore accepts no direction for a beam between two staves |
| "Cannot read beam" | EzSticking could not check which notes the beam joins. Set these stems by hand in MuseScore. Or use **Entire score**, which does not need this check but sets the chosen direction on all stems in the score that can be changed |

Skipped stems stay as they are. The other stems still change.

## Linked staves

[Linked staves](selections.md#linked-staves) show the same music. MuseScore copies stem directions to the linked staff, but not the direction of a beam. So beamed notes there may still point the old way.

To fix this, select the linked staff too and click **Apply** again.
