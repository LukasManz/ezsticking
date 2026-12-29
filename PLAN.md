# Docs plan

Branch `docs`. Claude leads, GPT-6.3 Astra writes the questions and checks facts.

## Outline

| File | Page | Answers |
| --- | --- | --- |
| `index.md` | EzSticking | What it does, links to common tasks |
| `install.md` | Install, update and remove | Where the files go, enabling, updating, removing |
| `quick-start.md` | Quick start | First sticking in two minutes |
| `turbo.md` | Turbo | Typing R and L |
| `natural.md` | Natural | Hands from the rhythm, all counting rules |
| `style.md` | Style | Case and size |
| `stems.md` | Stems | Up, Down, Automatic |
| `accents.md` | Accents | Above, Below, Automatic |
| `selections.md` | Selections, voices and staves | Selection, Entire score, voices, hidden and linked staves |
| `apply-undo.md` | Preview, Apply and Undo | Counts, unchanged and skipped, Undo, saving |
| `drum-map.md` | Drum map conflicts | What the warning means, recovery |
| `shortcuts.md` | Keyboard shortcuts | Every key |
| `troubleshooting.md` | Troubleshooting | Every message, by symptom |
| `faq.md` | FAQ | Short answers with links |
| `limits.md` | Known limits | What it cannot do, what is untested |
| `report-a-bug.md` | Report a bug | What to send and where |

## Style rules

- Short sentences and everyday words. Explain a music or MuseScore term on first use on a page.
- Answer first, details after. Headings use words people search for.
- Exact button and option names from the plugin, in **bold**. Messages quoted exactly, in "quotes" or a code span.
- Each topic is explained once, on its own page. Other pages link to it.
- Real screenshots only, with alt text that says what matters in the picture.
- Never guess. Every claim comes from the code, a test or a run in MuseScore. Leave out what is not known and log it here.
- No em dashes, no marketing words, no developer words (tick, segment, scan, track, anchor).

## Tested in MuseScore Studio 4.7.8 on macOS for these docs

- The menu entry is **Plugins → Composing/arranging tools → EzSticking**. It opens nothing while MuseScore's **Home** tab is showing. The score must be on screen. Choosing it again while the window is open does not open a second window.
- **Plugins → Manage plugins…** opens the same page as **Home → Plugins**. A click on the EzSticking card shows its version and the buttons **Edit shortcut**, **Remove** and **Enable** or **Disable**. New plugins are listed under **Disabled**.
- **Reload plugins** picks up replaced files: the card then shows the new version and stays enabled.
- **Remove** asks nothing. It deletes only `EzSticking.qml` and leaves the five `.js` files behind.
- The percussion panel opens when note input starts (**N**) with a percussion note selected. Its button is **Customize kit**, and the dialog has **Load…**, **Save as…**, **Apply**, **Cancel** and **OK**.
- Drum map recovery: with a swapped map, **Customize kit → Load… → OK** restored the map, the notes stayed on their lines and the warning went away. With **Cancel** instead of **OK** the warning also went away, but because the notes had moved to the wrong lines.
- While a drum map conflict is shown, Turbo does not start typing.
- The **?** button: same corner on all five pages, by click, Space and Enter. `tests/docs.py` repeats this. The real link opened in the browser once (404 until Pages is on).

## Decisions

- Address, theme and hosting as asked. Theme pinned to v0.12.0 so that a new release cannot change the site.
- Publishing: GitHub Pages, "Deploy from a branch", `main`, `/docs`. No workflow file needed.
- Previewed with `ghcr.io/actions/jekyll-build-pages:v1.0.13`, the image GitHub's own build uses.
- The "?" sits right of the tab names, the only spot that is free on all five pages without making the window larger. Tab names got 1 px less padding on each side so that "Accents" still fits.
- MuseScore takes the Tab, Space and Enter keys for itself in plugin windows. The window now claims Tab, and Space and Enter while the "?" has the focus. While typing in Turbo, Tab still does nothing: press Esc first.
- `apply-undo.md` was added so that counts and Undo are explained once instead of on four pages.
- Screenshots use MuseScore's dark theme. `qa/docs/shots.py` remakes all of them.
- Astra ran at its default effort.

## Progress

- [x] "?" button and its test
- [x] 107 questions by Astra, before the outline: `qa/docs/questions.md`, key in `qa/docs/answers.md`
- [x] Site builds, screenshots
- [ ] Pages written
- [ ] Fact-check by Astra
- [ ] Cold reader
- [ ] README shortened, all tests run

## Bugs and mismatches found

- In MuseScore's light theme the names of the four unselected tabs, and **Start**, are white on light grey and hard to read. Seen after switching the theme with the window open. Not caused by the "?".
- No control in the window except the "?" can be reached with the Tab key, because MuseScore takes the key.
- README said **Plugins → EzSticking**. The entry is inside **Composing/arranging tools**.
- More in the "Mismatches" and "Suspected bugs" sections of `qa/docs/answers.md`.
