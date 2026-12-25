"use client";

import { memo, useEffect, useMemo, useRef, type KeyboardEvent, type MouseEvent } from "react";
import { review } from "@/content/copy";
import { clock } from "@/lib/format";
import { paragraphs, settledText, textOf, type Item, type Paragraph } from "@/lib/session/settle";
import type { Session, Span } from "@/lib/types";
import { Caret, DeleteLoop, Query, Settled } from "./marks";
import type { Player } from "./usePlayer";

/** What a flagged span looks like on the proof: struck, underlined, inserted or settled. */
export function MarkedSpan({ span, current }: { span: Span; current: boolean }) {
  const draft = textOf(span.a), other = textOf(span.b), settled = settledText(span);
  const ring = current ? "rounded-xs bg-[color-mix(in_srgb,currentColor_13%,transparent)] outline-2 outline-offset-2 outline-current" : "";

  if (settled !== null) {
    const removed = draft || other;
    return (
      <span className={`text-editor transition-colors duration-500 ${ring}`}>
        {settled !== "" ? <span className="underline decoration-1 underline-offset-4">{settled}</span> : <s className="opacity-70">{removed || "\u2038"}</s>}
      </span>
    );
  }
  if (span.kind === "no_speech") {
    return (
      <span className={`text-correction ${ring}`}>
        <s className="decoration-[1.5px]">{draft || other}</s>
        <DeleteLoop />
      </span>
    );
  }
  if (span.kind === "unheard") {
    return (
      <span className={`text-correction ${ring}`}>
        <Caret /> <span className="font-mono text-[0.68em]">{review.unheardMark}</span>
      </span>
    );
  }
  if (draft === "") {
    return (
      <span className={`text-correction ${ring}`}>
        <Caret />
        <span className="text-[0.88em] italic">{other}</span>
      </span>
    );
  }
  return <span className={`text-correction underline decoration-2 underline-offset-4 ${ring}`}>{draft}</span>;
}

const kindLabel = (span: Span) => `${review.kinds[span.kind]}: ${textOf(span.a) || textOf(span.b) || review.unheardMark}`;

function Piece({ item, selected }: { item: Item; selected: string | null }) {
  if (item.type === "word") return <span data-t={item.word.start}>{item.word.text} </span>;
  const { span } = item, current = span.id === selected;
  return (
    <>
      <span
        role="button" tabIndex={current ? 0 : -1} data-t={span.start} data-span={span.id} aria-current={current || undefined}
        aria-label={kindLabel(span)} className="cursor-pointer scroll-mt-28"
      >
        <MarkedSpan span={span} current={current} />
      </span>
      {/* No top is set, so the mark stays on its own line of text and hangs in the margin. */}
      <span aria-hidden className="absolute right-0 hidden sm:block">
        {span.decision ? <Settled className="text-editor" /> : span.kind === "disputed" ? <Query className="text-correction" /> : null}
      </span>{" "}
    </>
  );
}

const Block = memo(function Block({ paragraph, selected }: { paragraph: Paragraph; selected: string | null }) {
  return (
    <div className="relative grid grid-cols-[3.25rem_1fr] gap-x-3 sm:grid-cols-[4.5rem_1fr] sm:pr-10 [contain-intrinsic-size:auto_7rem] [content-visibility:auto]">
      <span className="pt-[0.45em] text-right font-mono text-xs text-pencil tabular-nums">{clock(paragraph.start)}</span>
      <p className="font-serif text-[1.1875rem] leading-[1.75] text-pretty sm:text-[1.3125rem]">
        {paragraph.items.map((item) => (
          <Piece key={item.type === "word" ? `w${item.word.start}` : item.span.id} item={item} selected={selected} />
        ))}
      </p>
    </div>
  );
}, (before, after) => {
  if (before.paragraph.items.length !== after.paragraph.items.length) return false;
  const mine = (p: Paragraph, id: string | null) => (id !== null && p.items.some((i) => i.type === "span" && i.span.id === id) ? id : null);
  if (mine(before.paragraph, before.selected) !== mine(after.paragraph, after.selected)) return false;
  return before.paragraph.items.every((item, i) => {
    const next = after.paragraph.items[i];
    return item.type === "word" || (next?.type === "span" && next.span.decision === item.span.decision);
  });
});

interface Props {
  session: Pick<Session, "agreed" | "spans">;
  selected: string | null;
  player: Player;
  onSelect(id: string): void;
}

export function Galley({ session, selected, player, onSelect }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const blocks = useMemo(() => paragraphs(session), [session]);

  // The word being spoken is marked straight on the element. A render per word would be far too many.
  useEffect(() => {
    const words = [...(root.current?.querySelectorAll<HTMLElement>("[data-t]") ?? [])];
    const starts = words.map((w) => Number(w.dataset.t));
    let marked: HTMLElement | undefined;
    const stop = player.onTime((time) => {
      let low = 0, high = starts.length;
      while (low < high) {
        const middle = (low + high) >> 1;
        if ((starts[middle] ?? 0) <= time + 0.02) low = middle + 1;
        else high = middle;
      }
      const next = words[low - 1];
      if (next === marked) return;
      marked?.removeAttribute("data-now");
      next?.setAttribute("data-now", "");
      marked = next;
    });
    return () => {
      stop();
      marked?.removeAttribute("data-now");
    };
  }, [player, blocks]);

  const shown = useRef(selected);
  useEffect(() => {
    if (shown.current === selected) return;
    shown.current = selected;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // On a phone the queue covers the lower half, so the span goes to the top instead of the middle.
    const wide = window.matchMedia("(min-width: 64rem)").matches;
    root.current?.querySelector(`[data-span="${selected}"]`)?.scrollIntoView({ block: wide ? "center" : "start", behavior: still ? "auto" : "smooth" });
  }, [selected]);

  const open = (target: EventTarget) => {
    const hit = target instanceof HTMLElement ? target.closest<HTMLElement>("[data-t]") : null;
    if (hit?.dataset.span) onSelect(hit.dataset.span);
    else if (hit) player.playFrom(Number(hit.dataset.t));
  };

  return (
    <div
      ref={root} className="space-y-6" aria-label={review.galleyLabel} role="region"
      onClick={(e: MouseEvent) => open(e.target)}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key === "Enter") open(e.target);
      }}
    >
      {blocks.map((p) => <Block key={p.start} paragraph={p} selected={selected} />)}
    </div>
  );
}
