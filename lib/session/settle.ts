import type { Decision, Session, Span, Word } from "../types";

export const PAD = 1;
export const PARAGRAPH_GAP = 1.2;

export const textOf = (words: readonly Word[]) => words.map((w) => w.text).join(" ");

/** The stretches these spans cover with a second of padding each side, joined where they meet. */
export function coveredRegions(spans: ReadonlyArray<Pick<Span, "start" | "end">>, duration: number, pad = PAD): Array<{ start: number; end: number }> {
  const out: Array<{ start: number; end: number }> = [];
  for (const s of [...spans].sort((x, y) => x.start - y.start)) {
    const start = Math.max(0, s.start - pad), end = Math.min(duration, s.end + pad), last = out.at(-1);
    if (last && start <= last.end) last.end = Math.max(last.end, end);
    else if (end > start) out.push({ start, end });
  }
  return out;
}

export const coveredSeconds = (spans: ReadonlyArray<Pick<Span, "start" | "end">>, duration: number, pad = PAD) =>
  coveredRegions(spans, duration, pad).reduce((n, r) => n + r.end - r.start, 0);

/** The words a decision leaves in the transcript. Null means the span is unsettled. */
export function settledText(span: Span): string | null {
  const d = span.decision;
  if (!d) return null;
  switch (d.kind) {
    case "keep":
    case "bulk_trivial":
      return textOf(span[d.reading]);
    case "typed":
      return d.text.trim();
    case "nothing_said":
      return "";
  }
}

export type Item = { type: "word"; word: Word } | { type: "span"; span: Span };

const startOf = (i: Item) => (i.type === "word" ? i.word.start : i.span.start);
const endOf = (i: Item) => (i.type === "word" ? i.word.end : i.span.end);

export function timeline(session: Pick<Session, "agreed" | "spans">): Item[] {
  const items: Item[] = [
    ...session.agreed.map((word): Item => ({ type: "word", word })),
    ...session.spans.map((span): Item => ({ type: "span", span })),
  ];
  return items.sort((x, y) => startOf(x) - startOf(y) || endOf(x) - endOf(y));
}

export interface Paragraph { start: number; items: Item[] }

export function paragraphs(session: Pick<Session, "agreed" | "spans">, gap = PARAGRAPH_GAP): Paragraph[] {
  const out: Paragraph[] = [];
  let reach = -Infinity;
  for (const item of timeline(session)) {
    const last = out.at(-1);
    if (!last || startOf(item) - reach > gap) out.push({ start: startOf(item), items: [item] });
    else last.items.push(item);
    reach = Math.max(reach, endOf(item));
  }
  return out;
}

export interface Counts {
  spans: number; flaggedSeconds: number; totalSeconds: number; listenedSeconds: number;
  corrected: number; confirmed: number; removed: number; acceptedUnheard: number; unsettled: number;
}

const same = (x: string, y: string) => x.trim().replace(/\s+/g, " ") === y.trim().replace(/\s+/g, " ");

type Outcome = "corrected" | "confirmed" | "removed" | "acceptedUnheard" | "unsettled";

/** What a decision did to the draft, which is recogniser A's reading. */
export function outcome(span: Span): Outcome {
  const text = settledText(span), decision: Decision | null = span.decision;
  if (!decision || text === null) return "unsettled";
  if (decision.kind === "bulk_trivial") return "acceptedUnheard";
  if (span.kind === "no_speech" && text === "") return "removed";
  return same(text, textOf(span.a)) ? "confirmed" : "corrected";
}

export function countSession(session: Pick<Session, "spans" | "durationSeconds">): Counts {
  const counts: Counts = {
    spans: session.spans.length,
    flaggedSeconds: coveredSeconds(session.spans, session.durationSeconds),
    totalSeconds: session.durationSeconds,
    listenedSeconds: session.spans.reduce((n, s) => n + s.listenedSeconds, 0),
    corrected: 0, confirmed: 0, removed: 0, acceptedUnheard: 0, unsettled: 0,
  };
  for (const span of session.spans) counts[outcome(span)]++;
  return counts;
}
