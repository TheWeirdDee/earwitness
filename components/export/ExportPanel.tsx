"use client";

import { ClosedCaptioning, DownloadSimple, FileDoc, FileText, type Icon } from "@phosphor-icons/react";
import { useMemo, useState, type ReactNode } from "react";
import { exporting } from "@/content/copy";
import { splitUnsettled, toDocx } from "@/lib/export/docx";
import { methodNote, textParagraphs, toSrt, toTxt } from "@/lib/export/text";
import { countSession } from "@/lib/session/settle";
import type { Session } from "@/lib/types";

type Format = keyof typeof exporting.files;
const FORMATS: ReadonlyArray<readonly [Format, Icon]> = [["docx", FileDoc], ["txt", FileText], ["srt", ClosedCaptioning]];
const SHOWN = 6;

/** Files are made in the browser, so exporting sends nothing anywhere. */
async function make(session: Session, format: Format, timecodes: boolean): Promise<Blob> {
  if (format === "docx") return toDocx(session, timecodes);
  if (format === "txt") return new Blob([toTxt(session, timecodes)], { type: "text/plain;charset=utf-8" });
  return new Blob([toSrt(session)], { type: "application/x-subrip;charset=utf-8" });
}

export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const baseName = (name: string) => name.replace(/\.[^.]{1,5}$/, "").replace(/[\\/:*?"<>|]+/g, " ").trim() || "interview";

/** The file cards beside the page they make. */
export function ExportPanel({ session, name, children }: { session: Session; name: string; children?: ReactNode }) {
  const [timecodes, setTimecodes] = useState(true);
  const [busy, setBusy] = useState<Format | null>(null);
  const [result, setResult] = useState<{ ok: boolean; say: string } | null>(null);
  const unsettled = useMemo(() => countSession(session).unsettled, [session]);
  const all = useMemo(() => textParagraphs(session), [session]);

  const download = async (format: Format) => {
    setBusy(format);
    setResult(null);
    try {
      saveFile(await make(session, format, timecodes), `${baseName(name)}.${format}`);
      setResult({ ok: true, say: exporting.made(exporting.files[format].name) });
    } catch {
      setResult({ ok: false, say: exporting.failed });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div id="work" className="mx-auto grid max-w-[84rem] gap-x-14 gap-y-12 px-4 pt-8 pb-20 sm:px-8 sm:pt-12 lg:grid-cols-[23rem_minmax(0,1fr)]">
      <div className="space-y-10">
        <section aria-labelledby="files">
          <h2 id="files" className="text-2xl font-medium tracking-[-0.02em]">{exporting.filesTitle}</h2>
          <p className="mt-1 text-pencil">{exporting.filesLine}</p>
          <p className={`mt-4 rounded-xl px-4 py-3 text-[0.95rem] ${unsettled > 0 ? "bg-correction/9 text-correction" : "bg-editor/10 text-editor"}`}>{unsettled > 0 ? exporting.open(unsettled) : exporting.allSettled}</p>
          <ul className="mt-4 space-y-2.5">
            {FORMATS.map(([format, Glyph]) => (
              <li key={format}>
                <button type="button" onClick={() => void download(format)} disabled={busy !== null} aria-label={exporting.download(exporting.files[format].name)} className="flex w-full items-center gap-4 rounded-2xl border border-ink/15 bg-sheet px-4 py-3.5 text-left transition-colors hover:border-ink/60 disabled:opacity-60">
                  <Glyph size={30} weight="light" aria-hidden className="shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg leading-snug font-medium">{exporting.files[format].name}</span>
                    <span className="block text-[0.9rem] text-pencil">{busy === format ? exporting.preparing : exporting.files[format].line}</span>
                  </span>
                  <DownloadSimple size={20} aria-hidden className="shrink-0" />
                </button>
              </li>
            ))}
          </ul>
          <label className="mt-3 flex min-h-11 items-center gap-3 px-1 text-[0.95rem]">
            <input type="checkbox" checked={timecodes} onChange={(e) => setTimecodes(e.target.checked)} className="size-5 accent-editor" />
            {exporting.timecodes}
          </label>
          <p role="status" className={`min-h-6 px-1 text-[0.95rem] ${result?.ok === false ? "text-correction" : "text-editor"}`}>{result?.say}</p>
        </section>
        {children}
      </div>

      <article aria-label={exporting.previewTitle} className="max-w-[48rem] rounded-2xl border border-ink/12 bg-sheet px-6 py-10 sm:px-14 sm:py-16">
        <h2 className="font-serif text-3xl">{exporting.docTitle}</h2>
        <div className="mt-6 space-y-4">
          {all.slice(0, SHOWN).map((p, i) => (
            <p key={`${p.time}${i}`} className="line-clamp-6 font-serif text-[1.125rem] leading-relaxed">
              {timecodes && <span className="mr-2.5 font-mono text-xs text-pencil">{p.time}</span>}
              {splitUnsettled(p.text).map((part, n) => <span key={n} className={part.unsettled ? "text-correction" : ""}>{part.text}</span>)}
            </p>
          ))}
        </div>
        {all.length > SHOWN && <p className="mt-5 text-[0.9rem] text-pencil">{exporting.more(all.length - SHOWN)}</p>}
        <h3 className="mt-8 border-t border-ink/15 pt-8 font-serif text-2xl">{exporting.noteTitle}</h3>
        <p className="mt-3 font-serif text-[1.125rem] leading-relaxed">{methodNote(session)}</p>
      </article>
    </div>
  );
}
