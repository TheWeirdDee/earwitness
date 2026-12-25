"use client";

import { useReducer } from "react";
import type { Decision, Span } from "@/lib/types";

export type Filter = "substantive" | "all" | "silence" | "trivial";

interface Change { id: string; before: Decision | null }
export interface ReviewState { spans: Span[]; selected: string | null; filter: Filter; undo: Change[][] }

export type ReviewAction =
  | { type: "decide"; id: string; decision: Decision }
  | { type: "bulk" }
  | { type: "undo" }
  | { type: "select"; id: string }
  | { type: "move"; by: 1 | -1 }
  | { type: "filter"; filter: Filter }
  | { type: "listened"; id: string; seconds: number };

/** The queue in the order the filter asks for. Untagged disputes count as substantive. */
export function queueOf(spans: readonly Span[], filter: Filter): Span[] {
  switch (filter) {
    case "all": return [...spans];
    case "silence": return spans.filter((s) => s.kind !== "disputed");
    case "trivial": return spans.filter((s) => s.label === "trivial");
    case "substantive": return [...spans.filter((s) => s.label !== "trivial"), ...spans.filter((s) => s.label === "trivial")];
  }
}

export const openTrivial = (spans: readonly Span[]) => spans.filter((s) => s.label === "trivial" && s.decision === null);

/** The next unsettled span after this one in the queue, wrapping round to any left behind. */
export function nextOpen(queue: readonly Span[], id: string): string {
  const at = queue.findIndex((s) => s.id === id);
  return [...queue.slice(at + 1), ...queue.slice(0, Math.max(at, 0))].find((s) => s.decision === null)?.id ?? id;
}

const settle = (spans: Span[], ids: ReadonlyMap<string, Decision | null>) =>
  spans.map((s) => (ids.has(s.id) ? { ...s, decision: ids.get(s.id) ?? null } : s));

export function reduce(state: ReviewState, action: ReviewAction): ReviewState {
  switch (action.type) {
    case "decide": {
      const span = state.spans.find((s) => s.id === action.id);
      if (!span) return state;
      const spans = settle(state.spans, new Map([[span.id, action.decision]]));
      return {
        ...state, spans, selected: nextOpen(queueOf(spans, state.filter), span.id),
        undo: [...state.undo, [{ id: span.id, before: span.decision }]],
      };
    }
    case "bulk": {
      const open = openTrivial(state.spans);
      if (open.length === 0) return state;
      const spans = settle(state.spans, new Map(open.map((s) => [s.id, { kind: "bulk_trivial", reading: "a" }])));
      const selected = state.selected && spans.find((s) => s.id === state.selected)?.decision ? nextOpen(queueOf(spans, state.filter), state.selected) : state.selected;
      return { ...state, spans, selected, undo: [...state.undo, open.map((s) => ({ id: s.id, before: null }))] };
    }
    case "undo": {
      const last = state.undo.at(-1);
      if (!last) return state;
      return {
        ...state, spans: settle(state.spans, new Map(last.map((c) => [c.id, c.before]))),
        selected: last[0]?.id ?? state.selected, undo: state.undo.slice(0, -1),
      };
    }
    case "select":
      return { ...state, selected: action.id };
    case "move": {
      const queue = queueOf(state.spans, state.filter), at = queue.findIndex((s) => s.id === state.selected);
      const next = queue[at === -1 ? 0 : Math.min(queue.length - 1, Math.max(0, at + action.by))];
      return next ? { ...state, selected: next.id } : state;
    }
    case "filter": {
      const queue = queueOf(state.spans, action.filter);
      const keep = queue.some((s) => s.id === state.selected);
      return { ...state, filter: action.filter, selected: keep ? state.selected : (queue.find((s) => s.decision === null) ?? queue[0])?.id ?? state.selected };
    }
    case "listened":
      return { ...state, spans: state.spans.map((s) => (s.id === action.id ? { ...s, listenedSeconds: s.listenedSeconds + action.seconds } : s)) };
  }
}

export function startReview(spans: Span[]): ReviewState {
  const queue = queueOf(spans, "substantive");
  return { spans, selected: (queue.find((s) => s.decision === null) ?? queue[0])?.id ?? null, filter: "substantive", undo: [] };
}

export const useReview = (spans: Span[]) => useReducer(reduce, spans, startReview);
