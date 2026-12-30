# EzSticking | MuseScore 4 plugin specification

**Status** — Version 0.7.0 · **Needs** — MuseScore Studio 4.7 or later · **Test target** — 4.7.8 on macOS

A percussion arranger can restyle every supported sticking in the open score in one operation. The Style page keeps the written hands and rhythms intact. Changing a style takes one choice and one click, with one Undo to restore the original score.

## Turbo sticking

The **Turbo** tab writes native stickings from the keyboard, one key per note. The selected note in the score is the position. Keep no separate cursor. Start needs exactly one selected note or rest in the full score and a matching drum map. R and L write the letter as typed on the main chord, replacing any sticking in that voice, then select the next chord in the same staff and voice. Letter entry skips rests and grace notes. R and L do nothing on a rest. Right and Space move on, Left moves back, and Backspace moves back and deletes. Each edit is one undo command and moving adds none. After a letter on the last note, ignore further letters until the user goes back. Typing follows the keyboard focus of the window, so clicking the score pauses it. Repeat the drum map check whenever focus returns. Claim every unmodified key on this tab, since MuseScore's shortcuts are application-wide and R repeats the selection. Undo and redo keys do not reach MuseScore from this window, so pass them on. Ignore key repeat for letters and Backspace.

Keys 5, 4, 3 and 2 and buttons **5 = 1/4**, **4 = 1/8**, **3 = 1/16** and **2 = 1/32** enter a quarter, eighth, 16th or 32nd with its natural sticking in capitals. Select the next note or rest. Use MuseScore for rests, dots and tuplets. Start a triplet on its first rest. Follow the [design](docs/designs/natural-sticking.md#note-entry-on-the-turbo-page) for sound and overwrites. If the count changes, update single stickings that matched the old count. Undo the whole entry in one step.

Turbo is the tab shown on opening. On every tab the window is 300 px wide, no wider than MuseScore's side panel, and only as tall as its controls need, up to 560 px. Changing an option on a tab does not change its height. Warnings and messages may. **Start when I select a note** is on by default and saved between sessions. While it is on and this tab is open, selecting a different single note or rest starts typing there and activates the window. Never do this when the option is off, on other tabs, during note input, for ranges or several elements, or for an unchanged selection. MuseScore sends plugins no selection signal, so poll the selection. Open at the top left of the MuseScore window, below the toolbars. Keep taller tabs on the screen by moving the window up, and move it back for Turbo.

## Natural sticking

The **Natural** tab writes R or L on every struck note in the chosen range or on all unpitched percussion, from its place in the beat. The rules for beats, tuplets, meters, pickups and short bars are in the [design](docs/designs/natural-sticking.md). Grace notes and tied notes get none. Natural and Turbo note entry share **Lead** (**Right** or **Left**). It is not saved between sessions. **Left** swaps R and L. With **Right**, consecutive triplets alternate RLR LRL, even across bars. This applies to other tuplets unless their count is a power of two. Eighths in 3/8, 6/8, 9/8 and 12/8 follow the same pattern as triplets in 4/4. A beat with only one hit on the first eighth gets R and ends the run. An empty beat also ends it.

With **Replace existing stickings** off by default, existing stickings stay. A single correct letter counts as unchanged in any case or format. With it on, leave one plain capital R or L at the existing size. Only that result counts as unchanged. Preview counts, stale score detection, percussion checks, verification and one undo command per Apply also apply here.

## Stem direction

The **Stems** tab sets all existing stems in the chosen range or entire score to **Up**, **Down** or **Automatic** (MuseScore's default), independent of sticking text and size settings. Count one per chord across the targeted staves and voices, including grace notes. Ignore rests and stemless chords. Skip and count selected stems whose beam extends outside the selection, including onto hidden staves. Do the same for a two-note tremolo with one chord outside the selection, since both chords share a stem side. Also skip and count beams between two staves, which accept no direction in MuseScore. Count chords shorter than a whole note on hidden staves, where MuseScore creates no stems. Set the direction explicitly on chords and shared beams. For up and down, an automatic direction counts as a change. Automatic returns chords and shared beams to automatic direction, including ones set by hand. Preview counts, stale score detection, percussion checks and one undo command per Apply also apply here.

## Accent position

The **Accents** tab puts every accent, marcato, staccato and tenuto in the chosen range or entire score above or below the staff, or returns it to **Automatic** (MuseScore's default), independent of stickings. Include their combined glyphs, on main and grace chords in all targeted staves and voices. Leave other articulations, such as staccatissimo, alone. Accept MuseScore's layout of staccatos and tenutos close to the note, which can fall inside the staff. Set the articulation anchor to the chosen side, or to automatic, and return the direction to automatic, since direction swaps the glyph without moving it. Preserve manual offsets. Skip and count marks that cannot be read. If MuseScore lacks a required articulation symbol, disable this tab, name the symbol and leave the other tabs usable. Preview counts, stale score detection, percussion checks and one undo command per Apply also apply here.

## Four styles

The same four strokes appear in each example. Strokes 1 and 4 carry accents. The input is `r L r l`, with one sticking per stroke.

| Style in the dialog | Result | Font size |
| --- | --- | --- |
| All uppercase | R L R L | Preserve or set base size |
| All lowercase | r l r l | Preserve or set base size |
| Uppercase accents | R l r L | Preserve or set base size |
| Larger accents | **R** L R **L** | 10 pt, 9 pt, 9 pt, 10 pt |

Bold illustrates larger type in this table. Style never toggles bold. **Larger accents** uppercases every eligible letter and sets both sizes explicitly. All four modes share a base size. In **Larger accents**, the accent increase is relative to that base. Larger accents defaults to 9 pt and +1 pt. Common sizing defaults to 10 pt until the user enters a base size. Changing the base to 12 pt brings accents to 13 pt. Reapplying the style never compounds the increase.

## User flow

1. Open a score and run **Plugins → EzSticking**. The window opens with or without a selection.
2. Default to **Selection** on the three formatting tabs. Follow range changes while the window is open and show staff names and measures. Disable Apply without a range unless **Entire score** is chosen. Choose one of the four styles. Show a short example with accent marks above the affected strokes.
3. In the first three modes, enable **Set a common text size** to set all eligible letters to the base size. Otherwise preserve existing sizes. In **Larger accents**, show the base, editable increase and computed total. Accept 1–100 pt in 0.1 pt steps, with at least 0.1 pt of increase and at most 100 pt total. Disable Apply on invalid input.
4. Before writing, show counts for elements that would change, already match, or would be skipped. Include routine skips for unsupported text and missing chords in the count only. Show reasons for other skips. Disable Apply when nothing would change. Cancel closes without edits.
5. **Apply** updates the score in a single undoable operation and reports the actual counts. After committing, read the score again and compare every element with the intended edit before reporting success. If the score differs, say the edit was applied, suggest Undo and show counts for the current score. If it cannot be read, say the same and show no counts. On all three tabs, keep the controls available for another Apply. Each batch has its own undo command. The dialog's **Undo** reverses its last Apply, one per click, and refreshes the preview. If that Apply is not MuseScore's newest edit any more, touch nothing and refer the user to Undo in MuseScore. Saving is not a change. If another score or a part is active, change nothing and keep the history. Close leaves applied changes in the score. Leave saving to the user.

If no score is open, prompt the user to open one. If no native stickings exist, show “No stickings found. To add one, select a note and choose Add → Text → Sticking.”

## Which markings change?

These rules apply to all four styles.

- **Scope.** Share one scope across tabs. Selection includes all voices on visible staves in a contiguous range, from the first selected tick up to the exclusive end tick or score end. Grace notes follow their parent. Entire score includes hidden staves. Visit written music once, regardless of playback repeats. Check drum maps and verify results across the full score in both modes. If launched from a linked part, ask the user to open the full score. Let MuseScore handle linked updates. It copies stickings and stem directions, but not accent positions, to linked staves in the same score. Say so next to the range when such a staff is outside the selection, and accept the copies when verifying.
- **Identity.** Only process native Sticking elements created through **Add → Text → Sticking** or their equivalent. Ignore lyrics, fingerings, staff text and other text even when they contain only R or L. Never search and replace across all score text.
- **Content.** Accept one plain `R`, `L`, `r` or `l` with optional surrounding whitespace, inside any bold, italic, underline, strikethrough or font face formatting and at most one size. Preserve whitespace and formatting. Skip and count unsupported native entries such as `RL`, `(R)`, `R/L`, empty text, inline symbols and other markup. A multi-letter label may describe several strokes with different accents.
- **Formatting.** Preserve font family, weight, italics, placement, offsets, visibility, color and style association. Change only letter case and, where requested, element size. Leave global styles, notes, articulations and playback untouched when applying a sticking style. MuseScore may reflow the layout.
- **Switching styles.** With common sizing off, case-only styles retain any size differences, including those from a previous **Larger accents** pass. Use Undo to recover prior sizes immediately after that pass. Enable common sizing to remove size differences.

## How accents are determined

Only the two accent-based styles need a chord match. The two uniform styles can change an eligible sticking even when its musical anchor is unclear.

1. Match the exact segment and track (staff and voice) of the sticking. Ignore grace-note accents when evaluating the main chord.
2. Both modes count regular accents (>) and standalone marcatos (^). Both accept marks above or below the chord. Every notehead in a chord shares this decision.
3. Tenuto, staccato, combined glyphs, dynamics, velocity and existing letter case never imply an accent. A separate regular accent still counts if another mark is also present.
4. Skip rests, missing chords and unreadable articulation data in accent modes. Never borrow an accent from another staff, neighboring beat or unrelated voice.

## Implementation plan and feasibility checks

Build a local QML plugin with JavaScript transformation logic. Verify the following in the installed host before committing to a minimum supported MuseScore 4 version.

| Check | Evidence required before implementation proceeds |
| --- | --- |
| Discover native stickings | A read-only probe finds every native entry exactly once across staves and voices, distinguishes other text types and identifies the active score versus a part. |
| Resolve accents | Record the anchor, track and articulation identifiers exposed for plain, combined, inverted and grace-note cases. Use stable identifiers independent of UI language. |
| Preserve formatting | Round-trip case and point-size edits on a disposable score. Confirm formatting and links survive save and reopen, and a second run still recognizes resized letters. |
| Protect edits | Confirm one Undo and Redo cover the whole batch. Test rollback after a forced mid-batch failure and verify no partial changes remain. |

Keep scanning, deciding and writing separate. Build a read-only change list for the preview. On Apply, verify the selection, score and proposed edits still match the preview. If anything changed, refresh the preview and require a new Apply. Write only differences. If a required capability is unavailable, disable the affected operation and explain why. Never silently substitute a different style.

## Acceptance tests

Create a small reference score with the four-stroke pattern above, a second staff, overlapping voices and a linked part. Record the MuseScore version and OS for each test run.

| Test | Expected result |
| --- | --- |
| Run each style from the original pattern | Case and size match the example table, including the last stroke. |
| Select only measure 1 in a multi-measure score | Only eligible elements in the selected staves and measure change. |
| Change the selection just before Apply | Refresh the counts and require another click. |
| Select part of a beam | Skip selected stems on that beam and show the reason. |
| Put an accent in one of two simultaneous voices | Only the matching voice receives emphasis. An ambiguous sticking is skipped in accent modes. |
| Compare regular accent, marcato, combined accent-staccato, tenuto and a dynamic | Regular accents and marcatos receive emphasis in both modes. Moving a mark below the chord does not change the result. |
| Mix native R, staff-text R, lyric L and native RL | Only native R is eligible. RL contributes one skip. Unrelated text contributes no counts. |
| Apply 11/15 pt twice, then lowercase in the same dialog | Second pass proposes zero changes. Lowercase preserves 11/15 pt unless common sizing is enabled. |
| Cancel, enter invalid sizes, open a part or run on an empty score | No score edits or undo entries. The dialog explains any blocked operation. |
| Check percussion before each Apply | If layout would remap a shot or move a note, stop before starting an edit. Check grace notes and instrument changes too. Also show the conflict as a warning when the dialog opens or the active score changes, without blocking previews. List every conflicting pitch with its count and first measure in expandable, scrollable details, explain how to restore the map and keep Apply and the other controls within reach. Ignore a part only when all its staves are hidden, since MuseScore never lays it out. Block unmapped custom noteheads on any line. If MuseScore does not expose the data for this check, stop and name what is missing. |
| Apply, undo, redo, save and reopen | Original mixed case and sizes return in one Undo. Redo restores the result, which persists after reopening. Check the linked part for duplicate edits. |

## Deferred features

Grouped hands, feet, conversion of legacy text and live formatting during note entry are deferred.

## References

- [MuseScore Studio handbook — Other percussion notation](https://handbook.musescore.org/idiomatic-notation/percussion/other-percussion-notation) describes native sticking entry.
- [Articulations](https://handbook.musescore.org/notation/expressive-markings/articulations) distinguishes accent, marcato and other marks and describes combined articulations.
- [Plugins](https://handbook.musescore.org/customization/plugins) covers installation, enabling and version compatibility. These handbook pages document editor behavior. The plugin API checks above remain open.
