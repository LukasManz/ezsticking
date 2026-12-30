---
title: Preview, Apply and Undo
nav_order: 10
---

# Preview, Apply and Undo

Nothing changes in the score until you click **Apply**. The window first shows how much will change, and **Undo** takes back the last Apply. This covers the **Style**, **Stems**, **Accents** and **Natural** pages. [Turbo](turbo.md) writes notes and letters immediately and has no Apply button.

## Preview

![The Natural page before Apply. The line at the bottom says "12 to change · 0 unchanged · 0 skipped".](assets/images/natural-page.png){: width="300" }

The line above the buttons counts what **Apply** will do. It follows your [selection](selections.md) and your options.

| Count | Meaning |
| --- | --- |
| to change | Will be edited |
| unchanged | Already the way you want it |
| skipped | Will be left alone, for a reason |

What is counted depends on the page: stickings on Style, stems on Stems, marks on Accents, and notes or chords on Natural.

## Apply

Click **Apply**. EzSticking makes the edit, reads the score again and compares it with the preview. If they match, the line becomes "12 changed · 0 unchanged · 0 skipped".

![The Natural page after Apply. The line now says "12 changed · 0 unchanged · 0 skipped". Undo can be clicked and Apply is grey.](assets/images/natural-result.png){: width="300" }

**Apply** is then grey because there is nothing left to change. The window stays open, so you can choose other options, another page or another passage.

If you see "Score or selection changed. Review the updated counts before applying.", nothing was edited. Check the new counts and click **Apply** again. All other messages are in [Troubleshooting](troubleshooting.md#apply-reported-a-problem).

## Unchanged and skipped

**Unchanged** means that nothing is needed. **Skipped** means that EzSticking would not or could not make the change. The reason is listed below the counts before you click **Apply**, for example "4 × Already has another sticking". Afterwards you see only the totals.

See [Natural](natural.md#skipped-and-unchanged) for how **Replace existing stickings** affects these counts.

Two reasons on the Style page are counted but not listed:

- The sticking is not a single R or L, for example "RL" or "(R)", or it has formatting that Style cannot keep.
- An accent style found no note for the sticking, for example because it is above a rest.

[Something was skipped](troubleshooting.md#something-was-skipped) explains every reason and what to do.

## Undo

Click **Undo** in the EzSticking window. Each click takes back one Apply, newest first, also if you used several pages or passages. The window goes to the page where that Apply was made and says "Last Apply undone."

You can also use MuseScore's own Undo. Click the score first, then press **⌘Z** on a Mac or **Ctrl+Z** elsewhere. One Apply is one step.

The **Undo** button only knows what you applied since you opened the window. It is grey before the first Apply and after you have undone them all. If you changed the score after the last Apply, use MuseScore's Undo instead.

In Turbo, entering a note takes one undo step. Adding, changing or deleting a letter also takes one step. See [Turbo](turbo.md) for the keys.

{: .note }
In rare cases, undoing a change from the Stems page can lose a stem direction that you had set by hand. Check such stems after an Undo.

If it does not work, see [Undo does not work](troubleshooting.md#undo-does-not-work).

## Save

EzSticking does not save your score. Save it in MuseScore as usual.

You can save and still undo afterwards. If you undo after saving, save again. MuseScore may not mark the score as changed and may close it without asking.

## Cancel and Close

Both only close the window. (The Turbo page has neither: use the window's own close button.) The button says **Cancel** at first and **Close** after an Apply or when there is a problem with the score. If you undo every Apply, it says **Cancel** again. Everything you applied and every Turbo edit stays in the score.
