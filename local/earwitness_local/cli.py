"""earwitness-local interview.m4a writes interview.earwitness.json beside the recording."""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import secrets
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from itertools import chain, count
from pathlib import Path

import numpy as np

from .listen import RECOGNISERS, parakeet, read_audio, whisper
from .models import parakeet_folder, whisper_folder
from .rules import Speech, Word, build_spans
from .speech import RATE, find_speech

PEAKS_PER_SECOND = 25


def peaks(samples: np.ndarray) -> str:
    """Loudest sample in each 40 ms, as one byte."""
    size = RATE // PEAKS_PER_SECOND
    loud = np.abs(np.pad(samples, (0, -len(samples) % size)).astype(np.int32)).reshape(-1, size).max(axis=1)
    return base64.b64encode(np.minimum(255, loud >> 7).astype(np.uint8).tobytes()).decode()


def fingerprint(path: Path) -> str:
    """SHA-256 of the recording, so the review page can tell it from another one of the same length."""
    # Opening the file a person names on their own computer is this command's whole job.
    with path.open("rb") as file:  # NOSONAR
        return hashlib.file_digest(file, "sha256").hexdigest()


def free_name(recording: Path) -> Path:
    """Where to write. An earlier result may hold saved decisions, so nothing is ever written over."""
    names = (recording.with_name(f"{recording.stem}{extra}.earwitness.json") for extra in chain([""], (f"-{n}" for n in count(2))))
    return next(name for name in names if not name.exists())


def compare(a: list[Word], b: list[Word], speech: list[Speech], samples: np.ndarray) -> dict:
    agreed, spans = build_spans(a, b, speech)
    return {
        "session": {
            "id": secrets.token_hex(16), "source": "local", "durationSeconds": len(samples) / RATE,
            "recognisers": RECOGNISERS, "speech": [vars(s) for s in speech], "agreed": [vars(w) for w in agreed], "spans": spans,
            "expiresAt": None, "createdAt": datetime.now(timezone.utc).isoformat(),
        },
        "peaks": peaks(samples),
    }


def flagged(spans: list[dict], seconds: float, pad: float = 1) -> float:
    """Seconds to listen to again, with a second either side, counted once where they meet."""
    total = until = 0.0
    for s in spans:
        start, end = max(until, s["start"] - pad), min(seconds, s["end"] + pad)
        total += max(0.0, end - start)
        until = max(until, end)
    return total


def clock(seconds: float) -> str:
    return f"{int(seconds + 0.5) // 60} min {int(seconds + 0.5) % 60:02d} s"


@contextmanager
def step(name: str):
    began = time.monotonic()
    print(f"  {name:<34}", end="", flush=True)
    yield
    print(f"done, {time.monotonic() - began:.0f} s", flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(prog="earwitness-local", description="Two recognisers transcribe a recording on this computer. Nothing is uploaded.")
    parser.add_argument("audio", type=Path, help="the recording, in any format FFmpeg reads")
    path: Path = parser.parse_args().audio
    if not path.is_file():
        raise SystemExit(f"There is no file at {path}")
    folders = whisper_folder(), parakeet_folder()
    print(f"Earwitness, on this computer. {path.name}")
    with step("Reading the audio"):
        try:
            samples = read_audio(path)
        except (OSError, ValueError):
            print()
            raise SystemExit("That isn't an audio file we can read.") from None
    sound = samples.astype(np.float32) / 32768
    with step("Finding silence"):
        speech = find_speech(sound)
    with step(f"Recogniser A ({RECOGNISERS['a']})"):
        a = whisper(sound, folders[0])
    with step("Recogniser B (Parakeet)"):
        b = parakeet(sound, folders[1], speech)
    with step("Comparing"):
        result = compare(a, b, speech, samples) | {"sha256": fingerprint(path)}
    out = free_name(path)
    out.write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
    spans, seconds = result["session"]["spans"], result["session"]["durationSeconds"]
    print(f"{len(spans)} spans to check. Re-listen to {clock(flagged(spans, seconds))} of {clock(seconds)}.")
    print(f"Wrote {out.name}. Open it with the recording at /local.")


if __name__ == "__main__":
    main()
