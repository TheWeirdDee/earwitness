"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { demos, processing, review, upload } from "@/content/copy";
import type { ApiError } from "@/lib/api";
import type { Saver, SaveState } from "@/lib/client/saver";
import { fetchState, fileName, forgetDemo, openDemo, openSaver, remember, SessionError, type Loaded } from "@/lib/client/sessions";
import { isDemo } from "@/lib/demos";
import { progressOf } from "@/lib/session/progress";
import type { Progress, Span } from "@/lib/types";
import { Review } from "../review/Review";
import { Lost } from "../site/Lost";
import { Mark } from "../site/Mark";
import { accent, outline, solid } from "../site/styles";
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
    <Lost title={sentenceFor(detail)}>
      {final || !onRetry
        ? <Link href="/new" className={solid}>{review.startAgain}</Link>
        : <button type="button" onClick={onRetry} className={solid}>{processing.tryAgain}</button>}
    </Lost>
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

  if (stage.at === "ready") return <Ready key={run} id={id} loaded={stage.loaded} onRestart={again} />;
  if (stage.at === "stopped") return <Stopped detail={stage.detail} onRetry={again} />;
  if (isDemo(id) || stage.at === "opening") return <Opening />;
  return <Processing id={id} stage={stage} onRetry={again} />;
}

/** While a session loads. The sign waits a moment, so a quick one never flashes it. */
export function Opening() {
  return <div aria-busy className="app grid min-h-svh place-content-center"><div className="late"><Mark className="size-16 animate-pulse" /></div></div>;
}

type Status = SaveState | "device" | "deviceFailed";

function Ready({ id, loaded, onRestart }: { id: string; loaded: Loaded; onRestart(): void }) {
  const demo = isDemo(id) ? id : null;
  const [status, setStatus] = useState<Status>(demo ? "device" : "saved");
  const [remote, setRemote] = useState<Progress | null>(null);
  const [audioUrl, setAudioUrl] = useState(loaded.audioUrl);
  const [place] = useState(() => {
    const at = new URLSearchParams(window.location.search).get("at");
    return at !== null && Number.isFinite(Number(at)) ? Number(at) : null;
  });
  const saver = useRef<Saver | null>(null);

  useEffect(() => {
    if (demo) return;
    const mine = openSaver(id, loaded.session, { onState: setStatus, onRemote: setRemote });
    saver.current = mine;
    const leave = () => void mine.flush();
    const hidden = () => {
      if (document.visibilityState === "hidden") leave();
    };
    // The browser asks before closing only while something is still unsaved.
    const closing = (event: BeforeUnloadEvent) => {
      if (mine.pending()) event.preventDefault();
    };
    window.addEventListener("pagehide", leave);
    window.addEventListener("online", leave);
    window.addEventListener("beforeunload", closing);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("online", leave);
      window.removeEventListener("beforeunload", closing);
      document.removeEventListener("visibilitychange", hidden);
      leave();
    };
  }, [id, demo, loaded.session]);

  const change = useCallback((spans: Span[]) => {
    const kept = remember(id, spans);
    if (demo) setStatus(kept ? "device" : "deviceFailed");
    else saver.current?.update(progressOf(spans));
  }, [id, demo]);

  /** The link to the audio runs out, so a fresh one is asked for. */
  const reload = async () => {
    if (demo) return setAudioUrl(`${loaded.audioUrl}?again=${Date.now()}`);
    try {
      const found = await fetchState(id);
      if (found.state === "ready") setAudioUrl(found.loaded.audioUrl);
    } catch (error) {
      if (error instanceof SessionError && error.detail.error === "gone") setStatus("gone");
    }
  };

  const bad = status === "failed" || status === "gone" || status === "deviceFailed";
  return (
    <Review
      session={loaded.session} peaks={loaded.peaks} audioUrl={audioUrl} title={demo ? demos[demo].title : fileName(id) ?? review.untitled}
      startAt={place} remote={remote} onChange={change} onReloadAudio={() => void reload()}
      status={(
        <span role="status" className={`flex items-center gap-2 px-1 ${bad ? "text-correction" : "text-pencil"}`}>
          {review.saving[status]}
          {status === "failed" && <button type="button" onClick={() => void saver.current?.flush()} className="min-h-11 underline underline-offset-4">{review.retrySave}</button>}
        </span>
      )}
      notice={demo && (
        <p>
          {review.demo(demos[demo].credit)}{" "}
          <button type="button" className="min-h-11 text-ink underline underline-offset-4" onClick={() => {
            forgetDemo(demo);
            onRestart();
          }}>{review.startOver}</button>
        </p>
      )}
      exportAction={(primary) => <Link href={`/s/${id}/export`} className={primary ? accent : outline}>{review.export}</Link>}
    />
  );
}
