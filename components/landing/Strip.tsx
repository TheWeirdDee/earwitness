"use client";

import { Pause, Play } from "@phosphor-icons/react";
import { useState } from "react";
import { landing, review } from "@/content/copy";
import { decodePeaks } from "@/lib/client/sessions";
import { shortName } from "@/lib/session/names";
import { PAD } from "@/lib/session/settle";
import type { Session, Span } from "@/lib/types";
import { Galley } from "../review/Galley";
import { Reading } from "../review/QueueCard";
import { usePlayer } from "../review/usePlayer";
import { Wave } from "../review/Wave";

interface Props {
  recognisers: Session["recognisers"];
  part: Pick<Session, "agreed" | "spans" | "speech">;
  /** Every flag in the recording, for the tape. */
  flags: Span[];
  peaks: string;
  duration: number;
  first: string;
  audioUrl: string;
}

const ignore = () => undefined;

/** The review screen in one strip, on a real recording. Every mark plays the seconds behind it. */
export function Strip({ recognisers, part, flags, peaks, duration, first, audioUrl }: Props) {
  const [selected, setSelected] = useState(first);
  const [levels] = useState(() => decodePeaks(peaks));
  const player = usePlayer(audioUrl, ignore);
  const span = part.spans.find((s) => s.id === selected);
  const play = (s: Span) => player.loop({ from: Math.max(0, s.start - PAD), to: Math.min(duration, s.end + PAD) });
  if (!span) return null;
  const from = Math.max(0, span.start - PAD), to = Math.min(duration, span.end + PAD);

  return (
    <div className="grid min-w-0 grid-rows-[auto_1fr] border-y border-ink/25 bg-sheet">
      <div className="min-w-0 border-b border-ink/20 px-4 sm:px-8">
        <Wave peaks={levels} speech={part.speech} spans={flags} from={0} to={duration} height={64} label={review.tapeLabel} selected={selected} player={player} />
      </div>
      <div className="mx-auto grid w-full max-w-[90rem] content-center gap-x-16 gap-y-4 px-4 py-4 sm:px-8 lg:grid-cols-[minmax(0,1fr)_27rem] lg:py-6">
        <Galley session={part} selected={selected} player={player} onSelect={(id) => {
          const next = part.spans.find((s) => s.id === id);
          setSelected(id);
          if (next) play(next);
        }} />
        <div className="flex gap-4 border-t border-ink/20 pt-3 lg:block lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          <div className="hidden lg:block">
            <Wave peaks={levels} speech={part.speech} spans={part.spans} from={from} to={to} height={56} label={review.kinds[span.kind]} selected={span.id} focus={span} player={player} />
          </div>
          <dl className="min-w-0 flex-1 lg:mt-3">
            {(["a", "b"] as const).map((id) => (
              <div key={id} className={`grid grid-cols-[6.5rem_1fr] items-baseline gap-2 py-1.5 sm:grid-cols-[7.5rem_1fr] ${id === "b" ? "border-t border-dashed border-ink/25" : ""}`}>
                <dt className="font-mono text-xs text-pencil">{review.reading(id === "a" ? "A" : "B", shortName(recognisers[id]))}</dt>
                <dd className="line-clamp-2 text-lg leading-snug sm:text-xl"><Reading words={span[id]} against={span[id === "a" ? "b" : "a"]} side={id} /></dd>
              </div>
            ))}
          </dl>
          <button type="button" onClick={() => (player.playing ? player.pause() : play(span))} className="flex min-h-11 shrink-0 items-center gap-2 self-center bg-ink px-4 font-mono text-sm text-paper hover:bg-ink/85 lg:mt-3">
            {player.playing ? <Pause weight="fill" /> : <Play weight="fill" />}
            <span className="max-sm:sr-only">{player.playing ? review.pause : landing.hero.hear}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
