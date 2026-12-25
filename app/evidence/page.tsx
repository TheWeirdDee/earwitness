import type { Metadata } from "next";
import { EmptyMic, Tally } from "@/components/art/Art";
import { Across, link, Page, panel, Part, terminal } from "@/components/docs/Prose";
import { Figures } from "@/components/evidence/Figures";
import { evidence as copy, landing } from "@/content/copy";
import type { Evidence } from "@/lib/evidence";
import { clock, spoken } from "@/lib/format";
import { readEvidence } from "@/lib/landing";

export const metadata: Metadata = { title: copy.title };

const rate = (r: { errors: number; words: number }) => (100 * r.errors) / r.words;

function Rates({ accented: { a, b, settled }, models }: Pick<Evidence, "accented" | "models">) {
  const c = copy.rates, rows = [[c.a(models.a), rate(a), "bg-ink"], [c.b(models.b), rate(b), "bg-ink"], [c.settled, rate(settled), "hatch border border-ink/50"]] as const;
  const most = Math.max(...rows.map(([, value]) => value));
  return (
    <dl className="space-y-5">
      {rows.map(([name, value, tone]) => (
        <div key={name} className="grid grid-cols-[1fr_auto] items-end gap-x-6 gap-y-2">
          <dt className="text-lg leading-snug">{name}</dt><dd className="text-[2.4rem] leading-none font-medium tracking-[-0.04em] tabular-nums">{value.toFixed(1)}</dd>
          <dd aria-hidden className="col-span-2 h-4 overflow-hidden rounded-full bg-ink/8"><span className={`block h-full rounded-full ${tone}`} style={{ width: `${(100 * value) / most}%` }} /></dd>
        </div>
      ))}
    </dl>
  );
}

/** Three tests that answer three different questions, so they never share a number. */
function Silence({ silence: { real, constructed: c, quiet: q } }: Pick<Evidence, "silence">) {
  const s = copy.silence, words = c.wordsA + c.wordsB, big = "text-[2.6rem] leading-none font-medium tracking-[-0.04em]";
  return (
    <div className="grid gap-3.5 lg:grid-cols-2">
      <div className={`${panel} lg:col-span-2`}>
        <h3><span className={`${big} text-correction`}>{s.real.value(real.invented.length)}</span> <span className="ml-2 text-xl font-medium">{s.real.name}</span></h3>
        <p className="mt-3 max-w-[72ch] text-pencil">{s.real.line(Math.round(real.minutes), real.stretches, spoken(real.silentSeconds))}</p>
        <ul className="mt-5 grid gap-x-10 border-t border-ink/12 sm:grid-cols-2">
          {real.invented.map((v) => (
            <li key={v.at} className="flex items-baseline justify-between gap-4 border-b border-ink/12 py-2.5"><s className="font-serif text-xl text-correction decoration-[1.5px]">{v.text}</s><span className="shrink-0 font-mono text-xs text-pencil">{s.at(clock(v.at), v.level)}</span></li>
          ))}
        </ul>
      </div>
      <div className={panel}>
        <h3><span className={`block ${big}`}>{s.constructed.value(words)}</span><span className="mt-2 block text-xl font-medium">{s.constructed.name}</span></h3>
        <p className="mt-2 text-pencil">{words === 0 ? s.constructed.line(c.recordings, Math.round(c.silentSeconds)) : s.constructed.some(c.recordings, Math.round(c.silentSeconds), c.wordsFlagged, words)}</p>
      </div>
      <div className={panel}>
        <h3><span className={`block ${big}`}>{s.quiet.value(q.falseAlarms, q.words)}</span><span className="mt-2 block text-xl font-medium">{s.quiet.name}</span></h3>
        <p className="mt-2 text-pencil">{s.quiet.line(q.recordings, q.quieterBy)}</p>
      </div>
    </div>
  );
}

/** Where the seconds went, drawn to scale. */
function Timed({ runs: { long } }: Pick<Evidence, "runs">) {
  const names = copy.runs.stages, ends = long.stages.map((s) => Number.parseInt(s.at, 10)), total = ends.at(-1) ?? 1;
  const nameOf = (name: string) => (name.startsWith("listened") ? names.listened : name in names ? names[name as keyof typeof names] : name);
  const tones = ["bg-ink/25", "bg-ink/45", "bg-ink", "bg-correction"];
  return (
    <figure>
      <div aria-hidden className="flex h-14 gap-1">
        {long.stages.map((s, i) => <span key={s.name} className={`first:rounded-l-xl last:rounded-r-xl ${tones[i] ?? "bg-ink"}`} style={{ flexGrow: (ends[i] ?? 0) - (ends[i - 1] ?? 0), flexBasis: 0 }} />)}
      </div>
      <figcaption>
        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {long.stages.map((s, i) => (
            <div key={s.name}><dt className="flex items-center gap-2 text-pencil"><span aria-hidden className={`size-3 shrink-0 rounded-full ${tones[i] ?? "bg-ink"}`} />{nameOf(s.name)}</dt><dd className="mt-1 text-2xl font-medium tracking-[-0.02em] tabular-nums">{spoken((ends[i] ?? 0) - (ends[i - 1] ?? 0))}</dd></div>
          ))}
        </dl>
      </figcaption>
      <p className="sr-only">{spoken(total)}</p>
    </figure>
  );
}

export default function EvidencePage() {
  const results = readEvidence(), { accented, models, silence, runs } = results, missed = accented.errors - accented.caught;
  const worst = Math.max(...accented.perSpeaker.map((s) => s.errors)), last = Number.parseInt(runs.long.stages.at(-1)?.at ?? "0", 10);
  return (
    <Page
      title={landing.evidence.claim} lead={copy.lead(accented.clips, accented.speakers, (accented.seconds / 60).toFixed(0))}
      art={(
        <figure>
          <Tally caught={accented.caught} missed={missed} label={landing.evidence.tally(accented.caught, missed)} className="max-h-[52svh] w-full" />
          <figcaption className="mt-5 flex flex-wrap gap-x-7 gap-y-1 text-[0.95rem] text-pencil"><span>{copy.tally}</span><span className="text-ink">{landing.evidence.caught(accented.caught)}</span><span className="text-correction">{landing.evidence.missed(missed)}</span></figcaption>
        </figure>
      )}
    >
      <Figures accented={accented} />

      <section aria-label={copy.rates.title} className="border-b border-ink/12">
        <div className="wide grid gap-x-14 gap-y-10 py-11 lg:grid-cols-2 lg:py-14">
          <div>
            <h2 className="claim text-[clamp(1.9rem,2.9vw,3rem)]">{copy.rates.title}</h2>
            <p className="mt-3 mb-7 text-pencil">{copy.rates.line}</p>
            <Rates accented={accented} models={models} />
            <p className="mt-6 text-[0.95rem] text-pencil">{copy.rates.ideal}</p>
          </div>
          <div>
            <h2 className="claim text-[clamp(1.9rem,2.9vw,3rem)]">{copy.method.title}</h2>
            <ol className="mt-5">{copy.method.lines.map((l, i) => <li key={l} className="grid grid-cols-[2rem_1fr] border-t border-ink/12 py-3 leading-relaxed"><span className="font-mono text-sm leading-[1.9] text-correction">{i + 1}</span>{l}</li>)}</ol>
          </div>
        </div>
      </section>

      <Across title={copy.misses.title(accented.misses.length)} line={copy.misses.line} tone="sheet" aside={(
        <p className="font-serif text-[2rem] leading-none">{copy.misses.spoken} <span aria-hidden className="font-sans text-pencil">→</span> <span className="text-correction">{copy.misses.draft}</span></p>
      )}>
        <ul className="grid grid-cols-2 gap-x-7 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {accented.misses.map((x, i) => (
            <li key={i} className="border-t border-ink/12 py-2.5" title={copy.misses.where(x.clip, x.at.toFixed(1))}>
              <p className="font-serif text-[1.3rem] leading-snug"><span className="sr-only">{copy.misses.spoken}: </span>{x.reference || <span className="font-sans text-base text-pencil">{copy.misses.none}</span>} <span aria-hidden className="font-sans text-pencil">→</span> <span className="sr-only">{copy.misses.draft}: </span><span className="text-correction">{x.a || <span className="font-sans text-base">{copy.misses.none}</span>}</span></p>
              <p className="truncate text-[0.82rem] text-pencil">{copy.misses.second(x.b || copy.misses.none)}</p>
            </li>
          ))}
        </ul>
      </Across>

      <Part title={copy.silence.title} line={copy.silence.line} aside={<EmptyMic className="mt-7 w-full max-w-sm" />}><Silence silence={silence} /></Part>

      <Across title={copy.runs.title} line={copy.runs.line(Math.round(runs.long.minutes), spoken(last))} tone="sheet">
        <Timed runs={runs} />
        <div className="mt-9 grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          <div className="rounded-[1.25rem] border border-ink/12 bg-paper p-6 sm:p-7">
            <h3 className="text-xl font-medium">{copy.sorter.title}</h3>
            <p className="mt-3 text-[2.6rem] leading-none font-medium tracking-[-0.04em] text-correction">{copy.sorter.value(accented.trivialHidingErrors, accented.trivial)}</p>
            <p className="mt-3 text-pencil">{copy.sorter.line(accented.trivial, accented.disputes, accented.trivialHidingErrors)}</p>
          </div>
          <div className="flex flex-col justify-between rounded-[1.25rem] border border-ink/12 bg-paper p-6 sm:p-7">
            <div><h3 className="text-xl font-medium">{copy.runs.refusalTitle}</h3><p className="mt-3 text-pencil">{copy.runs.refusal}</p></div>
            <pre tabIndex={0} className={`mt-5 ${terminal}`}>{runs.refusal.answer}</pre>
          </div>
        </div>
      </Across>

      <Across title={copy.speakers.title} line={copy.speakers.line}>
        <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {accented.perSpeaker.map((s) => (
            <li key={s.speaker} title={copy.speakers.detail(s.words, spoken(s.seconds), spoken(s.flaggedSeconds))}>
              <p className="flex items-baseline justify-between gap-3 text-[0.9rem]"><span className="font-mono text-[0.8rem]">{s.speaker}</span><span className="text-pencil tabular-nums">{s.errors === 0 ? copy.speakers.none : copy.speakers.row(s.caught, s.errors)}</span></p>
              <div aria-hidden className="mt-1.5 flex h-3 gap-0.5"><span className={`rounded-l-full bg-ink ${s.errors === s.caught ? "rounded-r-full" : ""}`} style={{ width: `${(100 * s.caught) / worst}%` }} /><span className={`rounded-r-full bg-correction ${s.caught === 0 ? "rounded-l-full" : ""}`} style={{ width: `${(100 * (s.errors - s.caught)) / worst}%` }} /><span className="min-w-1 flex-1 rounded-full bg-ink/8" /></div>
            </li>
          ))}
        </ul>
      </Across>

      <Part title={copy.source.title} tone="sheet">
        <div className="grid gap-x-12 gap-y-6 text-lg leading-relaxed lg:grid-cols-2">
          <p>{copy.source.data} <a className={link} href={copy.source.dataLink}>{copy.source.dataLink}</a></p>
          <div>
            <p>{copy.source.run(results.date.slice(0, 10), results.commit.slice(0, 7))} <code className="font-mono text-[0.85em]">{copy.source.command}</code> {copy.source.repeat}</p>
            <p className="mt-3"><a className={link} href="/evidence/results.json">{copy.source.file}</a></p>
          </div>
        </div>
      </Part>
    </Page>
  );
}
