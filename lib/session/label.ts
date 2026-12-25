import { normalise, weightyTokens } from "../align/normalise";
import { sortDisputes, type Dispute } from "../sorter/sorter";
import type { Span, Word } from "../types";
import { textOf } from "./settle";

const CONTEXT = 8, BATCH = 40;

export function disputesOf(spans: readonly Span[], agreed: readonly Word[]): Dispute[] {
  return spans.filter((s) => s.kind === "disputed").map((s) => ({
    id: s.id, a: textOf(s.a), b: textOf(s.b),
    before: textOf(agreed.filter((w) => w.start < s.start).slice(-CONTEXT)),
    after: textOf(agreed.filter((w) => w.start >= s.start).slice(0, CONTEXT)),
  }));
}

/** The capitalised words of a reading, run together so "Non-stop" and "Nonstop" are one. */
const names = (words: readonly Word[]) =>
  words.filter((w) => /^[^\p{L}]*\p{Lu}/u.test(w.text) && w.text !== "I").map((w) => normalise(w.text)).join("").replaceAll(" ", "");

/** Code has the last word: a changed number, name or negation, or a run of missing words, is never trivial. */
export function guard(span: Pick<Span, "a" | "b">, label: Span["label"]): Span["label"] {
  if (label !== "trivial") return label;
  const a = names(span.a), b = names(span.b), renamed = a !== "" && b !== "" && a !== b;
  const reweighed = weightyTokens(textOf(span.a)) !== weightyTokens(textOf(span.b));
  return renamed || reweighed || Math.abs(span.a.length - span.b.length) > 3 ? "substantive" : label;
}

/** Tags disputes. Any failure leaves the rest untagged, and review works the same without tags. */
export async function labelSpans(
  spans: readonly Span[], agreed: readonly Word[], apiKey: string | undefined, options: { batches: number; pause?: number } = { batches: 3 },
): Promise<Span[]> {
  const disputes = disputesOf(spans, agreed), labels = new Map<string, Span["label"]>();
  try {
    for (let i = 0; apiKey && i < options.batches && i * BATCH < disputes.length; i++) {
      if (i > 0 && options.pause) await new Promise((r) => setTimeout(r, options.pause));
      const sorted = await sortDisputes(disputes.slice(i * BATCH, (i + 1) * BATCH), apiKey);
      if (sorted.labels) for (const [id, label] of sorted.labels) labels.set(id, label);
    }
  } catch (error) {
    console.warn("sorter stopped:", error instanceof Error ? error.message : "unknown");
  }
  return spans.map((s) => ({ ...s, label: s.kind === "disputed" ? guard(s, labels.get(s.id) ?? null) : null }));
}
