"use client";

import { useEffect, useMemo, useState } from "react";
import { processing } from "@/content/copy";
import type { ApiError } from "@/lib/api";
import { decodePeaks } from "@/lib/client/sessions";
import { Wave } from "../review/Wave";
import type { Failure, Stage } from "./drive";

function why(detail: ApiError): string {
  if (detail.error !== "recogniser") return processing.network;
  const id = detail.recogniser === "a" ? "A" : "B";
  if (detail.reason === "timeout") return processing.timedOut(id);
  return detail.reason === "rate_limited" ? processing.busy(id) : processing.noAnswer(id);
}

/** A recogniser that refuses every part is down, and the screen says so. */
function downed(failed: readonly Failure[], done: number): "A" | "B" | null {
  const first = failed[0]?.detail;
  if (done > 0 || first?.error !== "recogniser") return null;
  return failed.every((f) => f.detail.error === "recogniser" && f.detail.recogniser === first.recogniser) ? (first.recogniser === "a" ? "A" : "B") : null;
}

export function Processing({ stage, onRetry }: { stage: Extract<Stage, { at: "opening" | "preparing" | "listening" | "comparing" }>; onRetry(): void }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const began = Date.now(), timer = window.setInterval(() => setSeconds(Math.round((Date.now() - began) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const work = "work" in stage ? stage.work : null;
  const peaks = useMemo(() => (work ? decodePeaks(work.peaks) : null), [work]);
  const parts = work ? processing.parts(work.done.length, work.parts.length) : processing.waiting;
  const rows: Array<[string, string, boolean]> = [
    [processing.prepare, work ? processing.done(work.prepareSeconds) : `${processing.working}, ${seconds} s`, work !== null],
    [processing.a, parts, stage.at === "comparing"],
    [processing.b, parts, stage.at === "comparing"],
    [processing.silence, parts, stage.at === "comparing"],
    [processing.compare, stage.at === "comparing" ? processing.working : processing.waiting, false],
  ];
  const down = work ? downed(work.failed, work.done.length) : null;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-8 sm:py-20">
      <h1 className="text-4xl font-medium tracking-tight">{processing.title}</h1>
      <div className="mt-8 h-24 border-y border-ink/25">
        {peaks && work && <Wave peaks={peaks} speech={[{ start: 0, end: work.durationSeconds }]} spans={[]} from={0} to={work.durationSeconds} height={94} label={processing.title} selected={null} />}
      </div>
      <dl aria-live="polite" className="mt-8 text-base tabular-nums sm:text-lg">
        {rows.map(([name, status, finished]) => (
          <div key={name} className="flex justify-between gap-6 border-b border-ink/15 py-3">
            <dt>{name}</dt>
            <dd className={`text-right tabular-nums ${finished ? "text-editor" : "text-pencil"}`}>{status}</dd>
          </div>
        ))}
      </dl>
      {work && work.failed.length > 0 ? (
        <div role="alert" className="mt-8 space-y-3 text-lg text-correction">
          {down ? <p>{processing.down(down)}</p> : work.failed.map((f) => <p key={f.part}>{processing.partFailed(f.part + 1, why(f.detail))}</p>)}
          <button type="button" onClick={onRetry} className="min-h-11 bg-ink px-5 text-paper hover:bg-ink/85">{processing.retry}</button>
        </div>
      ) : <p className="mt-8 text-lg text-pencil">{processing.closeTab}</p>}
    </div>
  );
}
