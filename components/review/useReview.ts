"use client";

import { useReducer } from "react";
import type { Decision, Progress, Span } from "@/lib/types";

/** What the queue shows. "open" is everything still to check. */
export const FILTERS = ["open", "no_speech", "unheard", "minor", "settled"] as const;
export type Filter = (typeof FILTERS)[number];

interface Change { id: string; before: Decision | null }
export interface ReviewState {
  spans: Span[];
  /** Seconds played per span. Kept apart, so playing audio doesn't redraw the transcript. */
  heard: Readonly<Record<string, number>>;
  /** Null once there is nothing left to check. */
  selected: string | null;
  filter: Filter;
  undo: Change[];
}

export type ReviewAction =
  | { type: "decide"; id: string; decision: Decision }
  | { type: "undo" }
  | { type: "select"; id: string }
  | { type: "move"; by: 1 | -1 }
  | { type: "filter"; filter: Filter }
  | { type: "listened"; id: string; seconds: number }
  | { type: "sync"; progress: Progress };

const minor = (s: Span) => s.label === "trivial";

/** The open queue puts likely minor differences last. The others follow the recording. */
export function queueOf(spans: readonly Span[], filter: Filter): Span[] {
  const open = spans.filter((s) => s.decision === null);
  switch (filter) {
    case "open": return [...open.filter((s) => !minor(s)), ...open.filter(minor)];
    case "settled": return spans.filter((s) => s.decision !== null);
    case "minor": return open.filter(minor);
    default: return open.filter((s) => s.kind === filter);
  }
}

/** The one after this in a queue, wrapping round to any left behind. Null when it was the last. */
export function nextAfter(queue: readonly Span[], id: string): string | null {
  const at = queue.findIndex((s) => s.id === id);
  return [...queue.slice(at + 1), ...queue.slice(0, Math.max(at, 0))][0]?.id ?? null;
}

const settle = (spans: Span[], id: string, decision: Decision | null) => spans.map((s) => (s.id === id ? { ...s, decision } : s));

export function reduce(state: ReviewState, action: ReviewAction): ReviewState {
  switch (action.type) {
    case "decide": {
      const span = state.spans.find((s) => s.id === action.id);
      if (!span) return state;
      const spans = settle(state.spans, span.id, action.decision), undo = [...state.undo, { id: span.id, before: span.decision }];
      // Changing your mind about a settled span leaves you where you are.
      if (span.decision !== null) return { ...state, spans, undo };
      const next = nextAfter(queueOf(state.spans, state.filter), span.id);
      // A filter that runs dry goes back to everything still to check.
      return { ...state, spans, undo, selected: next ?? queueOf(spans, "open")[0]?.id ?? null, filter: next === null ? "open" : state.filter };
    }
    case "undo": {
      const last = state.undo.at(-1);
      if (!last) return state;
      return { ...state, spans: settle(state.spans, last.id, last.before), selected: last.id, undo: state.undo.slice(0, -1) };
    }
    case "select":
      return state.spans.some((s) => s.id === action.id) ? { ...state, selected: action.id } : state;
    case "move": {
      const queue = queueOf(state.spans, state.filter), at = queue.findIndex((s) => s.id === state.selected);
      if (at !== -1) return { ...state, selected: queue[Math.min(queue.length - 1, Math.max(0, at + action.by))]?.id ?? state.selected };
      // The chosen span isn't in this queue, so go on from where it sits in the recording.
      const here = state.spans.find((s) => s.id === state.selected)?.start ?? -Infinity;
      const next = action.by === 1 ? queue.find((s) => s.start > here) ?? queue[0] : queue.findLast((s) => s.start < here) ?? queue.at(-1);
      return next ? { ...state, selected: next.id } : state;
    }
    case "filter": {
      const queue = queueOf(state.spans, action.filter), keep = queue.some((s) => s.id === state.selected);
      return { ...state, filter: action.filter, selected: keep ? state.selected : queue[0]?.id ?? null };
    }
    case "listened":
      return { ...state, heard: { ...state.heard, [action.id]: (state.heard[action.id] ?? 0) + action.seconds } };
    case "sync": {
      const spans = state.spans.map((s) => {
        const found = action.progress[s.id];
        return found ? { ...s, decision: found.decision } : s;
      });
      const heard = { ...state.heard };
      for (const [id, found] of Object.entries(action.progress)) heard[id] = Math.max(heard[id] ?? 0, found.listenedSeconds);
      return { ...state, spans, heard };
    }
  }
}

export const withHeard = ({ spans, heard }: Pick<ReviewState, "spans" | "heard">): Span[] =>
  spans.map((s) => ({ ...s, listenedSeconds: heard[s.id] ?? s.listenedSeconds }));

/** Opens on the span at a given moment, or on the first one still to check. */
export function startReview({ spans, at }: { spans: Span[]; at: number | null }): ReviewState {
  const distance = (s: Span) => (at === null ? 0 : Math.max(s.start - at, at - s.end, 0));
  const first = at === null ? queueOf(spans, "open")[0] : [...spans].sort((x, y) => distance(x) - distance(y))[0];
  return { spans, heard: Object.fromEntries(spans.map((s) => [s.id, s.listenedSeconds])), selected: first?.id ?? null, filter: "open", undo: [] };
}

export const useReview = (spans: Span[], at: number | null) => useReducer(reduce, { spans, at }, startReview);
