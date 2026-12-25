import type { ReactNode } from "react";
import { Gap } from "@/components/art/Art";

/** For when there is nothing to show: a tape with a piece missing, what happened, and the way on. */
export function Lost({ title, line, children }: { title: string; line?: string; children: ReactNode }) {
  return (
    <div role="alert" className="wide flex min-h-[calc(100svh-4.5rem)] flex-col justify-center gap-8 py-10 sm:gap-10">
      <Gap className="max-h-[42svh] w-full" />
      <div className="grid items-end gap-x-14 gap-y-6 lg:grid-cols-[1fr_auto]">
        <div>
          <h1 className="claim text-[clamp(2.3rem,5.4vw,5.25rem)]">{title}</h1>
          {line && <p className="mt-4 max-w-[56ch] text-lg leading-relaxed text-pencil sm:text-xl">{line}</p>}
        </div>
        <div className="flex flex-wrap gap-2.5">{children}</div>
      </div>
    </div>
  );
}
