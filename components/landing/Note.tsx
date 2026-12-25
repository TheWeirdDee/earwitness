"use client";

import { useEffect, useState } from "react";
import { exporting, landing } from "@/content/copy";
import { hasDecisions, openDemo } from "@/lib/client/sessions";
import { splitUnsettled } from "@/lib/export/docx";
import { methodNote } from "@/lib/export/text";

/** The foot of the short demo's Word file. If you've settled spans in it, these are your numbers. */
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
      <div className="flex min-h-0 flex-1 flex-col justify-end overflow-hidden border border-t-0 border-ink/20 bg-white px-6 pb-7 shadow-[0_1px_40px_rgb(27_26_23/0.09)] sm:px-14 sm:pb-12">
        {lines.map((l) => (
          <p key={l.time} className="mt-3 text-[0.95rem] leading-relaxed sm:text-[1.1875rem]">
            <span className="mr-3 font-mono text-xs text-pencil">{l.time}</span>{splitUnsettled(l.text).map((part, i) => <span key={i} className={part.unsettled ? "text-correction" : ""}>{part.text}</span>)}
          </p>
        ))}
        <p className="mt-6 text-xl font-medium sm:mt-9 sm:text-2xl">{exporting.noteTitle}</p>
        <p className="mt-2 text-[0.95rem] leading-relaxed sm:mt-3 sm:text-[1.1875rem]">{note}</p>
      </div>
      <figcaption className="py-3 font-mono text-xs text-pencil">{landing.note.caption}</figcaption>
    </figure>
  );
}
