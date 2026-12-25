import { readFileSync } from "node:fs";
import path from "node:path";
import { PEAKS_PER_SECOND } from "./audio/constants";
import { evidenceSchema, type Evidence } from "./evidence";
import { sessionSchema } from "./server/schema";
import type { Session, Span } from "./types";

export interface Demo { session: Session; peaks: Uint8Array }

const read = (file: string) => readFileSync(path.join(/*turbopackIgnore: true*/ process.cwd(), file), "utf8");

/** Demo sessions, evidence and terminal output are read when the site is built, so no page repeats a number by hand. */
export function readDemo(name: "long" | "pause" | "phone"): Demo {
  const file = JSON.parse(read(`public/demo/${name}/session.json`)) as { session: unknown; peaks: string };
  return { session: sessionSchema.parse(file.session), peaks: Uint8Array.from(Buffer.from(file.peaks, "base64")) };
}

export const readEvidence = (): Evidence => evidenceSchema.parse(JSON.parse(read("public/evidence/results.json")));

export const readLocalRun = (): string => read("content/local-run.txt").trimEnd();

/** The part of a session between two times, with its own times kept so the full audio still lines up. */
export function excerpt({ session, peaks }: Demo, from: number, to: number) {
  const inside = (x: { start: number; end: number }) => x.start >= from && x.end <= to;
  return {
    agreed: session.agreed.filter(inside), spans: session.spans.filter(inside),
    speech: session.speech.filter((s) => s.end > from && s.start < to),
    level: peaks.subarray(Math.floor(from * PEAKS_PER_SECOND), Math.ceil(to * PEAKS_PER_SECOND)),
  };
}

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
