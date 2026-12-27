"""Seeded random percussion scores for qa/fuzz.py."""
from random import Random

from fixtures import eid, part, score, staff

DUR = {"16th": 1, "eighth": 2, "quarter": 4, "half": 8, "whole": 16}
ARTIC = [f"artic{n}{s}" for n in ("Accent", "Marcato", "Staccato", "Tenuto", "AccentStaccato", "TenutoAccent",
         "MarcatoStaccato", "TenutoStaccato", "Staccatissimo") for s in ("Above", "Below")]
TEXT = ["R", "L", "r", "l", "R", "L", "r", "l", "RL", "(R)", "", " R", "l ", "<b>R</b>", "<i>l</i>", "<u>r</u>",
        '<font size="12"/>r', '<font face="FreeSerif"/>L', '<font size="13.5"/><b>l</b>', "<b><i>r</i></b>", "R/L", "x"]


class Maker:
    def __init__(self, rng, linked, moves=False):
        self.r, self.linked, self.moves, self.n = rng, linked, moves, 1000

    def ident(self, copy):
        """An eid on the first staff, or a link to it on the second."""
        self.n += 1
        if not self.linked:
            return ""
        return f"<linkedTo>{eid(self.n)}</linkedTo>" if copy else f"<eid>{eid(self.n)}</eid>"

    def notes(self, copy):
        return "".join(f"<Note>{self.ident(copy)}<pitch>{p}</pitch><tpc>16</tpc>{'<head>cross</head>' if p == 37 else ''}</Note>"
                       for p in self.r.choice(([38], [38], [37], [37, 38])))

    def artics(self):
        r = self.r
        picks = r.sample(ARTIC, r.choice((0, 0, 1, 1, 2)))
        return "".join(f"<Articulation><subtype>{a}</subtype>"
                       + r.choice(("", "", "<anchor>0</anchor>", "<anchor>1</anchor>", "<direction>up</direction>", "<direction>down</direction>"))
                       + "</Articulation>" for a in picks)

    def chord(self, dur, copy, extra="", dots=""):
        r = self.r
        grace = "".join(f"<Chord>{self.ident(copy)}<{(k := r.choice(('acciaccatura', 'appoggiatura', 'grace16')))}/>{dots * 0}"
                        f"<durationType>{'16th' if k == 'grace16' else 'eighth'}</durationType>{self.artics() if r.random() < .3 else ''}{self.notes(copy)}</Chord>"
                        for _ in range(r.choice((0, 0, 0, 0, 1, 2))))
        stick = "".join(f"<Sticking>{self.ident(copy)}<text>{r.choice(TEXT)}</text></Sticking>"
                        for _ in range(r.choice((0, 1, 1, 1, 1, 1, 1, 1, 1, 2))))
        stem = r.choice(("", "", "", "<StemDirection>up</StemDirection>", "<StemDirection>down</StemDirection>", "<noStem>1</noStem>"))
        beam = r.choice(("", "", "", "", "<BeamMode>mid</BeamMode>", "<BeamMode>no</BeamMode>")) if dur in ("eighth", "16th") else ""
        move = "<staffMove>1</staffMove>" if self.moves and r.random() < .2 else ""
        return stick + grace + f"<Chord>{self.ident(copy)}{move}{beam}<durationType>{dur}</durationType>{stem}{self.artics()}{self.notes(copy)}{extra}</Chord>"

    def voice(self, copy, first):
        r, left, out = self.r, 16, "<voice>" + ("@SIG" if first else "")
        while left:
            kind = r.random()
            if kind < .1 and left >= 4:
                out += "<Tuplet><normalNotes>2</normalNotes><actualNotes>3</actualNotes><baseNote>eighth</baseNote></Tuplet>"
                out += "".join(self.chord("eighth", copy) for _ in range(3)) + "<endTuplet/>"
                left -= 4
            elif kind < .18 and left >= 8:
                one = "<Chord>%s<durationType>half</durationType><duration>1/4</duration>%s%s</Chord>"
                out += one % (self.ident(copy), self.notes(copy), "<TremoloTwoChord><subtype>c16</subtype></TremoloTwoChord>")
                out += one % (self.ident(copy), self.notes(copy), "")
                left -= 8
            else:
                d = r.choice([k for k, v in DUR.items() if v <= left])
                out += f"<Rest><durationType>{d}</durationType></Rest>" if r.random() < .12 else self.chord(d, copy)
                left -= DUR[d]
        return out + "</voice>"

    def measures(self, count, copy=False):
        out = []
        for i in range(count):
            body = self.voice(copy, True)
            if self.r.random() < .35:
                body += self.voice(copy, False)
            out.append(body)
        return out


def make(seed, bars=None):
    r = Random(seed)
    bars = bars or r.randint(1, 6)
    linked = r.random() < .25
    if linked:
        state = r.getrandbits(32)
        first, second = Maker(Random(state), True), Maker(Random(state), True)
        parts = part([1, 2], "Drums", links={2: 1})
        staves = [staff(1, first.measures(bars)), staff(2, second.measures(bars, True))]
        extra = r.randint(0, 1)
    else:
        parts, staves, extra = "", [], r.randint(1, 4)
    for s in range(len(staves) + 1, len(staves) + extra + 1):
        parts += part([s], f"P{s}", "<show>0</show>" if s > 1 and r.random() < .2 else "")
        staves.append(staff(s, Maker(r, False).measures(bars)))
    if r.random() < .35:  # A piano part with notes moved to the lower staff.
        s = len(staves) + 1
        parts += ("<Part>" + "".join(f'<Staff id="{s + i}"><StaffType group="pitched"><name>stdNormal</name></StaffType></Staff>' for i in (0, 1))
                  + '<trackName>Piano</trackName><Instrument id="piano"><trackName>Piano</trackName></Instrument></Part>')
        staves += [staff(s, Maker(r, False, True).measures(bars)), staff(s + 1, Maker(r, False).measures(bars))]
    return score(parts, staves)
