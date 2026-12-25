"use client";

import { ArrowRight, Microphone, UploadSimple } from "@phosphor-icons/react";
import { upload as send } from "@vercel/blob/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { demos, upload } from "@/content/copy";
import { MAX_BYTES, UPLOAD_TYPES, type Keep } from "@/lib/api";
import { MAX_SECONDS } from "@/lib/audio/plan";
import { DEMOS, newSessionId } from "@/lib/client/sessions";
import { clock, spoken } from "@/lib/format";
import { useRecorder } from "./useRecorder";

const MB = 1024 * 1024, MULTIPART_FROM = 8 * MB;
const extensionOf = (file: File) => file.name.split(".").at(-1)?.toLowerCase() ?? "";
const mb = (bytes: number) => (bytes / MB).toFixed(1);

/** The length, if this browser can tell. The server measures it again either way. */
function lengthOf(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file), audio = new Audio();
    const finish = (seconds: number | null) => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(seconds !== null && Number.isFinite(seconds) ? seconds : null);
    };
    const timer = window.setTimeout(() => finish(null), 4000);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => finish(audio.duration);
    audio.onerror = () => finish(null);
    audio.src = url;
  });
}

interface Sending { percent: number; loaded: number; total: number; control: AbortController }

export function UploadScreen() {
  const router = useRouter();
  const [keep, setKeep] = useState<Keep>(1);
  const [sending, setSending] = useState<Sending | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const meter = useRef<HTMLDivElement>(null);
  const recorder = useRecorder((level) => {
    if (meter.current) meter.current.style.transform = `scaleX(${level})`;
  });
  // Leaving the page mid-upload stops it. Moving on to the finished session doesn't, because nothing is in flight.
  const flight = useRef<AbortController | null>(null);
  useEffect(() => () => flight.current?.abort(), []);

  const start = async (file: File) => {
    setProblem(null);
    const extension = extensionOf(file), type = UPLOAD_TYPES[extension];
    if (!type) return setProblem(upload.wrongType);
    if (file.size > MAX_BYTES) return setProblem(upload.tooBig);
    const seconds = await lengthOf(file);
    if (seconds !== null && seconds > MAX_SECONDS) return setProblem(upload.tooLong(spoken(seconds)));

    const id = newSessionId(), control = new AbortController();
    let percent = 0;
    flight.current = control;
    setSending({ percent, loaded: 0, total: file.size, control });
    try {
      await send(`s/${id}/original-${keep}d.${extension}`, file, {
        access: "private", handleUploadUrl: "/api/upload", contentType: type, abortSignal: control.signal, multipart: file.size > MULTIPART_FROM,
        onUploadProgress: (progress) => {
          percent = Math.floor(progress.percentage);
          setSending({ percent, loaded: progress.loaded, total: progress.total, control });
        },
      });
      flight.current = null;
      router.push(`/s/${id}`);
    } catch {
      setSending(null);
      if (control.signal.aborted) return;
      setProblem(percent === 0 && await budgetSpent() ? upload.dailyLimit : upload.failed(percent));
    }
  };

  const finish = async () => {
    const file = await recorder.stop();
    if (file) await start(file);
    else setProblem(upload.tooShort);
  };

  return (
    <div className="mx-auto max-w-[80rem] px-4 pt-12 pb-24 sm:px-8 sm:pt-16">
      <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">{upload.title}</h1>
      <div className="mt-10 grid gap-x-20 gap-y-14 lg:grid-cols-[1fr_24rem]">
        <section aria-labelledby="yours" className="lg:order-1">
          <h2 id="yours" className="sr-only">{upload.yoursTitle}</h2>
          {sending ? (
            <div className="border border-ink/40 bg-sheet p-6 sm:p-10">
              <p className="text-2xl">{upload.uploading}</p>
              <div role="progressbar" aria-label={upload.uploading} aria-valuenow={sending.percent} className="mt-6 h-3 border border-ink/40">
                <div className="h-full origin-left bg-ink transition-transform" style={{ transform: `scaleX(${sending.percent / 100})` }} />
              </div>
              <div className="mt-3 flex items-center justify-between text-sm tabular-nums">
                <span className="tabular-nums">{upload.progress(sending.percent, mb(sending.loaded), mb(sending.total))}</span>
                <button type="button" onClick={() => sending.control.abort()} className="min-h-11 px-2 underline underline-offset-4">{upload.cancel}</button>
              </div>
            </div>
          ) : recorder.state === "recording" ? (
            <div className="border border-correction bg-sheet p-6 sm:p-10">
              <div className="flex items-baseline justify-between">
                <p className="text-2xl text-correction">{upload.recording}</p>
                <span role="timer" className="font-mono text-2xl tabular-nums">{clock(recorder.seconds)}</span>
              </div>
              <div aria-label={upload.level} role="img" className="mt-6 h-3 overflow-hidden border border-ink/40 hatch">
                <div ref={meter} className="h-full origin-left scale-x-0 bg-correction" />
              </div>
              <div className="mt-6 flex flex-wrap gap-4">
                <button type="button" onClick={() => void finish()} className="min-h-12 bg-correction px-6 text-lg text-paper hover:bg-correction/90">{upload.stop}</button>
                <button type="button" onClick={() => void recorder.stop()} className="min-h-12 px-3 underline underline-offset-4">{upload.discard}</button>
              </div>
            </div>
          ) : (
            <>
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(true);
                }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(false);
                  const file = e.dataTransfer.files[0];
                  if (file) void start(file);
                }}
                className={`grid min-h-64 place-content-center justify-items-center gap-3 border border-dashed p-6 text-center has-focus-visible:outline-2 has-focus-visible:outline-editor ${over ? "border-editor bg-editor/8" : "border-ink/50 bg-sheet hover:border-ink"}`}
              >
                <UploadSimple size={32} aria-hidden />
                <span className="text-2xl text-balance">{upload.drop}</span>
                <span className="max-w-[44ch] text-pencil text-balance">{upload.formats}</span>
                <input type="file" accept={Object.keys(UPLOAD_TYPES).map((x) => `.${x}`).join(",") + ",audio/*"} className="sr-only" onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void start(file);
                }} />
              </label>
              <button type="button" onClick={() => {
                setProblem(null);
                void recorder.start();
              }} className="mt-4 flex min-h-14 w-full items-center justify-center gap-3 bg-ink text-xl text-paper hover:bg-ink/85">
                <Microphone size={24} aria-hidden /> {upload.record}
              </button>
            </>
          )}
          <div aria-live="assertive">
            {(problem ?? (recorder.state === "denied" ? upload.micDenied : recorder.state === "unsupported" ? upload.noMic : null)) && (
              <p className="mt-4 text-lg text-correction">{problem ?? (recorder.state === "denied" ? upload.micDenied : upload.noMic)}</p>
            )}
          </div>
          <fieldset disabled={sending !== null} className="mt-8">
            <legend className="mb-2 text-pencil">{upload.keepTitle}</legend>
            <div className="flex gap-6">
              {([[1, upload.keep.day], [7, upload.keep.week]] as const).map(([days, name]) => (
                <label key={days} className="flex min-h-11 items-center gap-2.5">
                  <input type="radio" name="keep" checked={keep === days} onChange={() => setKeep(days)} className="size-5 accent-editor" /> {name}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="mt-4 max-w-[60ch] text-pencil">
            {upload.deletion} <Link href="/privacy" className="text-ink underline underline-offset-4">{upload.readMore}</Link>
          </p>
        </section>

        <section aria-labelledby="examples" className="lg:order-2">
          <h2 id="examples" className="text-xl font-medium">{upload.examplesTitle}</h2>
          <ul className="mt-3 border-t border-ink/25">
            {DEMOS.map((id) => (
              <li key={id} className="border-b border-ink/25">
                <Link href={`/s/${id}`} className="group flex items-center justify-between gap-4 py-4 hover:text-editor">
                  <span><span className="block text-lg leading-snug font-medium">{demos[id].title}</span><span className="text-pencil">{demos[id].line}</span></span>
                  <ArrowRight size={20} aria-hidden className="shrink-0 transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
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
