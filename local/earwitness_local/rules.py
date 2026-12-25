"""The comparison rules, line for line the ones in lib/align and lib/session/build.ts.

tests/fixtures/rules.json is written by the TypeScript and checked here, so the two can't drift apart.
"""

from __future__ import annotations

import math
import re
import unicodedata
from bisect import bisect_left, bisect_right
from dataclasses import dataclass, replace
from itertools import accumulate


@dataclass(eq=False)
class Word:
    text: str
    start: float
    end: float
    confidence: float | None = None


@dataclass
class Speech:
    start: float
    end: float


@dataclass
class Region:
    start: float
    end: float
    a: list[Word]
    b: list[Word]


@dataclass
class Op:
    op: str
    a: list[Word]
    b: list[Word]


CONTRACTIONS = {
    "can't": "can not", "cannot": "can not", "won't": "will not", "shan't": "shall not",
    "i'm": "i am", "let's": "let us", "it's": "it is", "that's": "that is", "there's": "there is",
    "what's": "what is", "who's": "who is", "where's": "where is", "here's": "here is",
    "he's": "he is", "she's": "she is", "gonna": "going to", "wanna": "want to", "gotta": "got to",
}
SUFFIXES = [("n't", " not"), ("'re", " are"), ("'ve", " have"), ("'ll", " will"), ("'d", " would")]
ONES = (
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen "
    "sixteen seventeen eighteen nineteen"
).split()
TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]
ORDINALS = {"one": "first", "two": "second", "three": "third", "five": "fifth", "eight": "eighth", "nine": "ninth", "twelve": "twelfth"}
HESITATION = re.compile(r"(u+m+|u+h+|e+r+m*|a+h+|m+|h+m+|mhm+|mmhm+|uhhuh)")
NUMBERS = {*ONES, *filter(None, TENS), "hundred", "thousand", "million", "billion", "half", "percent"}
NEGATIONS = {"not", "no", "never", "none", "nothing", "nobody", "neither", "nor", "without"}


def _plain(char: str) -> bool:
    return unicodedata.category(char)[0] in "LN"


def _number(n: int) -> str:
    if n < 20:
        return ONES[n]
    if n == 100:
        return "one hundred"
    return TENS[n // 10] if n % 10 == 0 else f"{TENS[n // 10]} {ONES[n % 10]}"


def _ordinal(n: int) -> str:
    *words, last = _number(n).split(" ")
    return " ".join([*words, ORDINALS.get(last) or (f"{last[:-1]}ieth" if last.endswith("y") else f"{last}th")])


def _spell_out(part: str) -> str:
    year = re.fullmatch(r"(1[1-9]|20)([1-9][0-9])", part)
    if year:
        return f"{_number(int(year[1]))} {_number(int(year[2]))}"
    if re.fullmatch(r"[0-9]{1,3}", part) and int(part) <= 100:
        return _number(int(part))
    if re.fullmatch(r"[0-9]{1,3}(st|nd|rd|th)", part) and int(part[:-2]) <= 100:
        return _ordinal(int(part[:-2]))
    return part


def _trim_edges(word: str) -> str:
    start, end = 0, len(word)
    while start < end and not _plain(word[start]):
        start += 1
    while end > start and word[end - 1] != "%" and not _plain(word[end - 1]):
        end -= 1
    return word[start:end]


def normalise(word: str) -> str:
    """Comparison form of a word: may hold several tokens ("can't" is "can not"), or be empty."""
    written = _trim_edges(word.replace("\u2018", "'").replace("\u2019", "'"))
    lower = written.lower()
    if lower in CONTRACTIONS:
        return CONTRACTIONS[lower]
    for suffix, full in SUFFIXES:
        if len(lower) > len(suffix) and lower.endswith(suffix):
            return lower[: -len(suffix)] + full
    text = re.sub(r"(?<=[0-9]),(?=[0-9]{3})", "", written.replace("%", " percent "))
    parts = re.split(r"[-\u2010-\u2015/\s]", text)
    cleaned = [p if re.fullmatch(r"[0-9]+\.[0-9]+", p) else "".join(filter(_plain, p)) for p in parts]
    # "Er" and "mm" are hesitations. "ER" is a place in a hospital, and the M in "M-Pesa" is part of its name.
    return " ".join(_spell_out(p.lower()) for p in cleaned if p and not (HESITATION.fullmatch(p.lower()) and p != p.upper()))


def _weighty(token: str) -> bool:
    return (token in NUMBERS or token in NEGATIONS or re.search(r"[0-9]", token) is not None
            or (token.endswith("th") and token[:-2] in NUMBERS))


TOLERANCE = 1.5


@dataclass
class _Token:
    text: str
    word: int
    middle: float


def _tokenise(words: list[Word]) -> list[_Token]:
    return [_Token(t, i, (w.start + w.end) / 2) for i, w in enumerate(words) for t in normalise(w.text).split(" ") if t]


def _match(a: list[_Token], b: list[_Token], tolerance: float) -> list[tuple[int, int]]:
    """Most matches first, then the least clock distance. Only the band within the tolerance is stored."""
    n, m = len(a), len(b)
    reward = (min(n, m) + 1) * (tolerance + 1)
    latest = list(accumulate((t.middle for t in b), max))
    earliest = list(accumulate((t.middle for t in reversed(b)), min))[::-1]
    hi = list(accumulate((bisect_right(earliest, t.middle + tolerance) for t in a), max))
    lo = list(accumulate((bisect_left(latest, t.middle - tolerance) for t in reversed(a)), min))[::-1]
    rows: list[list[float]] = [[] for _ in range(n)]

    def score(i: int, j: int) -> float:
        while i < n and j > hi[i]:
            i += 1
        return 0.0 if i >= n or j >= m else rows[i][max(j, lo[i]) - lo[i]]

    def gap(i: int, j: int) -> float:
        return abs(a[i].middle - b[j].middle)

    for i in range(n - 1, -1, -1):
        start, stop = lo[i], hi[i]
        row = [0.0] * (max(0, stop - start) + 1)
        rows[i] = row
        row[stop - start] = score(i + 1, stop)
        for j in range(stop - 1, start - 1, -1):
            best = max(score(i + 1, j), row[j + 1 - start])
            if a[i].text == b[j].text and gap(i, j) <= tolerance:
                best = max(best, score(i + 1, j + 1) + reward - gap(i, j))
            row[j - start] = best
    pairs, i, j = [], 0, 0
    while i < n and j < m:
        if (a[i].text == b[j].text and gap(i, j) <= tolerance
                and abs(score(i, j) - (score(i + 1, j + 1) + reward - gap(i, j))) < 1e-6):
            pairs.append((i, j))
            i, j = i + 1, j + 1
        elif score(i + 1, j) >= score(i, j + 1):
            i += 1
        else:
            j += 1
    return pairs


def align(a: list[Word], b: list[Word], tolerance: float = TOLERANCE) -> list[Op]:
    ta, tb = _tokenise(a), _tokenise(b)
    groups: list[list[int]] = []  # a0, a1, b0, b1, matched
    for i, j in _match(ta, tb, tolerance):
        wa, wb = ta[i].word, tb[j].word
        if groups and (wa <= groups[-1][1] or wb <= groups[-1][3]):
            last = groups[-1]
            last[1], last[3], last[4] = max(last[1], wa), max(last[3], wb), last[4] + 1
        else:
            groups.append([wa, wa, wb, wb, 1])
    count_a, count_b = [0] * len(a), [0] * len(b)
    for t in ta:
        count_a[t.word] += 1
    for t in tb:
        count_b[t.word] += 1

    ops: list[Op] = []

    def rest(ra: list[Word], rb: list[Word]) -> None:
        ca, cb = any(normalise(w.text) for w in ra), any(normalise(w.text) for w in rb)
        if not ca and ra:
            ops.append(Op("both", ra, [w for w in rb if not normalise(w.text)]))
        if ca and cb:
            ops.append(Op("differ", ra, rb))
        elif ca:
            ops.append(Op("onlyA", ra, []))
        elif cb:
            ops.append(Op("onlyB", [], rb))

    ia = ib = 0
    for a0, a1, b0, b1, matched in groups:
        rest(a[ia:a0], b[ib:b0])
        full = sum(count_a[a0 : a1 + 1]) == matched and sum(count_b[b0 : b1 + 1]) == matched
        ops.append(Op("both" if full else "differ", a[a0 : a1 + 1], b[b0 : b1 + 1]))
        ia, ib = a1 + 1, b1 + 1
    rest(a[ia:], b[ib:])
    return [
        Op("both", op.a, op.b) if _is_stutter(op, ops[i - 1] if i else None, ops[i + 1] if i + 1 < len(ops) else None) else op
        for i, op in enumerate(ops)
    ]


def _tokens(words: list[Word]) -> list[str]:
    return [t for w in words for t in normalise(w.text).split(" ") if t]


def _is_stutter(op: Op, before: Op | None, after: Op | None) -> bool:
    if op.op not in ("onlyA", "onlyB"):
        return False
    tokens = _tokens([*op.a, *op.b])
    if not tokens or any(t != tokens[0] for t in tokens) or _weighty(tokens[0]):
        return False
    return bool((before and before.op == "both" and _tokens(before.a)[-1:] == tokens[:1])
                or (after and after.op == "both" and _tokens(after.a)[:1] == tokens[:1]))


MERGE_GAP = 0.6


def disputes(ops: list[Op], merge_gap: float = MERGE_GAP) -> list[Region]:
    out: list[Region] = []
    between_a: list[Word] = []
    between_b: list[Word] = []
    for op in ops:
        if op.op == "both":
            between_a += op.a
            between_b += op.b
            continue
        words = [*op.a, *op.b]
        start, end = min(w.start for w in words), max(w.end for w in words)
        last = out[-1] if out else None
        if last and ((not between_a and not between_b) or start - last.end <= merge_gap):
            last.a += [*between_a, *op.a]
            last.b += [*between_b, *op.b]
            last.end, last.start = max(last.end, end), min(last.start, start)
        else:
            out.append(Region(start, end, list(op.a), list(op.b)))
        between_a, between_b = [], []
    return out


SILENT = 0.2


def overlap(start: float, end: float, speech: list[Speech]) -> float:
    if end <= start:
        return 1.0 if any(s.start <= start <= s.end for s in speech) else 0.0
    return sum(max(0.0, min(end, s.end) - max(start, s.start)) for s in speech) / (end - start)


def silence_check(words: list[Word], speech: list[Speech], most: float = SILENT, least: float = 0.5) -> list[list[Word]]:
    runs: list[list[Word]] = []
    run: list[Word] = []

    def flush() -> None:
        nonlocal run
        # A word can be timed to run on past the one after it, so the last word doesn't always end last.
        if run and max(w.end for w in run) - run[0].start >= least:
            runs.append(run)
        run = []

    for w in words:
        if overlap(w.start, w.end, speech) >= most:
            flush()
            continue
        if run and overlap(run[0].start, w.end, speech) >= most:
            flush()
        run.append(w)
    flush()
    return runs


SLIP_SECONDS, SLIP_WORDS = 8, 3


def mend_slips(silent: list[Word], others: list[Word], speech: list[Speech], most: float = SILENT) -> dict[Word, Word]:
    size = len(silent)
    if size < SLIP_WORDS:
        return {}
    keys = [normalise(w.text) for w in silent]
    for i in range(len(others) - size + 1):
        run = others[i : i + size]
        if abs(run[0].start - silent[0].start) > SLIP_SECONDS or [normalise(w.text) for w in run] != keys:
            continue
        if any(overlap(w.start, w.end, speech) < most for w in run):
            continue
        return {w: replace(w, start=r.start, end=r.end) for w, r in zip(silent, run)}
    return {}


def _mend(words: list[Word], others: list[Word], speech: list[Speech]) -> list[Word]:
    moved: dict[Word, Word] = {}
    for run in silence_check(words, speech):
        moved.update(mend_slips(run, others, speech))
    return sorted((moved.get(w, w) for w in words), key=lambda w: w.start) if moved else words


def _round(n: float) -> float:
    return math.floor(n * 1000 + 0.5) / 1000


def build_spans(a: list[Word], b: list[Word], speech: list[Speech]) -> tuple[list[Word], list[dict]]:
    """The agreed words, and every span to listen to again."""
    a, b = _mend(a, b, speech), _mend(b, a, speech)
    heard: set[Word] = set()
    for op in align(a, b):
        words = [*op.a, *op.b]
        if op.op == "both" and any(overlap(w.start, w.end, speech) >= SILENT for w in words):
            heard.update(words)
    runs = [r for words in (a, b) for r in silence_check([w for w in words if w not in heard], speech)]

    # Every word over silence belongs to one region. None may fall between two, or it would be gone from the transcript.
    regions: list[Region] = []
    silent: dict[Word, Region] = {}
    for run in sorted(runs, key=lambda r: r[0].start):
        end = max(w.end for w in run)
        if regions and run[0].start < regions[-1].end:
            regions[-1].end = max(regions[-1].end, end)
        else:
            regions.append(Region(run[0].start, end, [], []))
        silent.update((w, regions[-1]) for w in run)
    for words, side in ((a, "a"), (b, "b")):
        for w in words:
            if w in silent:
                getattr(silent[w], side).append(w)

    ops = align([w for w in a if w not in silent], [w for w in b if w not in silent])
    disputed = disputes(ops)
    inside = {w for r in disputed for w in r.a}
    agreed = [w for op in ops if op.op == "both" for w in op.a if w not in inside]
    unheard = [
        Region(s.start, s.end, [], []) for s in speech
        if s.end - s.start >= 1.5 and not any(w.start < s.end and w.end > s.start for w in [*a, *b])
    ]
    found = [("disputed", r) for r in disputed] + [("no_speech", r) for r in regions] + [("unheard", r) for r in unheard]
    found.sort(key=lambda f: _round(f[1].start))
    spans = [
        {
            "id": f"s{i + 1}", "kind": kind, "start": _round(r.start), "end": _round(r.end),
            "a": [vars(w) for w in r.a], "b": [vars(w) for w in r.b],
            "label": None, "decision": None, "listenedSeconds": 0,
        }
        for i, (kind, r) in enumerate(found)
    ]
    return agreed, spans
