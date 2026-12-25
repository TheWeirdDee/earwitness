import type { Span, SpeechSegment, Word } from "../types";
import { align } from "../align/align";
import { mendSlips, overlap, silenceCheck, spans as disputes, unheard } from "../align/spans";

const SILENT = 0.2;
const round = (n: number) => Math.round(n * 1000) / 1000;

export interface Built { agreed: Word[]; spans: Span[] }

/** Everything the review screen shows, from two word lists and the speech map. No network, no model. */
export function buildSpans(a: readonly Word[], b: readonly Word[], speech: readonly SpeechSegment[]): Built {
  const mend = (words: readonly Word[], others: readonly Word[]) => {
    const moved = new Map(silenceCheck(words, speech, SILENT).flatMap((run) => [...mendSlips(run.words, others, speech, SILENT)]));
    return moved.size === 0 ? words : words.map((w) => moved.get(w) ?? w).sort((x, y) => x.start - y.start);
  };
  return mark(mend(a, b), mend(b, a), speech);
}

function mark(a: readonly Word[], b: readonly Word[], speech: readonly SpeechSegment[]): Built {
  // A word is over silence only if no matching word from the other recogniser sits on speech.
  const heard = new Set<Word>();
  const onSpeech = (w: Word) => overlap(w.start, w.end, speech) >= SILENT;
  for (const op of align(a, b)) {
    const words: Word[] = [...op.a, ...op.b];
    if (op.op === "both" && words.some(onSpeech)) words.forEach((w) => heard.add(w));
  }
  const runs = [a, b].flatMap((words) => silenceCheck(words.filter((w) => !heard.has(w)), speech, SILENT));
  const silent = new Set(runs.flatMap((r) => r.words));

  const regions: Array<{ start: number; end: number; a: Word[]; b: Word[] }> = [];
  for (const run of [...runs].sort((x, y) => x.start - y.start)) {
    const last = regions.at(-1);
    if (last && run.start < last.end) last.end = Math.max(last.end, run.end);
    else regions.push({ start: run.start, end: run.end, a: [], b: [] });
  }
  const place = (words: readonly Word[], key: "a" | "b") => {
    for (const w of words) if (silent.has(w)) regions.find((r) => w.start >= r.start && w.end <= r.end)?.[key].push(w);
  };
  place(a, "a");
  place(b, "b");

  const ops = align(a.filter((w) => !silent.has(w)), b.filter((w) => !silent.has(w)));
  const disputed = disputes(ops);
  const insideDispute = new Set(disputed.flatMap((s) => s.a));
  const agreed = ops.flatMap((op) => (op.op === "both" ? op.a.filter((w) => !insideDispute.has(w)) : []));

  type Draft = Omit<Span, "id">;
  const draft = (kind: Span["kind"], s: { start: number; end: number; a?: Word[]; b?: Word[] }): Draft => ({
    kind, start: round(s.start), end: round(s.end), a: s.a ?? [], b: s.b ?? [], label: null, decision: null, listenedSeconds: 0,
  });
  const found = [
    ...disputed.map((s) => draft("disputed", s)),
    ...regions.map((r) => draft("no_speech", r)),
    ...unheard(speech, [...a, ...b]).map((s) => draft("unheard", s)),
  ].sort((x, y) => x.start - y.start);
  return { agreed, spans: found.map((s, i) => ({ id: `s${i + 1}`, ...s })) };
}
