import type { Session, Span, Word } from "../types";

export const PAD = 1;
export const PARAGRAPH_GAP = 1.2;
/** Words after which the next full stop ends the paragraph. */
const LONG = 60;
/** Less playback than this doesn't count as having listened. */
const HEARD = 0.3;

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
      return textOf(span[d.reading]);
    case "typed":
      return d.text.trim().replace(/\s+/g, " ");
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

/** A run of words beside a span. Neighbours keep their state, so nothing unsettled reads as settled. */
export interface Beside { text: string; state: "agreed" | "settled" | "open" }

/** The words just before and just after a span, as the transcript stands now. */
export function around(items: readonly Item[], id: string, count: number): { before: Beside[]; after: Beside[] } {
  const at = items.findIndex((i) => i.type === "span" && i.span.id === id);
  const pieceOf = (item: Item): Beside => {
    if (item.type === "word") return { text: item.word.text, state: "agreed" };
    const settled = settledText(item.span);
    return settled === null ? { text: textOf(item.span.a) || textOf(item.span.b), state: "open" } : { text: settled, state: "settled" };
  };
  const take = (list: readonly Item[], side: "before" | "after"): Beside[] => {
    const out: Beside[] = [];
    let room = count;
    for (const item of list) {
      if (room <= 0) break;
      const piece = pieceOf(item), words = piece.text.split(/\s+/).filter(Boolean);
      if (words.length === 0) continue;
      const kept = side === "before" ? words.slice(-room) : words.slice(0, room), last = out.at(-1);
      room -= kept.length;
      if (last?.state === "agreed" && piece.state === "agreed") last.text = side === "before" ? `${kept.join(" ")} ${last.text}` : `${last.text} ${kept.join(" ")}`;
      else out.push({ text: kept.join(" "), state: piece.state });
    }
    return side === "before" ? out.reverse() : out;
  };
  if (at === -1) return { before: [], after: [] };
  return { before: take(items.slice(0, at).reverse(), "before"), after: take(items.slice(at + 1), "after") };
}

export interface Paragraph { start: number; items: Item[] }

/** A paragraph breaks at a pause, or at the end of a sentence once it has grown long. */
export function paragraphs(session: Pick<Session, "agreed" | "spans">, gap = PARAGRAPH_GAP): Paragraph[] {
  const out: Paragraph[] = [];
  let reach = -Infinity;
  for (const item of timeline(session)) {
    const last = out.at(-1), before = last?.items.at(-1);
    const full = last !== undefined && last.items.length >= LONG && before?.type === "word" && /[.?!]$/.test(before.word.text);
    if (!last || full || startOf(item) - reach > gap) out.push({ start: startOf(item), items: [item] });
    else last.items.push(item);
    reach = Math.max(reach, endOf(item));
  }
  return out;
}

export interface Counts {
  spans: number; flaggedSeconds: number; totalSeconds: number; listenedSeconds: number;
  corrected: number; confirmed: number; removed: number; unsettled: number;
  /** Settled without the audio having been played at all. */
  unplayed: number;
}

const same = (x: string, y: string) => x.trim().replace(/\s+/g, " ") === y.trim().replace(/\s+/g, " ");

type Outcome = "corrected" | "confirmed" | "removed" | "unsettled";

/** What a decision did to the draft, which is recogniser A's reading. */
export function outcome(span: Span): Outcome {
  const text = settledText(span);
  if (text === null) return "unsettled";
  if (span.kind === "no_speech" && text === "") return "removed";
  return same(text, textOf(span.a)) ? "confirmed" : "corrected";
}

export function countSession(session: Pick<Session, "spans" | "durationSeconds">): Counts {
  const counts: Counts = {
    spans: session.spans.length,
    flaggedSeconds: coveredSeconds(session.spans, session.durationSeconds),
    totalSeconds: session.durationSeconds,
    listenedSeconds: session.spans.reduce((n, s) => n + s.listenedSeconds, 0),
    corrected: 0, confirmed: 0, removed: 0, unsettled: 0,
    unplayed: session.spans.filter((s) => s.decision !== null && s.listenedSeconds < HEARD).length,
  };
  for (const span of session.spans) counts[outcome(span)]++;
  return counts;
}
