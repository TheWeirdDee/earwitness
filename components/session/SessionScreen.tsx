"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { demos, processing, review, upload } from "@/content/copy";
import type { ApiError } from "@/lib/api";
import { flush, isDemo, openDemo, save, type Loaded } from "@/lib/client/sessions";
import type { Span } from "@/lib/types";
import { Review } from "../review/Review";
import { drive, type Stage } from "./drive";
import { Processing } from "./Processing";

export function sentenceFor(detail: ApiError): string {
  switch (detail.error) {
    case "gone": return review.deleted;
    case "too_long": return processing.tooLong;
    case "unreadable": return processing.unreadable;
    case "over_budget": return upload.dailyLimit;
    default: return processing.stopped;
  }
}

export function Stopped({ detail, onRetry }: { detail: ApiError; onRetry?: () => void }) {
  const final = ["gone", "too_long", "unreadable", "over_budget"].includes(detail.error);
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-24 sm:px-8 sm:py-36">
      <h1 className="max-w-[24ch] text-4xl leading-tight font-medium tracking-tight text-balance">{sentenceFor(detail)}</h1>
      <div className="mt-8">
        {final || !onRetry
          ? <Link href="/new" className="inline-flex min-h-11 items-center bg-ink px-5 text-paper hover:bg-ink/85">{review.startAgain}</Link>
          : <button type="button" onClick={onRetry} className="min-h-11 bg-ink px-5 text-paper hover:bg-ink/85">{processing.tryAgain}</button>}
      </div>
    </div>
  );
}

export function SessionScreen({ id }: { id: string }) {
  const [stage, setStage] = useState<Stage>({ at: "opening" });
  const [run, setRun] = useState(0);
  const again = useCallback(() => {
    setStage({ at: "opening" });
    setRun((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const show = (next: Stage) => {
      if (active) setStage(next);
    };
    if (isDemo(id)) openDemo(id).then((loaded) => show({ at: "ready", loaded }), () => show({ at: "stopped", detail: { error: "failed" } }));
    else void drive(id, show, () => active);
    return () => {
      active = false;
    };
  }, [id, run]);

  if (stage.at === "ready") return <Ready id={id} loaded={stage.loaded} />;
  if (stage.at === "stopped") return <Stopped detail={stage.detail} onRetry={again} />;
  if (isDemo(id)) return <div className="min-h-svh" aria-busy />;
  return <Processing stage={stage} onRetry={again} />;
}

function Ready({ id, loaded }: { id: string; loaded: Loaded }) {
  const [failed, setFailed] = useState(false);
  const change = useCallback((spans: Span[]) => save(id, spans, (saved) => setFailed(!saved)), [id]);
  useEffect(() => {
    const leave = () => void flush(id);
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [id]);
  return (
    <Review
      session={loaded.session} peaks={loaded.peaks} audioUrl={loaded.audioUrl} onChange={change} saveFailed={failed}
      notice={isDemo(id) ? review.demo(demos[id].credit) : undefined}
      exportAction={(primary) => (
        <Link href={`/s/${id}/export`} className={`inline-flex min-h-11 shrink-0 items-center px-5 ${primary ? "bg-editor text-paper hover:bg-editor/90" : "border border-ink/40 hover:border-ink"}`}>{review.export}</Link>
      )}
    />
  );
}
