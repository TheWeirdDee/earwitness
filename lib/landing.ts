import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { evidenceSchema, type Evidence } from "./evidence";
import { sessionSchema } from "./schema";
import type { Session, Span } from "./types";

export interface Demo { session: Session; peaks: Uint8Array }

const read = (file: string) => readFileSync(path.join(/*turbopackIgnore: true*/ process.cwd(), file), "utf8");

/**
 * Demo sessions, evidence and terminal output are read when the site is built, so their numbers can't go stale.
 * The few that content/copy.ts writes in words are checked against the same files by tests/copy.test.ts.
 */
export function readDemo(name: "long" | "pause" | "phone"): Demo {
  const file = JSON.parse(read(`public/demo/${name}/session.json`)) as { session: unknown; peaks: string };
  return { session: sessionSchema.parse(file.session), peaks: Uint8Array.from(Buffer.from(file.peaks, "base64")) };
}

export const readEvidence = (): Evidence => evidenceSchema.parse(JSON.parse(read("public/evidence/results.json")));

const heard = z.object({ from: z.number(), to: z.number(), level: z.array(z.number()) });
export type Sound = z.infer<typeof heard>;

/** The close-up waveforms, measured from the demo recordings by `pnpm sound`. */
export const readSound = () => z.object({ phone: heard, pause: heard }).parse(JSON.parse(read("content/sound.json")));

/** Upright strokes for a stretch of sound on a 1000 by 100 canvas. The second path holds the strokes inside the marked times. */
export function strokes({ from, to, level }: Sound, bars: number, marked: ReadonlyArray<{ start: number; end: number }> = []): { quiet: string; loud: string } {
  const out = { quiet: "", loud: "" }, per = level.length / bars;
  for (let i = 0; i < bars; i++) {
    const loudest = Math.max(0, ...level.slice(Math.floor(i * per), Math.floor((i + 1) * per))), half = Math.max(1, (loudest / 100) ** 0.8 * 47);
    const middle = (i + 0.5) / bars, t = from + middle * (to - from);
    out[marked.some((m) => t >= m.start && t <= m.end) ? "loud" : "quiet"] += `M${(middle * 1000).toFixed(1)} ${(50 - half).toFixed(1)}V${(50 + half).toFixed(1)}`;
  }
  return out;
}

export const readLocalRun = (): string => read("content/local-run.txt").trimEnd();

export function spanAt(spans: readonly Span[], time: number): Span {
  const span = spans.find((s) => s.start <= time && s.end >= time);
  if (!span) throw new Error(`The demo has no flagged span at ${time} s`);
  return span;
}

/** A waveform as one path of upright strokes, for pages that need a picture and no player. */
export function wavePath(peaks: Uint8Array, bars: number, width: number, height: number, loudest?: number): string {
  const per = peaks.length / bars, sizes = Array.from({ length: bars }, (_, i) => {
    const part = peaks.subarray(Math.floor(i * per), Math.max(Math.floor(i * per) + 1, Math.floor((i + 1) * per)));
    return part.reduce((n, p) => n + p, 0) / Math.max(1, part.length);
  });
  const top = loudest ?? ([...sizes].sort((a, b) => a - b)[Math.floor(bars * 0.98)] || 1);
  return sizes.map((size, i) => {
    const half = Math.max(0.6, Math.min(1, size / top) * (height / 2 - 1)), x = ((i + 0.5) / bars) * width;
    return `M${x.toFixed(1)} ${(height / 2 - half).toFixed(1)}V${(height / 2 + half).toFixed(1)}`;
  }).join("");
}
