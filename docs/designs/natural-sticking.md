# Design: Natural sticking and hands-free Turbo

2026-12-28 · branch `natural_sticking_plus_turbo_changes`

## Natural sticking

A page that writes R or L on every struck note from its place in the beat, not from the note before it.
Missing notes and rests never shift the hands.

### Rules

All positions are in the staff's own time (a local time signature stretches it). One voice is read at a time.

1. **Struck notes.** A main chord is struck unless every one of its notes is tied from an earlier note. Only struck chords get a sticking. Grace notes, rests and tied continuations get none.
2. **Beat.** For a time signature n/d in force on the staff:
   - *Compound*: d is 8 or more and n is a multiple of 3 (3/8, 6/8, 9/8, 12/8, 6/16). A beat is three d-notes. The window is the beat and the slot is one d-note.
   - *Simple*: everything else. The beat is one d-note, but never shorter than a quarter. The window is half a beat and the slot is a quarter of a beat. So in 4/4 the window is an eighth and the slot a sixteenth. In 2/2 the window is a quarter and the slot an eighth.
3. **Slots.** Windows are counted from the start of the bar. Within a window, slots alternate R, L, R, L. A note takes the hand of its slot.
   4/4 therefore gives 1 R, e L, & R, a L. One beat of 6/8 gives R L R.
4. **Finer notes.** If a struck chord, or a tuplet with at least one struck chord in it, starts in this window (at this level, so not inside a tuplet) but between slots, halve the slot until everything fits or it is 1/256 of a whole note. This affects that window only. Straight 32nds alternate R L R L.
5. **Tuplets.** A tuplet is its own window, from its start to its end, with one slot per `actualNotes`. Its first slot takes the hand its start has in the surrounding window, then slots alternate. Rule 4 applies inside it. So a triplet that starts on a beat or an "&" is R L R, whichever of its notes are missing. Nested tuplets repeat the rule.
   *Runs.* If a tuplet starts exactly where the previous tuplet in the same voice ends, inside the same surrounding tuplet if there is one, also across a bar line, it starts with the hand opposite to the one that ended the previous tuplet. So a bar of triplets is RLR LRL RLR LRL. The hand that ended a tuplet is the hand of its last written place (the "let"), counted even if it is a rest, in the count that rule 4 gives the tuplet. If finer notes or a nested tuplet split that last place, it is the hand of the last struck note there. A tuplet without struck notes counts as a rest and breaks the run, as does anything else between two tuplets. Notes outside tuplets never continue a run: they follow the beat.
   If `actualNotes` is a power of two (duplets, quadruplets), it is counted like a simple beat instead: the window is half the tuplet and the slot is a quarter of it, or 1/`actualNotes` if that is shorter. Such tuplets neither continue a run nor start one.
6. **Short bars.** A bar shorter than its time signature starts at beat 1, except:
   - the first bar of the score is a pickup and *ends* on the bar line. A one-sixteenth pickup is "a", so L.
   - a short bar that completes the short bar before it to exactly one full bar of the same meter continues its count. The bar before must itself have started at beat 1.

7. **Compound beats run like triplets.** A bar of 12/8 gets the same hands as the same rhythm written as triplets in 4/4. So a compound beat with a struck note anywhere but on its first slot, or with a tuplet shorter than the beat in it, counts as a tuplet of three for runs (rule 5): it continues a run and starts one, also across bar lines, and next to real tuplets. Eighths in 12/8 are RLR LRL RLR LRL, in 9/8 RLR LRL RLR | LRL RLR LRL.
   A beat whose only struck note is on its first slot is like a plain quarter in 4/4: it is R and breaks the run, whether it is a dotted quarter or an eighth with rests. A beat without struck notes breaks it too. A tuplet that starts on a beat and is at least as long as one takes the place of the beat.
   If a split bar cuts a beat in two, the part before the bar line is judged alone. If it has a struck note, the part after the bar line keeps its lead.
   A pickup counts: one eighth before a 6/8 bar is the third slot of its beat, R, so the bar starts with L.
8. **Lead.** Everything above is for a right-hand lead. A left-hand lead swaps every R and L.

### Examples

| Rhythm (4/4 unless named) | Hands |
| --- | --- |
| 1 e & a | R L R L |
| 1 e a | R L L |
| 1 & | R R |
| e a | L L |
| triplet, first note missing | L R |
| four triplets | RLR LRL RLR LRL |
| triplet, triplet, two eighths, triplet | RLR LRL, R R, RLR |
| 12/8: eighths | RLR LRL RLR LRL |
| 6/8: three eighths, dotted quarter, three eighths | RLR, R, RLR |
| 6/8: quarter, eighth, quarter, eighth | RR LL |
| triplet, sextuplet | RLR LRLRLR |
| triplet, triplet without its "let", triplet | RLR LR RLR |
| 1 with 16th, 32nd, 32nd, then & a | R R L, R L |

### Choices in the page

- Scope is shared with the formatting pages. **Entire score** covers unpitched percussion only, since hands on a flute part are never wanted. A selection covers any selected staff, so marimba works.
- **Lead** is **Right** or **Left**, shared with note entry on the Turbo page.
- **Replace existing stickings** is off by default. Off: notes that have any sticking are left alone, and one that already names the right hand counts as unchanged, whatever its case, size or formatting. On: every note ends with exactly one plain capital R or L, so all of them look the same. Its size stays, other formatting goes. Only a sticking that already looks like that is unchanged.
- Notes whose linked staves have different stickings are skipped, since MuseScore would add, change or delete on all of them.
- Letters are uppercase R and L. The Sticking style page changes case and size afterwards.
- One Apply is one undo command. Preview, stale checks, drum map checks, verification and the dialog's Undo work as on the other pages.

### Modules

`Natural.js`
- `scan(score, links, only)` returns one row per struck main chord in score order: `{ element, place: { segment, track }, tick, track, hand, texts, percussion }`. `hand` is "R" or "L". `hand` is for a right-hand lead. `texts` lists the text of each sticking on it. `only` is `{ track, measure, end }` for note entry: it reads one voice, from the bar that its count depends on to the last bar that depends on it. `end` is the exact tick where the note ends.

`Styles.js`
- `planNatural(rows, replace, left)` returns the usual `{ changes, unchanged, skipped, reasons }`, with changes `{ element, place, hand }`.

`Turbo.js`
- `enter(score, api, place, length, end, read)` enters a note 1/`length` long, writes the stickings that changed and selects what follows.

## Turbo

- Turbo is the page shown on opening.
- The window is as narrow as the side panel on every page and only as tall as that page needs.
- **Start when I select a note** is on by default and remembered. While the Turbo page is open, selecting one note in the score starts typing there and gives this window the keyboard. It must do nothing when off, on other pages, during note input, or for anything but one selected note. It waits until the mouse button is released, since taking the keyboard cancels a drag. Selecting the same note again after Esc does not restart, since the selection did not change.
- MuseScore 4.7 never emits `scoreStateChanged` for plugins, so the selection is polled.
- Note input is read from MuseScore's own toolbar model, created at run time. Input methods hidden in the toolbar are missing there, so an input position ahead of the selected note counts as note input too. If the model cannot be created, only the second check remains.
- The window opens over MuseScore's side panel. Measured on a 1440 x 900 screen: the panel is 300 points wide, so a 300 point window covers no part of the page. The earlier center position covered the first system.

## Note entry on the Turbo page

- With one note or rest selected, 5, 4, 3 and 2 enter a quarter, eighth, 16th or 32nd there, as in MuseScore. Four buttons do the same.
- The new note gets its natural sticking in capitals, using **Lead**. The next note or rest is selected.
- The sound is that of the selected note, else of the nearest note before it in the voice, else the drum map's snare (38), else its first normal notehead. A pitched staff without notes gets middle C.
- MuseScore's own rules decide what the note overwrites. Stickings under it go too. If it is shorter than the note it replaces, MuseScore keeps what is left as notes. They get natural stickings too.
- A sticking on a note stays when the entered note only breaks the tie before it.
- If the drum map lacks the selected note's sound, nothing is entered.
- A faster note can change the count of notes already in the bar. Those whose single sticking still followed the old count are updated. Stickings typed differently stay.
- One entry, with everything it changes, is one undo step.
- R and L do nothing on a rest.
