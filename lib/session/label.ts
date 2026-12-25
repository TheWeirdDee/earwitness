import { normalise, weightyTokens } from "../align/normalise";
import { sortDisputes, type Dispute } from "../sorter/sorter";
import type { Span, Word } from "../types";
import { textOf } from "./settle";

/** Three batches of 40, which is what the free tier takes in a minute. Disputes after that keep no tag. */
const CONTEXT = 8, BATCH = 40, BATCHES = 3, PATIENCE = 90_000;

export function disputesOf(spans: readonly Span[], agreed: readonly Word[]): Dispute[] {
  return spans.filter((s) => s.kind === "disputed").map((s) => ({
    id: s.id, a: textOf(s.a), b: textOf(s.b),
    before: textOf(agreed.filter((w) => w.start < s.start).slice(-CONTEXT)),
    after: textOf(agreed.filter((w) => w.start >= s.start).slice(0, CONTEXT)),
  }));
}

/** Words that only fill a gap. "Like" and "right" are left out, because they also carry meaning. */
const FILLERS = new Set(["yeah", "yes", "yep", "yup", "ok", "okay", "oh", "so", "well", "and"]);
const FILLER_PHRASES = /\b(you know|i mean|sort of|kind of)\b/g;

/**
 * One spelling for the pairs British and American English write differently. Each needs a syllable before it:
 * "coloured" is "colored", but "poured" is not "pored". Endings in -ill stay as they are, because "refilled" is not "refiled".
 */
const spelling = (token: string) => token
  .replace(/(?<=[aeiouy][^aeiouy]+i?)our(s|ed|ing|ite|able)?$/, "or$1").replace(/(?<=[aeiouy][^aeiouy]+)is(e|ed|es|ing|ation)$/, "iz$1")
  .replace(/(?<=[aeiouy][^aeiouy]+)ys(e|ed|ing)$/, "yz$1").replace(/(?<=[aeiouy][^aeiouy]*)tre(s?)$/, "ter$1").replace(/(?<=[aeiouy][^aeiouy]+)ence(s?)$/, "ense$1")
  .replace(/(?<=[aeiouy][^aeiouy]+)ogue(s?)$/, "og$1").replace(/(?<=[aeiouy][^aeiouy]+[aeo])ll(ed|ing|er)$/, "l$1");

/** A reading as plain tokens. A word said twice in a row counts once. */
const tokensOf = (words: readonly Word[]) =>
  words.map((w) => normalise(w.text)).join(" ").replace(FILLER_PHRASES, " ").split(/\s+/).filter((t) => t !== "").map(spelling).filter((t, i, all) => t !== all[i - 1]);

/** The words one reading has and the other doesn't, in order: what is left when the longest shared run of both is taken out. */
function leftOver(x: readonly string[], y: readonly string[]): string[] {
  const best = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0)), at = (i: number, j: number) => best[i]?.[j] ?? 0;
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) best[i]![j] = x[i] === y[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
  const out: string[] = [];
  let i = 0, j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && x[i] === y[j]) {
      i++;
      j++;
    } else out.push((j >= y.length || (i < x.length && at(i + 1, j) >= at(i, j + 1)) ? x[i++] : y[j++]) ?? "");
  }
  return out;
}

/** Code has the last word. "Trivial" stands only if spelling, spacing, repeats and fillers explain the whole difference. */
export function guard(span: Pick<Span, "a" | "b">, label: Span["label"]): Span["label"] {
  if (label !== "trivial") return label;
  const a = tokensOf(span.a), b = tokensOf(span.b);
  if (weightyTokens(textOf(span.a)) !== weightyTokens(textOf(span.b))) return "substantive";
  if (a.join("") === b.join("")) return label;
  return leftOver(a, b).every((t) => FILLERS.has(t)) ? label : "substantive";
}

/** Tags disputes. Any failure leaves the rest untagged, and review works the same without tags. */
export async function labelSpans(
  spans: readonly Span[], agreed: readonly Word[], apiKey: string | undefined, { batches = BATCHES, pause = 0 }: { batches?: number; pause?: number } = {},
): Promise<Span[]> {
  const disputes = disputesOf(spans, agreed), labels = new Map<string, Span["label"]>();
  // On the site this runs inside one request, so all batches together get a fixed time.
  const patience = pause > 0 ? undefined : AbortSignal.timeout(PATIENCE);
  try {
    for (let i = 0; apiKey && i < batches && i * BATCH < disputes.length; i++) {
      if (i > 0 && pause > 0) await new Promise((r) => setTimeout(r, pause));
      const sorted = await sortDisputes(disputes.slice(i * BATCH, (i + 1) * BATCH), apiKey, patience);
      if (sorted.labels) for (const [id, label] of sorted.labels) labels.set(id, label);
    }
  } catch (error) {
    console.warn("sorter stopped:", error instanceof Error ? error.message : "unknown");
  }
  return spans.map((s) => ({ ...s, label: s.kind === "disputed" ? guard(s, labels.get(s.id) ?? null) : null }));
}
