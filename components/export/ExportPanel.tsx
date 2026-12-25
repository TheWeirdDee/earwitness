"use client";

import { DownloadSimple } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { exporting } from "@/content/copy";
import { toDocx } from "@/lib/export/docx";
import { methodNote, textParagraphs, toSrt, toTxt } from "@/lib/export/text";
import { countSession } from "@/lib/session/settle";
import type { Session } from "@/lib/types";
import { splitUnsettled } from "@/lib/export/docx";

type Format = keyof typeof exporting.files;
const FORMATS: readonly Format[] = ["docx", "txt", "srt"];

/** Files are made in the browser, so exporting sends nothing anywhere. */
async function make(session: Session, format: Format, timecodes: boolean): Promise<Blob> {
  if (format === "docx") return toDocx(session, timecodes);
  if (format === "txt") return new Blob([toTxt(session, timecodes)], { type: "text/plain;charset=utf-8" });
  return new Blob([toSrt(session)], { type: "application/x-subrip;charset=utf-8" });
}

export function ExportPanel({ session }: { session: Session }) {
  const [timecodes, setTimecodes] = useState(true);
  const [busy, setBusy] = useState<Format | null>(null);
  const [failed, setFailed] = useState(false);
  const unsettled = useMemo(() => countSession(session).unsettled, [session]);
  const preview = useMemo(() => textParagraphs(session).slice(0, 4), [session]);

  const download = async (format: Format) => {
    setBusy(format);
    setFailed(false);
    try {
      const url = URL.createObjectURL(await make(session, format, timecodes));
      const link = Object.assign(document.createElement("a"), { href: url, download: `interview.${format}` });
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[22rem_1fr]">
      <div>
        <ul className="border-t border-ink/25">
          {FORMATS.map((format) => (
            <li key={format} className="border-b border-ink/25">
              <button type="button" onClick={() => void download(format)} disabled={busy !== null} className="group flex w-full items-center justify-between gap-4 py-4 text-left hover:text-editor disabled:opacity-60">
                <span>
                  <span className="block text-xl font-medium">{exporting.files[format].name}</span>
                  <span className="text-pencil">{busy === format ? exporting.preparing : exporting.files[format].line}</span>
                </span>
                <DownloadSimple size={24} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <label className="mt-4 flex min-h-11 items-center gap-3">
          <input type="checkbox" checked={timecodes} onChange={(e) => setTimecodes(e.target.checked)} className="size-5 accent-editor" />
          {exporting.timecodes}
        </label>
        {unsettled > 0 && <p className="mt-3 text-correction">{exporting.open(unsettled)}</p>}
        {failed && <p role="alert" className="mt-3 text-correction">{exporting.failed}</p>}
      </div>

      <article className="max-w-[46rem] bg-sheet px-6 py-10 shadow-[0_1px_0_rgb(27_26_23/0.15),0_12px_32px_rgb(27_26_23/0.08)] sm:px-14 sm:py-16">
        <h2 className="text-2xl font-medium">{exporting.docTitle}</h2>
        <div className="mt-6 max-h-[24rem] space-y-4 overflow-hidden [mask-image:linear-gradient(black_70%,transparent)]">
          {preview.map((p) => (
            <p key={p.time} className="text-[1.0625rem] leading-relaxed">
              {timecodes && <span className="mr-2 font-mono text-xs text-pencil">{p.time}</span>}
              {splitUnsettled(p.text).map((part, i) => <span key={i} className={part.unsettled ? "text-correction" : ""}>{part.text}</span>)}
            </p>
          ))}
        </div>
        <h3 className="mt-6 border-t border-ink/20 pt-6 text-xl font-medium">{exporting.noteTitle}</h3>
        <p className="mt-2 text-[1.0625rem] leading-relaxed">{methodNote(session)}</p>
      </article>
    </div>
  );
}
