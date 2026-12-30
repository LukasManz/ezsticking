---
title: "Style: change case and size"
nav_order: 6
---

# Style: change case and size

The **Style** page changes the case (R or r) and the text size of stickings that are already in your score. It never swaps hands: a right stays a right, a left stays a left.

Apply Style after [Natural](natural.md#skipped-and-unchanged) if you use **Replace existing stickings**, which makes letters plain capitals.

Style does not add letters. To add some, use [Turbo](turbo.md) or [Natural](natural.md).

## The four styles

All pictures start from this measure. It has mixed letters, and accents on notes 1, 4, 5 and 8.

![Before: r L r l r L r l, with accents under notes 1, 4, 5 and 8](assets/images/style-before.png){: width="340" }

### All uppercase

Every letter becomes a capital. Accents make no difference.

![All uppercase: R L R L R L R L](assets/images/style-uppercase.png){: width="340" }

### All lowercase

Every letter becomes small. Accents make no difference.

![All lowercase: r l r l r l r l](assets/images/style-lowercase.png){: width="340" }

### Uppercase accents

Accented notes get a capital. All other notes get a small letter.

![Uppercase accents: R l r L R l r L, with capitals on the accented notes](assets/images/style-accents.png){: width="340" }

### Larger accents

Every letter becomes a capital, and the accented ones are larger. With the default sizes, accented letters are 10 pt and the others 9 pt.

![Larger accents: R L R L R L R L, with larger letters on the accented notes](assets/images/style-larger.png){: width="340" }

## Change the style

1. [Select the passage](selections.md#select-a-passage) in your score.
2. Choose **Plugins → Composing/arranging tools → EzSticking** and click **Style**.
3. Keep **Selection**, or choose **Entire score**.
4. Choose one of the four styles.
5. Check the [counts](apply-undo.md) and click **Apply**.

![The Style page with All uppercase chosen. The counts say 6 to change, 2 unchanged, 0 skipped](assets/images/style-page-uppercase.png){: width="300" }

To go back, click **Undo**. See [Undo](apply-undo.md#undo).

## Text size

### Make all letters the same size

The first three styles leave sizes alone unless you check **Set a common text size**. Then every letter gets the size you enter. The box starts at 10 pt.

### Make accents larger

Choose **Larger accents** and fill in two boxes:

- **Base** is the size of letters without an accent. It starts at 9 pt.
- **Accents +** is how much larger the accented letters are. It starts at 1 pt.

For accents at 11.5 pt and other letters at 10 pt, enter 10 for **Base** and 1.5 for **Accents +**.

![The Style page with Larger accents chosen, Base 9 pt and Accents + 1 pt. A line says that accents and marcatos will be 10.0 pt](assets/images/style-page-larger.png){: width="300" }

Accents do not grow each time you click **Apply**. The size is always **Base** plus **Accents +**.

A base size you type stays when you switch to another style. It is forgotten when you close the window.

### Allowed sizes

| Box | Smallest | Largest |
| --- | --- | --- |
| Common text size or **Base** | 1 pt | 100 pt |
| **Accents +** | 0.1 pt | **Base** plus **Accents +** may be 100 pt at most |

Use a point, not a comma, and at most one digit after it: `9.5`, not `9,5` or `9.55`. Write `0.5`, not `.5`. Do not type "pt". Otherwise **Apply** stays off and you see one of these messages:

- "Enter a base size from 1 to 100 pt, such as 9 or 9.5."
- "Enter an increase from 0.1 pt, such as 1 or 1.5, up to 100 pt in total."

### Letters are still different sizes

Changing the case does not change the size. So letters that **Larger accents** made bigger stay bigger when you switch to **All lowercase**. Check **Set a common text size** and click **Apply** to make them equal.

## What counts as an accent

**Uppercase accents** and **Larger accents** look for two marks:

- the regular accent (**>**)
- the marcato (**^**), a stronger accent

The mark can be above or below the note. It must be in the same voice as the letter. A voice is one of up to four independent lines on a staff.

These do not count:

- an accent combined with a staccato or tenuto into one mark. A separate accent next to a staccato does count.
- a staccato (dot) or tenuto (short line) alone
- dynamics such as *f* or *sfz*
- an accent on a grace note, the small note before a main note
- an accent in another voice or on another staff

## What stays the same

- Bold, italic, underline, strikethrough and the font. Turbo and Natural do not keep these when they replace a letter
- Color and position of the letters
- Notes, accents and playback

## What gets skipped

Style only changes stickings made with **Add → Text → Sticking**, Turbo or Natural. It ignores lyrics, fingerings and staff text, even if they say R or L. If there is nothing else, you see "No stickings found. Select a note and choose Add → Text → Sticking."

If a note has two separate stickings, Style changes each of them.

Skipped stickings stay as they are. They are counted after "skipped".

| What is skipped | Reason shown | What to do |
| --- | --- | --- |
| Anything but one single R or L, such as RL, (R), R/L or a symbol. Also a letter with several sizes or other special formatting | None, only the count | Change it by hand in MuseScore |
| A letter with no note in its voice, for example over a rest. Only in the two accent styles | None, only the count | Use **All uppercase** or **All lowercase** |
| A note whose marcatos cannot be checked. Only in the two accent styles, and only if it has no regular accent | "Cannot identify marcatos" | Use **All uppercase** or **All lowercase** |
| A note whose marks cannot be read. Only in the two accent styles | "Cannot read articulations" or "This MuseScore version does not identify regular accents" | Use **All uppercase** or **All lowercase** |
| A letter whose size cannot be read, when you set a size | "Unavailable font size" | Use one of the first three styles with **Set a common text size** off |

Style also changes copies on [linked staves](selections.md#linked-staves), which are staves that show the same music.
