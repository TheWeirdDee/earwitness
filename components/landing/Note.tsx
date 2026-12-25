"use client";

import { useEffect, useState } from "react";
import { exporting, landing } from "@/content/copy";
import { hasDecisions, openDemo } from "@/lib/client/sessions";
import { methodNote } from "@/lib/export/text";

/** The method note of the short demo. If you've settled spans in it, these are your numbers. */
export function Note({ first, lines }: { first: string; lines: Array<{ time: string; text: string }> }) {
  const [note, setNote] = useState(first);
  useEffect(() => {
    if (!hasDecisions("demo-phone")) return;
    let active = true;
    openDemo("demo-phone").then(({ session }) => active && setNote(methodNote(session)), () => undefined);
    return () => {
      active = false;
    };
  }, []);
  return (
    <figure className="flex min-h-0 flex-col">
      <div className="relative min-h-0 flex-1 overflow-hidden border border-b-0 border-ink/20 bg-white px-6 pt-7 shadow-[0_1px_40px_rgb(27_26_23/0.09)] sm:px-14 sm:pt-12">
        <p className="text-xl font-medium sm:text-2xl">{exporting.noteTitle}</p>
        <p className="mt-3 text-[0.95rem] leading-relaxed sm:text-[1.1875rem]">{note}</p>
        <p className="mt-6 text-xl font-medium sm:mt-9 sm:text-2xl">{exporting.docTitle}</p>
        {lines.map((l) => (
          <p key={l.time} className="mt-3 text-[0.95rem] leading-relaxed sm:text-[1.1875rem]">
            <span className="mr-3 font-mono text-xs text-pencil">{l.time}</span>{l.text}
          </p>
        ))}
      </div>
      <figcaption className="border-t border-ink/20 py-3 font-mono text-xs text-pencil">{landing.note.caption}</figcaption>
    </figure>
  );
}
