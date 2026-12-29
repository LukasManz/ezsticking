"""Run python3 tests/docs.py to check the "?" button on every page, with a real mouse and keyboard.

Needs an unlocked screen, and nobody else using the mouse. See tests/window.py.
The link is logged, not opened.
"""
import sys

from window import Gui, ROOT

URL = "https://lukasmanz.github.io/ezsticking/"
TAB, SPACE, ENTER, ESC = 48, 49, 36, 53


def patch(qml):
    assert qml.count("Qt.openUrlExternally(") == 1
    return qml.replace("Qt.openUrlExternally(", 'console.error("OPENED " + ')


def main():
    failed = []

    def check(ok, name, detail=""):
        print(name, "OK" if ok else f"FAILED {detail}", flush=True)
        if not ok:
            failed.append(name)

    with Gui(ROOT / "tests/fixtures/turbo.mscx", page=None, patch=patch) as g:
        def opened():
            return (g.home / "stdout.log").read_text().count("OPENED " + URL)

        def middle():
            return g.js("var p = docsButton.mapToGlobal(docsButton.width / 2, docsButton.height / 2); return [p.x, p.y]")

        corner = middle()
        for page in (3, 0, 1, 2, 4):
            g.js(f"tabs.currentIndex = {page}")
            g.raise_("EzSticking")
            check(middle() == corner, f"page {page}: same corner", middle())
            before = opened()
            g.key(TAB)
            check(g.js("return docsButton.visualFocus"), f"page {page}: Tab reaches it")
            g.key(SPACE), g.key(ENTER)
            check(opened() == before + 2, f"page {page}: Space and Enter open the docs", opened() - before)
            g.key(TAB)
            check(not g.js("return docsButton.activeFocus"), f"page {page}: Tab leaves it")
            g.click("click", *corner)
            check(opened() == before + 3, f"page {page}: a click opens the docs", opened() - before)
        check(g.js("""return Array.from(tabs.contentChildren).every(function(tab) {
            return tab.implicitContentWidth <= tab.availableWidth })"""), "every tab name fits")

        g.js("tabs.currentIndex = 3")
        g.click("click", *g.note_at(1920))
        g.wait(lambda: g.js("return typing"), 3, "typing")
        g.key("r")
        before = opened()
        g.click("click", *corner)
        check(opened() == before + 1 and g.js("return typing"), "a click while typing opens the docs and typing goes on")
        g.key("l"), g.key(TAB), g.key("r")
        letters = g.js("return Scan.scan(curScore).map(function(r) { return r.tick + r.element.text }).join(' ')")
        check(letters == "1920r 2040l 2160r" and opened() == before + 1, "Tab does not disturb typing", letters)
        g.key(ESC), g.key(TAB)
        check(g.js("return docsButton.visualFocus"), "after Esc, Tab reaches it")
    return len(failed)


if __name__ == "__main__":
    sys.exit(main())
