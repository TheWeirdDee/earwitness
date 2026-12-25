"use client";

import { Check } from "@phosphor-icons/react";
import { useMemo } from "react";
import { processing, review } from "@/content/copy";
import type { ApiError } from "@/lib/api";
import { decodePeaks, fileName } from "@/lib/client/sessions";
import { clock, spoken } from "@/lib/format";
import type { RecogniserId } from "@/lib/types";
import { Listeners } from "../art/Art";
import { Wave } from "../review/Wave";
import { Bar } from "../site/Bar";
import { solid } from "../site/styles";
import { CopyLink } from "./CopyLink";
import type { Failure, Stage } from "./drive";

function why(detail: ApiError): string {
  if (detail.error !== "recogniser") return processing.network;
  const id = detail.recogniser === "a" ? "A" : "B";
  return detail.reason === "timeout" ? processing.timedOut(id) : detail.reason === "rate_limited" ? processing.busy(id) : processing.noAnswer(id);
}

/** Every part failing on the same model means that model is down, not that the parts are bad. */
function downed(failed: readonly Failure[], done: number): "A" | "B" | null {
  if (done > 0 || failed.length < 2) return null;
  const who = new Set(failed.map((f): RecogniserId | null => (f.detail.error === "recogniser" ? f.detail.recogniser : null)));
  const [only] = who;
  return who.size === 1 && only ? (only === "a" ? "A" : "B") : null;
}

/** One line per reason, so an outage reads as one problem and not twelve. */
function reasons(failed: readonly Failure[]): Array<[string, number[]]> {
  const found = new Map<string, number[]>();
  for (const { part, detail } of [...failed].sort((x, y) => x.part - y.part)) found.set(why(detail), [...(found.get(why(detail)) ?? []), part + 1]);
  return [...found];
}

type Step = "waiting" | "working" | "done";

export function Processing({ id, stage, onRetry }: { id: string; stage: Exclude<Stage, { at: "ready" | "stopped" }>; onRetry(): void }) {
  const work = stage.at === "listening" || stage.at === "comparing" ? stage.work : null;
  const peaks = useMemo(() => (work ? decodePeaks(work.peaks) : null), [work]);
  const steps: Array<[keyof typeof processing.steps, Step]> = [
    ["prepare", work ? "done" : "working"],
    ["listen", !work ? "waiting" : stage.at === "comparing" ? "done" : "working"],
    ["compare", stage.at === "comparing" ? "working" : "waiting"],
  ];
  const down = work ? downed(work.failed, work.done.length) : null;
  const stuck = work !== null && work.failed.length > 0 && work.done.length + work.failed.length === work.parts.length;

  return (
    <div className="app min-h-svh bg-paper">
      <Bar title={fileName(id) ?? review.untitled} meta={work ? spoken(work.durationSeconds) : processing.state.working} />
      <div id="work" className="wide grid min-h-[calc(100svh-5rem)] content-center items-start gap-x-16 gap-y-6 py-7 lg:grid-cols-[6fr_7fr] lg:grid-rows-[auto_1fr] lg:py-8">
        <h2 className="claim text-[clamp(2.4rem,5.2vw,5rem)]">{processing.title}</h2>
        <div className="max-lg:order-last">
          <Listeners className="w-full max-w-2xl" />
          <p className="mt-7 max-w-[52ch] text-lg leading-relaxed">{stage.at !== "opening" && stage.watching ? processing.elsewhere : processing.keepOpen}</p>
          <p className="mt-3 mb-5 max-w-[52ch] text-pencil">{processing.pace}</p>
          <CopyLink id={id} />
        </div>

        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="rounded-[1.25rem] border border-ink/12 bg-sheet px-5 py-5 sm:px-8 sm:py-7">
            <div className="h-28">
              {work && peaks ? (
                <>
                  <Wave peaks={peaks} speech={[{ start: 0, end: work.durationSeconds }]} spans={[]} from={0} to={work.durationSeconds} height={88} label={review.tapeLabel} selected={null} />
                  <ol aria-label={processing.partsLabel} className="mt-2 flex h-2 gap-1">
                    {work.parts.map((p, i) => {
                      const to = work.parts[i + 1]?.start ?? work.durationSeconds, failed = work.failed.some((x) => x.part === p.index);
                      return (
                        <li key={p.index} style={{ flexGrow: to - p.start }} aria-label={`${clock(p.start)}: ${processing.state[work.done.includes(p.index) ? "done" : "working"]}`}
                          className={`min-w-1 basis-0 rounded-full transition-colors duration-500 ${work.done.includes(p.index) ? "bg-editor" : failed ? "bg-correction" : "bg-ink/12"}`} />
                      );
                    })}
                  </ol>
                </>
              ) : <p className="hatch grid h-full place-content-center rounded-xl"><span className="bg-sheet px-3 py-1 text-pencil">{processing.noSound}</span></p>}
            </div>
            <ol className="mt-6 border-t border-ink/12">
              {steps.map(([key, step]) => (
                <li key={key} aria-current={step === "working" ? "step" : undefined} className={`grid grid-cols-[1.75rem_1fr_auto] items-baseline gap-x-4 border-b border-ink/12 py-5 last:border-b-0 last:pb-0 ${step === "waiting" ? "text-pencil" : ""}`}>
                  <span aria-hidden className="self-center">
                    {step === "done" ? <Check size={20} weight="bold" className="text-editor" /> : <span className={`ml-1 block size-3 rounded-full ${step === "working" ? "animate-pulse bg-correction" : "border border-ink/30"}`} />}
                  </span>
                  <span><span className="block text-xl font-medium tracking-[-0.01em] sm:text-2xl">{processing.steps[key].name}</span><span className="text-[0.95rem] text-pencil">{processing.steps[key].line}</span></span>
                  <span aria-live="polite" className={`text-right text-[0.95rem] tabular-nums ${step === "done" ? "text-editor" : ""}`}>
                    {key === "listen" && work && step === "working" ? processing.parts(work.done.length, work.parts.length) : processing.state[step]}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          {work && work.failed.length > 0 && (
            <div role="alert" className="mt-4 space-y-2 rounded-[1.25rem] bg-correction/9 p-5 text-correction">
              {down ? <p>{processing.down(down)}</p> : reasons(work.failed).map(([reason, parts]) => <p key={reason}>{processing.partFailed(parts, reason)}</p>)}
              {stuck && <button type="button" onClick={onRetry} className={`${solid} mt-2`}>{processing.retry}</button>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
