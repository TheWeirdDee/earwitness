"use client";

import { useEffect, useState } from "react";
import { local, review } from "@/content/copy";
import { decodePeaks, type Loaded } from "@/lib/client/sessions";
import { sessionSchema } from "@/lib/server/schema";
import type { Session, Span } from "@/lib/types";
import { ExportPanel } from "../export/ExportPanel";
import { Review } from "../review/Review";

/** Reads the file the local command wrote. Null means it came from somewhere else. */
export function parseLocalFile(text: string): { session: Session; peaks: Uint8Array } | null {
  try {
    const file: unknown = JSON.parse(text);
    if (file === null || typeof file !== "object" || !("session" in file) || !("peaks" in file) || typeof file.peaks !== "string") return null;
    const session = sessionSchema.safeParse(file.session);
    return session.success && session.data.source === "local" ? { session: session.data, peaks: decodePeaks(file.peaks) } : null;
  } catch {
    return null;
  }
}

function Picker({ label, accept, name, onPick }: { label: string; accept: string; name: string | undefined; onPick(file: File): void }) {
  return (
    <label className="flex min-h-20 items-center justify-between gap-4 border-b border-ink/25 py-3 has-focus-visible:outline-2 has-focus-visible:outline-editor hover:text-editor">
      <span className="text-xl">{label}</span>
      <span className="truncate font-mono text-sm text-pencil">{name ?? accept}</span>
      <input type="file" accept={accept} className="sr-only" onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) onPick(file);
      }} />
    </label>
  );
}

export function LocalScreen() {
  const [json, setJson] = useState<File>();
  const [audio, setAudio] = useState<File>();
  const [wrong, setWrong] = useState(false);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [exporting, setExporting] = useState(false);
  const url = loaded?.audioUrl;
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  // Everything this page may need is loaded up front, so it still exports Word files with the network off.
  useEffect(() => void import("docx"), []);

  const open = async () => {
    if (!json || !audio) return;
    const parsed = parseLocalFile(await json.text());
    setWrong(!parsed);
    if (parsed) setLoaded({ ...parsed, audioUrl: URL.createObjectURL(audio) });
  };
  const change = (spans: Span[]) => setLoaded((now) => (now ? { ...now, session: { ...now.session, spans } } : now));

  if (loaded) {
    return (
      <>
        <p className="border-b border-ink/20 bg-sheet px-4 py-2.5 text-center font-mono text-xs sm:px-8">{local.fixed}</p>
        {exporting ? (
          <div className="mx-auto max-w-[80rem] px-4 pt-6 pb-24 sm:px-8">
            <button type="button" onClick={() => setExporting(false)} className="mb-6 min-h-11 underline decoration-ink/40 underline-offset-4">{local.showReview}</button>
            <ExportPanel session={loaded.session} />
          </div>
        ) : (
          <Review session={loaded.session} peaks={loaded.peaks} audioUrl={loaded.audioUrl} onChange={change} notice={local.unsaved}
            exportAction={(primary) => (
              <button type="button" onClick={() => setExporting(true)} className={`min-h-11 px-5 ${primary ? "bg-editor text-paper" : "border border-ink/40 hover:border-ink"}`}>{review.export}</button>
            )} />
        )}
      </>
    );
  }
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-8 sm:py-24">
      <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">{local.title}</h1>
      <p className="mt-4 text-lg text-pencil">{local.fixed}</p>
      <div className="mt-10 border-t border-ink/25">
        <Picker label={local.pickSession} accept=".json" name={json?.name} onPick={setJson} />
        <Picker label={local.pickAudio} accept="audio/*,.m4a,.ogg,.webm,.flac" name={audio?.name} onPick={setAudio} />
      </div>
      {wrong && <p role="alert" className="mt-4 text-correction">{local.wrongFile}</p>}
      <button type="button" disabled={!json || !audio} onClick={() => void open()} className="mt-8 min-h-12 bg-ink px-6 text-lg text-paper disabled:opacity-40">{local.open}</button>
      <p className="mt-16 text-pencil">{local.howTo}</p>
      <pre className="mt-2 overflow-x-auto border border-ink/25 bg-sheet p-4 font-mono text-sm">{local.command}</pre>
    </div>
  );
}
