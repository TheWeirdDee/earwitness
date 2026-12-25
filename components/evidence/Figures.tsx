import { evidence } from "@/content/copy";
import type { Evidence } from "@/lib/evidence";
import { spoken } from "@/lib/format";

const percent = (n: number, of: number) => `${of === 0 ? 0 : Math.round((100 * n) / of)}%`;

/** The four summary numbers, each with a bar for the share it stands for. */
export function Figures({ accented: { errors, caught, seconds, flaggedSeconds } }: { accented: Evidence["accented"] }) {
  const f = evidence.figures, rest = seconds - flaggedSeconds;
  const cells = [
    { value: percent(caught, errors), share: caught / errors, name: f.caught.name, line: f.caught.line(caught, errors), red: false },
    { value: String(errors - caught), share: 1 - caught / errors, name: f.missed.name, line: f.missed.line(), red: true },
    { value: percent(flaggedSeconds, seconds), share: flaggedSeconds / seconds, name: f.flagged.name, line: f.flagged.line(spoken(flaggedSeconds), spoken(seconds)), red: false },
    { value: spoken(rest), share: rest / seconds, name: f.saved.name, line: f.saved.line(), red: false },
  ];
  return (
    <section aria-label={evidence.title} className="border-b border-ink/12 bg-sheet">
      <dl className="wide grid grid-cols-2 lg:grid-cols-4">
        {cells.map((c, i) => (
          <div key={c.name} className={`flex flex-col py-6 pr-5 lg:py-8 lg:pl-7 lg:first:pl-0 ${i > 0 ? "lg:border-l lg:border-ink/12" : ""} ${i % 2 === 1 ? "max-lg:border-l max-lg:border-ink/12 max-lg:pl-5" : ""} ${i > 1 ? "max-lg:border-t max-lg:border-ink/12" : ""}`}>
            <dt className="order-2 mt-2 text-lg leading-snug font-medium">{c.name}</dt>
            <dd className={`order-1 text-[clamp(2.1rem,4vw,3.75rem)] leading-none font-medium tracking-[-0.04em] min-[23rem]:whitespace-nowrap ${c.red ? "text-correction" : ""}`}>{c.value}</dd>
            <dd className="order-3 mt-1 text-[0.95rem] leading-snug text-pencil">{c.line}</dd>
            <dd aria-hidden className="order-4 mt-4 h-2 overflow-hidden rounded-full bg-ink/10"><span className={`block h-full rounded-full ${c.red ? "bg-correction" : "bg-ink"}`} style={{ width: `${c.share * 100}%` }} /></dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
