"""Finds where somebody is speaking, with the same Silero model and settings as the website."""

from __future__ import annotations

from pathlib import Path

import numpy as np
import onnxruntime as ort

from .rules import Speech

RATE, WINDOW, CONTEXT = 16000, 512, 64
THRESHOLD, MIN_SPEECH, MIN_SILENCE, PAD = 0.5, RATE * 0.25, RATE * 0.3, RATE * 0.03
MODEL = Path(__file__).resolve().parents[2] / "lib" / "vad" / "silero_vad.onnx"


def probabilities(samples: np.ndarray) -> list[float]:
    options = ort.SessionOptions()
    options.intra_op_num_threads = options.inter_op_num_threads = 1
    model = ort.InferenceSession(str(MODEL), options, providers=["CPUExecutionProvider"])
    state, context, out = np.zeros((2, 1, 128), np.float32), np.zeros(CONTEXT, np.float32), []
    for at in range(0, len(samples), WINDOW):
        window = np.zeros(CONTEXT + WINDOW, np.float32)
        part = samples[at : at + WINDOW]
        window[:CONTEXT], window[CONTEXT : CONTEXT + len(part)] = context, part
        p, state = model.run(["output", "stateN"], {"input": window[None], "state": state, "sr": np.array(RATE, np.int64)})
        out.append(float(p[0][0]))
        context = window[-CONTEXT:]
    return out


def segments(chances: list[float], total: int) -> list[Speech]:
    raw: list[tuple[int, int]] = []
    start = quiet = -1
    for i, p in enumerate(chances):
        at = i * WINDOW
        if p >= THRESHOLD:
            quiet = -1
            start = at if start < 0 else start
        elif p < THRESHOLD - 0.15 and start >= 0:
            quiet = at if quiet < 0 else quiet
            if at - quiet >= MIN_SILENCE:
                if quiet - start > MIN_SPEECH:
                    raw.append((start, quiet))
                start = quiet = -1
    if start >= 0 and total - start > MIN_SPEECH:
        raw.append((start, total))
    out = []
    for i, (s, e) in enumerate(raw):
        before = raw[i - 1][1] if i else float("-inf")
        after = raw[i + 1][0] if i + 1 < len(raw) else float("inf")
        out.append(Speech(max(0, s - min(PAD, (s - before) / 2)) / RATE, min(total, e + min(PAD, (after - e) / 2)) / RATE))
    return out


def find_speech(samples: np.ndarray) -> list[Speech]:
    return segments(probabilities(samples), len(samples))
