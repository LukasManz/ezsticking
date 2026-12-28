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


def assign(hands, events, window, slot, first=0):
    """Events are (written offset, chord key or None, child tuplet or None)."""
    groups = defaultdict(list)
    for pos, key, child in events:
        groups[pos // window].append((pos % window, key, child))
    for group in groups.values():
        step = slot
        while step > F(1, 256) and any(p % step for p, _, _ in group):
            step /= 2
        for p, key, child in group:
            hand = (first + p // step) % 2
            if child is None:
                hands[key] = "RL"[hand]
            else:
                count, unit, contents = child
                span = count * unit
                if count & (count - 1):
                    assign(hands, contents, span, unit, hand)
                else:
                    assign(hands, contents, span / 2, min(unit, span / 4), hand)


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
                events.append((offset + pos, None, (n, unit, children)))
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


def analyze(root):
    score = root if root.tag == "Score" else root.find("Score")
    staves = [s.findall("Measure") for s in score.findall("Staff")]
    hands, chords, counts = {}, {}, defaultdict(int)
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
        if d >= 8 and n % 3 == 0:
            window, slot = F(3, d), F(1, d)
        else:
            beat = F(1, min(d, 4))
            window, slot = beat / 2, beat / 4
        for s, measure in enumerate(measures):
            for v, voice in enumerate(measure.findall("voice")):
                events = read_voice(iter(voice), start, F(1), offset, bar, (s, v), counts, hands, chords)
                assign(hands, events, window, slot)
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
            elif token == ")":
                body += "<endTuplet/>"
            else:
                tag = "Rest" if token.startswith("-") else "Chord"
                body += f"<{tag}><duration>1/{token.lstrip('-')}</duration><Note/></{tag}>"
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
    check("8 8 8 8", "RLRR", (6, 8))
    check("8 8 8 8", "RLRL", (2, 2))
    check("16", "L", length="1/16")
