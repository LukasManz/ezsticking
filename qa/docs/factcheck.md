# EzSticking 0.6.0 documentation fact-check

| Page | Checked | Errors found (item numbers below) |
| --- | --- | --- |
| index.md | Five pages, links, capabilities, images | None |
| install.md | Files, enabling, updates, removal, menu | 1 |
| quick-start.md | First run, focus, correction, images | 2–4 |
| turbo.md | Navigation, editing, start, end, Undo | 3–7, 18–19 |
| natural.md | Meter, finer counts, tuplets, ties, selection, replacement | 7–10 |
| style.md | Modes, letters, sizes, recognition, skips | None |
| stems.md | Directions, spans, linked beams | None |
| accents.md | Marks, placement, skipped marks | 11 |
| selections.md | Ranges, voices, hidden and linked copies | 12 |
| apply-undo.md | Counts, history, validation, save | 6, 13 |
| drum-map.md | Detection, messages and recovery | 15–16 |
| shortcuts.md | Keys, keyboard focus, end state | 3–5, 19 |
| troubleshooting.md | Messages, causes, skip reasons, fixes | 4, 13–14, 17–19 |
| faq.md | Task answers and exceptions | 2, 12 |
| limits.md | Tested scope and restrictions | 18 |
| report-a-bug.md | Diagnostic requests and reporting instructions | None |

All 16 pages reviewed against EzSticking.qml and the five JS modules, with PLAN.md for previously observed host behavior. The 107 questions were checked by topic (1–9 setup, 10–21 selections, 22–40 Turbo, 41–59 Natural, 60–75 Style, 76–82 Stems, 83–89 Accents, 90–99 Apply and Undo, 100–107 maps). Each has an answer somewhere. Qualifications below matter especially for Q15, 17, 23–26, 35–38, 45–47, 50–51, 87, 89–90, 99 and 105. All 27 distinct referenced images were visually checked. The index pattern occurs twice in the picture, as the Turbo page explains. No contradictory image found.

## Corrections

1. **install.md:40** “If the entry is there but nothing opens, MuseScore is showing its **Home** tab.” Another possibility is an existing window (PLAN.md:38). Use “Go to your score and look for the EzSticking window. Choosing the command again does not open a second window.”
2. **quick-start.md:22 and faq.md** “Press **Backspace** to go back one note and delete its letter, then type the right one.” Quick start has already told the reader to stop. At the protected last note there is no backward movement (EzSticking.qml:492–512). Use “While still typing, press Backspace immediately after a mistake and retype the letter. On the final note this clears the letter in place. After Esc, select the wrong note, click Start and type over it.”
3. **quick-start.md:25** “Without it, the keys go to MuseScore, where **R** repeats the selected music.” **turbo.md** “**Stop the window from taking the keyboard:** clear **Start when I select a note**.” Paused Turbo can still claim keys. Clearing automatic start does not take focus away from typing (EzSticking.qml:454–459, 779–785). Use “Press Esc to stop typing. Clear Start when I select a note to prevent automatic restarts. R repeats music when the score has the keyboard.”
4. **shortcuts.md:8** ‘They work while the frame there is thick and blue and says "Typing:".’ **troubleshooting.md:140** “Your keyboard must produce the Latin letters R and L. Change the keyboard layout.” The highlighted frame remains active at the end, where letters are ignored. Color follows the palette (EzSticking.qml:503–512, 742–743, 763–765). Use “A thick highlighted frame means Turbo has the keyboard. If it says ‘Last note reached. Press ← to go back.’, press ← once before retyping. Otherwise check the keyboard layout.”
5. **turbo.md and shortcuts.md** “**Start again after Esc:** click a different note, or click **Start**.” Missing keyboard route (test a). Add “While Start still has focus after Esc, Space starts typing again. Return and keypad Enter do not.” For the **?** row “Space or Enter” list “Space, Return or Enter” (EzSticking.qml:576–578). For “Goes back one note and deletes its sticking” add “At the first note there is no previous sticking to delete” (EzSticking.qml:509–512).
6. **turbo.md:53,115 and apply-undo.md:53** “Each letter and each deletion is its own step, so one typo does not cost you the whole line.” “While typing, each letter is one Undo step, see [Correct a mistake](#correct-a-mistake).” “In Turbo, each letter is its own step.” Turbo.js:55–60, 78–89 avoids edits on identical text and empty deletion. Use “Each actual change is one Undo step. Retyping an identical plain letter or going back over an empty note adds no step. Undo can then reach an earlier edit.”
7. **turbo.md:97 and natural.md:139** “A text size set in the old sticking stays.” Turbo.js:55–59, 75–81 uses the last size tag before the first character of the first sticking. Use “The new letter keeps the size set at the start of the first sticking.”
8. **natural.md:8,79,81** “In 4/4, `1 e & a` is always R L R L. Rests and missing notes never shift the hands.” “A note keeps the hand of its place, whatever is missing around it.” ‘If your selection starts on the "e", the first letter is L, because Natural always counts the whole bar.’ Natural.js:35–46, 120–141 gives RRLRL at offsets 0,120,180,240,360 and RLRL without 180. The page’s own 32nds example shows this. Use “In straight 4/4 sixteenths, 1 e & a gives R L R L. Rests leave gaps. Adding or removing the only finer stroke in a half beat can change the count there. A selection beginning on e starts L unless a finer count changes it.”
9. **natural.md:94** “The count stops at 256ths.” Natural.js:5–7, 18–22, 35–46 and test h5 below. Use “Outside tuplets the count stops at 256ths. Tuplet subdivisions can be finer.”
10. **natural.md:102** ‘A tuplet, such as a triplet, starts with the hand of the place where it begins, then alternates. On a beat or "&" that is R, on an "e" or "a" it is L.’ Duplets can be RR. Natural.js:18–22, 35–46. Use “A triplet starts with the hand of the place where it begins and alternates across its three slots. In straight 4/4 sixteenths that means R on the beat or & and L on e or a.” Keep the following duplet rule.
11. **accents.md:60,68** “Those marks are probably automatic: MuseScore chose above, and may choose differently later, for example when you flip the stems.” “"Cannot read articulation" means that MuseScore did not tell EzSticking what the mark is or where it sits.” Q87 also has a second cause (Styles.js:107–108, Batch.js:32–38, Scan.js:285–297). Add “An already positioned mark also counts if its symbol direction was fixed by hand. Apply resets that direction to automatic so the symbol follows its position.” End the second sentence with “what the mark is, where it sits or which way it points.”
12. **selections.md:70** “The line only says that there is a linked staff. It appears even if nothing needs to change.” **faq.md** “**Selection** leaves hidden staves out, **Entire score** includes them.” Scan.js:39–42, 57–63 and EzSticking.qml:642–643 distinguish direct targets from linked copies. Use “The suffix appears when a linked copy lies outside the selected visible staves, even if no edit is needed. MuseScore can still copy stickings and stem directions to a hidden linked staff.”
13. **apply-undo.md:36,68** ‘The reason is listed below the counts, for example "4 × Already has another sticking".’ “The button says **Cancel** before your first Apply and **Close** afterwards.” **troubleshooting.md:218** “You have not applied anything since you opened the window, or one of the messages on this page cleared the list.” EzSticking.qml:309–313, 334–338, 904–915, 927–934. Use “Check the reasons before Apply. The result shows totals only.” “The button normally says Cancel. It changes to Close after Apply or on a score error. Undoing all Applies here brings back Cancel and disables Undo.” Add “You may also have undone all your Applies in this window.”
14. **troubleshooting.md:308** “These texts are safety checks that you should never see, because the buttons and fields prevent them.” A resize without an inline size can report “Unavailable font size” when the existing size cannot be read. Styles.js:54–61, tests/styles.test.js:104, EzSticking.qml:908–913. Move it into the troubleshooting Style skips, matching style.md:126. Use “Unavailable font size means EzSticking could not read the current size. Choose a case style and clear Set a common text size, or correct the size in MuseScore.” Describe “Unresolved accent” as a fallback, not a field check.
15. **drum-map.md:45** “You need a `.drm` file of the original kit. If you do not have one, [get it first](#get-a-drm-file).” Test e disproves necessity for a line-only mismatch. Use “Loading the original kit restores its settings. If only the staff line is wrong and you know the correct line, you can instead select the matching No. in Customize kit, type the original Staff line, leave the field and click OK. Verify the notes and recheck the warning before saving.” Retain the safe reopen advice after Cancel (test f).
16. **drum-map.md:78,86** “EzSticking only compares the staff line and the type of notehead.” ‘The full message is "This MuseScore version does not expose drum maps, so EzSticking cannot check that percussion notes stay in place."’ Add “For an existing map entry, fixed notes skip both comparisons. A missing entry triggers a warning only for a custom notehead or a non-fixed note away from line 0.” Prefix the quoted message with “Warning: ” (Batch.js:174–175, 277–286, EzSticking.qml:656).
17. **troubleshooting.md:92,159** “Nothing was edited, because the drum map does not match the notes.” “Only the skipped items were left alone.” Missing host data can also block edits (EzSticking.qml:113–123, 282–286). Unchanged rows also receive no direct edit (Styles.js:67–70, 91–95, 107–110, 124–129). Use “Nothing was edited. If the warning says ‘This MuseScore version does not expose…’, see MuseScore version messages. Otherwise follow Fix the drum map.” “Unchanged items already match. Skipped items are left alone for the reasons below.”
18. **limits.md:16,24** “A second monitor, real parts and switching between two open scores. These were only simulated.” “**No letters while you enter notes.** Enter the notes first, then add the letters.” Remove “real parts” after test i. Only automatic start checks for note input (EzSticking.qml:390, 438–445, 749–752, 793). Use “Finish entering notes first. Turbo tries to avoid starting automatically during note input, but it may miss it. Press Esc and turn off Start when I select a note if necessary.” See the extra note-input check below.
19. **turbo.md:105, shortcuts.md:24 and troubleshooting.md:131** “More letters are ignored so that the last one is not replaced by mistake.” “More letters are ignored so that you do not overwrite the last one by accident.” “After you type on the last note, letters are ignored.” Add “After Undo and Redo, check that the last-note message is still showing. If the edit only removed a duplicate, the next letter can overwrite the last one.” See test h3.

## MuseScore Studio 4.7.8 on macOS

Each run used tests/window.py with its own temporary profile, the docs URL replaced by logging and the production logic intact. Results below are observations in the host unless marked otherwise.

- **a.** Esc gave `typing=false, startButton.activeFocus=true`. Space (49) gave `true,false`. After Esc, Return (36) and keypad Enter (76) each left `false,true`.
- **b.** Two bars of four quarters, Natural. Clicking empty space gave “Snare Drum, m. 1” and 4 changes. Shift-clicking space in bar 2 gave “Snare Drum, m. 1–2” and 8. Clicking the first note gave no scope or preview. Shift-clicking bar 2 beat 2 gave “Snare Drum, m. 1–2” and 6, ending before beat 3. No manual refresh.
- **c.** Linked L and r gave `{"Linked staves have different stickings":2}`. Removing both through MuseScore’s API cleared the reason. Apply gave “2 changed · 6 unchanged · 0 skipped” and R on both.
- **d.** After Up on both and Down on one, the linked first beam showed chord direction 2, beam 1, up true. Selecting both and applying Down gave 2, 2, false on both, “4 changed · 4 unchanged · 6 skipped”. The range ended inside a separate beam. The four tested notes on each staff were fully included.
- **e.** Simulated the map swap from qa/docs/shots.py. Warning “Staff 1, MIDI 38: staff line 3 would become 1 (16×, first in measure 1)”. In Customize kit with Snare selected, replaced 1 with 3 by keyboard, clicked outside the field and clicked OK. Reopening EzSticking gave no conflicts, map line 3, all 16 notes on line 3.
- **f.** Cancel gave no conflicts, map line 1 and all 16 notes on line 1. One MuseScore Undo restored map line 3 and all 16 notes to line 3. The synthetic swap was itself on the undo stack. This does not establish recovery for a replacement map loaded from disk with no undoable swap.
- **g.** R then Shift+R yielded `['r','R']`. Injected macOS HID keydowns with one initial event and four autorepeats per key. Qt logged false then four true isAutoRepeat flags for each. Space, Right and Left moved from tick 0 to 600, 1200 and 600 respectively over sixteenths. Direct process-targeted keydowns did not deliver the repeats reliably, so the verified counts use HID events.
- **h2.** Confirmed. Switching back to Turbo with one note selected or enabling automatic start gave typing true at the same position without a new selection. The docs describe this.
- **h3.** Confirmed. Final note with stacked r and l, type r → [r], protected. ⌘Z → [r,l], unprotected. ⇧⌘Z → [r], still unprotected. L then replaced it with l. EzSticking.qml:461–468 compares the first text only.
- **h4.** Not reproduced in the tested case. Added two eighths in one command over a final quarter rest. Selected the newly created last chord at 1680, confirmed Turbo active, pressed ⌘Z. Onsets [0,480,960,1440,1680] became [0,480,960]. Selection emptied and typing stayed true immediately after Undo. No exception or crash. This does not rule out all segment lifetimes.
- **h5.** Confirmed in MuseScore. A 5:4 sixteenth quintuplet in one quarter, first slot split into sixteen 256ths, gave R L eight times in that first slot, then R R R R. Apply reported “23 changed · 0 unchanged · 0 skipped” including the three following quarters. Natural.js:35–46 halves 96 → 48 → 24 → 12 → 6, crossing the 7.5 threshold.
- **i.** Opened a temporary two-instrument MSCZ, clicked Parts, Snare Drum, Open selected, then launched EzSticking. Window “Parttest - Snare Drum”, one staff, Scan.isPart true, issue “Open the full score to use EzSticking.”

- **Additional note-input check.** Selected a sixteenth, pressed N and switched from Natural to Turbo. In one run Turbo started. In a second run with automatic start off, clicking Start and pressing R wrote r while the host toolbar reported `note-input-by-note-name`, `pad-note-16` and `voice-1` checked. The plugin’s first toolbar read had returned no checked items. The automatic-start wording in turbo.md (“Typing does not start by itself during note input.”) and troubleshooting.md (“Turbo does not start by itself during note input.”) should carry the same qualification as item 18.

## Exact wording and verification limits

The visible options and buttons, error and status messages, variable warning fragments and all 14 skip reasons are covered across the site, including the two reasons suppressed in the UI. See 5 for the missing Return alias and Space action, 14 for the misclassified reason and 16 for the missing prefix. The three inline hints and Turbo key legend (EzSticking.qml:692, 704, 710, 773–774) are visible in the screenshots and paraphrased in prose. They are not verbatim searchable Markdown. Accessibility aliases “Stems up”, “Stems down”, “Automatic stems”, “All above staff”, “All below staff”, “Automatic position”, “Base size in points” and “Accent increase in points” are absent as exact labels. The card description, internal Undo name “Turbo sticking” and console diagnostic are not reproduced as dialog messages.

**Not run** on Windows, Linux, other MuseScore versions, a second display or physical non-Latin keyboard. Not run with an actual missing commercial sound, a disk-loaded conflict without an undoable swap, or every possible device and host error. Not run against the public site or GitHub download and issue forms. Earlier host results in PLAN.md were used for installation, reload, removal, help navigation and loading a kit. The five JavaScript suites passed 175 tests during static review.

**Summary** — 16 pages, 107 questions, 27 referenced images, 19 grouped findings across 12 pages. All nine requested test groups exercised. Three of four suspected behaviors reproduced, with h4 not reproduced.

## Recheck after the final check

Astra rechecked the corrections: A–L and Q100 all resolved. One error was left, the "already saved" steps in drum-map.md did not say to reopen EzSticking before looking for the warning. Fixed. A last look at the newest sentences found two more inexact ones (Entire score on Stems, the warning after saving). Both were replaced with the wording Astra gave, slightly shortened.

## Final check

Reviewed all 16 complete pages and README.md at 4a74f7d, including the changes since bf2e41c. Checked the QML, all five JS modules, test harnesses, PLAN.md and the supplied 4.7.8 host results. All 175 Node tests passed. No new GUI runs. The reported saved-score test supports drum-map.md:81. Loading the original kit and confirming with OK also restored the missing sound.

### Original findings

“No” means at least one part remains. Letters refer to the corrections below.

| # | Resolved | Result |
| --- | --- | --- |
| 1 | Yes | Already-open window covered. |
| 2 | Yes | Immediate correction and post-Esc restart separated. |
| 3 | Yes | Score focus distinguished from paused typing. Esc precedes disabling automatic start. |
| 4 | No | End message covered, color still treated as fixed (A). |
| 5 | No | Space and help keys corrected. First-note exception introduced (B). |
| 6 | No | Same-letter changes still ruled out (C). |
| 7 | No | Leading size clarified, which stacked entry supplies it remains ambiguous (D). |
| 8 | No | Finer-count example correct, general rule still contradicts it (E). |
| 9 | Yes | Outside and inside tuplets distinguished. |
| 10 | No | Duplets separated, starting hand still unconditional (F). |
| 11 | Yes | Both causes and all three properties covered on Accents. Troubleshooting still differs (G). |
| 12 | Yes | Hidden links and suffix explained. |
| 13 | Yes | Preview reasons, history and button states covered for dialog Undo. |
| 14 | Yes | Unavailable size moved to skips. Remaining fallback no longer attributed to input fields. |
| 15 | Yes | Manual line repair and safe recovery covered. |
| 16 | No | Full warning corrected, fixed custom heads still excluded in prose (H). |
| 17 | No | Unchanged items corrected, version branch quotes the wrong start (I). |
| 18 | Yes | Part test and unreliable input detection reflected. |
| 19 | No | Turbo, Limits and Troubleshooting cover lost protection. Shortcuts still states it unconditionally (J). |

### Remaining errors and replacements

A. **shortcuts.md:8** “They work while the frame there is thick and blue.” **troubleshooting.md:128** “Turbo only types while its frame is thick and blue and shows a bold line such as "Typing: Snare Drum, m. 1".” EzSticking.qml:742–743,762–765 uses the palette highlight. Use “A thick highlighted frame means Turbo has the keyboard. Look for ‘Typing:’ before entering letters.” Replace the same color requirement in quick-start.md:14,25, turbo.md:21,59,65, shortcuts.md:51, faq.md:50 and troubleshooting.md:161. Screenshot descriptions are accurate.

B. **turbo.md:37, shortcuts.md:19** “On the first note it does nothing”. In a one-chord voice, the first is also the last. While protected, Backspace deletes in place (EzSticking.qml:503–512). Use “At ‘Last note reached’ it deletes the current sticking. Otherwise it does nothing if there is no previous note.”

C. **turbo.md:53** “Moving is not a step, and neither is typing the same letter again.” Retyping can strip markup or remove duplicates (Turbo.js:55–60,75–81,87–99 and test h3 above). Use “Moving adds no step. Retyping adds one only if it changes the text, removes formatting or clears extra stickings.”

D. **turbo.md:101, natural.md:139** “The new letter keeps the text size set at the start of the old sticking.” Both paragraphs cover multiple entries. Only the first supplies a size (Turbo.js:56–59,75–80, EzSticking.qml:279–281). Use “The new letter keeps the size in effect at the start of the first sticking.”

E. **natural.md:8,79,81** “A rest leaves a gap, and the other notes keep their hands.” “A note keeps the hand of its place when other notes are missing.” “If your selection of 16ths starts on the "e", the first letter is L, because Natural always counts the whole bar.” Natural.js:35–46,120–141,146–165 counts all attacks in the voice before filtering. Direct Node check in 4/4 gave R L R L at ticks 0,120,240,360 and R R L R L with tick 180 added. Even a selection containing only tick 120 can start R. Use “In straight 4/4 sixteenths, rests leave gaps and e is L. Adding or removing the only finer attack in that half beat can change e, even if the attack is outside the selection.”

F. **natural.md:102** “On a beat or "&" that is R, on an "e" or "a" it is L.” The same unconditional assignment appears in the triplet table. Natural.js:18–22,35–46,150–159 inherits the enclosing count. With attacks at 0 and 60 and a triplet starting at 120, the triplet is R L R. Use “With a straight 4/4 sixteenth count, a triplet starts R on the beat or & and L on e or a. A finer count can change that starting hand.” Qualify the table likewise.

G. **troubleshooting.md:219** “Accents: EzSticking could not read this mark or its position.” Scan.js:285–297 also requires direction. Use “EzSticking could not read the mark, its position or its direction.”

H. **drum-map.md:97** “Notes with a fixed line in MuseScore are not compared with the map.” Batch.js:277–286 and tests/batch.test.js:240–247 flag an unmapped custom head even on a fixed note. Use “For a sound in the map, fixed notes skip both checks. A missing sound triggers a warning for a custom head, or for a non-fixed note away from line 0.”

I. **troubleshooting.md:92** ‘If the warning starts with "This MuseScore version does not expose", see [MuseScore version messages](#musescore-version-messages).’ EzSticking.qml:656 prefixes Batch.js:174–175. Use ‘If the warning starts with "Warning: This MuseScore version does not expose", see MuseScore version messages.’

J. **shortcuts.md:24** “After you type on the last note, letters are ignored.” EzSticking.qml:438–445,461–468,503–512 and test h3 show that returning or undoing and redoing a duplicate removal can remove protection. Use “While ‘Last note reached’ is showing, letters are ignored. Check again after returning to Turbo or using Undo and Redo.”

K. **troubleshooting.md:116,124** “Check the last letter, then click a single note to go on.” “Check which note is highlighted, then click a single note to go on.” Error handling remembers the selection just like Esc (EzSticking.qml:383–390,429–434,517–519). Clicking that same note cannot restart typing. Use “Check the highlighted note and its sticking. Select the note you want and click Start.”

L. **README.md:18** “MuseScore runs in a macOS sandbox that keeps the tests away from your own settings and scores.” tests/host.py:30–41 sets a temporary home and denies writes under specific folders. It allows reads and does not block writes to scores everywhere. Use “The tests use temporary profiles and score copies. The macOS sandbox blocks writes to your Documents, Preferences and MuseScore application support folders.”

### Cold-reader grading

Graded all 107 against the questions as asked. A plausible cause labelled “probably” is valid, so Q87 passes. A HARD label alone is not a mistake. The last column says whether current wording could still produce the error.

| Answer | Correction | Still likely? |
| --- | --- | --- |
| Q15 | Entire score includes hidden staves subject to Natural’s unpitched-only filter (EzSticking.qml:139–143). | No in FAQ and the scope table. Hidden staves alone still generalizes. |
| Q38 | Only actual edits add Undo steps. An identical plain letter adds none (C). | No for this blanket claim. Turbo now has the narrower error C. |
| Q40 | A click on the still-selected note may do nothing. Click Start to resume (K). | Yes in Troubleshooting. Turbo gives the reliable route. |
| Q45 | An e can be R when the half beat has a finer count (E). | Yes. |
| Q50 | A triplet on e or a can start R (F). | Yes. |
| Q51 | A duplet repeats its inherited starting hand. R R on the beat, L L at an L position (Natural.js:18–22,35–46). | Yes in the prose. The dotted-beat table example is correct. |
| Q86 | Automatic preserves nudges but “only resets the side” omits the reset of symbol direction (Batch.js:32–38). | No. Accents now gives both effects. |
| Q89 | Unreadable direction alone suffices (G). | Yes in Troubleshooting, no on Accents. |
| Q100 | The check extends beyond the selection but skips fully hidden parts (Batch.js:178–184,198–201). | Yes in the opening explanation. What is not detected gives the exception. |
| Q105 | Manual staff-line repair only addresses line conflicts. For missing sounds or changed heads get the original kit. After saving, reload that kit and confirm with OK, or recover an older copy (host tests e–f and supplied saved-score result). | No. Both recovery paths are now explicit. |

**Summary** — 16 pages plus README reviewed. 10 of 19 findings fully resolved, 9 partly resolved. 12 correction groups. 97 of 107 cold answers accepted, 10 misleading or incomplete.
