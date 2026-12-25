import { evidence } from "@/content/copy";
import type { Evidence } from "@/lib/evidence";
import { spoken } from "@/lib/format";

const percent = (n: number, of: number) => `${of === 0 ? 0 : Math.round((100 * n) / of)}%`;

/** The four summary numbers. The home page and the evidence page show the same ones. */
export function figuresOf({ errors, caught, seconds, flaggedSeconds }: Evidence["accented"]) {
  const f = evidence.figures;
  return [
    { value: percent(caught, errors), name: f.caught.name, line: f.caught.line(caught, errors), red: false },
    { value: percent(flaggedSeconds, seconds), name: f.flagged.name, line: f.flagged.line(spoken(flaggedSeconds), spoken(seconds)), red: false },
    { value: spoken(seconds - flaggedSeconds).replace(/ \d+ s$/, ""), name: f.saved.name, line: f.saved.line(), red: false },
    { value: String(errors - caught), name: f.missed.name, line: f.missed.line(), red: true },
  ];
}

export function Figures({ accented }: { accented: Evidence["accented"] }) {
  const cells = figuresOf(accented);
  return (
    <dl className="grid grid-cols-2 border-t border-ink lg:grid-cols-4">
      {cells.map((c, i) => (
        <div key={c.name} className={`flex flex-col py-5 pr-4 sm:py-7 lg:pl-6 lg:first:pl-0 ${i % 2 === 1 ? "border-l border-ink/20 pl-4" : ""} ${i > 0 ? "lg:border-l lg:border-ink/20" : ""} ${i > 1 ? "max-lg:border-t max-lg:border-ink/20" : ""}`}>
          <dt className="order-2 mt-2 text-lg leading-snug sm:text-xl">{c.name}</dt>
          <dd className={`order-1 text-[3.1rem] leading-none tracking-[-0.03em] whitespace-nowrap sm:text-7xl ${c.red ? "text-correction" : ""}`}>{c.value}</dd>
          <dd className="order-3 mt-1.5 text-[0.95rem] leading-snug text-pencil">{c.line}</dd>
        </div>
      ))}
    </dl>
  );
}
