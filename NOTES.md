# EzSticking maintenance notes

Branch `overnight_reliability`, started 2026-12-30 from `natural_note_entry` (6b58b15).

## What the plugin does

EzSticking puts R and L hand letters (MuseScore's native stickings) on percussion music. It opens a small window with five pages:

- **Turbo:** type R or L, one key per note, or enter a note with its sticking (keys 5, 4, 3, 2).
- **Natural:** write R and L on many notes from their place in the beat.
- **Style:** change the case and size of existing stickings, optionally by accent.
- **Stems:** point stems up or down, or back to automatic.
- **Accents:** put accents, marcatos, staccatos and tenutos above or below the staff.

Target: MuseScore Studio 4, tested with 4.7.8 on macOS. The window is `EzSticking.qml`. `Scan.js` reads the score, `Styles.js` plans changes, `Batch.js` writes and verifies them, `Turbo.js` types and enters notes, `Natural.js` works out hands.

## Ranked improvements

Written before any change. Most of the known items come from `qa/REPORT.md`, `PLAN.md` and `docs/limits.md`.

1. Find and fix bugs in Turbo note entry, the newest and least tested code: ties, tuplets, voices, linked staves, the end of the score, one Undo per entry.
2. Find and fix bugs in the dialog and in batch edits: no score, closed or switched score, partial selections, the dialog's Undo.
3. Undo of a stem change can lose a stem direction set by hand (rare, fuzz seed 1013).
4. Extremely fast notes in tuplets can get the wrong hand.
5. Sizes with a decimal comma are refused, and the message does not say why.
6. A keyboard layout without R and L does nothing in Turbo, without a message.
7. Unselected page names and **Start** are hard to read after switching to the light theme.
8. The fuzzer's own checker does not know the newest **Replace existing stickings** rule, so it reports false errors.
9. README and docs: match whatever changes.
