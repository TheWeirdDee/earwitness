"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { demos, exporting, processing, review } from "@/content/copy";
import type { ApiError } from "@/lib/api";
import { erase, fetchState, fileName, openDemo, remembered, SessionError } from "@/lib/client/sessions";
import { isDemo } from "@/lib/demos";
import { spoken } from "@/lib/format";
import type { Session } from "@/lib/types";
import { CopyLink } from "../session/CopyLink";
import { Opening, Stopped } from "../session/SessionScreen";
import { Bar } from "../site/Bar";
import { Lost } from "../site/Lost";
import { outline, solid } from "../site/styles";
import { ExportPanel } from "./ExportPanel";

/** `unfinished`: the models or the comparing still have work to do. `unreachable`: the session may be fine, but this time it didn't open. */
type State = { at: "opening" } | { at: "open"; session: Session } | { at: "stopped"; detail: ApiError } | { at: "unfinished" } | { at: "unreachable" } | { at: "deleted" };

export function ExportScreen({ id }: { id: string }) {
  const [state, setState] = useState<State>({ at: "opening" });
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let active = true;
    const open = async (): Promise<State> => {
      const known = remembered(id);
      if (known) return { at: "open", session: known.session };
      if (isDemo(id)) return { at: "open", session: (await openDemo(id)).session };
      const found = await fetchState(id);
      return found.state === "ready" ? { at: "open", session: found.loaded.session } : { at: "unfinished" };
    };
    const show = (next: State) => {
      if (active) setState(next);
    };
    open().then(show, (error: unknown) => show(error instanceof SessionError && error.detail.error === "gone" ? { at: "stopped", detail: error.detail } : { at: "unreachable" }));
    return () => {
      active = false;
    };
  }, [id, tries]);

  if (state.at === "opening") return <Opening />;
  if (state.at === "stopped") return <Stopped detail={state.detail} />;
  if (state.at === "unfinished") return <Lost title={exporting.unfinished} line={exporting.unfinishedLine}><Link href={`/s/${id}`} className={solid}>{exporting.toSession}</Link></Lost>;
  if (state.at === "unreachable") {
    return (
      <Lost title={exporting.unreachable} line={exporting.unreachableLine}>
        <button type="button" className={solid} onClick={() => {
          setState({ at: "opening" });
          setTries((n) => n + 1);
        }}>{processing.tryAgain}</button>
        <Link href={`/s/${id}`} className={outline}>{exporting.toSession}</Link>
      </Lost>
    );
  }
  if (state.at === "deleted") {
    return (
      <div className="wide py-24 sm:py-36" role="status">
        <h1 className="claim max-w-[22ch] text-[clamp(2.25rem,5vw,3.75rem)]">{exporting.deleted}</h1>
        <p className="mt-5 text-lg text-pencil">{exporting.deletedLine}</p>
        <Link href="/new" className={`${solid} mt-8`}>{review.startAgain}</Link>
      </div>
    );
  }
  const { session } = state, name = isDemo(id) ? demos[id].title : fileName(id) ?? review.untitled;
  return (
    <div className="app min-h-svh bg-paper">
      <Bar title={exporting.titleOf(name)} meta={spoken(session.durationSeconds)}>
        <Link href={`/s/${id}`} className={outline}>{exporting.back}</Link>
      </Bar>
      <ExportPanel session={session} name={name}>
        {!isDemo(id) && <Keeping id={id} expiresAt={session.expiresAt} onDeleted={() => setState({ at: "deleted" })} />}
      </ExportPanel>
    </div>
  );
}

function Keeping({ id, expiresAt, onDeleted }: { id: string; expiresAt: string | null; onDeleted(): void }) {
  const [step, setStep] = useState<"idle" | "asking" | "working" | "failed">("idle");
  const remove = () => {
    setStep("working");
    erase(id).then(onDeleted, () => setStep("failed"));
  };
  return (
    <section aria-labelledby="keeping" className="border-t border-ink/12 pt-8">
      <h2 id="keeping" className="text-2xl font-medium tracking-[-0.02em]">{exporting.keepTitle}</h2>
      {expiresAt && <p className="mt-1 text-pencil">{exporting.expires(new Date(expiresAt).toLocaleString(undefined, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }))}</p>}
      <div className="mt-4"><CopyLink id={id} /></div>
      {step === "idle" ? (
        <button type="button" onClick={() => setStep("asking")} className="mt-2 min-h-11 text-correction underline underline-offset-4">{exporting.deleteNow}</button>
      ) : (
        <div role="alertdialog" aria-label={exporting.deleteNow} className="mt-4 rounded-2xl border border-correction/40 p-4">
          <p>{step === "failed" ? exporting.deleteFailed : step === "working" ? exporting.deleting : exporting.deleteAsk}</p>
          <div className="mt-3 flex gap-2">
            <button type="button" autoFocus disabled={step === "working"} onClick={remove} className="min-h-11 rounded-xl bg-correction px-5 font-medium text-paper disabled:opacity-60">{exporting.deleteYes}</button>
            <button type="button" disabled={step === "working"} onClick={() => setStep("idle")} className={outline}>{exporting.deleteNo}</button>
          </div>
        </div>
      )}
    </section>
  );
}
