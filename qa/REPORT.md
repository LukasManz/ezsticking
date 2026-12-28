# EzSticking: natural sticking and hands-free Turbo

2026-12-28, branch `natural_sticking_plus_turbo_changes`, MuseScore Studio 4.7.8 on macOS. Compared with commit 3970462. Nothing was pushed, and the installed plugin was not changed. Older reports follow below.

## For you to know
- **One stray key in your real MuseScore settings.** A test run at 02:45 wrote `EzSticking.autoStart = false` to `~/Library/Preferences/org.musescore.MuseScore4.plist`. It is harmless: the plugin does not read that name. I left it, because you asked me not to touch your profile. To remove it, close MuseScore and run `defaults delete org.musescore.MuseScore4 EzSticking.autoStart`.
- **Why it happened, and the fix.** macOS stores settings through a service that ignores the temporary home folder. The older test scripts had the same gap: MuseScore read your real settings during tests. Every test now runs MuseScore in a sandbox that blocks that service and any write to your MuseScore settings, Documents and application data.
- **gstack's guard against destructive commands is off**, as you asked. Turn it on again with `gstack-config set destructive_guard on`.

## Decisions
| Question | Choice |
| --- | --- |
| 32nds | Every half beat that contains 32nds alternates in 32nds: R L R L. The other half keeps 1 e & a. |
| Triplet that starts off the beat | It starts with the hand of its position: right on a beat or "&", left on an "e" or "a". |
| Sextuplets, quintuplets and others | Alternate from the first note. Two or four notes in a compound meter count like 1 & and 1 e & a. |
| 6/8, 9/8, 12/8, 3/8 | Dotted beats, counted like triplets. |
| 2/2 | The half note is the beat, so eighths are 1 e & a. |
| 5/8, 7/8 | Eighths are all right hand, 16ths alternate. |
| Pickup bars | Counted back from the bar line. |
| Ties | A tied note gets no sticking. A chord with one new notehead does. |
| Existing stickings | Kept, unless "Replace existing stickings" is checked. |
| Entire score | Unpitched percussion only. A selection can be on any staff. |
| Tab order and names | Order kept, Natural added last, names shortened so that five fit: Style, Stems, Accents, Turbo, Natural. |
| Window position | Top left, over the side panel and below the toolbars. 300 points wide, so it covers none of the page. |
| Same note after Esc | Does not restart, since the selection did not change. Another notehead of the same chord does not either. |
| Existing sticking with the right hand but another case or size | Unchanged, so Natural can run again after Style. A replaced letter keeps its size. |
| Linked staves with different stickings | Skipped, with a reason in the preview. |
| Version number | Left at 0.6.0. Raise it when you release. |

## Agents
| Agent | Work |
| --- | --- |
| Claude Opus 5.6 | Design, plugin code, tests, coordination |
| GPT-6.3 Astra | Two review rounds: 11 findings, then 5 on the fixes. Independent rule checker in exact fractions and a random score fuzzer, written from the design without seeing the code |
| Claude subagent | Platform questions in real windows, a click tool. Found the settings leak. |
| Nemotron 3.5 Super VL | Hand-worked rule examples: no result, stopped. README check against the dialog: finished, two remarks, neither needed a change. |

## Found and fixed while building
| Problem | Found by |
| --- | --- |
| A short bar after a complete bar in another meter continued the wrong count | Comparing notes with Astra's checker |
| Scanning 32,000 notes that already have stickings took 1.7 s per selection change, now 0.5 s | `qa/natural_speed.py` |
| With auto-start on, dragging a pitched note was cancelled | Real mouse test |
| Replacing a resized letter lost its size on a later Undo. Turbo had this before too. | Dialog fuzzer |
| Natural could overwrite a note just outside the selection when two tuplet notes round to the same tick | Astra |
| Natural could delete, add or overwrite stickings on linked staves that differ | Astra |
| Some scores with tuplets close together refused Apply | Astra |
| A staff that stopped being percussion did not refresh the preview | Astra |
| Wrong hands in long local meters, and after a short bar in another meter of the same length | Astra |
| Esc right after a letter could restart Turbo | Astra |
| Undo changed the order of three or more stickings on one note | Astra |
| The window could open partly off a small or second screen | Astra |

Not changed: a timer error during deletion, which Astra could only simulate. It would be logged, and the next check runs 150 ms later.

## Tests on the final code
| Check | Result |
| --- | --- |
| Node tests | 178 passed |
| `natural`, `turbo`, `dialog`, `accents`, `drums`, `host` | Passed |
| `regress.py` in real windows | 13 of 13 |
| `follow.py`, real mouse and keyboard: start, Esc, ranges, note input, drag, other pages, remembered option, placement, close and reopen | Passed |
| `fuzz.py`, seeds 1200 to 1214, now with Natural | 791 edits, 0 failed |
| `natural_fuzz.py` against Astra's checker, seeds 200 to 239 | 0 failed |

Earlier builds tonight also passed `roundtrip.py` (12 scores), fuzz seeds 1100 to 1114, and natural seeds 100 to 199.

## Unresolved
- **Undo of Stems can lose a hand-set stem direction, rarely.** Seed 1013, one chord of 122. The original version does the same. Undo resets a beam that MuseScore has meanwhile reused for the next notes. A fix would change how Stems writes beams, so I left it. Check with `python3 -B qa/fuzz.py 1013 1 60`.
- **Not tested:** Windows, Linux, other MuseScore versions, the light theme, a second monitor (only simulated), and MuseScore with its side panel hidden, where Turbo covers the left edge of the page.
- **Remembering the option** was tested through a settings file, since the tests are kept away from your real settings.

---

# EzSticking overnight stress test, 0.6.0

2026-12-27, branch `bugs_test_2`, MuseScore Studio 4.7.8 on macOS. Compared with commit 7bd2169. Nothing was pushed, and the installed plugin was not changed. The older 0.5.0 report follows below.

## Resume here
1. Run `node --test tests/*.test.js` and every script in `tests/*.py`.
2. `python3 -B qa/fuzz.py <first seed> <scores> <steps>` runs random scores in real windows, on all four tabs, with MuseScore's own Undo and Redo. `fuzz.js` checks every step without the plugin's planning code. Seeds are repeatable.
3. `python3 -B qa/roundtrip.py <first seed> <scores>` edits, saves and reopens random scores, and compares them with unedited copies.
4. `tests/window.py` drives a real window with a temporary profile. Give each `.mscx` file its own folder: MuseScore reads a folder of them as one project and can open the wrong one.

Next steps: the untested list below, then the decisions.

Baseline before any change: 126 Node tests and all five MuseScore suites passed.

## Fixed and verified
Each fix has its own commit. Fixes 1-9 have cases in `tests/regress.py` that failed before the fix and pass now. Fixes 10 and 11 depend on how MuseScore regroups beams, so they are covered by a Node test in `tests/batch.test.js` and by fuzz seed 510, which failed before and passes now.

| # | Severity | Problem | Test |
| --- | --- | --- | --- |
| 1 | High | Undoing a stem change on beamed notes set every stem in the beam to automatic. Directions set by hand were lost, and the dialog's Undo refused. | `stemundo` |
| 2 | High | One beam between two staves blocked every stem edit in the score: "MuseScore could not update a stem." Such beams are now skipped, counted and explained. | `crossbeam` |
| 3 | Medium | After an edit or Undo in the score, the preview stayed stale and Apply stayed disabled. A solved drum map warning could stay too. The dialog now checks when you return to it. | `stalepreview` |
| 4 | Medium | On hidden staves, undoing a second size change restored 10 pt instead of the size before it, and the dialog's Undo refused. | `hiddensize` |
| 5 | Medium | In Turbo sticking, a note with two stickings kept the second one after typing, and Backspace could not delete them. | `turbotwo` |
| 6 | Low | The dialog's Undo refused after an unrelated sticking was deleted and restored in MuseScore. | `undoorder` |
| 7 | Low | After undo and redo of the last letter in Turbo, the next letter overwrote it. | `turboredo` |
| 8 | Low | A beam joined to nothing before it always ended in "does not match the preview", and Apply never settled. | `openbeam`, `gracebeam`, `voicebeam` |
| 9 | Low | With linked staves, a correct stem change could end in "does not match the preview". | `linkedbeam`, `linkedagree` |
| 10 | Low | A correct stem change ended in "does not match the preview" when MuseScore's layout beamed a neighbouring note differently. | Node test, seed 510 |
| 11 | Low | The dialog's Undo refused for the same reason. | Node test, seed 510 |

`gracebeam` and `voicebeam` cover two mistakes in my first version of fix 8, both corrected.

One behaviour is new: fix 2 adds a skip reason, "Beam crosses staves". README and SPEC say so.

## Test evidence
| Test | Result |
| --- | --- |
| Node tests, after the last source change | 122 of 122, plus 6 of 6 in `qa/edge.test.js` |
| MuseScore suites and `tests/regress.py`, after the last source change | All passed |
| Fuzz, seeds 300-335, 400-419 and 500-523 | 3,450 edits. Found fixes 10 and 11. Three hits in 400-419 were MuseScore's own relayout: the checker was corrected and the reruns passed. Seed 522 is explained below. Seed 502 did not start and was not tested. |
| Fuzz after the last source change, seeds 600-623 | 812 edits, no problems. Seed 616 did not start and was not tested. |
| Fuzz after the last source change, seeds 700-725 | 911 edits, no problems |
| Fuzz after the last source change, seeds 800-817, longer runs | 1,437 edits, no problems |
| Final run of all suites and fuzz seed 510, before the last commit | All passed |
| Round trip, seeds 1-60, 1000-1059 and 3000-3059 | No problems. Seeds 1000-1059 ran before pitched parts were added to the generator. |
| Round trip, seeds 2000-2059 | 59 passed. Seed 2046 changes on reopening, but so does its unedited copy, so this is MuseScore's own behaviour. |

The three fuzz rounds after the last source change found nothing new, so testing stopped there.

Passed in a real window: Apply and Undo during text editing, note entry and playback; deleting the edited measures; closing the score with the dialog open; opening the plugin again; continuous view; multi-measure rests; invisible notes; an instrument change with a second drum map; real fast typing, arrows, Backspace, Command-Z and Shift-Command-Z in Turbo; Command-S while typing; one real click on Apply with a stale and with a disabled button.

Speed on 32,000 chords, median of 3: applying stems 1.77 s before and 1.90 s now, applying text 2.19 s before and 2.26 s now, scanning stems 125 ms before and 178 ms now.

## Investigated, not plugin bugs
- **No unsaved-changes mark after Save, then Undo.** MuseScore does the same with its own edits: undoing to the state in which the file was opened counts as unmodified, and the score closes without asking. Save again after such an Undo.
- **Save with the plugin window in front.** Command-S works. The Save item in the File menu did nothing in one trial, but MuseScore lists that item as disabled even without the plugin, so scripts cannot judge it.
- **Beams on linked staves.** MuseScore copies chord directions to a linked staff, but not the direction of a beam. Beamed stems on the copy can stay as they were.
- **A single note joined to nothing before it** can keep its old stem side until the next full layout. MuseScore's own Flip command (X) does the same.
- **A beam over a barline** can lose its last note until the next full layout, after an edit earlier in the score (fuzz seed 20). The plugin does not write to that note. Not compared with a native edit.
- **A beam in a second voice of a pitched part, joined to nothing before it,** can refuse a direction. The "does not match the preview" message is then correct (fuzz seed 522).

## Your decisions, not changed
- **Turbo after switching apps.** On the last note, coming back to the window ends the protection, so the next letter replaces the last one. The dialog cannot tell this from clicking that note on purpose to replace it.
- **Decimal commas.** Sizes such as `9,5` are refused, and the message does not say that a point is needed.
- **Non-Latin keyboards.** With a Russian or Greek layout, R and L do nothing in Turbo and there is no message. Found by reading the code, not run.
- **Version number.** Still 0.6.0. Raise it before releasing.

## Not tested
- A real linked part. The Parts window did not open from the script, with or without the dialog. Parts are only covered by simulated tests.
- Switching between two open scores. MuseScore opens each score in its own process here.
- Undo after an autosave. A normal save passed.
- Loading a `.drm` file through Customize kit.
- The Esc and Space keys as real key presses. Their handling passed in simulated tests. I avoided them because of the prompt below.
- Windows, Linux and other MuseScore versions.

## Blocked or left alone
- At about 02:17 macOS asked: Allow "Claude" to find devices on local networks? It is not from the plugin or these tests. I left it unanswered and worked around it.

---

# EzSticking 0.5.0: consolidated QA report

2026-12-27, MuseScore Studio 4.7.8 on macOS, commit 8d4ab97. Plugin source was not changed.
Auditors: Claude (code, API and undo audit) and Nemotron 3.5 Super VL 120B (adversarial testing). First audits were independent, then each challenged the other.

**Result:** 8 confirmed bugs: 0 critical, 0 high, 5 medium, 3 low. One of them (M3) still needs a check in the MuseScore window for its last link.
Baseline: 92 of 92 Node tests and all four MuseScore scripts pass, so none of these bugs is covered by the current tests.

**Update: all 8 are fixed** in 0.5.1. The text below describes 0.5.0 before the fixes; line numbers refer to commit 8d4ab97. Regression tests are in `tests/`. The manual checks at the end still apply.

M5 after the fix, largest score: selection change 89-211 ms (was 372-660), Apply to one bar 883 ms (was 1,322). Apply still scans the whole score twice to verify the result.

M1 correction: MuseScore does not copy accent positions to linked staves, so only stickings and stems were affected.

Status terms:
- **Confirmed**: reproduced in real MuseScore through the command line, using the production dialog code.
- **Confirmed, simulated trigger**: the plugin's behaviour was reproduced, but the outside event was imitated.
- **Manual**: needs a person at the MuseScore window.

## Medium

### M1. Applying to one linked staff also changes its linked copy, and the plugin reports a mismatch
- **Where:** `EzSticking.qml:104-107` (targets), `Batch.js:60-86` (verify), message at `EzSticking.qml:199-203`
- **Description:** MuseScore copies sticking text and stem direction to linked staves in the same score. The preview does not count the copy, and verify sees it as an unexpected change.
- **Steps:** 1. Add a linked staff to a drum part. 2. Select beat 1 on the first staff only. 3. Choose All uppercase and click Apply.
- **Expected:** The preview says the linked staff will change too, and Apply reports success.
- **Actual:** Preview says 1 change. Both staves change. The message is "The edit was applied, but the score does not match the preview." Stem direction does the same.
- **Fix:** Accept identical changes on linked rows in verify, and mention linked staves in the preview. First check whether the plugin API exposes links. If not, match rows on another staff at the same tick with the same intended result.
- **Status:** Confirmed (`probe.py linked`). Both auditors agree. Accent positions are not copied.

### M2. Changing one chord of a two-note tremolo affects the other
- **Where:** `Styles.js:75-90` (guards beams only), `Scan.js:149-161`
- **Description:** MuseScore draws both stems of a two-note tremolo the same way, led by the first chord. The plugin treats them as independent.
- **Steps:** 1. Write a two-note tremolo with both stems set up. 2. Select only the first chord and apply Stems down. 3. Reset, then select only the second chord and apply Stems down.
- **Expected:** Skipped and counted, like a beam that leaves the selection.
- **Actual:** First chord only: both stems flip, including the unselected one. Second chord only: the plugin reports "1 changed" but neither stem moves.
- **Fix:** Treat the two chords as one group and apply the existing beam rule.
- **Status:** Confirmed (`probe.py tremolo`). Nemotron disagreed, because the unselected chord's direction property stays the same. Measured stem geometry settled it: the unselected stem moved from -3..-0.2 to 0.2..3 spaces.

### M3. Saving after Apply disables the dialog's Undo
- **Where:** `Batch.js:89-98` (snapshot includes `eid`), `EzSticking.qml:163` and `EzSticking.qml:214`
- **Description:** Elements without an ID report a placeholder, and MuseScore assigns the real ID when it writes the file. The snapshot includes the ID, so a save looks like a score edit. This affects newly entered notes and scores whose file has no IDs.
- **Steps:** 1. Enter new stickings. 2. Apply a style. 3. Save the score. 4. Click Undo in the dialog.
- **Expected:** The last Apply is undone.
- **Actual:** "The score changed since the last Apply." Nothing is undone and the dialog's history is dropped. MuseScore's own Undo still works. A save between preview and Apply should likewise force one extra click.
- **Fix:** Leave `eid` out of the snapshot. Tick, track and content remain.
- **Status:** Confirmed, simulated trigger (`probe.py save`, with a no-save control that undoes correctly). `eid_save.py` shows that the export assigns IDs, and the 4.7.8 source assigns them to the live element (`twrite.cpp:503`). **Manual:** run the four steps above, and repeat with autosave. Nemotron was unsure, partly because an early probe label wrongly implied a save had happened. That label is now removed.

### M4. Entire score skips stems on hidden staves
- **Where:** `Scan.js:156`
- **Description:** MuseScore creates no stem object for a staff that was hidden when the file opened. The scan requires one.
- **Steps:** 1. Open a score saved with a hidden drum part. 2. Choose Stem direction and Entire score. 3. Apply, then show the part.
- **Expected:** Hidden staves are included, as README and SPEC state. The other two tabs do include them.
- **Actual:** Only visible staves are counted and changed. No skip is reported.
- **Fix:** For chords on hidden staves, use duration and `noStem` instead of requiring a stem object. The API does accept a direction there (tested).
- **Status:** Confirmed (`probe.py hidden`). Both agree.

### M5. Noticeable pauses in large scores
- **Where:** `EzSticking.qml:109-111` and `:129-157` (reload on each selection change), `EzSticking.qml:159-207`, `Batch.js:123-167`
- **Description:** Every selection change rescans the whole score and rechecks every drum map. Apply does two scans and two map checks, even for one bar.
- **Steps:** 1. Open a score with many percussion parts. 2. Keep the dialog open in Selection mode and change the selection.
- **Expected:** Little delay when working on a small selection.
- **Actual (ms, one run each):**

| Score | Chords | Selection change, by tab | Apply to one bar | Apply to all stickings |
| --- | --- | --- | --- | --- |
| 5 parts x 50 bars | 4,000 | 56-79 | 165 | 293 |
| 5 parts x 200 bars | 16,000 | 247-387 | 636 | 1,308 |
| 20 parts x 100 bars | 32,000 | 372-660 | 1,322 | 2,515 |

- **Fix:** Skip the drum map check on selection changes, since Apply repeats it. In the largest score it took 421 ms, more than any scan.
- **Status:** Confirmed (`probe.py big1 big2 big3`). Growth is roughly linear. Nemotron found no bottleneck, but timed mock objects in Node, and did not test the real host.

## Low

### L1. Bold, italic or custom-font stickings are skipped without a reason
- **Where:** `Styles.js:31-36`, reason hidden at `EzSticking.qml:461`
- **Description:** MuseScore stores these styles as markup in the text, such as `<b>R</b>`. The plugin accepts only a size tag.
- **Steps:** 1. Make a sticking bold. 2. Apply any style.
- **Expected:** SPEC says to preserve weight, italics and font family. It also says to skip mixed formatting, so the documents need a decision.
- **Actual:** The sticking is only included in the "skipped" total.
- **Fix:** Accept one hand wrapped in simple bold, italic or font tags. At minimum, show the reason.
- **Status:** Confirmed (`probe.py texts`). Both agree.

### L2. Undo pressed in another score or part drops the history
- **Where:** `EzSticking.qml:214` and `:227`
- **Steps:** 1. Apply in score A. 2. Switch to score B. 3. Click Undo. 4. Return to A.
- **Expected:** Nothing changes, and Undo works again in A.
- **Actual:** All entries are discarded. The message says the score changed, which is not true.
- **Fix:** If the active score is not the entry's score, keep the history and ask the user to switch back.
- **Status:** Confirmed, simulated trigger (`probe.py tabs`, `issue`). Nemotron considers this intended. README covers a score that changed, not a different active score, so it stays as a low-severity bug.

### L3. An error stays on screen after its cause is gone
- **Where:** `EzSticking.qml:109-123` (refresh does not clear `issue`), `EzSticking.qml:133` (timer stopped)
- **Steps:** 1. Choose Entire score. 2. Close the score, or switch to a part. 3. Click Apply. 4. Return to the full score.
- **Expected:** The dialog recovers.
- **Actual:** The error stays and Apply stays hidden until you switch tab or scope. It also survives a successful Undo and covers the "Last Apply undone." message.
- **Fix:** Clear `issue` in `refresh`, and let the timer run in Entire score mode while an issue is shown.
- **Status:** Confirmed, simulated trigger (`probe.py issue`, `save`). Both agree.

## Suspected, not confirmed
- **Older MuseScore 4 versions:** README says MuseScore Studio 4, but the plugin imports Qt 6 modules, and early 4.x releases used Qt 5. It probably does not load there. Only 4.7.8 was tested. State a minimum version.

## Rejected or downgraded claims

| Nemotron claim | Decision |
| --- | --- |
| Freezes or stack overflow in `Scan.js:101`, `:142`, `:152` (first Critical, then High) | Reproduced only with objects that loop back on themselves. Neither auditor knows a real score that does this. Optional hardening, not ranked. |
| `isPart` crashes without `excerpts` | Withdrawn. MuseScore always provides it. |
| Planner accepts sizes outside 1-100 pt | The dialog blocks them and is the only caller. |
| Undo is lost after a mismatch | Withdrawn. The entry is kept. |
| `hasApplied` stays true after refused Undo | Not a bug. It only labels the button Close, which is right while edits remain. |

## Design concerns
- A note moved to another staff belongs to its original staff. Selecting only the staff where it appears finds no stems (`probe.py odd`). This matches SPEC but may surprise users.

## Tested without finding a bug
Triplets, beams over a barline, cut beams, two voices, grace notes, pickup labels, scores with only rests, invalid sizes, all valid size sums, 200 programmatic tab switches and 20 repeated Apply clicks, rollback, and drum map conflicts.

## Manual checks still needed
1. M3 with a real save, and with autosave.
2. Real Undo and Redo from the dialog. The command line has no open score window, so all tests imitate those commands.
3. Apply and Undo while typing in a text element, during note entry and during playback.
4. Close the score or window with the dialog open, and open the plugin twice.
5. L2 and L3 with two real scores and a real linked part.
6. Loading a `.drm` file as README describes.

## Reproduce
```sh
python3 -B qa/probe.py                 # all cases; or name some, e.g. linked tremolo
python3 -B qa/eid_save.py
node --test tests/*.test.js
```
