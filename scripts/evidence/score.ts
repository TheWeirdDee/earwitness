import { normalise } from "../../lib/align/normalise";
import type { Word } from "../../lib/types";
import spelling from "./spelling.json";

export interface ScoredError { kind: "substituted" | "missing" | "added"; reference: string; draft: string; from: number; to: number }
export interface Score { words: number; errors: ScoredError[] }

interface Token { text: string; start: number; end: number }

const american = new Map(Object.entries(spelling));

/**
 * "colour" and "color" are one word, and so are "Ségou" and "Segou". spelling.json is the list OpenAI
 * publishes with Whisper for scoring transcripts (whisper/normalizers/english.json, MIT).
 */
const same = (x: string, y: string) => x === y || plain(x) === plain(y);
const plain = (token: string) => american.get(token) ?? token.normalize("NFD").replaceAll(/\p{M}/gu, "");

const tokens = (words: readonly Word[]): Token[] =>
  words.flatMap((w) => normalise(w.text).split(" ").filter(Boolean).map((text) => ({ text, start: w.start, end: w.end })));

/**
 * Word errors against a human transcript, by the usual edit distance over normalised words.
 * A missing word has no time of its own, so it gets the gap between its neighbours in the draft.
 */
export function score(reference: string, draft: readonly Word[], from: number, to: number): Score {
  const r = reference.split(/\s+/).flatMap((w) => normalise(w).split(" ")).filter(Boolean), d = tokens(draft);
  const w = d.length + 1, cost = new Uint16Array((r.length + 1) * w);
  const at = (i: number, j: number) => cost[i * w + j] ?? 0;
  for (let i = 0; i <= r.length; i++) {
    for (let j = 0; j <= d.length; j++) {
      cost[i * w + j] = i === 0 ? j : j === 0 ? i
        : Math.min(at(i - 1, j - 1) + (same(r[i - 1] ?? "", d[j - 1]?.text ?? "") ? 0 : 1), at(i - 1, j) + 1, at(i, j - 1) + 1);
    }
  }
  const errors: ScoredError[] = [];
  let i = r.length, j = d.length;
  while (i > 0 || j > 0) {
    const ref = r[i - 1] ?? "", word = d[j - 1];
    if (i > 0 && j > 0 && word && at(i, j) === at(i - 1, j - 1) + (same(ref, word.text) ? 0 : 1)) {
      if (!same(ref, word.text)) errors.push({ kind: "substituted", reference: ref, draft: word.text, from: word.start, to: word.end });
      i--;
      j--;
    } else if (j > 0 && word && at(i, j) === at(i, j - 1) + 1) {
      errors.push({ kind: "added", reference: "", draft: word.text, from: word.start, to: word.end });
      j--;
    } else {
      errors.push({ kind: "missing", reference: ref, draft: "", from: d[j - 1]?.end ?? from, to: d[j]?.start ?? to });
      i--;
    }
  }
  return { words: r.length, errors: errors.reverse() };
}
