import type { Decision, Progress, Span } from "../types";

type Entry = Progress[string];
const EMPTY: Entry = { decision: null, listenedSeconds: 0 };

const tenth = (seconds: number) => Math.round(seconds * 10) / 10;

export const progressOf = (spans: readonly Span[]): Progress => Object.fromEntries(
  spans.filter((s) => s.decision !== null || s.listenedSeconds > 0).map((s) => [s.id, { decision: s.decision, listenedSeconds: tenth(s.listenedSeconds) }]),
);

export function sameDecision(x: Decision | null, y: Decision | null): boolean {
  if (x === null || y === null || x.kind !== y.kind) return x === y;
  if (x.kind === "keep" && y.kind === "keep") return x.reading === y.reading;
  return x.kind === "typed" && y.kind === "typed" ? x.text === y.text : true;
}

/** Everything that differs from what is already stored, including decisions taken back. */
export function changesFrom(stored: Progress, now: Progress): Progress {
  const ids = new Set([...Object.keys(stored), ...Object.keys(now)]);
  return Object.fromEntries([...ids].flatMap((id) => {
    const was = stored[id] ?? EMPTY, is = now[id] ?? { ...EMPTY, listenedSeconds: was.listenedSeconds };
    return sameDecision(was.decision, is.decision) && is.listenedSeconds <= was.listenedSeconds ? [] : [[id, is]];
  }));
}

/** Puts one set of changes on top of what is stored. Listening only ever adds up. */
export function merge(stored: Progress, changes: Progress): Progress {
  const out: Progress = { ...stored };
  for (const [id, change] of Object.entries(changes)) {
    out[id] = { decision: change.decision, listenedSeconds: Math.max(out[id]?.listenedSeconds ?? 0, change.listenedSeconds) };
  }
  return out;
}

/** Whether these changes make sense for this session. A reading can't be kept where neither model wrote anything. */
export function fits(changes: Progress, kinds: ReadonlyMap<string, Span["kind"]>): boolean {
  return Object.entries(changes).every(([id, { decision }]) => {
    const kind = kinds.get(id);
    return kind !== undefined && !(kind === "unheard" && decision?.kind === "keep");
  });
}
