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
  return spans.map((s) => ({ ...s, label: s.kind === "disputed" ? (labels.get(s.id) ?? null) : null }));
}
