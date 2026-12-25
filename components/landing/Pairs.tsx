"use client";

import { useState } from "react";
import { landing } from "@/content/copy";
import { clock } from "@/lib/format";
import { PlayGlyph } from "../review/PlayGlyph";
import { useSolo } from "./useSolo";

export interface Pair { start: number; end: number; before: string; a: string; b: string; after: string }
interface Props { pairs: Pair[]; audioUrl: string; names: { a: string; b: string } }

const AT_REST = { playing: false, loading: false };

/** Real sentences that both models wrote with confidence, and the moment that decides between them. */
export function Pairs({ pairs, audioUrl, names }: Props) {
  const { player, toggle } = useSolo(audioUrl), [on, setOn] = useState<number | null>(null), copy = landing.problem;
  const press = (p: Pair) => {
    setOn(p.start);
    if (player.playing && on !== p.start) player.loop({ from: p.start, to: p.end });
    else toggle(p.start, p.end);
  };
  return (
    <ul className="border-t border-ink/15">
      {pairs.map((p) => {
        const live = player.playing && on === p.start;
        return (
          <li key={p.start} className="grid grid-cols-[auto_1fr] gap-x-4 border-b border-ink/15 py-4 sm:gap-x-6 lg:py-[clamp(0.8rem,2.2svh,1.6rem)]">
            <button type="button" aria-label={live ? copy.stop : copy.play(clock(p.start))} onClick={() => press(p)} className={`grid size-12 place-items-center self-center rounded-full border ${live ? "border-ink bg-ink text-paper" : "border-ink/30 hover:border-ink"}`}>
              <PlayGlyph player={live ? player : AT_REST} />
            </button>
            <dl className="grid gap-2">
              {(["a", "b"] as const).map((id) => (
                <div key={id} className="grid items-baseline gap-x-4 sm:grid-cols-[4.5rem_1fr]">
                  <dt className="text-sm text-pencil">{names[id]}</dt>
                  <dd className="font-serif text-[1.3rem] leading-snug sm:text-[clamp(1.4rem,1.75vw,2rem)]">{p.before} <span className="rounded-md bg-correction/15 box-decoration-clone px-1.5 py-0.5 text-correction">{p[id]}</span> {p.after}</dd>
                </div>
              ))}
            </dl>
          </li>
        );
      })}
    </ul>
  );
}
