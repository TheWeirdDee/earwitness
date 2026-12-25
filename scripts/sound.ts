/** Measures the two stretches of audio the home page draws, 80 levels a second. Run: pnpm sound */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import ffmpeg from "ffmpeg-static";

const RATE = 16_000, PER_SECOND = 80;
const parts = { phone: { file: "public/demo/phone/audio.m4a", from: 200, to: 210 }, pause: { file: "public/demo/pause/audio.m4a", from: 5.6, to: 17.6 } };

const measured = Object.entries(parts).map(([name, { file, from, to }]) => {
  const raw = execFileSync(ffmpeg ?? "ffmpeg", ["-v", "error", "-ss", String(from), "-t", String(to - from), "-i", file, "-ac", "1", "-ar", String(RATE), "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  const samples = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4), size = RATE / PER_SECOND;
  const peaks = Array.from({ length: Math.floor(samples.length / size) }, (_, i) => samples.subarray(i * size, (i + 1) * size).reduce((top, s) => Math.max(top, Math.abs(s)), 0));
  const loudest = Math.max(...peaks);
  return [name, { from, to, level: peaks.map((p) => Math.round((p / loudest) * 100)) }] as const;
});
writeFileSync("content/sound.json", `${JSON.stringify(Object.fromEntries(measured))}\n`);
