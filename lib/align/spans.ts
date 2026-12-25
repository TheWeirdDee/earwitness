import type { SpeechSegment, Word } from "../types";
import type { Op } from "./align";

export interface TimedSpan { start: number; end: number; a: Word[]; b: Word[] }

export const MERGE_GAP = 0.6;

/** Consecutive non-matching ops form a span. Spans closer than the merge gap join, keeping the agreed words between. */
export function spans(ops: readonly Op[], mergeGap = MERGE_GAP): TimedSpan[] {
  const out: TimedSpan[] = [];
  let between: { a: Word[]; b: Word[] } = { a: [], b: [] };
  for (const op of ops) {
    if (op.op === "both") {
      between.a.push(...op.a);
      between.b.push(...op.b);
      continue;
    }
    const words = [...op.a, ...op.b];
    const start = Math.min(...words.map((w) => w.start)), end = Math.max(...words.map((w) => w.end));
    const last = out.at(-1);
    const adjacent = between.a.length === 0 && between.b.length === 0;
    if (last && (adjacent || start - last.end <= mergeGap)) {
      last.a.push(...between.a, ...op.a);
      last.b.push(...between.b, ...op.b);
      last.end = Math.max(last.end, end);
      last.start = Math.min(last.start, start);
    } else out.push({ start, end, a: [...op.a], b: [...op.b] });
    between = { a: [], b: [] };
  }
  return out;
}

export function overlap(start: number, end: number, speech: readonly SpeechSegment[]): number {
  if (end <= start) return speech.some((s) => s.start <= start && start <= s.end) ? 1 : 0;
  let covered = 0;
  for (const s of speech) covered += Math.max(0, Math.min(end, s.end) - Math.max(start, s.start));
  return covered / (end - start);
}

/** Runs of words that sit over no speech, whoever wrote them. */
export function silenceCheck(
  words: readonly Word[], speech: readonly SpeechSegment[], maxOverlap = 0.2, minSeconds = 0.5,
): Array<{ start: number; end: number; words: Word[] }> {
  const runs: Array<{ start: number; end: number; words: Word[] }> = [];
  let run: Word[] = [];
  const flush = () => {
    const first = run[0], last = run.at(-1);
    if (first && last && last.end - first.start >= minSeconds) {
      runs.push({ start: first.start, end: last.end, words: run });
    }
    run = [];
  };
  for (const w of words) {
    if (overlap(w.start, w.end, speech) >= maxOverlap) { flush(); continue; }
    const first = run[0];
    // Real speech between two silent words ends the run.
    if (first && overlap(first.start, w.end, speech) >= maxOverlap) flush();
    run.push(w);
  }
  flush();
  return runs;
}

/** Speech long enough to matter with no word from either recogniser. */
export function unheard(speech: readonly SpeechSegment[], words: readonly Word[], minSeconds = 1.5): SpeechSegment[] {
  return speech.filter((s) =>
    s.end - s.start >= minSeconds && !words.some((w) => w.start < s.end && w.end > s.start));
}
