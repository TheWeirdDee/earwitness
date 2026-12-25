"use client";

import { ArrowRight, FileAudio, Microphone } from "@phosphor-icons/react";
import { upload as send } from "@vercel/blob/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { upload } from "@/content/copy";
import { MAX_BYTES, UPLOAD_TYPES, type Keep } from "@/lib/api";
import { MAX_SECONDS } from "@/lib/audio/plan";
import { nameFile, newSessionId } from "@/lib/client/sessions";
import { clock, spoken } from "@/lib/format";
import { saveFile } from "../export/ExportPanel";
import { Field } from "../site/Field";
import { outline, solid } from "../site/styles";
import { lengthOf } from "./length";
import { useRecorder, type Ending } from "./useRecorder";

const MB = 1024 * 1024, MULTIPART_FROM = 8 * MB;
const extensionOf = (file: File) => file.name.split(".").at(-1)?.toLowerCase() ?? "";
const mb = (bytes: number) => (bytes / MB).toFixed(1);

export interface Example { id: string; title: string; line: string; facts: string; wave: string }
interface Chosen { file: File; seconds: number | null; recorded: boolean }
interface Sending { percent: number; loaded: number }

const card = "rounded-3xl border bg-sheet p-6 sm:p-9";

export function UploadScreen({ examples }: { examples: Example[] }) {
  const router = useRouter();
  const [keep, setKeep] = useState<Keep>(1);
  const [reading, setReading] = useState(false);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [sending, setSending] = useState<Sending | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const meter = useRef<HTMLDivElement>(null);
  /** Only the latest file counts. An older one still being read is dropped. */
  const attempt = useRef(0);
  // Leaving the page mid-upload stops it. Moving on to the finished session doesn't, because nothing is in flight.
  const flight = useRef<AbortController | null>(null);
  useEffect(() => () => {
    attempt.current++;
    flight.current?.abort();
  }, []);

  const pick = async (file: File, recorded = false) => {
    if (flight.current) return;
    const mine = ++attempt.current;
    setProblem(null);
    setChosen(null);
    if (!UPLOAD_TYPES[extensionOf(file)]) return setProblem(upload.wrongType);
    if (file.size > MAX_BYTES) return setProblem(upload.tooBig);
    setReading(true);
    const length = await lengthOf(file);
    if (mine !== attempt.current) return;
    setReading(false);
    // The server measures again either way. A file this browser can't open may still be fine there.
    const seconds = length.state === "known" ? length.seconds : null;
    if (seconds !== null && seconds > MAX_SECONDS) return setProblem(upload.tooLong(spoken(seconds)));
    setChosen({ file, seconds, recorded });
  };
  const recorder = useRecorder((level) => {
    if (meter.current) meter.current.style.transform = `scaleX(${level})`;
  }, (file: File | null, ending: Ending) => {
    if (!file) return setProblem(upload.tooShort);
    void pick(file, true).then(() => ending !== "stopped" && setProblem(upload.ended[ending]));
  });

  const start = async () => {
    if (!chosen || !allowed || flight.current) return;
    const { file } = chosen, extension = extensionOf(file), id = newSessionId(), control = new AbortController();
    let percent = 0;
    flight.current = control;
    setProblem(null);
    setSending({ percent, loaded: 0 });
    try {
      await send(`s/${id}/original-${keep}d.${extension}`, file, {
        access: "private", handleUploadUrl: "/api/upload", contentType: UPLOAD_TYPES[extension], abortSignal: control.signal, multipart: file.size > MULTIPART_FROM,
        onUploadProgress: (progress) => {
          if (control.signal.aborted) return;
          percent = Math.floor(progress.percentage);
          setSending({ percent, loaded: progress.loaded });
        },
      });
      if (control.signal.aborted) return;
      flight.current = null;
      nameFile(id, file.name);
      router.push(`/s/${id}`);
    } catch {
      flight.current = null;
      setSending(null);
      if (!control.signal.aborted) setProblem(percent === 0 && await budgetSpent() ? upload.dailyLimit : upload.failed(percent));
    }
  };

  const micProblem = { denied: upload.micDenied, unsupported: upload.noMic, broken: upload.noDevice, idle: null, asking: null, recording: null }[recorder.state];
  return (
    <>
    <header className="dusk relative overflow-hidden">
      <div aria-hidden className="absolute inset-y-0 right-0 left-0 max-lg:opacity-45 lg:left-[38%]"><Field of="sentence" first className="h-full w-full max-lg:object-cover" /></div>
      <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-paper from-[38%] to-paper/0 to-[72%] max-lg:from-paper/60 max-lg:to-paper/40" />
      <h1 className="claim wide relative py-9 text-[clamp(2.4rem,4.6vw,4rem)] lg:py-11">{upload.title}</h1>
    </header>
    <div className="wide py-8 lg:py-10">
      <div className="grid gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-labelledby="yours" className="flex flex-col">
          <h2 id="yours" className="sr-only">{upload.yoursTitle}</h2>
          {sending && chosen ? (
            <div className={`${card} border-ink/20`}>
              <p className="text-2xl font-medium tracking-[-0.02em]">{upload.uploading}</p>
              <p className="mt-1 truncate text-pencil">{chosen.file.name}</p>
              <div role="progressbar" aria-label={upload.uploading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={sending.percent} className="mt-7 h-2.5 overflow-hidden rounded-full bg-ink/10">
                <div className="h-full origin-left bg-ink transition-transform" style={{ transform: `scaleX(${sending.percent / 100})` }} />
              </div>
              <div className="mt-3 flex items-center justify-between gap-4 text-[0.95rem] tabular-nums">
                <span>{upload.progress(sending.percent, mb(sending.loaded), mb(chosen.file.size))}</span>
                <button type="button" onClick={() => flight.current?.abort()} className={outline}>{upload.cancel}</button>
              </div>
              <p className="mt-4 text-[0.95rem] text-pencil">{upload.uploadingLine}</p>
            </div>
          ) : recorder.state === "recording" ? (
            <div className={`${card} border-correction`}>
              <div className="flex items-baseline justify-between">
                <p className="text-2xl font-medium tracking-[-0.02em] text-correction">{upload.recording}</p>
                <span role="timer" className="font-mono text-2xl tabular-nums">{clock(recorder.seconds)}</span>
              </div>
              <div aria-label={upload.level} role="img" className="mt-7 h-2.5 overflow-hidden rounded-full bg-ink/10">
                <div ref={meter} className="h-full origin-left scale-x-0 bg-correction" />
              </div>
              <div className="mt-7 flex flex-wrap gap-2">
                <button type="button" onClick={recorder.stop} className="min-h-12 rounded-xl bg-correction px-6 text-lg font-medium text-paper hover:bg-correction/90">{upload.stop}</button>
                <button type="button" onClick={recorder.discard} className={outline}>{upload.discard}</button>
              </div>
            </div>
          ) : chosen ? (
            <div className={`${card} border-ink/20`}>
              <div className="flex items-start gap-4">
                <FileAudio size={34} weight="light" aria-hidden className="mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xl font-medium">{chosen.file.name}</p>
                  <p className="text-pencil tabular-nums">{upload.facts(chosen.seconds === null ? null : spoken(chosen.seconds), mb(chosen.file.size))}</p>
                  {chosen.recorded && <button type="button" onClick={() => saveFile(chosen.file, chosen.file.name)} className="min-h-11 underline underline-offset-4">{upload.saveRecording}</button>}
                </div>
                <button type="button" onClick={() => {
                  setChosen(null);
                  setProblem(null);
                }} className="min-h-11 shrink-0 text-pencil underline underline-offset-4 hover:text-ink">{upload.another}</button>
              </div>


              <fieldset className="mt-7 flex border-t border-ink/12 pt-6 flex-wrap items-center gap-x-5 gap-y-1">
                <legend className="float-left mr-5 font-medium">{upload.keepTitle}</legend>
                {([[1, upload.keep.day], [7, upload.keep.week]] as const).map(([days, name]) => (
                  <label key={days} className="flex min-h-11 items-center gap-2.5">
                    <input type="radio" name="keep" checked={keep === days} onChange={() => setKeep(days)} className="size-5 accent-editor" /> {name}
                  </label>
                ))}
              </fieldset>
              <label className="mt-3 flex min-h-11 items-center gap-3">
                <input type="checkbox" checked={allowed} onChange={(e) => setAllowed(e.target.checked)} className="size-5 shrink-0 accent-editor" /> {upload.permission}
              </label>
              <button type="button" disabled={!allowed} onClick={() => void start()} className={`${solid} mt-4 min-h-13 w-full text-lg sm:w-auto sm:px-9`}>{upload.start} <ArrowRight size={20} aria-hidden /></button>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setOver(true);
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setOver(false);
                const file = e.dataTransfer.files[0];
                if (file) void pick(file);
              }}
              className={`grid min-h-80 flex-1 place-content-center justify-items-center rounded-3xl border-2 border-dashed px-6 py-10 text-center transition-colors ${over ? "border-editor bg-editor/8" : "border-ink/35 bg-sheet"}`}
            >
              <span aria-hidden className="grid size-16 place-items-center rounded-2xl bg-ink/7"><FileAudio size={34} weight="light" /></span>
              <p className="mt-5 text-[1.65rem] leading-tight font-medium tracking-[-0.02em] text-balance" role="status">{reading ? upload.reading : upload.drop}</p>
              <p className="mt-2 max-w-[42ch] text-pencil text-balance">{upload.formats}</p>
              <div className="mt-7 flex flex-wrap justify-center gap-2.5">
                <label className={`${solid} min-h-12 px-6 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-editor`}>
                  {upload.choose}
                  <input type="file" accept={Object.keys(UPLOAD_TYPES).map((x) => `.${x}`).join(",") + ",audio/*"} className="sr-only" onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void pick(file);
                  }} />
                </label>
                <button type="button" disabled={recorder.state === "asking" || reading} onClick={() => {
                  setProblem(null);
                  void recorder.start();
                }} className={`${outline} min-h-12 px-6`}>
                  <Microphone size={20} aria-hidden /> {recorder.state === "asking" ? upload.asking : upload.record}
                </button>
              </div>
            </div>
          )}
          <div aria-live="assertive" className="order-first [&>p]:mb-4">
            {(problem ?? micProblem) && <p className="rounded-xl bg-correction/9 px-4 py-3 text-correction">{problem ?? micProblem}</p>}
          </div>
          <div className="mt-6">
            <h3 className="text-lg font-medium">{upload.whereTitle}</h3>
            <ul className="mt-2.5 grid gap-x-7 gap-y-3 text-[0.95rem] leading-snug text-pencil sm:grid-cols-3">
              {upload.where.map((line) => <li key={line} className="border-t border-ink/15 pt-3">{line}</li>)}
            </ul>
            <p className="mt-2 flex flex-wrap gap-x-7"><Link href="/privacy" target="_blank" className="inline-flex min-h-11 items-center text-[0.95rem] underline underline-offset-4">{upload.readMore}</Link><Link href="/local" className="inline-flex min-h-11 items-center text-[0.95rem] underline underline-offset-4">{upload.keepLocal}</Link></p>
          </div>
        </section>

        <section aria-labelledby="examples">
          <h2 id="examples" className="text-2xl font-medium tracking-[-0.02em]">{upload.examplesTitle}</h2>
          <p className="mt-1 text-pencil">{upload.examplesLine}</p>
          <ul className="mt-5 space-y-3">
            {examples.map((x) => (
              <li key={x.id}>
                <Link href={`/s/${x.id}`} className="group block rounded-2xl border border-ink/15 bg-sheet px-5 py-4 transition-colors hover:border-ink/60">
                  <span className="flex items-center justify-between gap-4 text-lg leading-snug font-medium">{x.title}<ArrowRight size={20} aria-hidden className="shrink-0 transition-transform group-hover:translate-x-1" /></span>
                  <svg viewBox="0 0 400 36" preserveAspectRatio="none" aria-hidden className="my-3 h-8 w-full text-ink/70"><path d={x.wave} stroke="currentColor" strokeWidth={1.6} vectorEffect="non-scaling-stroke" /></svg>
                  <span className="block text-[0.95rem] text-pencil">{x.line} {x.facts}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
    </>
  );
}

/** Tells a spent daily budget from a dropped connection. */
async function budgetSpent(): Promise<boolean> {
  try {
    return (await fetch("/api/upload")).status === 429;
  } catch {
    return false;
  }
}
