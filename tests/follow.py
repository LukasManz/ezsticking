"""Run python3 tests/follow.py to check that selecting a note starts Turbo, with a real mouse and keyboard.

Needs an unlocked screen, and nobody else using the mouse. See tests/window.py.
"""
from pathlib import Path

import sys
import tempfile
import time

from natural import SCORE
from turbo import ENTRY
from window import Gui, ROOT

STATE = """
return { typing: typing, page: tabs.currentIndex, letters: Scan.scan(curScore).map(function(r) { return r.tick + r.element.text }).join(" "),
         notes: Array.from(curScore.selection.elements).filter(function(e) { return e.type === Element.NOTE }).length }"""
BAR = 1920  # Sixteen 16ths, 120 ticks each.


def patch(settings):
    """The tests cannot reach MuseScore's settings, so keep the option in a file."""
    def change(qml):
        assert qml.count('category: "EzSticking"') == 1
        return qml.replace('category: "EzSticking"', f'category: "EzSticking"; fileName: "{settings}"')
    return change


def main():
    failed = []

    def check(ok, name, detail=""):
        print(name, "OK" if ok else f"FAILED {detail}", flush=True)
        if not ok:
            failed.append(name)

    with tempfile.TemporaryDirectory(prefix="ez-follow-") as folder:
        folder = Path(folder).resolve()
        score = folder / "follow.mscx"
        # A shortcut makes note input possible on the keyboard.
        name = "<name>Snare</name><stem>1</stem>"
        score.write_text((ROOT / "tests/fixtures/turbo.mscx").read_text().replace(name, name + "<shortcut>A</shortcut>"))
        settings = folder / "settings.ini"

        with Gui(score, page=None, patch=patch(settings)) as g:
            def pick(tick, *modifier):
                g.click("click", *g.note_at(tick), *modifier)
                time.sleep(0.5)
                return g.js(STATE)

            main_window, own = g.bounds("follow"), g.bounds("EzSticking")
            state = g.js(STATE)
            check(state["page"] == 3 and not state["typing"], "opens on Turbo, waiting", state)
            check(own[0] == main_window[0] and own[1] > main_window[1] + 60 and own[2] <= 300 and own[3] < 275,
                  "opens small, at the top left, below the toolbars", (main_window, own))

            state = pick(BAR)
            check(state["typing"] and g.focused() == "EzSticking", "one click starts typing", state)
            g.key("r"), g.key("l")
            state = g.js(STATE)
            check(state["letters"] == "1920r 2040l", "typed letters land on the notes", state)
            state = pick(BAR + 8 * 120)
            g.key("R")
            check(g.js(STATE)["letters"] == "1920r 2040l 2880R", "clicking another note while typing moves there", g.js(STATE))

            g.key(53)
            time.sleep(0.5)
            check(not g.js(STATE)["typing"], "Esc stops and nothing restarts by itself")
            pick(BAR + 8 * 120)
            state = g.js("""
                function press(key, text) { typeKey({ key: key, text: text, modifiers: 0, matches: function() { return false } }) }
                press(Qt.Key_R, "R"); press(Qt.Key_Escape, "")
                followSelection()
                return typing""")
            check(state is False, "Esc right after a letter stops too")
            g.raise_("follow")
            time.sleep(0.5)
            check(g.focused() != "EzSticking", "returning to the score keeps the keyboard there")

            pick(BAR + 120)
            state = pick(BAR + 480, "shift")
            check(not state["typing"] and state["notes"] > 1 and g.focused() != "EzSticking", "a range does not start typing", state)

            g.key(53), g.key(53)
            g.js("autoStart.checked = false")
            pick(BAR)
            g.key("n")
            g.js("autoStart.checked = true")
            g.key("a"), g.key("a"), g.key("a")
            time.sleep(0.5)
            check(not g.js(STATE)["typing"] and g.focused() != "EzSticking", "note input keeps the keyboard")
            g.key(123)
            time.sleep(0.5)
            check(g.focused() != "EzSticking", "arrows in note input keep the keyboard")
            g.key(53)
            time.sleep(0.5)
            check(g.focused() != "EzSticking", "leaving note input does not start typing")

            state = pick(BAR + 12 * 120)
            check(state["typing"], "a click after note input starts again", state)
            for page in (0, 1, 2, 4):
                g.js(f"tabs.currentIndex = {page}")
                g.raise_("follow")
                pick(BAR + 13 * 120)
                state = pick(BAR + 14 * 120)
                check(not state["typing"] and g.focused() != "EzSticking", f"page {page} leaves the score alone", state)
            g.js("tabs.currentIndex = 3")
            time.sleep(0.5)
            check(g.js(STATE)["typing"], "opening Turbo with a note selected starts there")

            g.js("autoStart.checked = false")
            g.raise_("follow")
            state = pick(BAR + 3 * 120)
            before = state["letters"]
            check(not state["typing"] and g.focused() != "EzSticking", "switched off, a click only selects", state)
            g.key(125)  # Down moves the note, so the score did get the key.
            check(g.js(STATE)["letters"] == before, "switched off, keys stay in the score")
            # Keep every page on the screen, also with MuseScore low on it.
            g.place("follow", 300, 520, 1000, 370)
            g.js("dock()")
            screen = g.js("return [Screen.width, Screen.height]")
            for page in (3, 4, 3):
                g.js(f"tabs.currentIndex = {page}")
                time.sleep(0.5)
                x, y, width, height = g.bounds("EzSticking")
                check(x >= 0 and y >= 25 and x + width <= screen[0] and y + height <= screen[1],
                      f"page {page} fits on the screen", (x, y, width, height))
            time.sleep(1)  # Settings are written after half a second.

        with Gui(score, page=None, patch=patch(settings)) as g:
            check(g.js("return autoStart.checked") is False, "the option is remembered after a restart")
            g.click("click", *g.note_at(BAR))
            time.sleep(0.5)
            check(not g.js(STATE)["typing"], "and still off")
            x, y = g.js("var p = startButton.mapToGlobal(startButton.width / 2, startButton.height / 2); return [p.x, p.y]")
            g.click("click", x, y)
            time.sleep(0.3)
            check(g.js(STATE)["typing"], "Start works with the option off")

        pitched = folder / "pitched" / "drag.mscx"
        pitched.parent.mkdir()
        pitched.write_text(SCORE)
        with Gui(pitched, page=None) as g:
            x, y = g.note_at(480, 4)
            g.click("drag", x, y, x, y - 30, "hold=60")
            time.sleep(0.5)
            pitch = g.js("return Array.from(curScore.selection.elements)[0].pitch")
            check(pitch > 38 and g.js(STATE)["typing"], "a slow drag still moves a note, then typing starts", pitch)
            # Closing must not leave anything behind in the score view.
            left, top = g.bounds("EzSticking")[:2]
            g.click("click", left + 15, top + 16)
            g.wait(lambda: "EzSticking" not in g.windows(), 5, "plugin closed")
            g.click("drag", x, y - 30, x, y, "hold=30")
            g.click("click", *(x + 80, y))
            g.open_plugin()
            time.sleep(0.5)
            check(g.js("return tab") == 3, "opens again after closing")

        rests = folder / "rests" / "entry.mscx"
        rests.parent.mkdir()
        rests.write_text(ENTRY)
        with Gui(rests, page=None) as g:
            g.click("click", *g.note_at(0))
            time.sleep(0.5)
            check(g.js(STATE)["typing"], "clicking a rest starts typing")
            g.key("3"), g.key("3")
            check(g.js(STATE)["letters"] == "0R 120L", "number keys enter notes", g.js(STATE))
            for item in ("lengths.itemAt(1)", "leftLead"):
                x, y = g.js(f"var p = {item}.mapToGlobal(9, {item}.height / 2); return [p.x, p.y]")
                g.click("click", x, y)
            g.key("4"), g.key("4")
            state = g.js(STATE)
            check(state["typing"] and state["letters"] == "0R 120L 240R 480L 720L", "buttons and Lead keep the keyboard", state)
            g.key("z", "command down")
            check(g.js(STATE)["letters"] == "0R 120L 240R 480L", "undo takes the note back", g.js(STATE))
            g.key("4")
            check(g.js(STATE)["letters"] == "0R 120L 240R 480L 720L", "and entry goes on there", g.js(STATE))
    return len(failed)


if __name__ == "__main__":
    sys.exit(main())
