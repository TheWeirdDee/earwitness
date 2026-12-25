"""Draws the site's pictures: spectrograms of the example recordings, in the site's colours.

Time runs left to right, low sounds are at the bottom, and louder is brighter. Nothing is added or painted in.
Run: python scripts/pictures.py   (needs numpy and Pillow)
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
FFMPEG = ROOT / "node_modules/ffmpeg-static" / ("ffmpeg.exe" if sys.platform == "win32" else "ffmpeg")
RATE = 16_000
STOPS = [(0.0, "101116"), (0.26, "1b1519"), (0.46, "4a201f"), (0.66, "a83e33"), (0.83, "e96a55"), (0.95, "ffb58a"), (1.0, "ffe9cf")]


def sound(name: str, start: float, end: float) -> np.ndarray:
    raw = subprocess.run([FFMPEG, "-v", "error", "-ss", str(start), "-t", str(end - start), "-i", ROOT / f"public/demo/{name}/audio.m4a", "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def draw(out: str, name: str, start: float, end: float, columns: int, size: tuple[int, int], top_hz: int = 3800, rows: int = 150, floor: float = 46) -> None:
    x, width = sound(name, start, end), 1024
    x = np.pad(x, width // 2)
    at = np.linspace(0, len(x) - width, columns).astype(int)
    frames = np.stack([x[i:i + width] for i in at]) * np.hanning(width)
    power = np.abs(np.fft.rfft(frames, 2048)) ** 2
    # Rows spaced the way hearing is, so voices fill the picture.
    mel = np.linspace(2595 * np.log10(1 + 70 / 700), 2595 * np.log10(1 + top_hz / 700), rows)
    bins = 700 * (10 ** (mel / 2595) - 1) * 2048 / RATE
    low = np.floor(bins).astype(int)
    part = power[:, low] * (1 - (bins - low)) + power[:, low + 1] * (bins - low)
    level = 10 * np.log10(part + 1e-10) + np.linspace(0, 9, rows)
    peak = np.percentile(level, 99.6)
    level = np.clip((level - (peak - floor)) / floor, 0, 1) ** 1.25
    where = [s for s, _ in STOPS]
    rgb = [[int(c[i:i + 2], 16) for i in (0, 2, 4)] for _, c in STOPS]
    picture = np.stack([np.interp(level.T[::-1], where, [c[k] for c in rgb]) for k in range(3)], -1).astype(np.uint8)
    file = ROOT / f"public/sound/{out}.webp"
    Image.fromarray(picture).resize(size, Image.BICUBIC).save(file, quality=62, method=6)
    print(out, file.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    close = json.loads((ROOT / "content/sound.json").read_text())
    draw("sentence", "phone", 203.1, 206.97, 420, (1680, 720), rows=190)
    draw("pause", "pause", close["pause"]["from"], close["pause"]["to"], 520, (1680, 600), rows=170)
    draw("phone", "phone", 0, 261, 760, (1680, 420), rows=120)
    draw("long", "long", 0, 3502, 900, (1800, 420), rows=110)
    for out, start, end in (("moment-1", 67.4, 71.6), ("moment-2", 95.4, 99.2), ("moment-3", 131, 135)):
        draw(out, "phone", start, end, 260, (900, 300), rows=130)
