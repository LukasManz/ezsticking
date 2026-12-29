"""Seeded percussion scores. Lengths in this generator count 64ths."""
from fractions import Fraction
from random import Random

from fixtures import part, score, staff

DUR = {1: "64th", 2: "32nd", 4: "16th", 8: "eighth", 16: "quarter", 32: "half"}
METERS = [(4, 4), (2, 2), (3, 4), (5, 8), (7, 8), (3, 8), (6, 8), (9, 8), (12, 8), (6, 16)]
NOTE = "<Note><pitch>38</pitch><tpc>16</tpc>{}</Note>"


def hit(r, size, tie="", dotted=False):
    dur = ("<dots>1</dots>" if dotted else "") + f"<durationType>{DUR[size]}</durationType>"
    if not tie and r.random() < .24:
        return f"<Rest>{dur}</Rest>"
    prefix, extra, spanner = "", "", ""
    if r.random() < .2:
        text = r.choice(("R", "L", "r", "RL", "<b>L</b>"))
        prefix = f"<Sticking><text>{text}</text></Sticking>"
    if tie:
        delta = Fraction(size if tie == "next" else -size, 64)
        location = f"<location><fractions>{delta}</fractions></location>"
        spanner = '<Spanner type="Tie">' + ("<Tie/>" if tie == "next" else "")
        spanner += f"<{tie}>{location}</{tie}></Spanner>"
        if tie == "prev" and r.random() < .5:
            extra = "<Note><pitch>37</pitch><tpc>21</tpc><head>cross</head></Note>"
    elif r.random() < .07:
        prefix += "<Chord><acciaccatura/><durationType>eighth</durationType>" + NOTE.format("") + "</Chord>"
    return prefix + f"<Chord>{dur}{NOTE.format(spanner)}{extra}</Chord>"


def tuplet(r, n, normal, unit, nested=False):
    out = (f"<Tuplet><normalNotes>{normal}</normalNotes><actualNotes>{n}</actualNotes>"
           f"<baseNote>{DUR[unit]}</baseNote></Tuplet>")
    inner = r.randrange(n) if nested else -1
    for i in range(n):
        if i == inner:
            out += tuplet(r, 3, 2, unit // 2)
        elif unit >= 2 and r.random() < .14:
            out += hit(r, unit // 2) + hit(r, unit // 2)
        else:
            out += hit(r, unit)
    return out + "<endTuplet/>"


def rhythm(r, left, compound):
    out = ""
    while left:
        draw = r.random()
        if left >= 12 and compound and draw < .24:
            unit = r.choice([u for u in (4, 8) if u * 3 <= left])
            out += tuplet(r, r.choice((2, 4)), 3, unit)
            left -= 3 * unit
        elif left >= 8 and draw < .46:
            n, normal = r.choice(((3, 2), (5, 4), (6, 4), (7, 4)))
            unit = r.choice([u for u in (2, 4, 8, 16) if u * normal <= left])
            out += tuplet(r, n, normal, unit, unit >= 4 and r.random() < .23)
            left -= normal * unit
        elif left >= 4 and draw < .61:
            unit = r.choice([u for u in (2, 4, 8) if u * 2 <= left])
            out += hit(r, unit, "next") + hit(r, unit, "prev")
            left -= 2 * unit
        else:
            unit = r.choice([u for u in (1, 2, 4, 4, 8, 16) if u <= left])
            dot = unit > 1 and 3 * unit <= left * 2 and r.random() < .22
            out += hit(r, unit, dotted=dot)
            left -= unit + (unit // 2 if dot else 0)
    return out


def make(seed):
    r = Random(seed)
    count = r.randint(6, 12)
    split = r.randrange(1, count - 1)
    meter = r.choice(METERS)
    bars = []
    for i in range(count):
        if i == split + 1:
            bars.append((meter, full - bars[-1][1]))
            continue
        if i and r.random() < .42:
            meter = r.choice(METERS)
        n, d = meter
        full = n * 64 // d
        length = full
        if not i and r.random() < .75:
            length = r.choice((2, 4, 8, 12))
        if i == split:
            length = r.randrange(1, full // 4) * 4
        bars.append((meter, length))
    parts, staves = "", []
    for sid in range(1, r.randint(1, 3) + 1):
        parts += part([sid], f"Drums {sid}")
        measures = []
        for i, ((n, d), length) in enumerate(bars):
            attrs = "" if length * d == n * 64 else f' len="{Fraction(length, 64)}"'
            sig = "" if i and bars[i - 1][0] == (n, d) else f"<TimeSig><sigN>{n}</sigN><sigD>{d}</sigD></TimeSig>"
            compound = n % 3 == 0 and d >= 8
            body = f"<voice>{sig}{rhythm(r, length, compound)}</voice>"
            if r.random() < .4:
                body += f"<voice>{rhythm(r, length, compound)}</voice>"
            measures.append((attrs, body))
        staves.append(staff(sid, measures))
    return score(parts, staves)
