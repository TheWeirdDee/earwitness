"use client";

import { ArrowLeft, ArrowRight, ArrowUUpLeft, Pause, Play } from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { review } from "@/content/copy";
import { align } from "@/lib/align/align";
import { clock } from "@/lib/format";
import { textOf } from "@/lib/session/settle";
import type { Decision, Session, Span, Word } from "@/lib/types";
import type { Player } from "./usePlayer";
import { Wave } from "./Wave";

/** Eight words of agreed context, three of them on a phone. */
const CONTEXT = 8, NEAR = 3;

export function shortName(recogniser: string): string {
  return ["Whisper", "Nova-3", "Parakeet"].find((name) => recogniser.includes(name)) ?? recogniser;
}

/** The two readings with only their differing words in red. */
export function Reading({ words, against, side }: { words: Word[]; against: Word[]; side: "a" | "b" }) {
  const same = useMemo(() => {
    const ops = side === "a" ? align(words, against) : align(against, words);
    return new Set(ops.flatMap((op) => (op.op === "both" ? op[side] : [])));
  }, [words, against, side]);
  if (words.length === 0) return <span className="font-mono text-[0.8em] text-correction">{review.noWords}</span>;
  return words.map((w, i) => <span key={i} className={same.has(w) ? "" : "text-correction"}>{w.text} </span>);
}

function decisionLabel(decision: Decision): string {
  switch (decision.kind) {
    case "keep": return review.settledAs[decision.reading];
    case "typed": return review.settledAs.typed;
    case "nothing_said": return review.settledAs.nothing;
    case "bulk_trivial": return review.settledAs.bulk;
  }
}

function Action({ hint, chosen = false, onClick, children }: { hint: string; chosen?: boolean; onClick(): void; children: ReactNode }) {
  return (
    <button
      type="button" onClick={onClick} aria-pressed={chosen}
      className={`flex min-h-11 items-center justify-between gap-2 border px-3 text-left text-[0.95rem] leading-tight transition-colors ${chosen ? "border-editor bg-editor text-paper" : "border-ink/30 hover:border-ink hover:bg-ink/5"}`}
    >
      {children}
      <kbd className={`hidden font-mono text-xs lg:inline ${chosen ? "text-paper/80" : "text-pencil"}`}>{hint}</kbd>
    </button>
  );
}

export interface QueueCardProps {
  session: Session;
  peaks: Uint8Array;
  span: Span;
  position: { at: number; total: number };
  player: Player;
  wider: number;
  typing: boolean;
  canUndo: boolean;
  onWider(): void;
  onReplay(): void;
  onTyping(on: boolean): void;
  onDecide(decision: Decision): void;
  onMove(by: 1 | -1): void;
  onUndo(): void;
}

export function QueueCard(props: QueueCardProps) {
  const { session, peaks, span, position, player, wider, typing } = props;
  const from = Math.max(0, span.start - 1 - wider), to = Math.min(session.durationSeconds, span.end + 1 + wider);
  const { before, after } = useMemo(() => ({
    before: session.agreed.filter((w) => w.start < span.start).slice(-CONTEXT),
    after: session.agreed.filter((w) => w.start >= span.start).slice(0, CONTEXT),
  }), [session.agreed, span.start]);
  const chosen = span.decision, kept = chosen?.kind === "keep" ? chosen.reading : null;

  return (
    <div className="flex flex-col gap-2.5 lg:gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={`text-xl font-medium ${chosen ? "text-editor" : "text-correction"}`}>{review.kinds[span.kind]}</h2>
        <span className="shrink-0 font-mono text-xs text-pencil tabular-nums">
          {clock(span.start)}
          {span.label && ` \u00b7 ${review[span.label]}`}
        </span>
      </div>

      <Wave peaks={peaks} speech={session.speech} spans={session.spans} from={from} to={to} height={48} label={review.kinds[span.kind]} selected={span.id} focus={span} player={player} />

      <div className="flex items-center gap-2 font-mono text-xs">
        <button type="button" onClick={props.onReplay} className="flex min-h-11 items-center gap-2 bg-ink px-4 text-sm text-paper hover:bg-ink/85">
          {player.playing ? <Pause weight="fill" /> : <Play weight="fill" />}
          {player.playing ? review.pause : review.play}
        </button>
        <div role="group" aria-label={review.speed} className="flex border border-ink/30">
          {[0.75, 1].map((rate) => (
            <button key={rate} type="button" aria-pressed={player.rate === rate} onClick={() => player.setRate(rate)} className={`min-h-11 px-3 ${player.rate === rate ? "bg-ink/10" : "text-pencil hover:text-ink"}`}>
              {rate}x
            </button>
          ))}
        </div>
        <button type="button" onClick={props.onWider} className="min-h-11 border border-ink/30 px-3 hover:border-ink">{review.wider}</button>
      </div>

      {span.kind !== "unheard" && (
        <dl className="max-h-[22svh] overflow-y-auto border-y border-ink/20 lg:max-h-[34svh]">
          {(["a", "b"] as const).map((id) => (
            <div key={id} className={`py-1.5 lg:py-2.5 ${id === "b" ? "border-t border-dashed border-ink/25" : ""}`}>
              <dt className="mb-0.5 font-mono text-xs text-pencil">{review.reading(id === "a" ? "A" : "B", shortName(session.recognisers[id]))}</dt>
              <dd className="text-[1.0625rem] leading-snug">
                <span className="text-pencil"><span className="max-lg:hidden">{textOf(before.slice(0, -NEAR))} </span>{textOf(before.slice(-NEAR))} </span>
                <Reading words={span[id]} against={span[id === "a" ? "b" : "a"]} side={id} />
                <span className="text-pencil"> {textOf(after.slice(0, NEAR))}<span className="max-lg:hidden"> {textOf(after.slice(NEAR))}</span></span>
              </dd>
            </div>
          ))}
        </dl>
      )}

      {chosen && (
        <p className="text-editor">
          {decisionLabel(chosen)}
          {chosen.kind === "typed" && <span className="italic">: {chosen.text}</span>}
        </p>
      )}

      {typing ? <TypeBox key={span.id} span={span} onDone={(text) => (text === null ? props.onTyping(false) : props.onDecide({ kind: "typed", text }))} /> : (
        <div className="grid grid-cols-2 gap-2">
          {span.kind !== "unheard" && (
            <>
              <Action hint="1" chosen={kept === "a"} onClick={() => props.onDecide({ kind: "keep", reading: "a" })}>{review.keepA}</Action>
              <Action hint="2" chosen={kept === "b"} onClick={() => props.onDecide({ kind: "keep", reading: "b" })}>{review.keepB}</Action>
            </>
          )}
          <Action hint="E" chosen={chosen?.kind === "typed"} onClick={() => props.onTyping(true)}>{review.type}</Action>
          <Action hint="X" chosen={chosen?.kind === "nothing_said"} onClick={() => props.onDecide({ kind: "nothing_said" })}>{review.nothing}</Action>
        </div>
      )}

      <div className="flex items-center justify-between font-mono text-xs">
        <button type="button" onClick={props.onUndo} disabled={!props.canUndo} className="flex min-h-11 items-center gap-1.5 pr-3 enabled:hover:underline disabled:opacity-45">
          <ArrowUUpLeft /> {review.undo}
        </button>
        <span className="text-pencil tabular-nums">{review.position(position.at, position.total)}</span>
        <div className="flex">
          <button type="button" onClick={() => props.onMove(-1)} aria-label={review.previous} className="grid size-11 place-items-center hover:bg-ink/5"><ArrowLeft size={16} /></button>
          <button type="button" onClick={() => props.onMove(1)} className="flex min-h-11 items-center gap-1.5 pl-2 hover:underline">{review.skip} <ArrowRight size={16} /></button>
        </div>
      </div>
    </div>
  );
}

function TypeBox({ span, onDone }: { span: Span; onDone(text: string | null): void }) {
  const current = span.decision?.kind === "typed" ? span.decision.text : textOf(span.a) || textOf(span.b);
  const [text, setText] = useState(current);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => field.current?.select(), []);
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() !== "") onDone(text.trim());
      }}
    >
      <label className="font-mono text-xs text-pencil" htmlFor="typed">{review.typeLabel}</label>
      <textarea
        id="typed" ref={field} value={text} rows={2} maxLength={2000} onChange={(e) => setText(e.target.value)}
        className="w-full resize-y border border-editor bg-white/50 p-2.5 text-lg text-editor"
        onKeyDown={(e) => {
          if (e.key === "Escape") onDone(null);
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <div className="flex gap-2">
        <button type="submit" disabled={text.trim() === ""} className="min-h-11 bg-editor px-4 text-paper disabled:opacity-50">{review.save}</button>
        <button type="button" onClick={() => onDone(null)} className="min-h-11 px-3 hover:underline">{review.cancel}</button>
      </div>
    </form>
  );
}
