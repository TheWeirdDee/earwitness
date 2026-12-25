"use client";

import { Link as Chain } from "@phosphor-icons/react";
import { useState } from "react";
import { exporting } from "@/content/copy";
import { outline } from "../site/styles";

/** The link is the only key to a session, so copying it says what it opens. */
export function CopyLink({ id }: { id: string }) {
  const [said, setSaid] = useState<string | null>(null);
  const copy = () => navigator.clipboard.writeText(`${window.location.origin}/s/${id}`)
    .then(() => setSaid(exporting.linkCopied), () => setSaid(exporting.linkFailed));
  return (
    <div>
      <button type="button" onClick={() => void copy()} className={outline}><Chain size={18} aria-hidden /> {exporting.link}</button>
      <p role="status" className="mt-2 text-[0.9rem] text-pencil empty:hidden">{said}</p>
    </div>
  );
}
