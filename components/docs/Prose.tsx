import type { ReactNode } from "react";

/** The top of a reading page: the claim on one side, a drawing on the other, no empty half. */
export function Page({ title, lead, art, children }: { title: string; lead: string; art: ReactNode; children: ReactNode }) {
  return (
    <>
      <header className="border-b border-ink/12">
        <div className="wide grid items-center gap-x-14 gap-y-8 py-10 lg:grid-cols-[6fr_5fr] lg:py-12">
          <div>
            <h1 className="claim text-[clamp(2.7rem,6.2vw,6.25rem)]">{title}</h1>
            <p className="mt-5 max-w-[50ch] text-lg leading-relaxed text-pencil sm:text-xl">{lead}</p>
          </div>
          <div className="min-w-0">{art}</div>
        </div>
      </header>
      {children}
    </>
  );
}

/** A part whose content needs the whole width: the title and its note share one row above it. */
export function Across({ title, line, id, aside, tone = "paper", children }: { title: string; line?: ReactNode; id?: string; aside?: ReactNode; tone?: "paper" | "sheet"; children: ReactNode }) {
  return (
    <section id={id} aria-label={title} className={`scroll-mt-20 border-b border-ink/12 last-of-type:border-b-0 ${tone === "sheet" ? "bg-sheet" : ""}`}>
      <div className="wide py-11 lg:py-14">
        <div className="mb-8 grid items-end gap-x-14 gap-y-5 lg:grid-cols-[1fr_auto]">
          <div>
            <h2 className="claim text-[clamp(1.9rem,3.4vw,3.6rem)] !leading-[1.06]">{title}</h2>
            {line && <p className="mt-3 max-w-[74ch] text-lg leading-relaxed text-pencil">{line}</p>}
          </div>
          {aside}
        </div>
        {children}
      </div>
    </section>
  );
}

/** One part of a reading page. On a laptop its title stays beside you while the part goes by. */
export function Part({ title, line, id, aside, tone = "paper", children }: { title: string; line?: ReactNode; id?: string; aside?: ReactNode; tone?: "paper" | "sheet"; children: ReactNode }) {
  return (
    <section id={id} aria-label={title} className={`scroll-mt-20 border-b border-ink/12 last-of-type:border-b-0 ${tone === "sheet" ? "bg-sheet" : ""}`}>
      <div className="wide grid gap-x-14 gap-y-7 py-11 lg:grid-cols-[minmax(0,4fr)_minmax(0,9fr)] lg:py-14">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="claim text-[clamp(1.9rem,2.9vw,3rem)] !leading-[1.06]">{title}</h2>
          {line && <p className="mt-3 max-w-[44ch] leading-relaxed text-pencil">{line}</p>}
          {aside}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

export const panel = "rounded-[1.25rem] border border-ink/12 bg-sheet p-6 sm:p-7";
export const terminal = "overflow-x-auto rounded-[1.25rem] bg-ink p-5 font-mono text-[0.82rem] leading-relaxed text-paper sm:p-6";
export const link = "underline decoration-ink/40 underline-offset-4 hover:decoration-ink";
