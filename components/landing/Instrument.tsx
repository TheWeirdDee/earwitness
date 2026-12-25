"use client";

import { ArrowCounterClockwise, ArrowRight, Check } from "@phosphor-icons/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, type CSSProperties } from "react";
import { landing } from "@/content/copy";
import { clock } from "@/lib/format";
import { PlayGlyph } from "../review/PlayGlyph";
import { useDemo, type Flag } from "./useDemo";

export interface Token {
  start: number; end: number;
  /** Where it sits on the tape, in seconds. A fast word is nudged along so it never prints over the one before. */
  x: number;
  a: string; b: string; differs: boolean;
}
type Reading = "a" | "b";

interface Props {
  tokens: Token[];
  /** The stretch of recording on the tape, and the sentence that plays. */
  from: number; to: number; begin: number; rest: number;
  wave: { quiet: string; loud: string };
  total: number; flags: number; flag: Flag;
  names: Record<Reading, string>;
}

const copy = landing.instrument, RUN = 2600;
const place = (t: Token, from: number) => ({ left: `calc(${(t.x - from).toFixed(3)} * var(--pps))`, width: `calc(${(t.end - t.start).toFixed(3)} * var(--pps))` });

/**
 * One real sentence. Its sound runs past the line, both models write what they heard at the moment they heard it,
 * and the place where they differ waits for a person. The choice made here is the full example's own.
 */
export function Instrument({ tokens, from, to, begin, rest, wave, total, flags, flag, names }: Props) {
  const { player, toggle, decision, settle, settled } = useDemo(flag), { onTime } = player;
  const kept = decision?.kind === "keep" ? decision.reading : null;
  const root = useRef<HTMLDivElement>(null), tape = useRef<HTMLDivElement>(null), time = useRef<HTMLSpanElement>(null), intro = useRef(0);
  const doubt = tokens.find((t) => t.differs && t.start > begin && t.end < rest), sentence = tokens.filter((t) => t.start >= begin && t.end <= rest);

  const show = useCallback((t: number) => {
    tape.current?.style.setProperty("--t", t.toFixed(3));
    root.current?.closest<HTMLElement>("[data-hero]")?.style.setProperty("--p", Math.min(1, Math.max(0, (t - begin) / (rest - begin))).toFixed(4));
    if (time.current) time.current.textContent = clock(t);
    root.current?.querySelectorAll<HTMLElement>("[data-t]").forEach((el) => el.toggleAttribute("data-on", Number(el.dataset.t) <= t));
  }, [begin, rest]);

  // The tape runs once, to the end of the sentence, and stays there.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const began = performance.now() + 350;
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - began) / RUN));
      show(begin + (rest - begin) * (1 - (1 - k) ** 1.6));
      if (k < 1) intro.current = requestAnimationFrame(step);
    };
    intro.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(intro.current);
  }, [begin, rest, show]);

  useEffect(() => onTime((t) => {
    if (t >= begin - 0.1) show(t);
  }), [onTime, show, begin]);

  const hear = () => {
    cancelAnimationFrame(intro.current);
    toggle(begin, rest + 0.1);
    if (player.playing) show(rest);
  };
  if (!doubt) return null;

  const row = (id: Reading) => (
    <div className={`absolute inset-x-0 h-[27%] ${id === "a" ? "top-0" : "bottom-0"}`}>
      {tokens.map((t, i) => (
        <span key={t.start} data-t={t.start} data-on={t.start <= rest ? "" : undefined} style={{ ...place(t, from), "--rise": id === "a" ? "0.7rem" : "-0.7rem" } as CSSProperties}
          className={`said absolute flex h-full justify-start font-serif text-[0.98rem] whitespace-nowrap lg:items-center lg:py-0 lg:text-[1.2rem] ${id === "a" ? "items-end pb-2" : "items-start pt-2"} ${t.differs ? `px-2 ${t === doubt && decision ? (kept === id ? "text-editor" : "text-graphite line-through") : "text-correction"}` : `text-ink/85 ${tokens[i - 1]?.differs ? "pl-2" : ""}`}`}>
          {t[id]}
        </span>
      ))}
    </div>
  );

  return (
    <div ref={root} role="group" aria-label={copy.label} className="overflow-hidden rounded-[1.25rem] border border-ink/12 bg-sheet shadow-[0_30px_80px_-30px_rgb(0_0_0/0.9)]">
      <div className="flex h-12 items-center justify-between gap-4 border-b border-ink/10 px-4 text-sm text-pencil lg:h-11 lg:px-6">
        <span className="truncate">{copy.source}</span>
        <span className="shrink-0 font-mono text-[0.8rem] whitespace-nowrap tabular-nums"><span ref={time} className="text-ink">{clock(rest)}</span> / {clock(Math.round(total))}</span>
      </div>

      <div aria-hidden className="grid lg:grid-cols-[8.5rem_1fr]">
        <div className="hidden border-r border-ink/10 px-6 text-sm text-pencil lg:block">
          <div className="relative h-full">
            <span className="absolute top-0 flex h-[27%] items-center">{names.a}</span>
            <span className="absolute top-[27%] flex h-[46%] items-center">{copy.sound}</span>
            <span className="absolute bottom-0 flex h-[27%] items-center">{names.b}</span>
          </div>
        </div>
        <div className="relative h-[14.5rem] overflow-hidden lg:h-[clamp(10.5rem,23svh,15rem)]">
          <div ref={tape} className="tape absolute inset-y-0 left-[78%] lg:left-[66%]" style={{ "--from": from, "--length": to - from, "--t": rest } as CSSProperties}>
            {tokens.filter((t) => t.differs).map((t) => (
              <span key={t.start} data-t={t.start} data-on={t.start <= rest ? "" : undefined} style={{ ...place(t, from), "--rise": "0" } as CSSProperties}
                className={`said absolute inset-y-2.5 rounded-lg border ${t === doubt && decision ? "border-editor/60 bg-editor/12" : "border-correction/55 bg-correction/12"}`} />
            ))}
            {row("a")}
            <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="absolute top-[27%] h-[46%] w-full" fill="none" strokeWidth={2.6} strokeLinecap="round">
              <path d={wave.quiet} vectorEffect="non-scaling-stroke" className="stroke-ink/80" />
              <path d={wave.loud} vectorEffect="non-scaling-stroke" className="stroke-correction" />
            </svg>
            {row("b")}
          </div>
          <div className="absolute inset-y-0 right-0 left-[78%] border-l-[1.5px] border-ink bg-sheet/72 lg:left-[66%]" />
          <span className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-sheet to-sheet/0 lg:w-20" />
          <span className="absolute top-2 left-4 text-xs text-pencil lg:hidden">{names.a}</span>
          <span className="absolute bottom-2 left-4 text-xs text-pencil lg:hidden">{names.b}</span>
        </div>
      </div>

      <div className="grid border-t border-ink/10 lg:grid-cols-[1fr_auto]">
        <div className="px-4 py-4 lg:px-6 lg:py-3.5">
          <p className="text-sm text-pencil">{copy.draft}</p>
          <p className="mt-1.5 font-serif text-[1.35rem] leading-[1.35] lg:text-[1.65rem]">
            {sentence.map((t) => (
              <span key={t.start} data-t={t.start} data-on="" className="said" style={{ "--rise": "0" } as CSSProperties}>
                {t !== doubt ? t.a : decision ? <span className="text-editor underline decoration-[1.5px] underline-offset-[0.22em]">{decision.kind === "keep" ? t[decision.reading] : decision.kind === "typed" ? decision.text : ""}</span> : (
                  <span className="text-correction"><span className="underline decoration-[1.5px] underline-offset-[0.22em]">{t.a}</span> / <span className="underline decoration-[1.5px] underline-offset-[0.22em]">{t.b}</span></span>
                )}{" "}
              </span>
            ))}
          </p>
        </div>
        <div className="border-t border-ink/10 px-4 py-4 lg:border-t-0 lg:border-l lg:px-6 lg:py-3.5">
          <p aria-live="polite" className={`text-sm ${decision ? "text-editor" : "text-correction"}`}>{decision ? copy.settled(Math.max(0, flags - settled)) : copy.ask}</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button type="button" onClick={hear} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-ink px-3 font-medium whitespace-nowrap sm:px-4 text-paper hover:bg-ink/85">
              <PlayGlyph player={player} />{player.loading ? copy.loading : player.playing ? copy.stop : copy.hear}
            </button>
            {decision ? (
              <>
                <button type="button" onClick={() => settle(null)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-ink/20 px-4 hover:border-ink/50"><ArrowCounterClockwise />{copy.undo}</button>
                <Link href="/s/demo-phone?at=205" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-editor/60 px-4 text-editor hover:border-editor">{copy.next}<ArrowRight /></Link>
              </>
            ) : (["a", "b"] as const).map((id) => (
              <button key={id} type="button" aria-label={copy.keep(doubt[id], names[id])} onClick={() => settle({ kind: "keep", reading: id })} className="group inline-flex min-h-11 items-center gap-2 rounded-xl border border-ink/20 px-3 whitespace-nowrap sm:px-4 hover:border-editor hover:text-editor">
                <Check className="text-pencil group-hover:text-editor" /><span className="font-serif text-lg leading-none">{doubt[id]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="sr-only">{copy.heard(names.a, sentence.map((t) => t.a).join(" "))} {copy.heard(names.b, sentence.map((t) => t.b).join(" "))}</p>
    </div>
  );
}
