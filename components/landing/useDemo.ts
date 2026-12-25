"use client";

import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { keepInDemo, parseProgress, storedDemo, watchDemo } from "@/lib/client/sessions";
import type { DemoId } from "@/lib/demos";
import { PAD } from "@/lib/session/settle";
import type { Decision } from "@/lib/types";
import { useSolo } from "./useSolo";

export interface Flag { demo: DemoId; id: string; start: number; end: number; audioUrl: string }

/** One flag of an example, played and settled from the home page. It is the example's own record, so both places always agree. */
export function useDemo({ demo, id, start, end, audioUrl }: Flag) {
  const heard = useRef(0);
  const solo = useSolo(audioUrl, useCallback((time: number, seconds: number) => {
    if (time >= start - PAD && time <= end + PAD) heard.current += seconds;
  }, [start, end])), { playing } = solo.player;
  const raw = useSyncExternalStore(watchDemo, () => storedDemo(demo), () => "{}"), progress = useMemo(() => parseProgress(raw), [raw]);
  const settle = useCallback((decision: Decision | null) => {
    keepInDemo(demo, id, decision, heard.current);
    heard.current = 0;
  }, [demo, id]);
  const decision = progress[id]?.decision ?? null;
  // Listening counts even when no choice follows it.
  useEffect(() => {
    if (!playing && heard.current > 0) settle(decision);
  }, [playing, settle, decision]);
  return { ...solo, decision, settle, settled: Object.values(progress).filter((p) => p.decision !== null).length };
}
