"use client";

import { FileAudio, FileText, type Icon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { footer, landing, local, review } from "@/content/copy";
import { baseName, saveFile } from "@/lib/client/files";
import { decodePeaks, type Loaded } from "@/lib/client/sessions";
import { spoken } from "@/lib/format";
import { sessionSchema } from "@/lib/schema";
import type { Session, Span } from "@/lib/types";
import { Page } from "../docs/Prose";
import { ExportPanel } from "../export/ExportPanel";
import { Review } from "../review/Review";
import { Bar } from "../site/Bar";
import { accent, outline, solid } from "../site/styles";
import { lengthOf } from "../upload/length";

interface LocalFile {
  session: Session; peaks: Uint8Array; packed: string;
  /** SHA-256 of the recording. Null in a file from a command without it. */
  sha256: string | null;
}

/** Reads the file the local command wrote. Null means it came from somewhere else. */
export function parseLocalFile(text: string): LocalFile | null {
  try {
    const file: unknown = JSON.parse(text);
    if (file === null || typeof file !== "object" || !("session" in file) || !("peaks" in file) || typeof file.peaks !== "string") return null;
    const session = sessionSchema.safeParse(file.session);
    return session.success && session.data.source === "local" ? { session: session.data, peaks: decodePeaks(file.peaks), packed: file.peaks, sha256: "sha256" in file && typeof file.sha256 === "string" ? file.sha256 : null } : null;
  } catch {
    return null;
  }
}

/** Two lengths of one recording differ by a frame or two, never by seconds. */
export const sameLength = (heard: number, expected: number) => Math.abs(heard - expected) <= Math.max(2, expected * 0.01);

/** Worked out in this browser. Null where the browser can't do it. */
export async function fingerprint(file: Blob): Promise<string | null> {
  try {
    const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()));
    return Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

function Picker({ label, accept, icon: Glyph, file, onPick }: { label: string; accept: string; icon: Icon; file: File | undefined; onPick(file: File): void }) {
  return (
    <label className={`flex min-h-20 items-center gap-4 rounded-2xl border bg-paper px-4 py-3 has-focus-visible:outline-2 has-focus-visible:outline-editor hover:border-ink/60 ${file ? "border-editor" : "border-ink/20"}`}>
      <Glyph size={28} weight="light" aria-hidden className="shrink-0" />
      <span className="min-w-0 flex-1"><span className="block font-medium">{label}</span><span className="block truncate text-[0.9rem] text-pencil">{file?.name ?? local.choose}</span></span>
      <input type="file" accept={accept} className="sr-only" onChange={(e) => {
        const picked = e.target.files?.[0];
        e.target.value = "";
        if (picked) onPick(picked);
      }} />
    </label>
  );
}

export function LocalScreen({ run }: { run: string }) {
  const [json, setJson] = useState<File>();
  const [audio, setAudio] = useState<File>();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loaded, setLoaded] = useState<(Loaded & { packed: string; sha256: string | null }) | null>(null);
  const [exporting, setExporting] = useState(false);
  const [touched, setTouched] = useState(false);
  // Playing reports twice a second. The newest decisions wait here, so that doesn't build the transcript again each time.
  const latest = useRef<Span[] | null>(null);
  const url = loaded?.audioUrl;
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);
  useEffect(() => {
    if (!touched) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [touched]);

  // Everything this page may need is loaded up front, so it still exports Word files with the network off.
  useEffect(() => void import("docx"), []);

  const open = async () => {
    if (!json || !audio) return;
    setBusy(true);
    setProblem(null);
    // A file that changes after it was picked can't be read any more, and the browser says so by failing.
    const text = await json.text().catch(() => null);
    if (text === null) {
      setBusy(false);
      setJson(undefined);
      return setProblem(local.changed);
    }
    const parsed = parseLocalFile(text), heard = await lengthOf(audio), print = parsed?.sha256 ? await fingerprint(audio) : null;
    setBusy(false);
    if (!parsed) return setProblem(local.wrongFile);
    if (heard.state === "unreadable") return setProblem(local.badAudio);
    if (heard.state === "known" && !sameLength(heard.seconds, parsed.session.durationSeconds)) return setProblem(local.wrongAudio(spoken(heard.seconds), spoken(parsed.session.durationSeconds)));
    if (print !== null && print !== parsed.sha256) return setProblem(local.otherAudio);
    setLoaded({ ...parsed, audioUrl: URL.createObjectURL(audio) });
  };
  const change = (spans: Span[]) => {
    latest.current = spans;
    setTouched(spans.some((s) => s.decision !== null));
  };
  const reviewed = (session: Session): Session => ({ ...session, spans: latest.current ?? session.spans });
  const toExport = () => {
    setLoaded((now) => (now ? { ...now, session: reviewed(now.session) } : now));
    setExporting(true);
  };

  if (loaded) {
    const name = audio?.name ?? review.untitled;
    if (exporting) {
      return (
        <div className="app min-h-svh bg-paper">
          <Bar title={name} meta={spoken(loaded.session.durationSeconds)}><button type="button" onClick={() => setExporting(false)} className={outline}>{review.back}</button></Bar>
          <ExportPanel session={loaded.session} name={name} />
        </div>
      );
    }
    return (
      <Review
        session={loaded.session} peaks={loaded.peaks} audioUrl={loaded.audioUrl} title={name} onChange={change} notice={[local.fixed, local.unsaved, loaded.sha256 ? "" : local.lengthOnly].join(" ").trim()}
        onReloadAudio={() => audio && setLoaded((now) => (now ? { ...now, audioUrl: URL.createObjectURL(audio) } : now))}
        status={(
          <span className="flex items-center gap-2 text-pencil">
            {local.tabOnly}
            <button type="button" className="min-h-11 text-ink underline underline-offset-4" onClick={() => saveFile(
              new Blob([JSON.stringify({ session: reviewed(loaded.session), peaks: loaded.packed, ...(loaded.sha256 ? { sha256: loaded.sha256 } : {}) })], { type: "application/json" }), `${baseName(name)}.earwitness.json`,
            )}>{local.saveCopy}</button>
          </span>
        )}
        exportAction={(primary) => <button type="button" onClick={toExport} className={primary ? accent : outline}>{review.export}</button>}
      />
    );
  }
  return (
    <Page title={local.title} lead={local.lead} sound="phone" art={(
      <figure className="rounded-[1.25rem] border border-ink/15 bg-paper/90 p-5 sm:p-6">
        <figcaption className="text-sm text-pencil">{landing.local.run}</figcaption>
        <pre className="mt-3 font-mono text-[0.72rem] leading-[1.75] whitespace-pre-wrap sm:text-[0.78rem]">{run}</pre>
      </figure>
    )}>
      <div className="bg-sheet">
      <div className="wide grid gap-x-16 gap-y-12 py-10 lg:grid-cols-2 lg:py-12">
        <section aria-labelledby="make" className="min-w-0">
          <h2 id="make" className="text-2xl font-medium tracking-[-0.02em]">{local.makeTitle}</h2>
          <ol className="mt-5 space-y-3">
            {local.make.map((step, i) => <li key={step} className="flex gap-4"><span className="font-mono text-pencil">{i + 1}</span><span className="max-w-[48ch]">{step}</span></li>)}
          </ol>
          <div className="mt-6 flex items-start justify-between gap-3 rounded-2xl bg-ink p-4 text-paper">
            <pre tabIndex={0} className="min-w-0 overflow-x-auto py-2 font-mono text-sm leading-relaxed">{local.command}</pre>
            <button type="button" className="min-h-11 shrink-0 rounded-xl px-3 text-sm hover:bg-paper/12" onClick={() => void navigator.clipboard.writeText(local.command).then(() => setCopied(true), () => undefined)}>{copied ? local.copied : local.copy}</button>
          </div>
          <a href={`${footer.repo.href}/tree/main/local`} className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4">{local.source}</a>
        </section>
        <section aria-labelledby="open">
          <h2 id="open" className="text-2xl font-medium tracking-[-0.02em]">{local.openTitle}</h2>
          <p className="mt-1 text-pencil">{local.fixed}</p>
          <div className="mt-5 space-y-3">
            <Picker label={local.pickSession} accept=".json" icon={FileText} file={json} onPick={setJson} />
            <Picker label={local.pickAudio} accept="audio/*,.m4a,.ogg,.webm,.flac" icon={FileAudio} file={audio} onPick={setAudio} />
          </div>
          {problem && <p role="alert" className="mt-4 text-correction">{problem}</p>}
          <button type="button" disabled={!json || !audio || busy} onClick={() => void open()} className={`${solid} mt-5 min-h-12 px-6`}>{busy ? local.opening : local.open}</button>
        </section>
      </div>
      </div>
    </Page>
  );
}
