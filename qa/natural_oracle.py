"""Independent natural sticking rules, in whole notes throughout."""
from collections import defaultdict
from fractions import Fraction as F
import xml.etree.ElementTree as ET

DUR = dict(long=4, breve=2, whole=1, half=F(1, 2), quarter=F(1, 4), eighth=F(1, 8))
DUR.update({f"{n}{'nd' if n == 32 else 'th'}": F(1, n) for n in (16, 32, 64, 128, 256, 512, 1024)})


def dotted(unit, dots):
    return unit * (2 - F(1, 2 ** int(dots)))


def duration(item, bar):
    if item.findtext("duration"):
        return F(item.findtext("duration"))
    kind = item.findtext("durationType")
    if kind == "measure":
        return bar
    return dotted(DUR[kind], item.findtext("dots", "0"))


def grace(item):
    return any(c.tag.startswith("grace") or c.tag in ("acciaccatura", "appoggiatura") for c in item)


def tied(note):
    return note.find("Spanner[@type='Tie']/prev") is not None


def assign(hands, events, window, slot, runs, first=0):
    """Events are (written offset, chord key or None, child tuplet or None)."""
    groups = defaultdict(list)
    for pos, key, child in events:
        groups[pos // window].append((pos % window, key, child))
    last = None
    for group in groups.values():
        step = slot
        while step > F(1, 256) and any(p % step for p, _, _ in group):
            step /= 2
        for p, key, child in group:
            hand = (first + p // step) % 2
            if child is None:
                hands[key] = "RL"[hand]
                last = hand
            else:
                count, unit, start, end, contents = child
                span = count * unit
                if count & (count - 1):
                    # Compare score times, independent of the parent window or bar.
                    if runs.get("end") == start:
                        hand = 1 - runs["hand"]
                    # The second part of a beat that a bar line cuts keeps the lead of the first.
                    if start in runs.get("plain", ()):
                        hand = 0
                    elif runs.get("begin") == start:
                        hand = runs["lead"]
                    runs.update(begin=start, lead=hand)
                    last = assign(hands, contents, span, unit, {}, hand)
                    # A silent final place still counts. With finer notes before it, it is an even slot.
                    split = any(p % unit for p, _, _ in contents)
                    ending = last if contents[-1][0] >= span - unit else hand if split else (hand + count - 1) % 2
                    runs.update(end=end, hand=ending)
                else:
                    runs.pop("end", None)
                    last = assign(hands, contents, span / 2, min(unit, span / 4), {}, hand)
    return last


def read_voice(items, start, scale, offset, bar, track, counts, hands, chords):
    """Read one level. Scale converts its written durations to score time."""
    pos, events = F(0), []
    for item in items:
        if item.tag == "endTuplet":
            break
        if item.tag == "location":
            pos += F(item.findtext("fractions", "0")) / scale
        elif item.tag == "Tuplet":
            n = int(item.findtext("actualNotes"))
            normal = int(item.findtext("normalNotes"))
            unit = dotted(DUR[item.findtext("baseNote")], item.findtext("baseDots", "0"))
            children = read_voice(items, start + pos * scale, scale * F(normal, n),
                                  0, bar, track, counts, hands, chords)
            if children:
                begin = start + pos * scale
                end = begin + normal * unit * scale
                events.append((offset + pos, None, (n, unit, begin, end, children)))
            pos += normal * unit
        elif item.tag in ("Chord", "Rest") and not grace(item):
            length = duration(item, bar)
            if item.tag == "Chord":
                key = (*track, counts[track])
                counts[track] += 1
                notes = sorted((int(note.findtext("pitch", "0")), tied(note)) for note in item.findall("Note"))
                chords[key] = (start + scale * pos, scale * length, notes)
                if notes and all(back for _, back in notes):
                    hands[key] = None
                else:
                    events.append((offset + pos, key, None))
            pos += length
    return events


def compound_beats(events, origin, slot, runs):
    """Represent active beats as written triplets, sharing the real tuplet run."""
    span = 3 * slot
    beats = defaultdict(list)
    for pos, key, child in events:
        beats[pos // span * span].append((pos % span, key, child))
    for pos, contents in beats.items():
        first = contents[0][2]
        if not contents[0][0] and first and first[3] - first[2] >= span:
            yield pos, None, first
        elif any(p or child for p, _, child in contents):
            begin = origin + pos
            yield pos, None, (3, slot, begin, begin + span, contents)
        else:
            runs.setdefault("plain", set()).add(origin + pos)
            yield pos, contents[0][1], None


def analyze(root):
    score = root if root.tag == "Score" else root.find("Score")
    staves = [s.findall("Measure") for s in score.findall("Staff")]
    hands, chords, counts = {}, {}, defaultdict(int)
    runs = defaultdict(dict)
    start, previous, meter = F(0), None, (4, 4)
    for i, measures in enumerate(zip(*staves, strict=True)):
        signatures = set()
        for measure in measures:
            for sig in measure.findall("voice/TimeSig"):
                if sig.findtext("stretchN", "1") != sig.findtext("stretchD", "1"):
                    raise NotImplementedError("local time signature")
                signatures.add((int(sig.findtext("sigN")), int(sig.findtext("sigD"))))
        if len(signatures) > 1:
            raise NotImplementedError("local time signature")
        if signatures:
            meter = signatures.pop()
        n, d = meter
        full = F(n, d)
        bar = F(measures[0].get("len", full))
        offset = F(0)
        if bar < full:
            if i == 0:
                offset = full - bar
            elif previous == (meter, full - bar):
                offset = full - bar
        previous = (meter, bar) if not offset and bar < full else None
        compound = d >= 8 and n % 3 == 0
        if compound:
            window, slot = F(3, d), F(1, d)
        else:
            beat = F(1, min(d, 4))
            window, slot = beat / 2, beat / 4
        for s, measure in enumerate(measures):
            for v, voice in enumerate(measure.findall("voice")):
                events = read_voice(iter(voice), start, F(1), offset, bar, (s, v), counts, hands, chords)
                if compound:
                    events = list(compound_beats(events, start - offset, slot, runs[s, v]))
                assign(hands, events, window, slot, runs[s, v])
        start += bar
    return hands, chords


def expected(mscx_root):
    """Zero-based (staff, voice, main chord ordinal across bars) to hand or None."""
    return analyze(mscx_root)[0]


if __name__ == "__main__":
    def check(pattern, result, meter=(4, 4), length=""):
        n, d = meter
        body = f"<TimeSig><sigN>{n}</sigN><sigD>{d}</sigD></TimeSig>"
        for token in pattern.split():
            if token == "(":
                body += "<Tuplet><normalNotes>2</normalNotes><actualNotes>3</actualNotes><baseNote>eighth</baseNote></Tuplet>"
            elif token == "(3":
                body += "<Tuplet><normalNotes>2</normalNotes><actualNotes>3</actualNotes><baseNote>16th</baseNote></Tuplet>"
            elif token == "(6":
                body += "<Tuplet><normalNotes>4</normalNotes><actualNotes>6</actualNotes><baseNote>16th</baseNote></Tuplet>"
            elif token in ("(2", "(5"):
                body += f"<Tuplet><normalNotes>3</normalNotes><actualNotes>{token[1]}</actualNotes><baseNote>eighth</baseNote></Tuplet>"
            elif token == "6/8":
                body += "<TimeSig><sigN>6</sigN><sigD>8</sigD></TimeSig>"
            elif token == "|":
                body += "</voice></Measure><Measure><voice>"
            elif token == ")":
                body += "<endTuplet/>"
            else:
                tag = "Rest" if token.startswith("-") else "Chord"
                value = token.lstrip("-")
                length_text = value if "/" in value else "1/" + value
                body += f"<{tag}><duration>{length_text}</duration><Note/></{tag}>"
        attrs = f' len="{length}"' if length else ""
        root = ET.fromstring(f"<Score><Staff><Measure{attrs}><voice>{body}</voice></Measure></Staff></Score>")
        hands = expected(root)
        assert "".join(hands[k] for k in sorted(hands)) == result, (pattern, hands)

    check("16 16 16 16", "RLRL")
    check("16 8 16", "RLL")
    check("8 8", "RR")
    check("-16 8 16", "LL")
    check("( -8 8 8 )", "LR")
    check("16 32 32 16 16", "RRLRL")
    check("32 32 32 32", "RLRL")
    check("8 ( 8 8 8 )", "RRLR")
    check("8 8 8 8", "RLRR", (6, 8))  # Last beat has only its downbeat.
    check("8 8 8 8 8 8", "RLRLRL", (6, 8))
    check("8 8 8 8", "RLRL", (2, 2))
    check("16", "L", length="1/16")

    trip = "( 8 8 8 ) "
    check(trip * 4, "RLRLRLRLRLRL")
    check(trip * 2 + "8 8 " + trip, "RLR" "LRL" "RR" "RLR")
    check(trip + "( 8 8 -8 ) " + trip, "RLR" "LR" "RLR")
    check(trip + "( -8 8 8 ) " + trip, "RLR" "RL" "RLR")
    check("( 8 8 16 16 ) " + trip, "RRRL" "RLR")
    check(trip * 3 + "| " + trip * 3, "RLRLRLRLRLRLRLRLRL", (3, 4))
    check(trip + "(6 16 16 16 16 16 16 )", "RLR" "LRLRLR")
    check(trip + "( -8 -8 -8 ) " + trip, "RLR" "RLR")
    check("( 8 8 (3 16 16 16 ) ) ( (3 16 16 16 ) 8 8 )", "RL" "RLR" "LRL" "RL")
    check("( 8 8 (3 16 16 -16 ) ) " + trip, "RL" "RL" "RLR")

    eighths = "8 8 8 "
    check(eighths * 4, "RLRLRLRLRLRL", (12, 8))
    check(eighths * 3 + "| " + eighths * 3, "RLRLRLRLRLRLRLRLRL", (9, 8))
    check("8 8 8 | 8 8 8 | 8 8 8", "RLRLRLRLR", (3, 8))
    check("8 8 8 3/8 8 8 8", "RLR" "R" "RLR", (9, 8))
    check("8 8 8 -3/8 8 8 8", "RLR" "RLR", (9, 8))
    check("8 8 8 8 -8 -8 8 8 8", "RLR" "R" "RLR", (9, 8))
    check("4 8 4 8", "RRLL", (6, 8))
    check("16 " * 12, "RL" * 6, (6, 8))
    check("16 " * 6, "RLRLRL", (6, 16))
    check("8 | 8 8 8 8 8 8", "R" "LRL" "RLR", (6, 8), "1/8")
    check("-2 -4 " + trip + "| 6/8 " + eighths * 2, "RLR" "LRL" "RLR")
    check("8 8 8 (2 8 8 ) 8 8 8", "RLR" "RR" "RLR", (9, 8))
    check("8 8 8 (5 8 8 8 8 8 ) 8 8 8", "RLR" "LRLRL" "RLR", (9, 8))
    check("8 8 8 8 (3 16 16 16 ) 8", "RLR" "L" "RLR" "L", (6, 8))
