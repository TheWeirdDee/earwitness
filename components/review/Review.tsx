"use client";

import { CaretDown, CaretUp } from "@phosphor-icons/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { review } from "@/content/copy";
import { minutes, spoken } from "@/lib/format";
import { coveredSeconds, PAD } from "@/lib/session/settle";
import type { Session, Span } from "@/lib/types";
import { Galley } from "./Galley";
import { QueueCard } from "./QueueCard";
import { usePlayer } from "./usePlayer";
import { openTrivial, queueOf, useReview, type Filter } from "./useReview";
import { Wave } from "./Wave";

interface Props {
  session: Session;
  peaks: Uint8Array;
  audioUrl: string;
  notice?: ReactNode;
  saveFailed?: boolean;
  onChange(spans: Span[]): void;
  exportAction(primary: boolean): ReactNode;
}

const FILTERS: readonly Filter[] = ["substantive", "all", "silence", "trivial"];
const WIDER = 2;

export function Review({ session, peaks, audioUrl, notice, saveFailed = false, onChange, exportAction }: Props) {
  const [state, dispatch] = useReview(session.spans);
  const { spans, selected, filter } = state;
  const [wider, setWider] = useState(0);
  const [typing, setTyping] = useState(false);
  const [asking, setAsking] = useState(false);
  const [sheet, setSheet] = useState(true);
  const live = useMemo<Session>(() => ({ ...session, spans }), [session, spans]);
  const current = spans.find((s) => s.id === selected) ?? null;

  // Listening is credited to the chosen span if the playhead is in it, or else to whichever span it is in.
  const heard = useRef(new Map<string, number>());
  const places = useRef({ spans, selected });
  useEffect(() => {
    places.current = { spans, selected };
  }, [spans, selected]);
  const played = useCallback((time: number, seconds: number) => {
    const inside = (s: Span) => time >= s.start - PAD && time <= s.end + PAD;
    const { spans: all, selected: id } = places.current;
    const span = all.find((s) => s.id === id && inside(s)) ?? all.find(inside);
    if (!span) return;
    const total = (heard.current.get(span.id) ?? 0) + seconds;
    heard.current.set(span.id, total);
    if (total >= 0.5) {
      heard.current.delete(span.id);
      dispatch({ type: "listened", id: span.id, seconds: total });
    }
  }, [dispatch]);
  const player = usePlayer(audioUrl, played);
  const { playing, loop, pause } = player;
  useEffect(() => {
    if (playing) return;
    for (const [id, seconds] of heard.current) dispatch({ type: "listened", id, seconds });
    heard.current.clear();
  }, [playing, dispatch]);

  const notify = useRef(onChange);
  useEffect(() => {
    notify.current = onChange;
  }, [onChange]);
  const untouched = useRef(spans);
  useEffect(() => {
    if (untouched.current !== spans) notify.current(spans);
  }, [spans]);

  const play = useCallback((span: Span | null, extra = 0) => {
    if (span) loop({ from: Math.max(0, span.start - PAD - extra), to: Math.min(session.durationSeconds, span.end + PAD + extra) });
  }, [loop, session.durationSeconds]);

  // Once someone has pressed play, moving through the queue keeps playing.
  const rolling = useRef(false);
  const last = useRef(selected);
  useEffect(() => {
    if (last.current === selected) return;
    last.current = selected;
    setWider(0);
    setTyping(false);
    const span = places.current.spans.find((s) => s.id === selected) ?? null;
    if (rolling.current && span?.decision === null) play(span);
    else pause();
  }, [selected, play, pause]);

  const replay = useCallback(() => {
    if (playing) {
      rolling.current = false;
      pause();
    } else {
      rolling.current = true;
      play(current, wider);
    }
  }, [playing, pause, play, current, wider]);

  const queue = useMemo(() => queueOf(spans, filter), [spans, filter]);
  const at = queue.findIndex((s) => s.id === selected);
  const trivial = openTrivial(spans).length;
  const settled = spans.filter((s) => s.decision !== null).length, done = settled === spans.length;
  const flagged = coveredSeconds(spans, session.durationSeconds);
  const left = coveredSeconds(spans.filter((s) => s.decision === null), session.durationSeconds);
  const listened = spans.reduce((n, s) => n + s.listenedSeconds, 0);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (target instanceof HTMLElement && target.closest("textarea, input, select")) return;
      const key = event.key.toLowerCase();
      if (key === " ") {
        // Space still presses a button that has keyboard focus, unless that button is Play itself.
        if (target instanceof HTMLElement && target.closest("button, a") && target.matches(":focus-visible")) return;
        event.preventDefault();
        if (!event.repeat) replay();
        return;
      }
      if (!current || event.repeat) return;
      const act = {
        "1": () => current.kind !== "unheard" && dispatch({ type: "decide", id: current.id, decision: { kind: "keep", reading: "a" } }),
        "2": () => current.kind !== "unheard" && dispatch({ type: "decide", id: current.id, decision: { kind: "keep", reading: "b" } }),
        x: () => dispatch({ type: "decide", id: current.id, decision: { kind: "nothing_said" } }),
        e: () => setTyping(true),
        s: () => dispatch({ type: "move", by: 1 }),
        j: () => dispatch({ type: "move", by: 1 }),
        k: () => dispatch({ type: "move", by: -1 }),
        z: () => dispatch({ type: "undo" }),
      }[key];
      if (!act) return;
      event.preventDefault();
      act();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, replay, dispatch]);

  const card = current && (
    <QueueCard
      session={live} peaks={peaks} span={current} player={player} wider={wider} typing={typing} canUndo={state.undo.length > 0}
      position={{ at: at + 1, total: queue.length }}
      onReplay={replay}
      onWider={() => {
        rolling.current = true;
        setWider(wider + WIDER);
        play(current, wider + WIDER);
      }}
      onTyping={setTyping}
      onDecide={(decision) => dispatch({ type: "decide", id: current.id, decision })}
      onMove={(by) => dispatch({ type: "move", by })}
      onUndo={() => dispatch({ type: "undo" })}
    />
  );

  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 pb-[70svh] sm:px-8 lg:pb-24">
      <header className="flex items-end justify-between gap-x-6 gap-y-3 pt-4 pb-4 sm:pt-5">
        <div>
          <h1 className="text-[1.6rem] leading-tight font-medium tracking-tight text-balance sm:text-4xl">
            {spans.length === 0 ? review.nothingTitle : review.landingCounter(minutes(flagged), minutes(session.durationSeconds))}
          </h1>
          {spans.length > 0 && (
            <p aria-live="polite" className={`mt-1.5 font-mono text-[0.8125rem] tabular-nums ${done ? "text-editor" : "text-pencil"}`}>
              {done ? review.allSettled(spans.length, spoken(listened)) : review.counter(settled, spans.length, spoken(left), spoken(session.durationSeconds))}
            </p>
          )}
        </div>
        {exportAction(done)}
      </header>

      {saveFailed && <p role="alert" className="mb-3 text-correction">{review.saveFailed}</p>}
      {player.failed && <p role="alert" className="mb-3 text-correction">{review.audioFailed}</p>}

      <div className="sticky top-0 z-10 -mx-4 border-y border-ink/25 bg-paper px-4 sm:-mx-8 sm:px-8">
        <Wave peaks={peaks} speech={session.speech} spans={spans} from={0} to={session.durationSeconds} height={72} label={review.tapeLabel} selected={selected} player={player} />
      </div>

      <div className="mt-8 grid gap-x-12 lg:grid-cols-[minmax(0,1fr)_25rem] xl:gap-x-20">
        <div className="min-w-0 max-w-[50rem]">
          {notice && <p className="mb-8 max-w-[75ch] text-[0.95rem] text-pencil">{notice}</p>}
          {spans.length === 0 && (
            <p className="mb-8 max-w-[60ch] border-l border-editor pl-4 text-lg text-editor">
              {review.nothingFlagged} <Link href="/evidence" className="underline underline-offset-4">{review.evidenceLink}</Link>
            </p>
          )}
          <Galley session={live} selected={selected} player={player} onSelect={(id) => {
            rolling.current = true;
            if (id === selected) play(current);
            else dispatch({ type: "select", id });
          }} />
        </div>

        {spans.length > 0 && (
          <aside
            aria-label={review.queueLabel}
            className="fixed inset-x-0 bottom-0 z-20 max-h-[78svh] overflow-y-auto border-t border-ink bg-sheet px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(27_26_23/0.12)] lg:sticky lg:top-[6.75rem] lg:max-h-[calc(100svh-7.5rem)] lg:self-start lg:border lg:border-ink/25 lg:px-5 lg:py-4 lg:shadow-none"
          >
            <div className="mb-2 flex items-center gap-2 lg:mb-3">
              <div role="group" aria-label={review.filterLabel} className="flex min-w-0 flex-1 gap-x-4 overflow-x-auto font-mono text-xs">
                {FILTERS.map((f) => (
                  <button key={f} type="button" aria-pressed={filter === f} onClick={() => dispatch({ type: "filter", filter: f })} className={`min-h-9 shrink-0 border-b-2 ${filter === f ? "border-ink" : "border-transparent text-pencil hover:text-ink"}`}>
                    {review.filters[f]}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setSheet(!sheet)} aria-expanded={sheet} aria-label={review.queueLabel} className="grid size-11 shrink-0 place-items-center lg:hidden">
                {sheet ? <CaretDown size={18} /> : <CaretUp size={18} />}
              </button>
            </div>
            <div className={`${sheet ? "" : "hidden"} lg:block`}>
              {queue.length === 0 || at === -1 ? <p className="py-6 text-pencil">{review.emptyFilter}</p> : card}
              {trivial > 0 && (
                <div className={`mt-1 border-t border-ink/20 pt-2 text-[0.95rem] ${filter === "trivial" ? "" : "hidden lg:block"}`}>
                  {asking ? (
                    <div role="alertdialog" aria-label={review.bulk(trivial)}>
                      <p>{review.bulkConfirm}</p>
                      <div className="mt-1 flex gap-4">
                        <button type="button" autoFocus className="min-h-11 bg-editor px-4 text-paper" onClick={() => {
                          setAsking(false);
                          dispatch({ type: "bulk" });
                        }}>{review.bulkAccept}</button>
                        <button type="button" className="min-h-11 hover:underline" onClick={() => setAsking(false)}>{review.cancel}</button>
                      </div>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setAsking(true)} className="min-h-11 text-left underline decoration-ink/40 underline-offset-4 hover:decoration-ink">{review.bulk(trivial)}</button>
                  )}
                </div>
              )}
              <dl aria-label={review.keysLabel} className="mt-2 hidden flex-wrap gap-x-4 gap-y-1.5 border-t border-ink/20 pt-3 font-mono text-xs text-pencil lg:flex">
                {review.keys.map(([key, does]) => (
                  <div key={key} className="flex gap-1.5"><dt className="text-ink">{key}</dt><dd>{does}</dd></div>
                ))}
              </dl>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
