import type { Metadata } from "next";
import { Figures } from "@/components/evidence/Figures";
import { cell, link, Page, Part, Table } from "@/components/docs/Prose";
import { evidence as copy, landing } from "@/content/copy";
import type { Evidence } from "@/lib/evidence";
import { clock, spoken } from "@/lib/format";
import { readEvidence } from "@/lib/landing";

export const metadata: Metadata = { title: copy.title };

const rate = (r: { errors: number; words: number }) => ((100 * r.errors) / r.words).toFixed(1);

/** One bar, two parts, both named on the bar itself. */
function Split({ name, share, first, second, red }: { name: string; share: number; first: string; second: string; red: "first" | "second" }) {
  const whole = Math.round(share * 100), tone = (part: "first" | "second") => (red === part ? "bg-correction" : "bg-ink");
  return (
    <div>
      <p className="mb-2 text-lg">{name}</p>
      <div className="flex h-9 gap-0.5" aria-hidden>
        <div className={tone("first")} style={{ width: `${share * 100}%` }} />
        <div className={`flex-1 ${tone("second")}`} />
      </div>
      <p className="mt-2 flex justify-between text-sm"><span>{whole}% {first}</span><span>{100 - whole}% {second}</span></p>
    </div>
  );
}

function Silence({ silence, models }: Pick<Evidence, "silence" | "models">) {
  const { real, constructed: c, quiet: q } = silence, s = copy.silence;
  const short = (by: "a" | "b" | "both") => (by === "both" ? `${models.a}, ${models.b}` : models[by]);
  return (
    <>
      <p className="max-w-[60ch] text-xl leading-snug">{s.real(Math.round(real.minutes), real.stretches, spoken(real.silentSeconds))}</p>
      <p className="mt-4 text-lg">{real.invented.length > 0 ? s.found : s.foundNone}</p>
      <ul className="mt-3 border-t border-ink/20">
        {real.invented.map((v) => (
          <li key={v.at} className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 border-b border-ink/15 py-3">
            <s className="font-serif text-2xl text-correction decoration-[1.5px]">{v.text}</s>
            <span className="text-sm text-pencil">{s.at(clock(v.at), v.level, short(v.by))}</span>
          </li>
        ))}
      </ul>
      <p className="mt-8 max-w-[60ch] text-lg">{s.constructed(c.recordings, Math.round(c.silentSeconds), c.wordsA, c.wordsB)}{c.wordsA + c.wordsB > 0 && ` ${s.flagged(c.wordsFlagged, c.wordsA + c.wordsB)}`}</p>
      <p className="mt-4 max-w-[60ch] text-lg">{s.quiet(q.recordings, q.quieterBy, q.words, q.falseAlarms)}</p>
    </>
  );
}

export default function EvidencePage() {
  const results = readEvidence(), { accented, models, silence, runs } = results;
  const number = `${cell} text-right tabular-nums`, h = copy.speakers.head, m = copy.misses.head, stages = copy.runs.stages;
  const stage = (name: string) => (name.startsWith("listened") ? stages.listened : name in stages ? stages[name as keyof typeof stages] : name);
  return (
    <Page title={landing.evidence.claim} lead={copy.lead(accented.clips, accented.speakers, (accented.seconds / 60).toFixed(0))}>
      <Figures accented={accented} />
      <div className="mt-10 mb-14 grid gap-8 sm:mb-20 lg:grid-cols-2 lg:gap-12">
        <Split name={copy.bars.errors} share={accented.caught / accented.errors} first={copy.bars.caught} second={copy.bars.missed} red="second" />
        <Split name={copy.bars.audio} share={accented.flaggedSeconds / accented.seconds} first={copy.bars.flagged} second={copy.bars.skipped} red="first" />
      </div>

      <Part title={copy.rates.title}>
        <p className="max-w-[60ch] text-lg text-pencil">{copy.rates.line}</p>
        <dl className="mt-5 max-w-3xl border-t border-ink/20">
          {[[copy.rates.a(models.a), rate(accented.a)], [copy.rates.b(models.b), rate(accented.b)], [copy.rates.settled, rate(accented.settled)]].map(([name, value]) => (
            <div key={name} className="flex items-baseline justify-between gap-6 border-b border-ink/15 py-3"><dt className="text-xl leading-snug">{name}</dt><dd className="text-4xl tracking-tight">{value}</dd></div>
          ))}
        </dl>
      </Part>

      <Part title={copy.method.title}>
        <ol className="max-w-[62ch] space-y-3 text-lg">{copy.method.lines.map((l) => <li key={l}>{l}</li>)}</ol>
      </Part>

      <Part title={copy.misses.title(accented.misses.length)}>
        <p className="mb-5 max-w-[60ch] text-lg text-pencil">{copy.misses.line}</p>
        <Table head={[m.reference, m.a, m.b, m.clip, m.at]} className="min-w-[38rem]">
          {accented.misses.map((x, i) => (
            <tr key={i}>
              <td className={`${cell} font-serif text-xl`}>{x.reference || <span className="font-sans text-sm text-pencil">{copy.misses.none}</span>}</td>
              <td className={`${cell} font-serif text-xl text-correction`}>{x.a || <span className="font-sans text-sm">{copy.misses.none}</span>}</td>
              <td className={`${cell} font-serif text-xl`}>{x.b || <span className="font-sans text-sm text-pencil">{copy.misses.none}</span>}</td>
              <td className={`${cell} font-mono text-xs text-pencil`}>{x.clip}</td>
              <td className={number}>{x.at.toFixed(1)} s</td>
            </tr>
          ))}
        </Table>
      </Part>

      <Part title={copy.silence.title}><Silence silence={silence} models={models} /></Part>

      <Part title={copy.sorter.title}>
        <p className="max-w-[60ch] text-lg">{copy.sorter.line(accented.trivial, accented.disputes, accented.trivialHidingErrors)}</p>
      </Part>

      <Part title={copy.runs.title}>
        <p className="max-w-[60ch] text-lg">{copy.runs.line(Math.round(runs.long.minutes))}</p>
        <ol className="mt-4 max-w-xl border-t border-ink/20">
          {runs.long.stages.map((s) => (
            <li key={s.name} className="flex justify-between gap-6 border-b border-ink/15 py-2.5 text-lg"><span>{stage(s.name)}</span><span className="tabular-nums">{s.at}</span></li>
          ))}
        </ol>
        <h3 className="mt-10 text-xl font-medium">{copy.runs.refusalTitle}</h3>
        <p className="mt-2 max-w-[60ch] text-lg">{copy.runs.refusal}</p>
        <pre className="mt-3 overflow-x-auto bg-ink p-4 font-mono text-sm text-paper">{runs.refusal.answer}</pre>
      </Part>

      <Part title={copy.speakers.title}>
        <Table head={[h.speaker, h.length, h.flagged, h.words, h.errors, h.caught, h.missed]} className="min-w-[36rem] [&_th:not(:first-child)]:text-right">
          {accented.perSpeaker.map((s) => (
            <tr key={s.speaker}>
              <td className={`${cell} font-mono text-sm`}>{s.speaker}</td>
              <td className={number}>{spoken(s.seconds)}</td><td className={number}>{spoken(s.flaggedSeconds)}</td><td className={number}>{s.words}</td>
              <td className={number}>{s.errors}</td><td className={number}>{s.caught}</td><td className={`${number} ${s.errors > s.caught ? "text-correction" : ""}`}>{s.errors - s.caught}</td>
            </tr>
          ))}
          <tr className="font-medium">
            <td className={cell}>{copy.speakers.total}</td><td className={number}>{spoken(accented.seconds)}</td><td className={number}>{spoken(accented.flaggedSeconds)}</td><td className={number}>{accented.a.words}</td>
            <td className={number}>{accented.errors}</td><td className={number}>{accented.caught}</td><td className={`${number} text-correction`}>{accented.errors - accented.caught}</td>
          </tr>
        </Table>
      </Part>

      <Part title={copy.source.title}>
        <p className="max-w-[60ch] text-lg">{copy.source.data} <a className={link} href={copy.source.dataLink}>{copy.source.dataLink}</a></p>
        <p className="mt-4 max-w-[60ch] text-lg">{copy.source.run(results.date.slice(0, 10), results.commit.slice(0, 7))} <code className="font-mono text-[0.85em]">{copy.source.command}</code> {copy.source.repeat}</p>
        <p className="mt-4 text-lg"><a className={link} href="/evidence/results.json">{copy.source.file}</a></p>
      </Part>
    </Page>
  );
}
