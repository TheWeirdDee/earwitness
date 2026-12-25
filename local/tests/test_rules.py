import json
from pathlib import Path

import pytest

from earwitness_local.cli import flagged, peaks
from earwitness_local.listen import cuts, words_from_tokens
from earwitness_local.rules import Speech, Word, build_spans, normalise
from earwitness_local.speech import segments

FIXTURE = json.loads((Path(__file__).parents[2] / "tests" / "fixtures" / "rules.json").read_text(encoding="utf-8"))


@pytest.mark.parametrize(("word", "form"), FIXTURE["normalise"])
def test_compares_words_like_the_website(word, form):
    assert normalise(word) == form


def test_finds_the_same_speech():
    vad = FIXTURE["vad"]
    assert [vars(s) for s in segments(vad["probabilities"], vad["samples"])] == vad["segments"]


@pytest.mark.parametrize("case", FIXTURE["sessions"], ids=lambda c: c["name"])
def test_marks_the_same_spans(case):
    agreed, spans = build_spans([Word(**w) for w in case["a"]], [Word(**w) for w in case["b"]], [Speech(**s) for s in case["speech"]])
    assert [vars(w) for w in agreed] == case["agreed"]
    assert spans == case["spans"]


def test_joins_pieces_into_words_and_keeps_commas_out_of_the_timing():
    words = words_from_tokens([" We", " walk", "ed", ",", " home"], [0.0, 0.3, 0.5, 2.0, 2.4], [0.2] * 5, 10)
    assert [w.text for w in words] == ["We", "walked,", "home"]
    assert words[1].end == pytest.approx(10.7)


def test_cuts_long_audio_in_its_pauses():
    parts = cuts([Speech(0, 20), Speech(22, 41), Speech(41.2, 70)], 70)
    assert parts[0] == (0, 21)
    assert parts[-1][1] == 70
    assert all(end - start <= 30 for start, end in parts)
    assert all(x[1] == y[0] for x, y in zip(parts, parts[1:]))


def test_counts_overlapping_spans_once():
    assert flagged([{"start": 5, "end": 6}, {"start": 6.5, "end": 8}], 60) == 5


def test_measures_loudness_in_bytes():
    import base64

    import numpy as np

    samples = np.zeros(1280, np.int16)
    samples[700] = -32768
    assert list(base64.b64decode(peaks(samples))) == [0, 255]
