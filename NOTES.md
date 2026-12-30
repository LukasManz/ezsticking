# EzSticking maintenance notes

Branch `overnight_reliability`, 2026-12-30, from `natural_note_entry` (6b58b15). Nothing was pushed, and the installed plugin was not changed.

## Summary

### What changed

| Problem | Now |
| --- | --- |
| **Turbo note entry** replaced a sticking on the next note if the entered note broke a tie. | That sticking stays. |
| A long note over three or more short bars left old letters behind. | They go, in the same undo step. So does a letter on a note that was already tied. |
| On a last note tied over a bar line, Backspace deleted the letter of the note before, and R or L overwrote the last one. | The last note is protected, as elsewhere. |
| Entering a note on a drum that the map lacks turned it into a snare. | Turbo refuses and says why. |
| Turbo chose the wrong hand in some local compound meters. | Same hands as Natural. |
| **Undo in the window** could redo or undo an edit that was not its own. | It checks MuseScore's undo history first and only touches its own last command. |
| Undoing or redoing **Stems** could, rarely, lose a stem direction set by hand. | It comes back (fuzz seed 1013). |
| The check after Apply missed some wrong results. | It is stricter. No real score with such a result was seen. |
| "Open a score" or "Open the full score" could stay on screen after switching back. | It clears by itself. |
| Page names and **Start** were white on light grey in the light theme. | Readable in both themes. |
| Messages about sizes and percussion did not say what to do. | They give an example or the next step. |

The fuzzer had stopped testing stems and accents after an earlier rename and did not know the newest Replace rule. Both are fixed. README, SPEC and docs follow the changes and now name MuseScore Studio 4.7 as the minimum. That comes from reading the MuseScore source, not from trying older versions.

### Verified in MuseScore Studio 4.7.8 on macOS

All on temporary copies, with MuseScore's own Undo and Redo where it matters.

| Check | Result |
| --- | --- |
| Note entry, window Undo and stem fixes: a case for each failed on the old code and passes now | Passed |
| `tests/regress.py`, real windows | 23 of 23 |
| `tests/follow.py`, real mouse and keyboard | 33 of 33, three times in a row |
| `tests/docs.py` | 29 of 29 |
| `host`, `dialog`, `drums`, `accents`, `turbo`, `natural` | Passed |
| Random edits, `qa/fuzz.py` | 45 scores, 2,440 edits, 0 failed. It covers Style, Stems, Accents, Natural and typing, but not note entry |
| Natural against the separate rule checker | 60 scores, 0 failed |
| Light and dark theme, Turbo page | Looked at screenshots |

`follow.py` also failed several times, on the old code and on the new, while other tests were running. Run it with nothing else going on. In Node, outside MuseScore, 205 tests pass, plus 6 in `qa/edge.test.js`.

GPT-6.3 Astra searched for bugs in two halves of the plugin and later reviewed the fixes. A Claude agent checked every plugin API call against the MuseScore 4.7.8 source. Nothing that the plugin uses is missing there. The review found one more bug in note entry and one wrong sentence in the docs, both fixed.

### Not tested

- The message that clears after switching scores: only with simulated switching. Two open scores and a real part were not tried.
- The stricter check after Apply: only with made-up wrong results in Node.
- Windows, Linux, other MuseScore versions, a second monitor, Undo after autosave.
- The local compound meter fix has a Node test and one run in MuseScore, but no permanent MuseScore test.
- The screenshots in the docs were not remade. Unselected page names are now slightly brighter in the dark theme.
- The installed copy of the plugin. All runs used temporary copies.

### Try this in MuseScore

Copy the six plugin files over the installed ones, choose **Reload plugins**, and use a copy of a score.

1. **Turbo, tie:** write four eighths, tie the second to the third and give the third a sticking. Select the first and press 5. The third keeps its sticking. One ⌘Z brings everything back.
2. **Turbo, end:** enter a note that is tied over the last bar line. The frame says "Last note reached", and Backspace deletes that note's own letter.
3. **Undo button:** apply a style, press ⌘Z in the score, then click **Undo** in the window. It refuses, and the score does not change.
4. **Stems:** set one beamed stem by hand, apply **Up** to the entire score, then undo and redo. The stem you set comes back on undo.
5. **Two scores:** choose **Entire score**, switch to a part, click the window, then go back to the full score. The message goes away.
6. **Light theme:** switch the theme in Preferences. The page names and **Start** are readable.

### Your decisions

- **Decimal commas.** `9,5` is still refused, now with an example. Accepting it would be a small change.
- **Non-Latin keyboards.** R and L do nothing on a Russian or Greek layout, without a message.
- **Rare noteheads.** A note with a head that the plugin API does not name, such as a Swiss flam, on a drum that is missing from the map always blocks edits, even when they are safe. Allowing it means relying on an internal MuseScore number.
- **Note input.** Turbo cannot see rhythm, repitch, real-time and timewise input if their toolbar buttons are hidden, so it may take the keyboard there.
- **Version number.** Still 0.6.0. Raise it before a release.

### Ideas, not built

- Natural in 256ths inside tuplets can give wrong hands. This is very rare and already in the docs.
- Explain in the window that a list of single notes is not a range.
- Reach every control with the Tab key. MuseScore takes that key.
- A licence file and packaged releases.

## What the plugin does

EzSticking puts R and L hand letters (MuseScore's native stickings) on percussion music. It opens a small window with five pages:

- **Turbo:** type R or L, one key per note, or enter a note with its sticking (keys 5, 4, 3, 2).
- **Natural:** write R and L on many notes from their place in the beat.
- **Style:** change the case and size of existing stickings, optionally by accent.
- **Stems:** point stems up or down, or back to automatic.
- **Accents:** put accents, marcatos, staccatos and tenutos above or below the staff.

Target: MuseScore Studio 4.7 or later, tested with 4.7.8 on macOS. `import MuseScore 3.0` is only the old module name. The window is `EzSticking.qml`. `Scan.js` reads the score, `Styles.js` plans changes, `Batch.js` writes and verifies them, `Turbo.js` types and enters notes, `Natural.js` works out hands.

## Ranked improvements

Written before any change. Items 1, 2, 3, 7, 8 and 9 are done, and 5 has a better message. Items 4 and 6 are left, see above. Most of the known items come from `qa/REPORT.md`, `PLAN.md` and `docs/limits.md`.

1. Find and fix bugs in Turbo note entry, the newest and least tested code: ties, tuplets, voices, linked staves, the end of the score, one Undo per entry.
2. Find and fix bugs in the dialog and in batch edits: no score, closed or switched score, partial selections, the dialog's Undo.
3. Undo of a stem change can lose a stem direction set by hand (rare, fuzz seed 1013).
4. Extremely fast notes in tuplets can get the wrong hand.
5. Sizes with a decimal comma are refused, and the message does not say why.
6. A keyboard layout without R and L does nothing in Turbo, without a message.
7. Unselected page names and **Start** are hard to read after switching to the light theme.
8. The fuzzer's own checker does not know the newest **Replace existing stickings** rule, so it reports false errors.
9. README and docs: match whatever changes.
