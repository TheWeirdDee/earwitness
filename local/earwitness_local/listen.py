"""Reads the audio and runs the two recognisers over it."""

from __future__ import annotations

import os
from pathlib import Path

import av
import numpy as np

from .rules import Speech, Word
from .speech import RATE

RECOGNISERS = {"a": "Whisper small.en", "b": "NVIDIA Parakeet TDT 0.6B v2", "vad": "Silero VAD"}
PART = 30  # seconds of audio Parakeet hears at once
THREADS = os.cpu_count() or 4


def read_audio(path: Path) -> np.ndarray:
    """16 kHz mono 16-bit samples from anything FFmpeg can open."""
    parts: list[np.ndarray] = []
    with av.open(str(path)) as file:
        if not file.streams.audio:
            raise ValueError("no audio")
        resampler = av.AudioResampler(format="s16", layout="mono", rate=RATE)
        for frame in file.decode(audio=0):
            parts += [r.to_ndarray().reshape(-1) for r in resampler.resample(frame)]
        parts += [r.to_ndarray().reshape(-1) for r in resampler.resample(None)]
    if not parts:
        raise ValueError("no audio")
    return np.concatenate(parts)


def whisper(samples: np.ndarray, folder: Path) -> list[Word]:
    from faster_whisper import WhisperModel

    model = WhisperModel(str(folder), device="cpu", compute_type="int8", cpu_threads=THREADS, local_files_only=True)
    found, _ = model.transcribe(samples, language="en", word_timestamps=True, condition_on_previous_text=False)
    return [
        Word(w.word.strip(), float(w.start), float(w.end), float(w.probability))
        for segment in found for w in segment.words or [] if w.word.strip()
    ]


def cuts(speech: list[Speech], seconds: float, longest: float = PART) -> list[tuple[float, float]]:
    """Parts no longer than `longest`, each ending in the middle of the longest pause in its second half."""
    out, start = [], 0.0
    while seconds - start > longest:
        low, high = start + longest / 2, start + longest
        best, cut, quiet = 0.0, high, low
        for s in [*(s for s in speech if s.end > low and s.start < high), Speech(high, high)]:
            if s.start - quiet > best:
                best, cut = s.start - quiet, (s.start + quiet) / 2
            quiet = max(quiet, s.end)
        out.append((start, cut))
        start = cut
    out.append((start, seconds))
    return out


def words_from_tokens(tokens: list[str], times: list[float], lengths: list[float], shift: float) -> list[Word]:
    """Parakeet answers in pieces of words. A piece that begins with a space begins a word."""
    out: list[Word] = []
    for token, time, length in zip(tokens, times, lengths):
        text, start, end = token.replace("\u2581", " "), shift + time, shift + time + length
        if out and not text.startswith(" "):
            out[-1].text += text.strip()
            # A closing comma or full stop is timed after the pause, so it never stretches the word.
            if any(c.isalnum() for c in text):
                out[-1].end = end
        elif text.strip():
            out.append(Word(text.strip(), start, end))
    return out


def parakeet(samples: np.ndarray, folder: Path, speech: list[Speech]) -> list[Word]:
    import sherpa_onnx

    model = sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=str(folder / "encoder.int8.onnx"), decoder=str(folder / "decoder.int8.onnx"), joiner=str(folder / "joiner.int8.onnx"),
        tokens=str(folder / "tokens.txt"), num_threads=THREADS, model_type="nemo_transducer",
    )
    out: list[Word] = []
    for start, end in cuts(speech, len(samples) / RATE):
        stream = model.create_stream()
        stream.accept_waveform(RATE, samples[int(start * RATE) : int(end * RATE)])
        model.decode_stream(stream)
        result = stream.result
        out += words_from_tokens(result.tokens, result.timestamps, result.durations, start)
    return out
