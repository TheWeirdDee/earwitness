import type { SpeechSegment, Word } from "../types";

export interface Chunk { start: number; seconds: number; a: Word[]; b: Word[]; speech: SpeechSegment[] }
export interface Stitched { a: Word[]; b: Word[]; speech: SpeechSegment[] }

/** Recognisers guess at words cut off by the end of a part, so the cut stays clear of both edges. */
const EDGE = 1;

const shiftWord = (w: Word, by: number): Word => ({ ...w, start: w.start + by, end: w.end + by });

/** The middle of the longest silence in the overlap, or the overlap's midpoint. */
export function cutPoint(from: number, to: number, speech: readonly SpeechSegment[]): number {
  const middle = (from + to) / 2;
  const lo = Math.min(from + EDGE, middle), hi = Math.max(to - EDGE, middle);
  let best = 0, cut = middle, quietFrom = lo;
  const consider = (until: number) => {
    if (until - quietFrom > best) {
      best = until - quietFrom;
      cut = (quietFrom + until) / 2;
    }
  };
  for (const s of [...speech].sort((x, y) => x.start - y.start)) {
    if (s.end <= lo || s.start >= hi) continue;
    consider(s.start);
    quietFrom = Math.max(quietFrom, s.end);
  }
  consider(hi);
  return cut;
}

/** Joins parts whose times start at zero into one timeline. */
export function stitch(chunks: readonly Chunk[]): Stitched {
  const ordered = [...chunks].sort((x, y) => x.start - y.start);
  const cuts = ordered.slice(1).map((next, i) => {
    const previous = ordered[i];
    const end = previous ? previous.start + previous.seconds : next.start;
    const speech = (previous?.speech ?? []).map((s) => ({ start: s.start + (previous?.start ?? 0), end: s.end + (previous?.start ?? 0) }));
    return end > next.start ? cutPoint(next.start, end, speech) : next.start;
  });
  const out: Stitched = { a: [], b: [], speech: [] };
  ordered.forEach((chunk, i) => {
    const from = cuts[i - 1] ?? -Infinity, to = cuts[i] ?? Infinity;
    const mine = (w: Word) => (w.start + w.end) / 2 >= from && (w.start + w.end) / 2 < to;
    out.a.push(...chunk.a.map((w) => shiftWord(w, chunk.start)).filter(mine));
    out.b.push(...chunk.b.map((w) => shiftWord(w, chunk.start)).filter(mine));
    for (const s of chunk.speech) {
      const start = Math.max(from, s.start + chunk.start), end = Math.min(to, s.end + chunk.start);
      if (end <= start) continue;
      const last = out.speech.at(-1);
      if (last && start - last.end < 0.05) last.end = Math.max(last.end, end);
      else out.speech.push({ start, end });
    }
  });
  return out;
}
