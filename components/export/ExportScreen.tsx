"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { exporting, review } from "@/content/copy";
import type { ApiError } from "@/lib/api";
import { erase, fetchState, isDemo, openDemo, remembered, SessionError } from "@/lib/client/sessions";
import type { Session } from "@/lib/types";
import { Stopped } from "../session/SessionScreen";
import { ExportPanel } from "./ExportPanel";

type State = { at: "opening" } | { at: "open"; session: Session } | { at: "stopped"; detail: ApiError } | { at: "deleted" };

export function ExportScreen({ id }: { id: string }) {
  const [state, setState] = useState<State>({ at: "opening" });

  useEffect(() => {
    let active = true;
    const open = async (): Promise<State> => {
      const known = remembered(id);
      if (known) return { at: "open", session: known.session };
      if (isDemo(id)) return { at: "open", session: (await openDemo(id)).session };
      const found = await fetchState(id);
      return found.state === "ready" ? { at: "open", session: found.loaded.session } : { at: "stopped", detail: { error: "not_ready" } };
    };
    const show = (next: State) => {
      if (active) setState(next);
    };
    open().then(show, (error: unknown) => show({ at: "stopped", detail: error instanceof SessionError ? error.detail : { error: "failed" } }));
    return () => {
      active = false;
    };
  }, [id]);

  if (state.at === "opening") return <div className="min-h-svh" aria-busy />;
  if (state.at === "stopped") return <Stopped detail={state.detail} />;
  if (state.at === "deleted") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-24 sm:px-8 sm:py-36">
        <h1 role="status" className="max-w-[22ch] text-4xl leading-tight font-medium tracking-tight text-balance">{exporting.deleted}</h1>
        <Link href="/new" className="mt-8 inline-flex min-h-11 items-center bg-ink px-5 text-paper hover:bg-ink/85">{review.startAgain}</Link>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-[80rem] px-4 pt-6 pb-24 sm:px-8">
      <Link href={`/s/${id}`} className="inline-flex min-h-11 items-center underline decoration-ink/40 underline-offset-4 hover:decoration-ink">{exporting.back}</Link>
      <h1 className="mt-2 mb-10 text-4xl font-medium tracking-tight">{exporting.title}</h1>
      <ExportPanel session={state.session} />
      {!isDemo(id) && <DeleteSession id={id} onDeleted={() => setState({ at: "deleted" })} />}
    </div>
  );
}

function DeleteSession({ id, onDeleted }: { id: string; onDeleted(): void }) {
  const [step, setStep] = useState<"idle" | "asking" | "working" | "failed">("idle");
  const remove = () => {
    setStep("working");
    erase(id).then(onDeleted, () => setStep("failed"));
  };
  return (
    <section className="mt-16 border-t border-ink/25 pt-6">
      {step === "idle" ? (
        <button type="button" onClick={() => setStep("asking")} className="min-h-11 text-correction underline underline-offset-4">{exporting.deleteNow}</button>
      ) : (
        <div role="alertdialog" aria-label={exporting.deleteNow}>
          <p className="text-lg">{step === "failed" ? exporting.deleteFailed : exporting.deleteAsk}</p>
          <div className="mt-3 flex gap-5">
            <button type="button" autoFocus disabled={step === "working"} onClick={remove} className="min-h-11 bg-correction px-5 text-paper disabled:opacity-60">{exporting.deleteYes}</button>
            <button type="button" disabled={step === "working"} onClick={() => setStep("idle")} className="min-h-11 hover:underline">{exporting.deleteNo}</button>
          </div>
        </div>
      )}
    </section>
  );
}
