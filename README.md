<img src="assets/icon.svg" width="64" height="64" alt="">

# EzSticking

EzSticking is a MuseScore Studio plugin for percussion stickings. It types R and L with one key per note or writes them from the rhythm. You can also [enter notes with stickings](docs/turbo.md#enter-notes). It changes their case and size, sets stem direction and moves accents above or below the staff. This is version 0.7.0. It needs MuseScore Studio 4.7 or later and was tested with 4.7.8 on macOS.

**[Read the docs](https://lukasmanz.github.io/ezsticking/)** for every page, option and message.

## Install

1. Create an `EzSticking` folder inside the plugins folder shown in **Preferences → Folders**.
2. Copy `EzSticking.qml`, `Scan.js`, `Styles.js`, `Batch.js`, `Turbo.js` and `Natural.js` into that folder together.
3. In **Home → Plugins**, choose **Reload plugins**, select **EzSticking** and click **Enable**.
4. Open a score and choose **Plugins → Composing/arranging tools → EzSticking**.

## Tests

The JavaScript tests use Node.js. The Python scripts launch MuseScore Studio 4.7.8 on macOS with temporary profiles. The first six verify exported scores. `regress.py`, `follow.py` and `docs.py` open real windows, so they need an unlocked screen and accessibility permission for the terminal. `follow.py` and `docs.py` also move the mouse. The tests use temporary profiles and score copies, and a macOS sandbox blocks writes to your Documents, Preferences and MuseScore application support folders. Set the `MSCORE` environment variable to override the executable path.

```sh
node --test tests/*.test.js
python3 -B tests/host.py
python3 -B tests/dialog.py
python3 -B tests/drums.py
python3 -B tests/accents.py
python3 -B tests/turbo.py
python3 -B tests/natural.py
python3 -B tests/regress.py
python3 -B tests/follow.py
python3 -B tests/docs.py
```

GitHub Actions runs the JavaScript tests on every push and pull request. The Python scripts need MuseScore Studio, so run them locally.

For a desktop check, open a copy of the [reference score](tests/fixtures/stickings.mscx). Select the first measure on the upper staff, then the lower staff. Check that the range label follows and that clearing the selection disables Apply. Choose **Entire score**, then **Larger accents** with an 11 pt base and +4 pt increase. Expect six changes and one skipped RL. The top staff should read R L R L at 15, 15, 11 and 15 pt. Close the dialog, undo once to restore the mixed case and sizes, then redo once to restore the styled result.

The docs are Markdown files in [docs](docs). GitHub Pages builds them. `python3 -B qa/docs/shots.py` remakes the screenshots. The [specification](SPEC.md) has the full rules.
