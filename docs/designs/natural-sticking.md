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
   4/4 therefore gives 1 R, e L, & R, a L. 6/8 gives R L R.
4. **Finer notes.** If a struck chord, or a tuplet with at least one struck chord in it, starts in this window (at this level, so not inside a tuplet) but between slots, halve the slot until everything fits or it is 1/256 of a whole note. This affects that window only. Straight 32nds alternate R L R L.
5. **Tuplets.** A tuplet is its own window, from its start to its end, with one slot per `actualNotes`. Its first slot takes the hand its start has in the surrounding window, then slots alternate. Rule 4 applies inside it. So a triplet that starts on a beat or an "&" is R L R, whichever of its notes are missing. Nested tuplets repeat the rule.
   If `actualNotes` is a power of two (duplets, quadruplets), it is counted like a simple beat instead: the window is half the tuplet and the slot is a quarter of it, or 1/`actualNotes` if that is shorter.
6. **Short bars.** A bar shorter than its time signature starts at beat 1, except:
   - the first bar of the score is a pickup and *ends* on the bar line. A one-sixteenth pickup is "a", so L.
   - a short bar that completes the short bar before it to exactly one full bar of the same meter continues its count. The bar before must itself have started at beat 1.

### Examples

| Rhythm (4/4) | Hands |
| --- | --- |
| 1 e & a | R L R L |
| 1 e a | R L L |
| 1 & | R R |
| e a | L L |
| triplet, first note missing | L R |
| 1 with 16th, 32nd, 32nd, then & a | R R L, R L |

### Choices in the page

- Scope is shared with the formatting pages. **Entire score** covers unpitched percussion only, since hands on a flute part are never wanted. A selection covers any selected staff, so marimba works.
- **Replace existing stickings** is off by default. Off: notes that have any sticking are left alone. On: the note ends with exactly one sticking. Its size stays, other formatting goes. A single sticking that already names the right hand is unchanged in both cases, whatever its case, size or formatting, so Natural can run again after Style.
- Notes whose linked staves have different stickings are skipped, since MuseScore would add, change or delete on all of them.
- Letters are uppercase R and L. The Sticking style page changes case and size afterwards.
- One Apply is one undo command. Preview, stale checks, drum map checks, verification and the dialog's Undo work as on the other pages.

### Modules

`Natural.js`
- `scan(score)` returns one row per struck main chord in score order: `{ element, place: { segment, track }, tick, track, hand, texts, percussion }`. `hand` is "R" or "L". `texts` lists the text of each sticking on it.

`Styles.js`
- `planNatural(rows, replace)` returns the usual `{ changes, unchanged, skipped, reasons }`, with changes `{ element, place, hand }`.

## Turbo

- Turbo is the page shown on opening.
- The window is as narrow as the side panel on every page and only as tall as that page needs.
- **Start when I select a note** is on by default and remembered. While the Turbo page is open, selecting one note in the score starts typing there and gives this window the keyboard. It must do nothing when off, on other pages, during note input, or for anything but one selected note. It waits until the mouse button is released, since taking the keyboard cancels a drag. Selecting the same note again after Esc does not restart, since the selection did not change.
- MuseScore 4.7 never emits `scoreStateChanged` for plugins, so the selection is polled.
- Note input is read from MuseScore's own toolbar model, created at run time. Input methods hidden in the toolbar are missing there, so an input position ahead of the selected note counts as note input too. If the model cannot be created, only the second check remains.
- The window opens over MuseScore's side panel. Measured on a 1440 x 900 screen: the panel is 300 points wide, so a 300 point window covers no part of the page. The earlier center position covered the first system.
