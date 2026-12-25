"use client";

import { ArrowCounterClockwise, ArrowRight, X } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { landing } from "@/content/copy";
import { clock } from "@/lib/format";
import { PlayGlyph } from "../review/PlayGlyph";
import { Bars, type BarsProps } from "./Bars";
import { useDemo, type Flag } from "./useDemo";

interface Props { from: number; to: number; gap: { start: number; end: number }; phrase: string; name: string; before: string; after: string; wave: BarsProps; flag: Flag }

/** The pause itself: speech on both sides, nothing in the middle, and the sentence a model put there. Settling it here settles the example. */
export function Quiet({ from, to, gap, phrase, name, before, after, wave, flag }: Props) {
  const { player, toggle, decision, settle } = useDemo(flag), { onTime } = player, gone = decision?.kind === "nothing_said", head = useRef<HTMLSpanElement>(null), copy = landing.silence;
  const at = (t: number) => `${(((t - from) / (to - from)) * 100).toFixed(2)}%`;
  useEffect(() => onTime((t) => {
    if (head.current) head.current.style.left = `${Math.min(100, Math.max(0, ((t - from) / (to - from)) * 100))}%`;
  }), [onTime, from, to]);

  return (
    <div className="overflow-hidden rounded-[1.25rem] border border-ink/12 bg-sheet">
      <div className="relative h-[15rem] sm:h-[clamp(16rem,44svh,30rem)]">
        <div className="hatch absolute inset-y-0" style={{ left: at(gap.start), right: `calc(100% - ${at(gap.end)})` }} />
        <Bars {...wave} className="absolute inset-x-0 top-[22%] h-[56%] w-full" />
        <span ref={head} aria-hidden className={`absolute inset-y-0 left-0 w-[1.5px] bg-ink ${player.playing ? "" : "opacity-0"}`} />
        <p className="absolute bottom-3 left-4 hidden max-w-[22%] font-serif text-lg text-pencil sm:block sm:left-6">{before}</p>
        <p className="absolute right-6 bottom-3 hidden max-w-[24%] text-right font-serif text-lg text-pencil sm:block">{after}</p>
        <div className="absolute inset-y-0 grid place-content-center px-3 text-center" style={{ left: at(gap.start), right: `calc(100% - ${at(gap.end)})` }}>
          <p className="text-sm text-pencil">{gone ? copy.removed : copy.wrote(name)}</p>
          <p className={`mt-1 bg-sheet px-2 font-serif text-[1.35rem] leading-tight sm:px-4 sm:py-1 sm:text-[2.4rem] ${gone ? "text-graphite line-through decoration-2" : "text-correction"}`}>{phrase}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => toggle(gap.start - 0.9, gap.end + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-ink px-4 font-medium text-paper hover:bg-ink/85">
            <PlayGlyph player={player} />{player.loading ? landing.instrument.loading : player.playing ? copy.stop : copy.hear}
          </button>
          <button type="button" aria-pressed={gone} onClick={() => settle(gone ? null : { kind: "nothing_said" })} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-ink/20 px-4 hover:border-ink/50">
            {gone ? <ArrowCounterClockwise /> : <X />}{gone ? copy.undo : copy.nothing}
          </button>
        </div>
        <div className="flex items-center gap-5 text-sm text-pencil">
          <span className="font-mono text-[0.8rem]">{clock(gap.start)} – {clock(gap.end)}</span>
          <Link href="/s/demo-pause" className="inline-flex min-h-11 items-center gap-1.5 text-ink hover:underline hover:underline-offset-4">{copy.open}<ArrowRight /></Link>
        </div>
      </div>
    </div>
  );
}
