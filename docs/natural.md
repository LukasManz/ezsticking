---
title: "Natural: write stickings from the rhythm"
nav_order: 5
---

# Natural: write stickings from the rhythm

Natural writes R or L on every note you strike, based on where it falls in the beat. With a right-hand lead in 4/4, `1 e & a` is R L R L. If you play only some of these 16ths, each one keeps its hand.

Before:

![A 4/4 bar without stickings: four 16ths, two 16ths with a rest and another 16th, a triplet, two eighths](assets/images/natural-before.png){: width="500" }

After:

![The same bar with R L R L, then R L, a rest and L, then R L R on the triplet, then R R on the eighths](assets/images/natural-after.png){: width="500" }

## Write the stickings

1. Open the full score, choose **Plugins → Composing/arranging tools → EzSticking** and click **Natural**.
2. Select a range of measures in the score. For a whole drumline at once, choose **Entire score** instead.
3. Check the counts, then click **Apply**.

![The Natural page with a selected bar: 12 to change, 0 unchanged, 0 skipped](assets/images/natural-page.png){: width="300" }
![The Natural page after Apply: 12 changed, 0 unchanged, 0 skipped](assets/images/natural-result.png){: width="300" }

The letters are capitals. Change their case or size afterwards on the [Style](style.md) page.

## Options

| Option | What it does |
| --- | --- |
| **Selection** | Writes on the selected range, on any staff. See [Select a passage](selections.md#select-a-passage) |
| **Entire score** | Writes on all unpitched percussion in the score, also on hidden staves: instruments without definite notes, such as snare, tenors, bass drums, cymbals and drum set. Pitched instruments are left out |
| **Lead** | Choose **Right** or **Left**. **Left** swaps every R and L in the examples below |
| **Replace existing stickings** | Leave it off to keep existing stickings. Turn it on for [plain capitals](#skipped-and-unchanged) |

**Marimba and other pitched instruments:** with **Entire score**, a score without notes on unpitched percussion shows "No notes found on unpitched percussion staves. For other staves, use Selection." Choose **Selection** and select the measures on the marimba staff.

**Lead** also sets the hand for [Turbo note entry](turbo.md#enter-notes). This choice is not saved between sessions.

## Counting rules

Find your meter or rhythm. The table uses **Right**. Each example starts a new run. In 4/4 and similar meters, the hands for 16ths and for tuplets apply as long as no note in that half beat falls between the 16ths. If one does, see [32nds and faster](#32nds-and-faster).

| Meter or rhythm | Count | Hands |
| --- | --- | --- |
| **2/4, 3/4, 4/4, 5/4, 6/4: 16ths** | 1 e & a | R L R L |
| **Quarters and eighths** | 1 & 2 & | R R R R |
| **Missing notes** | 1 e a | R L L |
| | 1 a | R L |
| | 1 & a | R R L |
| | e & a | L R L |
| | e a | L L |
| **Two triplets in a row** | 1 trip let, 2 trip let | R L R, L R L |
| **One triplet** | 1 trip let | R L R |
| | 1 let (middle note missing) | R R |
| | trip let (first note missing) | L R |
| **Triplet that starts on "&"** | three notes from the & | R L R |
| **Triplet that starts on "e" or "a"** | three notes from the e or a | L R L |
| **Sextuplets** | six notes on a beat | R L R L R L |
| **32nds** | eight notes on a beat | R L R L R L R L |
| **3/8, 6/8, 9/8, 12/8: eighths** | two beats of three eighths | R L R, L R L |
| | quarter, eighth, quarter, eighth | R R, L L |
| **3/8, 6/8, 9/8, 12/8: 16ths** | six notes per beat of three eighths | R L R L R L |
| **2/2 (cut time), 3/2: eighths** | 1 e & a in each half note | R L R L |
| **2/2, 3/2: quarters** | 1 & in each half note | R R |
| **2/2, 3/2: 16ths** | eight notes in each half note | R L R L R L R L |
| **5/8, 7/8: eighths** | 1 2 3 4 5 | R R R R R |
| **5/8, 7/8: 16ths** | 1 & 2 & 3 & 4 & 5 & | R L R L R L R L R L |
| **Duplet on a dotted beat** | two notes | R R |
| **Quadruplet on a dotted beat** | four notes | R L R L |
| **Quintuplet on a beat** | five notes | R L R L R |
| **Septuplet on a beat** | seven notes | R L R L R L R |

### Why two eighths are R R in 4/4

Each half beat starts again with the right hand. The left hand plays the "e" and the "a". So `1 &` is R R, and the L between them appears only when there is an "e".

### Rests and missing notes

With plain 16ths, a note keeps the hand of its place when other notes are missing. In `1 e a` the "&" is missing, but the "a" is still an L. That gives R L L.

A selection works the same way. If your selection of plain 16ths starts on the "e", the first letter is L, because Natural always counts the whole bar. Notes outside the selection count too, so a 32nd just before it can change the hands inside, and a run of triplets that starts before it goes on inside.

### 32nds and faster

If a note falls between the 16ths, the half beat it is in is counted in 32nds, or finer if needed. The other half of the beat stays as it was.

That is why adding or removing a 32nd can change another letter in the same half beat:

| Rhythm of one beat | Hands |
| --- | --- |
| 16th, 16th, 16th, 16th | R L R L |
| 16th, 32nd, 32nd, 16th, 16th | R **R** L R L |

Outside tuplets the count stops at 256ths, and faster notes share the hand of the 256th they fall in. Inside tuplets, notes that short can get the wrong hand. See [Known limits](limits.md#stickings).

### 3/8, 6/8, 9/8 and 12/8

Eighths alternate like triplets in 4/4, even across bar lines. Each beat lasts three eighths (a dotted quarter). In 6/8 you get `RLR LRL`. In 12/8 you get `RLR LRL RLR LRL`.

A beat with only a dotted quarter, or only its first eighth, gets R and ends the run. A beat of rests also ends the run. The next beat with more notes starts again: three eighths, dotted quarter, three eighths are `RLR R RLR`.

A 16th between eighths changes the count to 16ths for that beat only. At the start of a run, an eighth, two 16ths and an eighth give R R L R.

### Triplets and other tuplets

A tuplet squeezes or stretches notes into a beat, such as three in the time of two. The first triplet, quintuplet or septuplet in a run starts with the hand of the place where it begins, then alternates. When the half beat is counted in 16ths, that is R on a beat or "&" and L on an "e" or "a". A finer count, with [32nds or faster notes](#32nds-and-faster) around the tuplet, can change the starting hand. A missing first note still counts, so a triplet on the beat without its first note is L R.

Back-to-back triplets keep alternating, even across a bar line: `RLR LRL RLR LRL`. This also works with other groups, such as a triplet followed by six notes in a sextuplet: `RLR LRLRLR`. Count a missing last note too. If that last place is split, use the last hit there. A gap or a whole group with no hits ends the run.

Other notes end the run too, because they follow the beat. In 4/4, a quarter, eighths or 16ths on the beat after a triplet start on R: `RLR RLRL`.

Runs stay in one voice and at one level of a tuplet. Groups of 2, 4, 8 or any other power of two break the run.

Both notes of a duplet get the hand of the place where it begins: R R on a beat. A quadruplet starts with that hand and alternates: R L R L on a beat. A tuplet inside another tuplet starts with the hand of the note it replaces: a triplet whose middle note is split into three is R, L R L, R.

### Pickup bar

A short first bar is counted back from the bar line:

| Pickup in 4/4 | Count | Hands |
| --- | --- | --- |
| One 16th | a | L |
| Two 16ths | & a | R L |
| Three 16ths | e & a | L R L |
| One eighth | & | R |

In 6/8 and similar meters, a pickup of one eighth is the last eighth of its beat. It gets R, so the bar after it starts with L: `R`, then `LRL RLR`.

### Split bar

If a bar is split in two, for example by a repeat, the second half goes on counting where the first half stopped. The two halves must have the same time signature and add up to exactly one full bar, and the first half must start on beat 1. Any other short bar after the first bar of the score starts on beat 1.

In 6/8 and similar meters, the bar line can cut a beat of three eighths in two. If there is a hit in the first part, the second part goes on with the same lead.

### Local time signatures

Each staff follows its own time signature. If the snare is in 6/8 while the other staves are in 2/4, the snare is counted in 6/8.

Each voice (one of up to four independent lines on a staff) is also counted on its own.

## Notes that get no letter

- **Rests.**
- **Grace notes**, the small notes of a flam or drag.
- **Tied notes**, because they are held and not struck again. If at least one note of a chord is new, the chord does get a letter.

Stickings already on tied notes or grace notes stay as they are.

## Skipped and unchanged

With **Replace existing stickings** off (the default), a single correct letter counts as unchanged, even in lowercase or bold. With it on, only a single plain capital for the correct hand counts as unchanged.

**"Already has another sticking"** means the note has a different letter or label, or more than one sticking. Turn on **Replace existing stickings** to give each struck note one plain capital R or L. The new letter keeps the text size at the start of the old sticking, or of the first one if there are several. Other formatting inside the text is lost.

**"Linked staves have different stickings"** means the copies of a linked staff (two staves that show the same music) do not have exactly the same stickings. Even capital against lowercase, or a different size, counts as different. Natural leaves these notes alone, also with **Replace existing stickings** on, because MuseScore could change both copies. To fix it, delete the stickings on this note on both copies, then apply again. See [Linked staves](selections.md#linked-staves).

How to read the counts: [Unchanged and skipped](apply-undo.md#unchanged-and-skipped).

## Undo

Click **Undo** to take back the whole Apply in one step. See [Undo](apply-undo.md#undo).
