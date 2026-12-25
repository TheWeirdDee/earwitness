# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy>=2.2,<3", "pillow>=12,<13"]
# ///
"""Draws the sound on the home page from the demo recordings themselves.

uv run scripts/art/spectrogram.py <audio> <from> <to> <heat|cold> <out.webp> [highest frequency]
Time runs left to right with no margin, so a word sits at its own second at any width.
"""

import glob
import subprocess
import sys

import numpy as np
from PIL import Image

RATE, WIDTH, HEIGHT = 16000, 2400, 760
RAMPS = {
    "heat": [(0, "0c0a09"), (0.3, "1d0b08"), (0.52, "6b150a"), (0.72, "d9341a"), (0.88, "ff8a4a"), (1, "fff1dc")],
    "cold": [(0, "0c0a09"), (0.3, "0b1022"), (0.52, "1a2f6b"), (0.72, "3f68cf"), (0.88, "93b3ff"), (1, "f4f1ea")],
}

audio, start, end, ramp, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4], sys.argv[5]
highest = float(sys.argv[6]) if len(sys.argv) > 6 else 4200
ffmpeg = glob.glob("node_modules/ffmpeg-static/ffmpeg*")[0]
window, pad = 640, 0.05
raw = subprocess.run(
    [ffmpeg, "-v", "error", "-ss", str(start - pad), "-t", str(end - start + 2 * pad), "-i", audio, "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"],
    check=True, capture_output=True,
).stdout
sound = np.frombuffer(raw, np.int16).astype(np.float64) / 32768
centres = (np.linspace(0, end - start, WIDTH) + pad) * RATE
frames = np.stack([np.pad(sound, window)[int(c) + window // 2 : int(c) + window // 2 + window] for c in centres]) * np.hanning(window)
power = 20 * np.log10(np.abs(np.fft.rfft(frames, 4096))[:, : int(highest / RATE * 4096)] + 1e-7)
rows = np.linspace(power.shape[1] - 1, 0, HEIGHT)
image = np.stack([np.interp(rows[::-1], np.arange(power.shape[1]), column)[::-1] for column in power], axis=1)
# One loudness scale for the whole picture, so quiet stays black.
high = np.percentile(image, 99.7)
level = np.clip((image - (high - 58)) / 58, 0, 1) ** 1.25
level = np.clip(level + np.random.default_rng(7).normal(0, 0.022, level.shape) * (0.35 + level), 0, 1)
stops = RAMPS[ramp]
colour = np.stack([np.interp(level, [p for p, _ in stops], [int(h[i : i + 2], 16) for _, h in stops]) for i in (0, 2, 4)], axis=-1)
Image.fromarray(colour.astype(np.uint8)).save(out, quality=72, method=6)
