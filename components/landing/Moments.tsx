"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";
import { landing } from "@/content/copy";
import { clock } from "@/lib/format";
import { PlayGlyph } from "../review/PlayGlyph";
import { useSolo } from "./useSolo";

export interface Moment {
  picture: StaticImageData;
  /** The stretch the picture covers, and the flagged part inside it. */
  from: number; to: number; start: number; end: number;
  before: string; a: string; b: string; after: string;
}

const AT_REST = { playing: false, loading: false };

/** Three moments both models were sure about. The picture is the sound itself, and it plays. */
export function Moments({ moments, audioUrl, names }: { moments: Moment[]; audioUrl: string; names: { a: string; b: string } }) {
  const { player, toggle } = useSolo(audioUrl), { onTime } = player, [on, setOn] = useState<number | null>(null), root = useRef<HTMLUListElement>(null), copy = landing.problem;
  useEffect(() => onTime((t) => root.current?.querySelectorAll<HTMLElement>("[data-from]").forEach((head) => {
    const from = Number(head.dataset.from), to = Number(head.dataset.to);
    head.style.left = `${Math.min(100, Math.max(0, (100 * (t - from)) / (to - from)))}%`;
  })), [onTime]);
  const press = (m: Moment) => {
    setOn(m.from);
    if (player.playing && on !== m.from) player.loop({ from: m.from, to: m.to });
    else toggle(m.from, m.to);
  };
  return (
    <ul ref={root} className="grid gap-4 md:grid-cols-3">
      {moments.map((m) => {
        const live = player.playing && on === m.from, at = (t: number) => (100 * (t - m.from)) / (m.to - m.from);
        return (
          <li key={m.from} data-rise className="flex flex-col overflow-hidden rounded-[1.25rem] border border-ink/12 bg-sheet">
            <button type="button" aria-label={live ? copy.stop : copy.play(clock(m.from))} onClick={() => press(m)} className="group relative block h-40 w-full overflow-hidden bg-paper -outline-offset-2 lg:h-44">
              <Image src={m.picture} alt={copy.picture(clock(m.from))} sizes="(min-width: 48rem) 32vw, 95vw" className="absolute inset-0 h-full w-full opacity-85 transition-opacity group-hover:opacity-100" />
              <span className="absolute inset-y-2.5 rounded-lg border border-correction bg-correction/12" style={{ left: `${at(m.start)}%`, width: `${at(m.end) - at(m.start)}%` }} />
              <span data-from={m.from} data-to={m.to} className={`absolute inset-y-0 w-[1.5px] bg-ink ${live ? "" : "opacity-0"}`} />
              <span className={`absolute bottom-3 left-3 grid size-12 place-items-center rounded-full ${live ? "bg-correction text-paper" : "bg-ink text-paper"}`}><PlayGlyph player={live ? player : AT_REST} /></span>
              <span className="absolute right-3 bottom-3 rounded-md bg-paper/85 px-2 py-0.5 font-mono text-xs">{clock(m.from)}</span>
            </button>
            <dl className="grid flex-1 content-start gap-3 border-t border-ink/10 p-4 sm:p-5">
              {(["a", "b"] as const).map((id) => (
                <div key={id}>
                  <dt className="text-sm text-pencil">{names[id]}</dt>
                  <dd className="font-serif text-[1.3rem] leading-snug lg:text-[1.4rem]">{m.before} <span className="rounded-md bg-correction/15 box-decoration-clone px-1.5 text-correction">{m[id]}</span> {m.after}</dd>
                </div>
              ))}
            </dl>
          </li>
        );
      })}
    </ul>
  );
}
