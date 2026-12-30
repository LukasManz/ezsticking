---
title: FAQ
nav_order: 14
---

# FAQ

Short answers. Each one links to the page with the details.

## Getting started

### Does it work on Windows or on my version of MuseScore?

It needs MuseScore Studio 4.7 or later. It was tested only with 4.7.8 on macOS. Windows, Linux and other versions are untested. See [Known limits](limits.md#not-tested).

### Why is EzSticking not in my menu?

Look inside **Plugins → Composing/arranging tools**. If it is not there, enable it in **Home → Plugins**. See [EzSticking is not in the menu](install.md#ezsticking-is-not-in-the-menu).

### Will I lose my stickings if I uninstall it?

No. They are normal MuseScore text and stay in your scores. See [Remove](install.md#remove).

### Why does it say "Open the full score to use EzSticking."?

You are looking at a part. Switch to the full score and select the same music there. See [Quick start](quick-start.md#if-it-does-not-start).

## Selecting music

### Why is Apply grey?

Usually because one note, or notes picked one by one, are selected. Select a continuous range of music or choose **Entire score**. Apply is also grey when there is nothing to change. See [Select a passage](selections.md#select-a-passage).

### Can I change only one voice?

Not on Style, Stems, Accents or Natural. They take every voice (independent line) on the selected staves. Turbo stays in the voice of the note or rest you click. See [Selections](selections.md).

### Does Entire score change hidden staves too?

Yes. **Selection** leaves hidden staves out, unless they are linked to a staff you change. **Entire score** includes them. Natural's **Entire score** covers only unpitched percussion. See [Hidden staves](selections.md#hidden-staves).

### Why did another staff change too?

It is probably a linked staff, which shows the same music as the one you selected. MuseScore copies stickings and stem directions between them. See [Linked staves](selections.md#linked-staves). Or the notes you see there belong to the staff you selected and are only printed on the other one. See [Notes moved to another staff](selections.md#notes-moved-to-another-staff).

## Typing with Turbo

### Why did R repeat my music?

EzSticking was not listening, so MuseScore used its own shortcut. Undo it, then type only while you see the thick frame and **Typing**. See [Turbo](turbo.md).

### How do I stop it from starting every time I click a note?

Turn off **Start when I select a note**. EzSticking remembers this. After that, select a note or rest and click **Start** when you want to type. See [Turbo](turbo.md).

### How do I fix a wrong letter?

Right after the mistake, press **Backspace** and type the right one. For an older letter, select its note and type over it. See [Correct a mistake](turbo.md#correct-a-mistake).

### Can I type RL, feet or both hands?

No, only R, L, r and l. Use **Add → Text → Sticking** in MuseScore for other labels. See [Turbo](turbo.md).

## Hands from the rhythm

### Can it fill in a whole drumline at once?

Yes. Open **Natural**, choose **Entire score**, check the counts and click **Apply**. See [Natural](natural.md).

### Why did I get R R for two eighth notes?

With **Right** in 4/4, "1 &" are both right-hand counts, and the left hand plays "e" and "a". Each hand follows the place in the beat, not simply left after right. See [Counting rules](natural.md#counting-rules).

### Can I start with the left hand or use a rudiment?

Set **Lead** to **Left** in [Natural](natural.md#options) or [Turbo](turbo.md#enter-notes). For a rudiment, type the letters yourself in Turbo.

### Why did it skip notes that already have a letter?

Natural keeps letters that are already there. Turn on [**Replace existing stickings**](natural.md#skipped-and-unchanged) for plain capitals.

## Letters, stems and accents

### Why does Style find no stickings when I can see R and L?

They are probably lyrics, fingerings or other text. Style reads only text added with **Add → Text → Sticking**, Turbo or Natural. See [Style](style.md).

### Can I make only the accented letters bigger?

Yes. Choose **Larger accents** on the Style page and enter the base size and the increase. Clicking **Apply** again does not make them grow further. See [Style](style.md).

### How do I let MuseScore choose the stem directions again?

Choose **Automatic** on the Stems page and click **Apply**. This also clears directions you set by hand. See [Stems](stems.md).

### Why is my staccato still inside the staff after I chose Above?

MuseScore keeps staccatos and tenutos close to the note. **Above** puts them on the upper side, which can still be inside the staff. See [Accents](accents.md).

## Undo and warnings

### How do I undo a change?

Click **Undo** in EzSticking to reverse its last **Apply**, or use Undo in MuseScore. See [Undo](apply-undo.md#undo).

### Does Close or Cancel throw away my changes?

No. Everything you applied or typed stays in the score. Save the score in MuseScore to keep it. See [Preview, Apply and Undo](apply-undo.md).

### What is the difference between unchanged and skipped?

Unchanged items already have the setting you chose. Skipped items cannot be changed or are left alone by a rule. See [Unchanged and skipped](apply-undo.md#unchanged-and-skipped).

### What does the drum map warning mean?

The drum map tells MuseScore which line and notehead each drum uses. It no longer fits your notes, so any edit could move them. Do not save over the score. First follow [Fix the drum map](drum-map.md#fix-the-drum-map).
