import type { Word } from "../types";
import { normalise, weightyTokens } from "./normalise";

export type Op =
  | { op: "both" | "differ"; a: Word[]; b: Word[] }
  | { op: "onlyA"; a: Word[]; b: [] }
  | { op: "onlyB"; a: []; b: Word[] };

export interface AlignOptions { tolerance: number }
export const ALIGN_DEFAULTS: AlignOptions = { tolerance: 1.5 };

interface Token { text: string; word: number; start: number; end: number }

function tokenise(words: readonly Word[]): Token[] {
  const out: Token[] = [];
  words.forEach((w, word) => {
    for (const text of normalise(w.text).split(" ")) {
      if (text !== "") out.push({ text, word, start: w.start, end: w.end });
    }
  });
  return out;
}

const gap = (x: Token, y: Token) => Math.abs((x.start + x.end) / 2 - (y.start + y.end) / 2);

/**
 * Global alignment over normalised tokens. Returns matched token pairs in order.
 * Lexicographic goal: most matches, then least total clock distance between them.
 */
function matchTokens(a: Token[], b: Token[], tolerance: number): Array<[number, number]> {
  const n = a.length, m = b.length, w = m + 1;
  // One match is worth more than any possible sum of clock distances.
  const reward = (Math.min(n, m) + 1) * (tolerance + 1);
  const score = new Float64Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      let best = Math.max(score[(i + 1) * w + j] ?? 0, score[i * w + j + 1] ?? 0);
      const x = a[i], y = b[j];
      if (x && y && x.text === y.text && gap(x, y) <= tolerance) {
        best = Math.max(best, (score[(i + 1) * w + j + 1] ?? 0) + reward - gap(x, y));
      }
      score[i * w + j] = best;
    }
  }
  const pairs: Array<[number, number]> = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    const x = a[i], y = b[j], here = score[i * w + j] ?? 0;
    if (!x || !y) break;
    if (x.text === y.text && gap(x, y) <= tolerance &&
        Math.abs(here - ((score[(i + 1) * w + j + 1] ?? 0) + reward - gap(x, y))) < 1e-6) {
      pairs.push([i++, j++]);
    } else if ((score[(i + 1) * w + j] ?? 0) >= (score[i * w + j + 1] ?? 0)) i++;
    else j++;
  }
  return pairs;
}

export function align(a: readonly Word[], b: readonly Word[], options: AlignOptions = ALIGN_DEFAULTS): Op[] {
  const ta = tokenise(a), tb = tokenise(b);
  const pairs = matchTokens(ta, tb, options.tolerance);

  // Words joined through any matched token belong together ("can't" with "can", "not").
  const groups: Array<{ a0: number; a1: number; b0: number; b1: number; matched: number }> = [];
  for (const [i, j] of pairs) {
    const wa = ta[i]?.word ?? 0, wb = tb[j]?.word ?? 0;
    const last = groups.at(-1);
    if (last && (wa <= last.a1 || wb <= last.b1)) {
      last.a1 = Math.max(last.a1, wa);
      last.b1 = Math.max(last.b1, wb);
      last.matched++;
    } else groups.push({ a0: wa, a1: wa, b0: wb, b1: wb, matched: 1 });
  }

  const countA = new Map<number, number>(), countB = new Map<number, number>();
  for (const t of ta) countA.set(t.word, (countA.get(t.word) ?? 0) + 1);
  for (const t of tb) countB.set(t.word, (countB.get(t.word) ?? 0) + 1);
  const tokensIn = (counts: Map<number, number>, from: number, to: number) => {
    let sum = 0;
    for (let k = from; k <= to; k++) sum += counts.get(k) ?? 0;
    return sum;
  };

  const ops: Op[] = [];
  const hasContent = (w: Word) => normalise(w.text) !== "";
  const rest = (ra: Word[], rb: Word[]) => {
    // Words with no comparable content (a lone dash, an "um") are kept in the draft and never disputed.
    const ca = ra.filter(hasContent), cb = rb.filter(hasContent);
    if (ca.length === 0 && ra.length > 0) ops.push({ op: "both", a: ra, b: rb.filter((w) => !hasContent(w)) });
    if (ca.length > 0 && cb.length > 0) ops.push({ op: "differ", a: ra, b: rb });
    else if (ca.length > 0) ops.push({ op: "onlyA", a: ra, b: [] });
    else if (cb.length > 0) ops.push({ op: "onlyB", a: [], b: rb });
  };

  let ia = 0, ib = 0;
  for (const g of groups) {
    rest(a.slice(ia, g.a0), b.slice(ib, g.b0));
    const wa = a.slice(g.a0, g.a1 + 1), wb = b.slice(g.b0, g.b1 + 1);
    const full = tokensIn(countA, g.a0, g.a1) === g.matched && tokensIn(countB, g.b0, g.b1) === g.matched;
    ops.push({ op: full ? "both" : "differ", a: wa, b: wb });
    ia = g.a1 + 1;
    ib = g.b1 + 1;
  }
  rest(a.slice(ia), b.slice(ib));
  return ops.map((op, i) => (isStutter(op, ops[i - 1], ops[i + 1]) ? { op: "both", a: [...op.a], b: [...op.b] } : op));
}

const tokensOf = (words: readonly Word[]) => words.flatMap((w) => normalise(w.text).split(" ")).filter(Boolean);

/** "the the" against "the": one recogniser wrote a stutter and the other tidied it. Numbers and negations still count. */
function isStutter(op: Op, before: Op | undefined, after: Op | undefined): boolean {
  if (op.op !== "onlyA" && op.op !== "onlyB") return false;
  const tokens = tokensOf([...op.a, ...op.b]), only = tokens[0];
  if (only === undefined || tokens.some((t) => t !== only) || weightyTokens(only) !== "") return false;
  return (before?.op === "both" && tokensOf(before.a).at(-1) === only) || (after?.op === "both" && tokensOf(after.a)[0] === only);
}
