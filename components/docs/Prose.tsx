import type { ReactNode } from "react";

/** Reading pages share the transcript's shape: labels hang in the margin, text keeps a measure. */
export function Page({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[90rem] px-4 pb-24 sm:px-8 sm:pb-32">
      <header className="py-12 sm:py-20">
        <h1 className="max-w-[18ch] text-5xl leading-[1.02] font-medium tracking-[-0.025em] text-balance sm:text-7xl">{title}</h1>
        <p className="mt-5 max-w-[52ch] text-xl leading-snug text-pencil sm:text-2xl">{lead}</p>
      </header>
      {children}
    </div>
  );
}

export function Part({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-8 border-t border-ink/25 py-10 sm:py-14 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-x-12">
      <h2 className="mb-5 text-2xl leading-tight font-medium tracking-tight text-balance lg:mb-0">{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** Tables scroll inside themselves on a narrow phone, so the page never does. */
export function Table({ head, children, className = "" }: { head: readonly string[]; children: ReactNode; className?: string }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" tabIndex={0} role="group" aria-label={head.join(", ")}>
      <table className={`w-full border-collapse text-left align-top ${className}`}>
        <thead className="font-mono text-xs text-pencil"><tr>{head.map((h) => <th key={h} scope="col" className="border-b border-ink/40 py-2 pr-5 font-normal whitespace-nowrap last:pr-0">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export const cell = "border-b border-ink/15 py-2.5 pr-5 align-top last:pr-0";
export const link = "underline decoration-ink/40 underline-offset-4 hover:decoration-ink";
