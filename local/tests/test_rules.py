import json
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

import pytest

from earwitness_local.cli import flagged, free_name, peaks
from earwitness_local.listen import cuts, words_from_tokens
from earwitness_local.models import _download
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


def test_never_writes_over_an_earlier_result(tmp_path):
    recording = tmp_path / "interview.m4a"
    assert free_name(recording).name == "interview.earwitness.json"
    free_name(recording).write_text("decisions")
    assert free_name(recording).name == "interview-2.earwitness.json"
    free_name(recording).write_text("more decisions")
    assert free_name(recording).name == "interview-3.earwitness.json"


@pytest.fixture
def flaky():
    """A server that drops the line halfway through the first answer."""
    body, asked = bytes(range(256)) * 40, []

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            asked.append(self.headers.get("Range"))
            start = int((asked[-1] or "bytes=0-")[6:-1])
            if start >= len(body):
                self.send_error(416)
                return
            self.send_response(206 if asked[-1] else 200)
            self.send_header("Content-Length", str(len(body) - start))
            self.end_headers()
            self.wfile.write(body[start : 5000 if len(asked) == 1 else None])

        def log_message(self, *_):
            pass

    server = HTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_port}/model", body, asked
    server.shutdown()


def test_a_dropped_download_carries_on_where_it_stopped(tmp_path, flaky):
    url, body, asked = flaky
    _download(url, tmp_path / "model.bz2", wait=0)
    assert (tmp_path / "model.bz2").read_bytes() == body
    assert asked == [None, "bytes=5000-"]


def test_a_download_with_no_connection_says_so_after_three_tries(tmp_path, monkeypatch):
    tries = []

    def nothing(*_, **__):
        tries.append(1)
        raise OSError("no network")

    monkeypatch.setattr("urllib.request.urlopen", nothing)
    with pytest.raises(SystemExit, match="no network"):
        _download("https://nowhere.invalid/model", tmp_path / "model.bz2", wait=0)
    assert len(tries) == 3


def test_a_download_that_had_already_arrived_is_used(tmp_path, flaky):
    url, body, _ = flaky
    (tmp_path / "model.part").write_bytes(body)
    _download(url, tmp_path / "model.bz2", wait=0)
    assert (tmp_path / "model.bz2").read_bytes() == body
