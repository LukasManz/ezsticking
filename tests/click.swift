// click pos | move X Y | click X Y [shift] [hold=ms] | double X Y [shift] | drag X1 Y1 X2 Y2 [shift]
// Screen points, origin top left of the main display. Exits 3 if --pid=N is given and N is not frontmost,
// 4 if the topmost normal window at the point is not owned by --pid.
import AppKit
import CoreGraphics
var args = Array(CommandLine.arguments.dropFirst())
let flags = args.contains("shift") ? CGEventFlags.maskShift : []
var pid: Int32? = nil
var hold: UInt32 = 40
for a in args { if a.hasPrefix("--pid=") { pid = Int32(a.dropFirst(6)) }; if a.hasPrefix("hold=") { hold = UInt32(a.dropFirst(5))! } }
args = args.filter { $0 != "shift" && !$0.hasPrefix("--pid=") && !$0.hasPrefix("hold=") }
func die(_ code: Int32, _ s: String) -> Never { FileHandle.standardError.write((s + "\n").data(using: .utf8)!); exit(code) }
if args.isEmpty { die(2, "usage: pos | move X Y | click X Y | double X Y | drag X1 Y1 X2 Y2  [shift] [hold=ms] [--pid=N]") }
if args[0] == "pos" { let p = CGEvent(source: nil)!.location; print(p.x, p.y); exit(0) }
let n = args.dropFirst().map { Double($0)! }
let a = CGPoint(x: n[0], y: n[1])
if let pid = pid {
    let front = NSWorkspace.shared.frontmostApplication
    if front?.processIdentifier != pid { die(3, "not frontmost: " + (front?.localizedName ?? "?")) }
    let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as! [[String: Any]]
    for w in list {
        let r = CGRect(dictionaryRepresentation: w[kCGWindowBounds as String] as! CFDictionary)!
        if (w[kCGWindowLayer as String] as! Int) < 20 && (w[kCGWindowAlpha as String] as! Double) > 0 && r.contains(a) {
            if w[kCGWindowOwnerPID as String] as! Int32 != pid { die(4, "covered by \(w[kCGWindowOwnerName as String] ?? "?")") }
            break
        }
    }
}
let src = CGEventSource(stateID: .hidSystemState)
func ev(_ t: CGEventType, _ p: CGPoint, _ clicks: Int64 = 1) {
    let e = CGEvent(mouseEventSource: src, mouseType: t, mouseCursorPosition: p, mouseButton: .left)!
    e.flags = flags
    if t != .mouseMoved { e.setIntegerValueField(.mouseEventClickState, value: clicks) }
    e.post(tap: .cghidEventTap)
    usleep(hold * 1000)
}
ev(.mouseMoved, CGPoint(x: a.x - 1, y: a.y)); ev(.mouseMoved, a)
switch args[0] {
case "move": break
case "click": ev(.leftMouseDown, a); ev(.leftMouseUp, a)
case "double": for c in 1...2 { ev(.leftMouseDown, a, Int64(c)); ev(.leftMouseUp, a, Int64(c)) }
case "drag":
    let b = CGPoint(x: n[2], y: n[3])
    ev(.leftMouseDown, a)
    for i in 1...20 { let f = Double(i) / 20; ev(.leftMouseDragged, CGPoint(x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f)) }
    ev(.leftMouseUp, b)
default: die(2, "unknown command")
}
