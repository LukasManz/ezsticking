<img src="assets/icon.svg" width="64" height="64" alt="">

# EzSticking

EzSticking 0.3.1 restyles native percussion stickings, sets stem direction or positions accents across a full MuseScore Studio 4 score. It processes every staff and voice, even if you select just one passage.

## Install

1. Create an `EzSticking` folder inside the plugins location shown in **Preferences → Folders**.
2. Copy `EzSticking.qml`, `Scan.js`, `Styles.js` and `Batch.js` into that folder together.
3. In **Home → Plugins**, choose **Reload plugins**, select **EzSticking** and click **Enable**.

## Set all stems up or down

Open the full score and choose **Plugins → EzSticking → Stem direction**. Choose **Stems up** or **Stems down**, review the count and click **Apply**. One Undo restores the previous directions.

This tab works even without stickings and leaves all text alone. It counts one stem per chord, including grace notes and beamed notes. Rests and stemless chords are excluded. Automatic directions become explicit, even when a stem already points the chosen way.

## Put accents and other articulations above or below the staff

Open the full score and choose **Plugins → EzSticking → Accent position**. Choose **All above staff** or **All below staff**, review the count and click **Apply**. One Undo restores the previous positions.

This tab works even without stickings. It moves accents (**>**), marcatos, staccatos, tenutos and their combinations, in every voice and on grace notes. Other articulations, such as staccatissimo, stay in place. MuseScore keeps staccatos and tenutos close to the note, so they can sit above or below it inside the staff. Automatic positions become explicit, so marks stay put if you flip stems later.

## Style stickings

Open the full score and choose **EzSticking** from the **Plugins** menu. The examples below use regular accents on the first and fourth notes.

| Mode | Result |
| --- | --- |
| All uppercase | R L R L |
| All lowercase | r l r l |
| Uppercase accents | R l r L |
| Larger accents | R L R L at 11, 10, 10 and 11 pt by default |

Only a regular **>** above or below the matching chord counts. Marcato, tenuto and combined articulation glyphs do not trigger emphasis.

The first three modes preserve existing sizes unless you check **Set a common text size**. **Larger accents** uses the same base size plus an editable increase. The default increase is 1 pt. For a subtler difference, enter 0.5 pt or as little as 0.1 pt. Sizes accept tenths of a point. Reapplying a style never adds the increase twice.

Review the counts and choose **Apply**. The dialog stays open so you can change the style or sizes and apply again. Each Apply creates one undo command. Close leaves applied edits in place. Save the score when ready.

MuseScore can reset percussion noteheads and staff positions to the active drum map during layout. If EzSticking detects a conflict, it stops before editing and identifies the staff, tick and MIDI pitch. It never rewrites the drum map or notes.

Use **Add → Text → Sticking** for individual R and L letters. The plugin skips grouped hands and complex formatting. It ignores lyrics and staff text. See the [specification](SPEC.md) for the full rules.

## Tests

The JavaScript tests use Node.js. The four Python scripts launch MuseScore Studio 4.7.4 on macOS with temporary profiles and verify the exported scores. Set the `MSCORE` environment variable to override the executable path.

```sh
node --test tests/*.test.js
python3 -B tests/host.py
python3 -B tests/dialog.py
python3 -B tests/drums.py
python3 -B tests/accents.py
```

For a desktop check, open a copy of the [reference score](tests/fixtures/stickings.mscx). Choose **Larger accents** with an 11 pt base and +4 pt increase. Expect six changes and one skipped RL. The top staff should read R L R L at 15, 11, 11 and 15 pt. Close the dialog, undo once to restore the mixed case and sizes, then redo once to restore the styled result.
