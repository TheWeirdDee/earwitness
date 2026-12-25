"use client";

import { memo, useEffect, useMemo, useRef, type KeyboardEvent, type MouseEvent, type RefObject } from "react";
import { review } from "@/content/copy";
import { clock } from "@/lib/format";
import { paragraphs, settledText, textOf, type Item, type Paragraph } from "@/lib/session/settle";
import type { Session, Span } from "@/lib/types";
import { Caret, DeleteLoop } from "./marks";
import type { Player } from "./usePlayer";

/** What a flagged span looks like in the text: struck, underlined, inserted or settled. */
export function MarkedSpan({ span, current }: { span: Span; current: boolean }) {
  const draft = textOf(span.a), other = textOf(span.b), settled = settledText(span);
  const ring = current ? "rounded-md bg-[color-mix(in_srgb,currentColor_8%,transparent)] outline-2 outline-offset-3 outline-current" : "hover:bg-[color-mix(in_srgb,currentColor_9%,transparent)] rounded-md";

  if (settled !== null) {
    return (
      <span className={`text-editor transition-colors duration-500 ${ring}`}>
        {settled !== "" ? settled : <s className="opacity-65">{draft || other || "\u2038"}</s>}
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
        <Caret /> <span className="font-sans text-[0.72em]">{review.unheardMark}</span>
      </span>
    );
  }
  if (draft === "") {
    return (
      <span className={`text-correction ${ring}`}>
        <Caret />
        <span className="italic">{other}</span>
      </span>
    );
  }
  return <span className={`text-correction underline decoration-2 underline-offset-[5px] ${span.label === "trivial" ? "decoration-dotted" : ""} ${ring}`}>{draft}</span>;
}

const kindLabel = (span: Span) => `${review.kinds[span.kind]}: ${textOf(span.a) || textOf(span.b) || review.unheardMark}`;

function Piece({ item, selected }: { item: Item; selected: string | null }) {
  if (item.type === "word") return <span data-t={item.word.start}>{item.word.text} </span>;
  const { span } = item, current = span.id === selected;
  return (
    <>
      <span role="button" tabIndex={current ? 0 : -1} data-t={span.start} data-span={span.id} aria-current={current || undefined} aria-label={kindLabel(span)} className="cursor-pointer">
        <MarkedSpan span={span} current={current} />
      </span>{" "}
    </>
  );
}

const Block = memo(function Block({ paragraph, selected }: { paragraph: Paragraph; selected: string | null }) {
  return (
    <div className="grid grid-cols-[2.75rem_1fr] gap-x-3 sm:grid-cols-[3.75rem_1fr] sm:gap-x-5">
      <span className="pt-[0.5em] text-right font-mono text-xs text-pencil tabular-nums">{clock(paragraph.start)}</span>
      <p className="pr-1 font-serif text-[1.1875rem] leading-[1.75] text-pretty sm:text-[1.3125rem]">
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

function bring(element: Element, smooth: boolean) {
  const wide = window.matchMedia("(min-width: 64rem)").matches, still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // On a phone the readings slide up over the page, so what counts as visible ends where they begin.
  const sheet = document.querySelector("aside")?.getBoundingClientRect().top ?? window.innerHeight;
  const box = element.getBoundingClientRect(), top = wide ? 220 : 150, bottom = wide ? window.innerHeight * 0.82 : sheet - 12;
  if (box.height > 0 && box.top >= top && box.bottom <= bottom) return;
  element.scrollIntoView({ block: wide ? "center" : "start", behavior: smooth && !still ? "smooth" : "auto" });
}

let watching = new AbortController();

/**
 * Brings something into the open part of the page, and leaves the page alone if it is already there.
 * Lines can break differently while the page is still moving, when the typeface or the counts arrive,
 * so it looks again when the movement ends and when a typeface comes in.
 * Someone who has started to scroll, type or search in the meantime is left where they went.
 */
export function reveal(element: Element | null | undefined, smooth = true) {
  watching.abort();
  if (!element) return;
  const { signal } = watching = new AbortController(), mine = watching, moving = Date.now();
  const again = () => bring(element, false);
  for (const act of ["wheel", "touchmove", "pointerdown", "keydown", "input"]) addEventListener(act, () => mine.abort(), { passive: true, signal });
  addEventListener("scrollend", () => Date.now() - moving < 4000 && again(), { capture: true, signal });
  document.fonts.addEventListener("loadingdone", again, { signal });
  bring(element, smooth);
}

interface Props {
  root: RefObject<HTMLDivElement | null>;
  session: Pick<Session, "agreed" | "spans">;
  selected: string | null;
  player: Player;
  onSelect(id: string): void;
}

export function Galley({ root, session, selected, player, onSelect }: Props) {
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
  }, [root, player, blocks]);

  const first = useRef(true);
  useEffect(() => {
    reveal(root.current?.querySelector(`[data-span="${selected}"]`), !first.current);
    first.current = false;
  }, [root, selected]);

  const open = (target: EventTarget) => {
    const hit = target instanceof HTMLElement ? target.closest<HTMLElement>("[data-t]") : null;
    if (hit?.dataset.span) onSelect(hit.dataset.span);
    else if (hit) player.playFrom(Number(hit.dataset.t));
  };

  return (
    <div
      ref={root} className="space-y-5 [&_[data-t]]:scroll-mt-40" aria-label={review.galleyLabel} role="region"
      onClick={(e: MouseEvent) => open(e.target)}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key === "Enter") open(e.target);
      }}
    >
      {blocks.map((p) => <Block key={p.start} paragraph={p} selected={selected} />)}
    </div>
  );
}
