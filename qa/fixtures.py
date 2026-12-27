"""Generated MuseScore fixtures for the QA probes. Nothing here ships."""
from pathlib import Path

DRUM = '''<Drum pitch="38"><head>normal</head><line>3</line><voice>0</voice><name>Snare</name><stem>1</stem></Drum>
<Drum pitch="37"><head>cross</head><line>1</line><voice>0</voice><name>Shot</name><stem>1</stem></Drum>'''


def eid(n):
    return f"{n}_{n}"


def note(i, dur="quarter", text=None, extra="", pitch=38, link=None, sid=None):
    head = "<head>cross</head>" if pitch == 37 else ""
    ident = f"<eid>{eid(i)}</eid>" if link is None and sid else f"<linkedTo>{eid(link)}</linkedTo>" if link else ""
    art = "<Articulation><subtype>articAccentAbove</subtype></Articulation>" if "ACC" in extra else ""
    extra = extra.replace("ACC", "")
    s = "" if text is None else f"<Sticking>{sid_tag(sid, link)}<text>{text}</text></Sticking>"
    return (s + f"<Chord>{ident}<durationType>{dur}</durationType>{art}<Note><pitch>{pitch}</pitch><tpc>16</tpc>{head}</Note>{extra}</Chord>")


def sid_tag(sid, link):
    if not sid:
        return ""
    return f"<linkedTo>{eid(link + 1)}</linkedTo>" if link else f"<eid>{eid(sid)}</eid>"


def part(sids, name, extra="", kit=DRUM, links=None):
    staves = "".join(
        f'<Staff id="{s}">{f"<linkedTo>{eid(900 + links[s])}</linkedTo>" if links and s in links else ""}<eid>{eid(900 + s)}</eid>'
        '<StaffType group="percussion"><name>perc5Line</name></StaffType><defaultClef>PERC</defaultClef></Staff>' for s in sids)
    return (f"<Part>{staves}<trackName>{name}</trackName>{extra}<Instrument id=\"drumset\"><trackName>{name}</trackName>"
            f"<useDrumset>1</useDrumset>{kit}</Instrument></Part>")


def staff(sid, measures):
    out = []
    for i, m in enumerate(measures):
        attrs, body = m if isinstance(m, tuple) else ("", m)
        sig = "<TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig>" if i == 0 else ""
        out.append(f"<Measure{attrs}>" + body.replace("@SIG", sig) + "</Measure>")
    return f'<Staff id="{sid}">{"".join(out)}</Staff>'


def voice(body):
    return f"<voice>@SIG{body}</voice>"


def score(parts, staves):
    return ('<?xml version="1.0" encoding="UTF-8"?><museScore version="4.60"><Score><Division>480</Division>'
            + parts + "".join(staves) + "</Score></museScore>")


BAR = voice("".join(note(0, text=t, extra="ACC" if i == 0 else "") for i, t in enumerate("rLRl")))
REST = voice("<Rest><durationType>measure</durationType><duration>4/4</duration></Rest>")


def linked():
    def bar(link):
        return voice("".join(note(100 + 10 * i, text=t, sid=101 + 10 * i, extra="ACC" if i == 0 else "", link=100 + 10 * i if link else None)
                             for i, t in enumerate("rrrr")))
    return score(part([1, 2], "Drums", links={2: 1}), [staff(1, [bar(False)]), staff(2, [bar(True)])])


def tremolo():
    half = "<Chord><durationType>half</durationType><duration>1/4</duration><Note><pitch>38</pitch><tpc>16</tpc></Note>"
    body = (half + "<TremoloTwoChord><subtype>c8</subtype></TremoloTwoChord></Chord>" + half + "</Chord>"
            + "<Rest><durationType>half</durationType></Rest>")
    return score(part([1], "Drums"), [staff(1, [voice(body)])])


def hidden(show_first=1):
    return score(part([1], "Shown") + part([2], "Hidden", "<show>0</show>"), [staff(1, [BAR]), staff(2, [BAR])])


def big(staves, measures, per=16):
    names = {16: "16th", 8: "eighth", 4: "quarter"}
    bar = voice("".join(note(0, names[per], text="r" if i % 2 else "L", extra="ACC" if i % 4 == 0 else "") for i in range(per)))
    return score("".join(part([s + 1], f"P{s+1}") for s in range(staves)), [staff(s + 1, [bar] * measures) for s in range(staves)])


def texts():
    vals = ["r", "<b>R</b>", "<i>l</i>", '<font size="12"/>r', '<font face="FreeSerif"/>r', "R ", "", "<b><i>R</i></b>", '<font size="12"/><b>l</b>']
    body = "".join(note(0, "eighth", text=t) for t in vals[:8])
    return score(part([1], "Drums"), [staff(1, [voice(body), voice(note(0, "whole", text=vals[8]))])])


def pickup():
    pick = (' len="1/4"', voice(note(0, text="r")) + "<irregular>1</irregular>")
    return score(part([1], "Drums"), [staff(1, [pick, BAR, BAR, BAR])])


def grace():
    g = '<Chord><acciaccatura/><durationType>eighth</durationType><Note><pitch>38</pitch><tpc>16</tpc></Note></Chord>'
    g16 = '<Chord><grace16/><durationType>16th</durationType><Note><pitch>38</pitch><tpc>16</tpc></Note></Chord>'
    return score(part([1], "Drums"), [staff(1, [voice(g + note(0, text="r") + g16 * 2 + note(0, text="L") + note(0) + note(0))])])


def beams():
    """Voice 1 beamed eighths, voice 2 beamed eighths, on the same beats."""
    v = "".join(note(0, "eighth", text="r" if i == 0 else None) for i in range(8))
    return score(part([1], "Drums"), [staff(1, [voice(v) + "<voice>" + v + "</voice>", BAR])])


def odd():
    """Triplet, cross-staff-moved chord, beam over a barline, and a second staff in the same part."""
    c = "<Chord>{x}<durationType>eighth</durationType><Note><pitch>38</pitch><tpc>16</tpc></Note></Chord>"
    trip = ("<Tuplet><normalNotes>2</normalNotes><actualNotes>3</actualNotes><baseNote>eighth</baseNote></Tuplet>"
            + c.format(x="") * 3 + "<endTuplet/>")
    m1 = trip + c.format(x="<staffMove>1</staffMove>") * 2 + c.format(x="") * 4
    m2 = c.format(x="<BeamMode>mid</BeamMode>") + c.format(x="") * 7
    return score(part([1, 2], "Drums"), [staff(1, [voice(m1), voice(m2)]), staff(2, [REST, REST])])


CASES = {"save": score(part([1], "Drums"), [staff(1, [BAR, BAR])]), "odd": odd(),"beams": beams(), "tabs": score(part([1], "Drums"), [staff(1, [BAR, BAR])]),"eid": score(part([1], "Drums"), [staff(1, [BAR, BAR])]), "linked": linked(), "tremolo": tremolo(),
         "hidden": hidden(), "texts": texts(), "pickup": pickup(), "grace": grace(),
         "rests": score(part([1], "Drums"), [staff(1, [REST, REST])]),
         "issue": score(part([1], "Drums"), [staff(1, [BAR, BAR])]),
         "big1": big(5, 50), "big2": big(5, 200), "big3": big(20, 100)}


def write(home, name):
    path = Path(home) / f"{name}.mscx"
    path.write_text(CASES[name])
    return path
