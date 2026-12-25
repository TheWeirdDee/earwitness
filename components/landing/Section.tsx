import type { ReactNode } from "react";

/** One full screen. The label sits in the margin where the transcript keeps its timecodes. */
export function Section({ label, claim, line, children, className = "", head = "" }: {
  label: string; claim: ReactNode; line: ReactNode; children: ReactNode; className?: string; head?: string;
}) {
  return (
    <section aria-label={label} className={`border-t border-ink/20 ${className}`}>
      <div className={head}>
        <p className="font-mono text-xs text-pencil sm:text-[0.8125rem]">{label}</p>
        <h2 className="mt-3 text-[2.1rem] leading-[1.06] font-medium tracking-[-0.022em] text-balance sm:text-5xl lg:text-[4rem]">{claim}</h2>
        <p className="mt-4 max-w-[34ch] text-lg leading-snug text-pencil sm:text-[1.375rem]">{line}</p>
      </div>
      {children}
    </section>
  );
}
