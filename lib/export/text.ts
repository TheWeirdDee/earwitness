import { exporting } from "@/content/copy";
import { clock, spoken, srtTime } from "../format";
import { countSession, paragraphs, settledText, textOf, timeline, type Item } from "../session/settle";
import type { Session, Span } from "../types";

export function spanText(span: Span): string {
  const settled = settledText(span);
  if (settled !== null) return settled;
  if (span.kind === "unheard") return exporting.unsettledSpeech;
  return exporting.unsettled(textOf(span.a), textOf(span.b));
}

const itemText = (item: Item) => (item.type === "word" ? item.word.text : spanText(item.span));

export function methodNote(session: Session): string {
  const c = countSession(session);
  return exporting.note({
    a: session.recognisers.a, b: session.recognisers.b, vad: session.recognisers.vad,
    spans: c.spans, flagged: spoken(c.flaggedSeconds), total: spoken(c.totalSeconds), file: session.fileSeconds === undefined ? null : spoken(session.fileSeconds), relistened: spoken(c.listenedSeconds),
    corrected: c.corrected, confirmed: c.confirmed, removed: c.removed,
    unplayed: c.unplayed, unsettled: c.unsettled,
  });
}

export interface TextParagraph { time: string; text: string }

export function textParagraphs(session: Session): TextParagraph[] {
  return paragraphs(session)
    .map((p) => ({ time: clock(p.start), text: p.items.map(itemText).filter((t) => t !== "").join(" ") }))
    .filter((p) => p.text !== "");
}

export function toTxt(session: Session, timecodes: boolean): string {
  const body = textParagraphs(session).map((p) => (timecodes ? `[${p.time}] ${p.text}` : p.text));
  return [...body, methodNote(session)].join("\n\n") + "\n";
}

const LINE = 42, MAX_CUE = 6, CUE_GAP = 0.8, SHORTEST = 0.7, LEAST = 0.05;

interface Timed { text: string; start: number; end: number }

/** Every word with a time, in reading order. Times stay inside the recording and never run backwards. */
function timedWords(session: Session): Timed[] {
  let reach = 0;
  return timeline(session).flatMap((item): Timed[] => {
    if (item.type === "word") return [{ text: item.word.text, start: item.word.start, end: item.word.end }];
    const { span } = item, d = span.decision;
    // A kept reading has its own word times. Typed text is spread evenly over the span.
    if (d?.kind === "keep") return span[d.reading].map((w) => ({ text: w.text, start: w.start, end: w.end }));
    const words = spanText(span).split(/\s+/).filter(Boolean), step = (span.end - span.start) / Math.max(1, words.length);
    return words.map((text, i) => ({ text, start: span.start + i * step, end: span.start + (i + 1) * step }));
  }).map((w) => {
    const start = Math.min(session.durationSeconds, Math.max(reach, w.start)), end = Math.min(session.durationSeconds, Math.max(start, w.end));
    reach = start;
    return { text: w.text, start, end };
  });
}

/** Lines of 42 characters at most. A longer word is cut, because players cut it worse. */
function wrap(words: readonly string[]): string[] {
  const lines: string[] = [];
  for (const word of words.flatMap((w) => w.match(new RegExp(`.{1,${LINE}}`, "gu")) ?? [])) {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= LINE) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

export function toSrt(session: Session): string {
  const cues: Timed[][] = [];
  for (const word of timedWords(session)) {
    const cue = cues.at(-1), first = cue?.[0], last = cue?.at(-1);
    const fits = cue && first && last && word.start - last.end <= CUE_GAP && word.end - first.start <= MAX_CUE &&
      wrap([...cue, word].map((w) => w.text)).length <= 2;
    if (fits) cue.push(word);
    else cues.push([word]);
  }
  let reach = 0;
  const least = Math.min(LEAST, session.durationSeconds / Math.max(1, cues.length));
  /** The latest a cue may begin and still leave every cue after it some time before the recording ends. */
  const latest = (i: number) => session.durationSeconds - least * (cues.length - i);
  return cues.map((cue, i) => {
    const start = Math.max(reach, Math.min(cue[0]?.start ?? 0, latest(i)));
    // A cue stays up long enough to be read, unless the next one is already due.
    const next = Math.min(cues[i + 1]?.[0]?.start ?? session.durationSeconds, latest(i + 1)), spoken = Math.max(...cue.map((w) => w.end));
    const end = Math.max(start + least, Math.min(Math.max(spoken, start + SHORTEST), next));
    reach = end;
    return `${i + 1}\n${srtTime(start)} --> ${srtTime(end)}\n${wrap(cue.map((w) => w.text)).join("\n")}\n`;
  }).join("\n");
}
