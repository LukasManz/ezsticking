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
        self.ui("set frontmost to true")
        self.wait(lambda: self.ui("return frontmost") == "true", 5, "MuseScore in front")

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

    def key(self, text, down=""):
        """Real keystroke. Refuses to type into another application."""
        code = f"key code {text}" if isinstance(text, int) else f'keystroke "{text}"'
        out = self.ui(f'if not frontmost then return "no"\ntell application "System Events" to {code}'
                      + (f" using {{{down}}}" if down else ""))
        if out == "no":
            raise RuntimeError("MuseScore is not in front")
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

    def errors(self):
        return "\n".join(line[:400] for line in (self.home / "stdout.log").read_text().splitlines() if "ERROR" in line and "Synth" not in line)

    def shot(self, path):
        subprocess.run(["screencapture", "-x", str(path)], check=True)
