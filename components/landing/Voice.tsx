"use client";

import { Pause, Play } from "@phosphor-icons/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { landing } from "@/content/copy";
import { usePlayer } from "../review/usePlayer";

export interface Said { text: string; other?: string; start: number; end: number }
interface Props { words: Said[]; from: number; to: number; audioUrl: string; names: { a: string; b: string } }

const ignore = () => undefined;

/** Two seconds of the interview: its sound, each word at its own moment, and the one the models heard differently. */
export function Voice({ words, from, to, audioUrl, names }: Props) {
  const player = usePlayer(audioUrl, ignore), head = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(-1);
  const at = (t: number) => `${(((t - from) / (to - from)) * 100).toFixed(3)}%`;

  useEffect(() => player.onTime((time) => {
    if (head.current) head.current.style.left = `${Math.min(100, Math.max(0, ((time - from) / (to - from)) * 100))}%`;
    setNow(words.findIndex((w) => time >= w.start && time < w.end));
  }), [player, words, from, to]);

  return (
    <div className="relative min-h-0">
      <Image src="/art/voice.webp" alt="" fill priority sizes="100vw" className="sound object-fill" />
      <div ref={head} aria-hidden className={`absolute inset-y-0 w-px bg-ink ${player.playing ? "" : "opacity-0"}`} />
      {words.map((w, i) => (
        <div key={w.start} className={`absolute bottom-0 ${w.other === undefined ? "" : "top-0 border-x border-correction/70"}`} style={{ left: at(w.start), width: `calc(${at(w.end)} - ${at(w.start)})` }}>
          {w.other === undefined ? (
            <span className={`absolute bottom-3 left-0 font-serif text-[clamp(1.05rem,3vw,3rem)] leading-none whitespace-nowrap transition-colors sm:bottom-5 ${now === i ? "text-ink" : "text-ink/75"} ${words[i - 1]?.other === undefined ? "" : "pl-2 sm:pl-4"}`}>{w.text}</span>
          ) : (
            <div className="flex h-full flex-col justify-between bg-gradient-to-b from-paper/0 from-55% to-paper/85 p-2 pt-[4.5rem] sm:p-4 sm:pt-24">
              <button type="button" onClick={() => (player.playing ? player.pause() : player.loop({ from, to }))} className="flex min-h-11 items-center justify-center gap-1 bg-correction px-1 text-sm font-medium whitespace-nowrap text-[#0c0a09] hover:bg-ink sm:gap-2 sm:self-start sm:px-5 sm:text-lg">
                {player.playing ? <Pause weight="fill" /> : <Play weight="fill" />}{player.playing ? landing.hero.stop : landing.hero.hear}
              </button>
              <div>
                <p className="text-xs text-ink/80 sm:text-sm">{names.b}</p>
                <p className="mt-0.5 mb-3 font-serif text-[clamp(1.35rem,4.4vw,4.6rem)] leading-[0.95] tracking-[-0.02em] text-correction sm:mb-5">{w.other}</p>
                <p className="text-xs text-ink/80 sm:text-sm">{names.a}</p>
                <p className="mt-1 mb-1 font-serif text-[clamp(1.05rem,3vw,3rem)] leading-none whitespace-nowrap text-correction underline decoration-1 underline-offset-4 sm:decoration-2">{w.text}</p>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
