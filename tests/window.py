"""Drive the production dialog in a real MuseScore window, with the real undo stack.

    with Gui(score_path) as g:
        g.js("entireScore.checked = true; applyButton.clicked(); return notice")

Uses a temporary profile. Scripts run inside the dialog through a file, so only
opening the plugin and key() need an unlocked screen and MuseScore in front.
"""
import atexit
import json
import os
from pathlib import Path
import plistlib
import re
import shutil
import subprocess
import tempfile
import time

from host import isolated

ROOT = Path(__file__).resolve().parent.parent
MSCORE = os.getenv("MSCORE", "/Applications/MuseScore 4.app/Contents/MacOS/mscore")
BRIDGE = r'''
    FileIO { id: qaIn; source: "@DIR/in.js" }
    property int qaLast: 0
    property var qa: ({})
    Timer {
        interval: 20; repeat: true; running: true
        onTriggered: {
            if (!qaIn.exists()) return
            var m = /^(\d+)\n([\s\S]*)\/\/END\s*$/.exec(qaIn.read())
            if (!m || Number(m[1]) === root.qaLast) return
            root.qaLast = Number(m[1])
            var r = { id: root.qaLast }
            try { r.value = eval("(function() {" + m[2] + "\n})()") } catch (e) { r.error = String(e) + " " + e.stack }
            console.error("QA<" + JSON.stringify(r) + ">QA")
        }
    }
'''


def clicker(built=[]):
    """Compile the click tool once per run."""
    if not built:
        built.append(tempfile.TemporaryDirectory(prefix="ez-click-"))
        subprocess.run(["swiftc", "-O", "-o", built[0].name + "/click", str(ROOT / "tests/click.swift")], check=True)
    return built[0].name + "/click"


class Gui:
    def __init__(self, *scores, plugin=True, bridge=True, patch=None, page=0):
        self.scores, self.plugin, self.bridge, self.patch, self.n = [str(s) for s in scores], plugin, bridge, patch, 0
        self.page = page  # None keeps the page that the plugin opens on.

    def __enter__(self):
        self.tmp = tempfile.TemporaryDirectory(prefix="ez-gui-", ignore_cleanup_errors=True)
        self.home = home = Path(self.tmp.name).resolve()
        data = home / "Library/Application Support/MuseScore/MuseScore4"
        plug = home / "Documents/MuseScore4/Plugins/EzSticking"
        for d in (home / "Library/Preferences", data / "extensions", plug):
            d.mkdir(parents=True)
        for f in ROOT.glob("*.js"):
            shutil.copy(f, plug)
        qml = (ROOT / "EzSticking.qml").read_text()
        if self.bridge:
            assert qml.count("    onRun: {") == 1
            qml = qml.replace("import MuseScore 3.0", "import MuseScore 3.0\nimport FileIO 3.0", 1)
            qml = qml.replace("    onRun: {", BRIDGE.replace("@DIR", str(home)) + "    onRun: {")
        if self.patch:
            qml = self.patch(qml)
        (plug / "EzSticking.qml").write_text(qml)
        (data / "extensions/config.json").write_text(json.dumps([{
            "actions": [{"code": "main", "exec_point": "manually"}],
            "uri": "musescore://extensions/v1/ezsticking/ezsticking.qml"}]))
        with open(home / "Library/Preferences/org.musescore.MuseScore4.plist", "wb") as f:
            plistlib.dump({"application.hasCompletedFirstLaunchSetup": True,
                           "application.welcomeDialogShowOnStartup": False,
                           "application.welcomeDialogLastShownVersion": "99.0.0",
                           "application.welcomeDialogLastShownIndex": 4}, f)
        self.log = open(home / "stdout.log", "w")
        prefix, env = isolated(home)
        # sandbox-exec becomes MuseScore, so the process ID stays the same.
        self.proc = subprocess.Popen([*prefix, MSCORE, *self.scores], stdout=self.log, stderr=self.log, env=env)
        atexit.register(self.proc.kill)
        try:
            self.wait(lambda: any(Path(s).stem in w for s in self.scores for w in self.windows()), 40, "score window")
            time.sleep(1)
            self.front()  # MuseScore fills its menus only once it has been in front.
            if self.plugin:
                self.open_plugin()
                if self.bridge and self.page is not None:
                    self.js(f"tabs.currentIndex = {self.page}")
        except BaseException:
            self.__exit__()
            raise
        return self

    def __exit__(self, *_):
        self.proc.kill()
        self.proc.wait()
        self.log.close()
        self.tmp.cleanup()

    def wait(self, test, seconds, what):
        end = time.time() + seconds
        while time.time() < end:
            if self.proc.poll() is not None:
                raise RuntimeError(f"MuseScore exited with {self.proc.returncode} while waiting for {what}")
            try:
                if test():
                    return
            except subprocess.CalledProcessError:
                pass
            time.sleep(0.1)
        raise TimeoutError(what)

    def ui(self, script):
        """Run AppleScript against this MuseScore process only."""
        return subprocess.run(["osascript", "-e", f'''with timeout of 10 seconds
tell application "System Events" to tell (first process whose unix id is {self.proc.pid})
{script}
end tell
end timeout'''], capture_output=True, text=True, check=True, timeout=15).stdout.strip()

    def windows(self):
        return [w for w in self.ui("return name of every window").split(", ") if w]

    def front(self):
        self.wait(lambda: self.ui("set frontmost to true\ndelay 0.2\nreturn frontmost") == "true", 15, "MuseScore in front")

    def raise_(self, name):
        self.front()
        self.ui(f'perform action "AXRaise" of (first window whose name contains "{name}")')
        time.sleep(0.3)

    def menu(self, bar, *path):
        """Click a menu entry, e.g. menu("File", "Save")."""
        ref = f'menu 1 of menu bar item "{bar}" of menu bar 1'
        for item in path[:-1]:
            ref = f'menu 1 of menu item "{item}" of {ref}'
        return self.ui(f'click menu item "{path[-1]}" of {ref}')

    def key(self, text, down="", retry=True):
        """Real keystroke. Refuses to type into another application."""
        code = f"key code {text}" if isinstance(text, int) else f'keystroke "{text}"'
        out = self.ui(f'if not frontmost then return "no"\ntell application "System Events" to {code}'
                      + (f" using {{{down}}}" if down else ""))
        if out == "no":
            if not retry:
                raise RuntimeError("MuseScore is not in front")
            self.front()
            return self.key(text, down, False)
        time.sleep(0.15)

    def open_plugin(self):
        item = ("Plugins", "Composing/arranging tools", "EzSticking")
        self.wait(lambda: self.menu(*item) or True, 20, "plugin menu")  # Fills in after the score opens.
        for attempt in range(4):
            try:
                if self.bridge:
                    return self.js("return 1", 4)
                return self.wait(lambda: "EzSticking" in self.windows(), 4, "plugin window")
            except TimeoutError:  # macOS can drop a click while several MuseScores start.
                self.menu(*item)
        raise RuntimeError(f"The dialog did not open: {self.windows()}\n{self.errors()}")

    def js(self, body, timeout=30):
        """Run JavaScript in the dialog's scope. Every open score is reachable."""
        self.n += 1
        tmp = self.home / "in.tmp"
        tmp.write_text(f"{self.n}\n{body}//END" if body.endswith("\n") else f"{self.n}\n{body}\n//END")
        tmp.rename(self.home / "in.js")
        end = time.time() + timeout
        while time.time() < end:
            if self.proc.poll() is not None:
                raise RuntimeError(f"MuseScore CRASHED ({self.proc.returncode}) in: {body[:300]}")
            found = re.search(r'QA<(\{"id":%d[,}].*?)>QA' % self.n, (self.home / "stdout.log").read_text(errors="replace"), re.S)
            if found:
                r = json.loads(found[1])
                if "error" in r:
                    raise AssertionError(r["error"])
                return r.get("value")
            time.sleep(0.01)
        raise TimeoutError(body[:300])

    def click(self, *args):
        """Real mouse: click("click", x, y, "shift"). Refuses to click anything but this MuseScore."""
        tool = clicker()
        for wait in (1, 2, 3, 0):  # Someone else may be using the computer.
            self.front()
            done = subprocess.run([tool, *map(str, args), f"--pid={self.proc.pid}"], capture_output=True, text=True)
            if not done.returncode:
                break
            time.sleep(wait)
        else:
            raise RuntimeError(done.stderr)
        time.sleep(0.25)

    def bounds(self, name):
        """(x, y, width, height) of a window on the screen."""
        return tuple(map(int, self.ui(f'set w to first window whose name contains "{name}"\nset p to position of w\nset s to size of w\n'
                                      'return (item 1 of p as text) & "," & (item 2 of p) & "," & (item 1 of s) & "," & (item 2 of s)').split(",")))

    def place(self, name, x, y, width, height):
        self.ui(f'set w to first window whose name contains "{name}"\nset position of w to {{{x}, {y}}}\nset size of w to {{{width}, {height}}}')

    def focused(self):
        """Name of the window that gets the keyboard."""
        return self.ui('return name of (value of attribute "AXFocusedWindow")')

    def note_at(self, tick, track=0):
        """Screen point of the first notehead or the rest at a tick and track."""
        x, y = self.js("""
            function find(item) {
                if (item.objectName === "MainNotationView") return item
                for (var i = 0; i < item.children.length; ++i) { var found = find(item.children[i]); if (found) return found }
                return null
            }
            var view = find(ui.rootItem), s = curScore.firstSegment(), track = %d
            while (s && !(s.tick === %d && s.elementAt(track) && /Chord|Rest/.test(s.elementAt(track).name))) s = s.next
            var e = s.elementAt(track), n = e.notes ? e.notes[0] : e
            var scale = view.width / view.viewport.width, q = curScore.spatium
            var p = view.mapToGlobal(((n.canvasPos.x + n.bbox.x + n.bbox.width / 2) * q - view.viewport.x) * scale,
                                     ((n.canvasPos.y + n.bbox.y + n.bbox.height / 2) * q - view.viewport.y) * scale)
            return [p.x, p.y]""" % (track, tick))
        return round(x, 1), round(y, 1)

    def errors(self):
        return "\n".join(line[:400] for line in (self.home / "stdout.log").read_text().splitlines() if "ERROR" in line and "Synth" not in line)

    def shot(self, path):
        subprocess.run(["screencapture", "-x", str(path)], check=True)
