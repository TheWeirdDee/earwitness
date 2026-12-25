"use client";

import { ArrowLeft, ArrowRight, ArrowUUpLeft, Check, Pause, Play } from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { review } from "@/content/copy";
import { align } from "@/lib/align/align";
import { clock } from "@/lib/format";
import { shortName } from "@/lib/session/names";
import { around, textOf, type Beside, type Item } from "@/lib/session/settle";
import type { Decision, Session, Span, Word } from "@/lib/types";
import { outline, solid } from "../site/styles";
import type { Player } from "./usePlayer";
import { Wave } from "./Wave";

const CONTEXT = 9;

/** A reading with only the words the other one doesn't have in red. */
function Reading({ words, against, side }: { words: Word[]; against: Word[]; side: "a" | "b" }) {
  const same = useMemo(() => {
    const ops = side === "a" ? align(words, against) : align(against, words);
    return new Set(ops.flatMap((op) => (op.op === "both" ? op[side] : [])));
  }, [words, against, side]);
  if (words.length === 0) return <span className="font-sans text-base text-pencil">{review.noWords}</span>;
  return words.map((w, i) => <span key={i} className={same.has(w) ? "" : "text-correction"}>{w.text} </span>);
}

const TONE: Record<Beside["state"], string> = {
  agreed: "",
  settled: "text-editor",
  open: "underline decoration-correction decoration-dotted decoration-2 underline-offset-4",
};

function Neighbours({ pieces }: { pieces: Beside[] }) {
  return pieces.map((p, i) => <span key={i}><span className={TONE[p.state]}>{p.text}</span> </span>);
}

const Key = ({ children }: { children: string }) => (
  <kbd className="hidden min-w-6 rounded-md border border-ink/15 px-1.5 text-center font-mono text-xs leading-5 text-pencil lg:inline-block">{children}</kbd>
);

export interface InspectorProps {
  session: Session;
  items: readonly Item[];
  peaks: Uint8Array;
  span: Span;
  position: { at: number; total: number };
  player: Player;
  wider: number;
  typing: boolean;
  canUndo: boolean;
  onWider(): void;
  onReset(): void;
  onReplay(): void;
  onTyping(on: boolean): void;
  onDecide(decision: Decision): void;
  onMove(by: 1 | -1): void;
  onUndo(): void;
}

export function Inspector(props: InspectorProps) {
  const { session, items, peaks, span, position, player, wider, typing } = props;
  const from = Math.max(0, span.start - 1 - wider), to = Math.min(session.durationSeconds, span.end + 1 + wider);
  const beside = useMemo(() => around(items, span.id, CONTEXT), [items, span.id]);
  const chosen = span.decision, minor = span.label === "trivial";
  const settled = chosen === null ? null
    : chosen.kind === "keep" ? { say: review.settledAs.keep(shortName(session.recognisers[chosen.reading])), text: textOf(span[chosen.reading]) }
    : chosen.kind === "typed" ? { say: review.settledAs.typed, text: chosen.text }
    : { say: review.settledAs.nothing, text: "" };
  const why = span.kind === "disputed" ? (minor ? review.why.minor : null) : review.why[span.kind];

  return (
    <div className="flex flex-col gap-2.5">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className={`text-[1.35rem] leading-tight font-medium tracking-[-0.015em] ${chosen ? "text-editor" : ""}`}>{review.kinds[span.kind]}</h2>
          <span className="shrink-0 font-mono text-[0.8125rem] text-pencil">{clock(span.start)}, {(span.end - span.start).toFixed(1)} s</span>
        </div>
        {why && <p className="mt-1 text-[0.95rem] text-pencil">{why}</p>}
      </div>

      <div className="rounded-xl border border-ink/12 bg-paper px-3 pt-1.5 pb-2.5">
        <Wave peaks={peaks} speech={session.speech} spans={session.spans} from={from} to={to} height={42} label={review.kinds[span.kind]} selected={span.id} focus={span} player={player} />
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
          <button type="button" onClick={props.onReplay} className={`${solid} min-w-28`}>
            {player.playing ? <Pause weight="fill" aria-hidden /> : <Play weight="fill" aria-hidden />}
            {player.playing ? review.pause : review.play}
          </button>
          <div role="group" aria-label={review.speed} className="flex rounded-xl border border-ink/20 bg-sheet p-0.5">
            {[0.75, 1].map((rate) => (
              <button key={rate} type="button" aria-pressed={player.rate === rate} onClick={() => player.setRate(rate)} className={`min-h-10 rounded-[0.6rem] px-2.5 tabular-nums ${player.rate === rate ? "bg-ink/10 text-ink" : "text-pencil hover:text-ink"}`}>
                {rate}×
              </button>
            ))}
          </div>
          <button type="button" onClick={props.onWider} className={`${outline} px-3 text-sm`}>{review.wider}</button>
          {wider > 0 && <button type="button" onClick={props.onReset} className="min-h-11 px-1 text-sm text-pencil underline underline-offset-4 hover:text-ink">{review.reset}</button>}
        </div>
      </div>

      <p className="font-serif text-[1.0625rem] leading-[1.5] text-pencil" aria-label={review.context}>
        <Neighbours pieces={beside.before} />
        {settled ? <strong className="font-medium text-editor">{settled.text || "\u2013"}</strong> : <span className="mx-0.5 inline-block w-12 border-b-2 border-correction align-baseline" />}{" "}
        <Neighbours pieces={beside.after} />
      </p>

      {settled && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-editor/10 py-1 pr-1.5 pl-4 text-editor">
          <p className="flex items-center gap-2 text-[0.95rem]"><Check weight="bold" aria-hidden /> {settled.say}</p>
        </div>
      )}

      {typing ? <TypeBox key={span.id} span={span} onDone={(text) => (text === null ? props.onTyping(false) : props.onDecide({ kind: "typed", text }))} /> : (
        <div className="grid gap-2">
          {span.kind !== "unheard" && (["a", "b"] as const).map((id) => {
            const name = shortName(session.recognisers[id]), kept = chosen?.kind === "keep" && chosen.reading === id;
            return (
              <button
                key={id} type="button" aria-pressed={kept} aria-label={`${review.keep(name)}: ${textOf(span[id]) || review.noWords}`} onClick={() => props.onDecide({ kind: "keep", reading: id })}
                className={`rounded-xl border px-4 pt-1.5 pb-2 text-left transition-colors ${kept ? "border-editor bg-editor/8" : "border-ink/20 hover:border-ink/60 hover:bg-ink/3"}`}
              >
                <span className="flex items-center justify-between gap-3 text-sm text-pencil">{review.keep(name)} <Key>{id === "a" ? "1" : "2"}</Key></span>
                <span className="mt-0.5 block max-h-36 overflow-y-auto font-serif text-[1.375rem] leading-snug"><Reading words={span[id]} against={span[id === "a" ? "b" : "a"]} side={id} /></span>
              </button>
            );
          })}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" aria-pressed={chosen?.kind === "typed"} onClick={() => props.onTyping(true)} className={`${outline} justify-between px-3 text-left aria-pressed:border-editor aria-pressed:text-editor`}>{review.type} <Key>E</Key></button>
            <button type="button" aria-pressed={chosen?.kind === "nothing_said"} onClick={() => props.onDecide({ kind: "nothing_said" })} className={`${outline} justify-between px-3 text-left aria-pressed:border-editor aria-pressed:text-editor`}>{review.nothing} <Key>X</Key></button>
          </div>
        </div>
      )}

      <div className="sticky bottom-0 -mx-4 flex items-center justify-between border-t border-ink/12 bg-sheet px-4 py-1 text-sm sm:-mx-6 sm:px-6">
        <button type="button" onClick={props.onUndo} disabled={!props.canUndo} className="flex min-h-11 items-center gap-1.5 pr-3 enabled:hover:underline disabled:opacity-40">
          <ArrowUUpLeft aria-hidden /> {review.undo}
        </button>
        <div className="flex items-center">
          <button type="button" onClick={() => props.onMove(-1)} aria-label={review.previous} className="grid size-11 place-items-center rounded-xl hover:bg-ink/6"><ArrowLeft size={18} /></button>
          <span className="min-w-16 text-center text-pencil tabular-nums">{position.at > 0 ? review.position(position.at, position.total) : ""}</span>
          <button type="button" onClick={() => props.onMove(1)} aria-label={review.next} className="grid size-11 place-items-center rounded-xl hover:bg-ink/6"><ArrowRight size={18} /></button>
        </div>
      </div>
    </div>
  );
}

function TypeBox({ span, onDone }: { span: Span; onDone(text: string | null): void }) {
  const [text, setText] = useState(span.decision?.kind === "typed" ? span.decision.text : textOf(span.a) || textOf(span.b));
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => field.current?.select(), []);
  return (
    <form
      className="rounded-xl border border-editor p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() !== "") onDone(text.trim());
      }}
    >
      <label className="text-sm text-pencil" htmlFor="typed">{review.typeLabel}</label>
      <textarea
        id="typed" ref={field} value={text} rows={3} maxLength={2000} onChange={(e) => setText(e.target.value)}
        className="mt-1 w-full resize-y rounded-lg bg-paper p-2.5 font-serif text-[1.25rem] leading-snug text-editor"
        onKeyDown={(e) => {
          if (e.key === "Escape") onDone(null);
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <div className="mt-1 flex gap-2">
        <button type="submit" disabled={text.trim() === ""} className={solid}>{review.save}</button>
        <button type="button" onClick={() => onDone(null)} className="min-h-11 px-3 text-[0.95rem] hover:underline">{review.cancel}</button>
      </div>
    </form>
  );
}
