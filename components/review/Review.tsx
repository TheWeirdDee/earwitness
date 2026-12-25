"use client";

import { CaretDown, CaretUp } from "@phosphor-icons/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { review } from "@/content/copy";
import { clock, spoken } from "@/lib/format";
import { countSession, coveredSeconds, PAD, timeline } from "@/lib/session/settle";
import type { Progress, Session, Span } from "@/lib/types";
import { Signature } from "../art/Art";
import { Bar } from "../site/Bar";
import { outline } from "../site/styles";
import { Find } from "./Find";
import { Galley } from "./Galley";
import { Inspector } from "./Inspector";
import { PlayGlyph } from "./PlayGlyph";
import { usePlayer } from "./usePlayer";
import { FILTERS, queueOf, useReview, withHeard } from "./useReview";
import { Wave } from "./Wave";

interface Props {
  session: Session;
  peaks: Uint8Array;
  audioUrl: string;
  title: string;
  /** The moment to open on, for a link into the middle of a recording. */
  startAt?: number | null;
  /** What another tab settled. */
  remote?: Progress | null;
  /** Whether the decisions are stored, in words. */
  status: ReactNode;
  notice?: ReactNode;
  onChange(spans: Span[]): void;
  /** Asks for the audio again, with a fresh link. */
  onReloadAudio(): void;
  exportAction(primary: boolean): ReactNode;
}

const WIDER = 2;
const LEGEND = [
  ["disputed", "border-b-2 border-correction"],
  ["no_speech", "hatch border-y border-correction/40"],
  ["unheard", "border border-dashed border-correction"],
  ["settled", "border-b-2 border-editor bg-editor/15"],
] as const;

export function Review({ session, peaks, audioUrl, title, startAt = null, remote = null, status, notice, onChange, onReloadAudio, exportAction }: Props) {
  const [state, dispatch] = useReview(session.spans, startAt);
  const { spans, selected, filter } = state;
  const [wider, setWider] = useState(0);
  const [typing, setTyping] = useState(false);
  const [sheet, setSheet] = useState(false);
  const text = useRef<HTMLDivElement>(null), inspector = useRef<HTMLElement>(null);
  const live = useMemo<Session>(() => ({ ...session, spans }), [session, spans]);
  const items = useMemo(() => timeline(live), [live]);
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
  const credit = useCallback(() => {
    for (const [id, seconds] of heard.current) dispatch({ type: "listened", id, seconds });
    heard.current.clear();
  }, [dispatch]);
  useEffect(() => {
    if (!playing) credit();
  }, [playing, credit]);

  const notify = useRef(onChange);
  useEffect(() => {
    notify.current = onChange;
  }, [onChange]);
  const untouched = useRef({ spans, heard: state.heard });
  useEffect(() => {
    if (untouched.current.spans !== spans || untouched.current.heard !== state.heard) notify.current(withHeard({ spans, heard: state.heard }));
  }, [spans, state.heard]);
  useEffect(() => {
    if (remote) dispatch({ type: "sync", progress: remote });
  }, [remote, dispatch]);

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
    inspector.current?.scrollTo({ top: 0 });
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
  const widen = (by: number) => {
    rolling.current = true;
    setWider(by);
    play(current, by);
  };

  const queue = useMemo(() => queueOf(spans, filter), [spans, filter]);
  const sizes = useMemo(() => FILTERS.map((f) => [f, queueOf(spans, f).length] as const), [spans]);
  const at = queue.findIndex((s) => s.id === selected);
  const settled = spans.filter((s) => s.decision !== null).length, done = settled === spans.length;
  const left = coveredSeconds(spans.filter((s) => s.decision === null), session.durationSeconds);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (target instanceof HTMLElement && target.closest("textarea, input, select")) return;
      const key = event.key.toLowerCase();
      if (key === " ") {
        // Space still presses a button that has keyboard focus.
        if (target instanceof HTMLElement && target.closest("button, a") && target.matches(":focus-visible")) return;
        event.preventDefault();
        if (!event.repeat) replay();
        return;
      }
      if (event.repeat) return;
      const move = { s: 1, j: 1, k: -1 }[key];
      if (move === 1 || move === -1) {
        event.preventDefault();
        return dispatch({ type: "move", by: move });
      }
      if (key === "z") {
        event.preventDefault();
        return dispatch({ type: "undo" });
      }
      if (!current) return;
      const act = {
        "1": () => current.kind !== "unheard" && dispatch({ type: "decide", id: current.id, decision: { kind: "keep", reading: "a" } }),
        "2": () => current.kind !== "unheard" && dispatch({ type: "decide", id: current.id, decision: { kind: "keep", reading: "b" } }),
        x: () => dispatch({ type: "decide", id: current.id, decision: { kind: "nothing_said" } }),
        e: () => setTyping(true),
      }[key];
      if (!act) return;
      event.preventDefault();
      act();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, replay, dispatch]);

  return (
    <div className="app flex min-h-svh flex-col bg-paper lg:h-svh lg:overflow-hidden">
      <Bar
        title={title} progress={spans.length === 0 ? 1 : settled / spans.length}
        meta={<span aria-live="polite">{spans.length === 0 ? spoken(session.durationSeconds) : `${review.counter(settled, spans.length)}${done ? "" : `, ${review.left(spoken(left))}`}`}</span>}
      >
        <div className="hidden text-sm sm:block">{status}</div>
        {exportAction(done)}
      </Bar>
      <div className="px-4 text-sm empty:hidden sm:hidden">{status}</div>

      {session.fileSeconds !== undefined && (
        <p role="note" className="border-b border-ink/12 bg-correction/8 px-4 py-2.5 text-correction sm:px-5">{review.cut(spoken(session.fileSeconds), spoken(session.durationSeconds))}</p>
      )}

      {player.trouble && (
        <p role="alert" className="flex flex-wrap items-center gap-x-4 border-b border-ink/12 bg-correction/8 px-4 py-1 text-correction sm:px-5">
          {player.trouble === "blocked" ? review.blocked : review.audioFailed}
          <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => (player.trouble === "blocked" ? play(current, wider) : onReloadAudio())}>
            {player.trouble === "blocked" ? review.play : review.retryAudio}
          </button>
        </p>
      )}

      <div className="sticky top-[4.0625rem] z-20 shrink-0 border-b border-ink/12 bg-paper px-4 py-1.5 sm:px-5 lg:static">
        <Wave peaks={peaks} speech={session.speech} spans={spans} from={0} to={session.durationSeconds} height={58} label={review.tapeLabel} selected={selected} player={player} />
      </div>

      <div className="flex-1 lg:grid lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(23rem,34%)]">
        <div id="work" className="min-w-0 px-4 sm:px-8 lg:overflow-y-auto">
          <div className="z-10 mx-auto flex max-w-[50rem] flex-wrap items-center gap-x-5 gap-y-2 bg-paper py-3 lg:sticky lg:top-0">
            <Find root={text} onTime={player.seek} />
            <ul aria-label={review.legendLabel} className="hidden flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-pencil md:flex">
              {LEGEND.filter(([kind]) => (kind === "settled" ? settled > 0 : spans.some((s) => s.kind === kind))).map(([kind, look]) => (
                <li key={kind} className="flex items-center gap-1.5"><span aria-hidden className={`h-3 w-5 ${look}`} />{review.legend[kind]}</li>
              ))}
            </ul>
          </div>
          <div className="mx-auto max-w-[50rem] pt-3 pb-40 lg:pb-[30vh]">
            <Galley root={text} session={live} selected={selected} player={player} onSelect={(id) => {
              rolling.current = true;
              setSheet(true);
              if (id === selected) play(current);
              else dispatch({ type: "select", id });
            }} />
            {notice && <div className="mt-12 border-t border-ink/12 pt-4 text-[0.9rem] text-pencil sm:pl-20">{notice}</div>}
          </div>
        </div>

        <aside
          ref={inspector} aria-label={review.queueLabel}
          className="fixed inset-x-0 bottom-0 z-30 max-h-[76svh] overflow-y-auto rounded-t-2xl border-t border-ink/15 bg-sheet px-4 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_rgb(32_33_35/0.12)] sm:px-6 lg:static lg:max-h-none lg:rounded-none lg:border-t-0 lg:border-l lg:pt-3 lg:pb-0 lg:shadow-none"
        >
          {current && (
            <div className="sticky top-0 z-10 -mx-4 flex items-center gap-3 bg-sheet px-4 py-2.5 sm:-mx-6 sm:px-6 lg:hidden">
              <button type="button" onClick={replay} aria-label={playing ? review.pause : review.play} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper">
                <PlayGlyph player={player} size={18} />
              </button>
              <button type="button" aria-expanded={sheet} onClick={() => setSheet(!sheet)} className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-3 text-left">
                <span className="min-w-0 leading-tight">
                  <span className="block truncate font-medium">{review.kinds[current.kind]}</span>
                  <span className="block text-[0.8125rem] text-pencil">{clock(current.start)}{at >= 0 && `, ${review.position(at + 1, queue.length)}`}</span>
                </span>
                {sheet ? <CaretDown size={20} aria-label={review.closeQueue} /> : <CaretUp size={20} aria-label={review.openQueue} />}
              </button>
            </div>
          )}

          <div className={`${sheet || !current ? "" : "hidden"} pt-1 lg:block`}>
            {spans.length > 0 && (
              <div role="group" aria-label={review.filterLabel} className="mb-3 flex flex-wrap gap-1.5 text-sm">
                {sizes.filter(([f, n]) => n > 0 || f === "open" || f === filter).map(([f, n]) => (
                  <button key={f} type="button" aria-pressed={filter === f} onClick={() => dispatch({ type: "filter", filter: f })} className={`min-h-9 rounded-full border px-3 max-lg:min-h-11 ${filter === f ? "border-ink bg-ink text-paper" : "border-ink/15 text-pencil hover:border-ink/50 hover:text-ink"}`}>
                    {review.filters[f]} <span className="tabular-nums opacity-75">{n}</span>
                  </button>
                ))}
              </div>
            )}
            {current ? (
              <Inspector
                session={live} items={items} peaks={peaks} span={current} player={player} wider={wider} typing={typing} canUndo={state.undo.length > 0}
                position={{ at: at + 1, total: queue.length }}
                onReplay={replay} onWider={() => widen(wider + WIDER)} onReset={() => widen(0)} onTyping={setTyping}
                onDecide={(decision) => {
                  setTyping(false);
                  dispatch({ type: "decide", id: current.id, decision });
                }}
                onMove={(by) => dispatch({ type: "move", by })}
                onUndo={() => dispatch({ type: "undo" })}
              />
            ) : (
              <Finished
                session={{ ...session, spans: withHeard(state) }} exportAction={exportAction(true)}
                onUndo={state.undo.length > 0 ? () => dispatch({ type: "undo" }) : null}
                onLookBack={() => dispatch({ type: "filter", filter: "settled" })}
              />
            )}
            {spans.length > 0 && (
              <dl aria-label={review.keysLabel} className="hidden flex-wrap gap-x-4 gap-y-1.5 py-3 text-[0.8125rem] text-pencil lg:flex">
                {review.keys.map(([key, does]) => <div key={key} className="flex gap-1.5"><dt className="font-mono text-ink">{key}</dt><dd>{does}</dd></div>)}
              </dl>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

/** Shown when nothing is left to check, or when there never was anything. */
function Finished({ session, exportAction, onUndo, onLookBack }: { session: Session; exportAction: ReactNode; onUndo: (() => void) | null; onLookBack(): void }) {
  const counts = countSession(session);
  if (counts.spans === 0) {
    return (
      <div className="space-y-4 py-6">
        <h2 className="text-2xl leading-tight font-medium tracking-[-0.02em]">{review.nothingTitle}</h2>
        <p className="text-pencil">{review.nothingFlagged} <Link href="/evidence" className="text-ink underline underline-offset-4">{review.evidenceLink}</Link></p>
        {exportAction}
      </div>
    );
  }
  return (
    <div className="space-y-4 py-4" role="status">
      <h2 className="text-2xl leading-tight font-medium tracking-[-0.02em]">{review.doneTitle(counts.spans)}</h2>
      <p className="text-pencil">{review.doneLine(spoken(counts.listenedSeconds))} {counts.unplayed > 0 && review.doneUnplayed(counts.unplayed)}</p>
      <div className="flex flex-wrap gap-2">
        {exportAction}
        <button type="button" onClick={onLookBack} className={outline}>{review.lookBack}</button>
        {onUndo && <button type="button" onClick={onUndo} className={outline}>{review.undo}</button>}
      </div>
      <Signature className="hidden w-full pt-4 lg:block" />
    </div>
  );
}
