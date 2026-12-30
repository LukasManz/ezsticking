"""Seeded percussion scores. Lengths in this generator count 64ths."""
from fractions import Fraction
from random import Random

from fixtures import part, score, staff

DUR = {1: "64th", 2: "32nd", 4: "16th", 8: "eighth", 16: "quarter", 32: "half"}
COMPOUND = [(3, 8), (6, 8), (9, 8), (12, 8), (6, 16)]
METERS = [(4, 4), (2, 2), (3, 4), (5, 8), (7, 8)] + COMPOUND * 2
NOTE = "<Note><pitch>38</pitch><tpc>16</tpc>{}</Note>"


def hit(r, size, tie="", dotted=False, struck=None):
    dur = ("<dots>1</dots>" if dotted else "") + f"<durationType>{DUR[size]}</durationType>"
    if struck is False or (struck is None and not tie and r.random() < .24):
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
    inner = r.randrange(n - 1) if nested else None
    if nested:
        pair = r.sample((3, 5, 6, 7), 2)
    for i in range(n):
        if nested and i in (inner, inner + 1):
            count = pair[i - inner]
            normal = 2 if count == 3 else 4
            out += tuplet(r, count, normal, unit // normal)
        elif unit >= 2 and r.random() < .14:
            out += hit(r, unit // 2) + hit(r, unit // 2)
        else:
            out += hit(r, unit)
    return out + "<endTuplet/>"


def compound_beat(r, unit, run):
    draw = r.random()
    if run or draw < .4:
        step = r.choice((unit, unit, unit // 2))
        return "".join(hit(r, step, struck=True) for _ in range(3 * unit // step))
    if draw < .55:
        return hit(r, 2 * unit, dotted=True, struck=draw < .47)
    if draw < .65:
        return hit(r, unit, struck=True) + hit(r, unit, struck=False) * 2
    if draw < .75:
        return hit(r, 2 * unit, struck=True) + hit(r, unit, struck=True)
    if draw < .9:
        return tuplet(r, r.choice((2, 4, 5, 7)), 3, unit)
    slots = [hit(r, unit), hit(r, unit)]
    slots.insert(r.randrange(3), tuplet(r, 3, 2, unit // 2))
    return "".join(slots)


def rhythm(r, left, compound_unit):
    if compound_unit and left % (3 * compound_unit) == 0 and r.random() < .85:
        run = r.random() < .3
        return "".join(compound_beat(r, compound_unit, run) for _ in range(left // (3 * compound_unit)))
    out = ""
    # Fill whole bars with runs often enough for consecutive bars to join.
    if left >= 16 and left % 8 == 0 and r.random() < .4:
        previous = None
        while left:
            n = r.choice([k for k in (3, 5, 6, 7) if k != previous])
            normal = 2 if n == 3 else 4
            span = r.choice((8, 16)) if left >= 16 else 8
            unit = span // normal
            out += tuplet(r, n, normal, unit, unit >= 4 and r.random() < .35)
            previous = n
            left -= span
    while left:
        draw = r.random()
        if left >= 12 and compound_unit and draw < .24:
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
            compound_unit = 64 // d if (n, d) in COMPOUND else 0
            body = f"<voice>{sig}{rhythm(r, length, compound_unit)}</voice>"
            if r.random() < .4:
                body += f"<voice>{rhythm(r, length, compound_unit)}</voice>"
            measures.append((attrs, body))
        staves.append(staff(sid, measures))
    return score(parts, staves)
