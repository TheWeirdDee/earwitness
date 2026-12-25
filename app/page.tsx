import Link from "next/link";
import { Fragment } from "react";
import { DeleteLoop } from "@/components/review/marks";
import { Figures } from "@/components/evidence/Figures";
import { Note } from "@/components/landing/Note";
import { Section } from "@/components/landing/Section";
import { Strip } from "@/components/landing/Strip";
import { landing, nav, review } from "@/content/copy";
import { methodNote, textParagraphs } from "@/lib/export/text";
import { clock, minutes } from "@/lib/format";
import { excerpt, readDemo, readEvidence, readLocalRun, spanAt, wavePath, type Demo } from "@/lib/landing";
import { shortName } from "@/lib/session/names";
import { coveredRegions, coveredSeconds, textOf } from "@/lib/session/settle";
import type { Word } from "@/lib/types";

const SCREEN = "min-h-svh", EDGE = "mx-auto w-full max-w-[90rem] px-4 sm:px-8";

function Hero({ demo }: { demo: Demo }) {
  const { session, peaks } = demo, part = excerpt(demo, 198.5, 208.9);
  return (
    <section aria-label={landing.hero.label} className="grid min-h-[calc(100svh-3.0625rem)] grid-rows-[1fr_auto]">
      <div className={`${EDGE} flex flex-col justify-center py-6`}>
        <h1 className="max-w-[17ch] text-[2.55rem] leading-[1.02] font-medium tracking-[-0.026em] text-balance sm:text-[4rem] lg:text-[6.4rem]">{landing.hero.claim}</h1>
        <div className="mt-5 flex flex-wrap items-center gap-x-10 gap-y-5 lg:mt-8">
          <p className="max-w-[34ch] text-lg leading-snug text-pencil sm:text-[1.375rem]">{landing.hero.line}</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/s/demo-phone" className="inline-flex min-h-12 items-center bg-correction px-5 text-lg text-white hover:bg-ink">{landing.hero.openDemo}</Link>
            <Link href="/new" className="inline-flex min-h-12 items-center border border-ink/50 px-5 text-lg hover:border-ink hover:bg-ink/5">{landing.hero.useOwn}</Link>
          </div>
        </div>
      </div>
      <Strip
        recognisers={session.recognisers} duration={session.durationSeconds} peaks={Buffer.from(peaks).toString("base64")}
        part={{ agreed: part.agreed, spans: part.spans, speech: session.speech }} flags={session.spans.map((s) => ({ ...s, a: [], b: [] }))} first={spanAt(session.spans, 206.2).id} audioUrl="/demo/phone/audio.m4a"
      />
    </section>
  );
}

function Problem({ demo }: { demo: Demo }) {
  const { session } = demo, span = spanAt(session.spans, 206.2);
  const before = textOf(session.agreed.filter((w) => w.end <= span.start + 0.05).slice(-3)), after = textOf(session.agreed.filter((w) => w.start >= span.start).slice(0, 1));
  return (
    <Section {...landing.problem} className={`${SCREEN} ${EDGE} grid grid-rows-[auto_1fr] py-12 lg:py-20`} head="max-w-[52rem]">
      <figure className="mt-10 flex flex-col justify-center border-ink/25 bg-sheet p-6 sm:p-12 lg:ml-[17rem] lg:mt-14">
        <p className="font-mono text-xs text-pencil">{landing.problem.draft}</p>
        <blockquote className="mt-4 text-[2.35rem] leading-[1.08] tracking-[-0.02em] text-balance sm:text-6xl lg:text-[5rem]">{`${before.charAt(0).toUpperCase()}${before.slice(1)} ${textOf(span.a)} ${after}`.replace(/,$/, ".")}</blockquote>
        <p className="mt-6 text-2xl text-pencil sm:text-4xl">{landing.problem.truth} <span className="text-correction underline decoration-2 underline-offset-[0.2em]">{landing.problem.subject}</span></p>
        <figcaption className="mt-8 font-mono text-xs text-pencil">{landing.problem.source(clock(span.start))}</figcaption>
      </figure>
    </Section>
  );
}

interface Column { a: Word[]; b: Word[]; from: number; to: number; differs: boolean }

/** A dispute between its neighbours. Each word gets a column, and the sound above it is that word's own. */
function Columns({ demo, at, before, className }: { demo: Demo; at: number; before: number; className: string }) {
  const { session } = demo, span = spanAt(session.spans, at), place = session.spans.indexOf(span);
  const next = session.spans[place + 1]?.start ?? session.durationSeconds, last = session.spans[place - 1]?.end ?? 0;
  const words = [
    ...session.agreed.filter((w) => w.start < span.start && w.start >= last - 0.05).slice(-before).map((w) => ({ a: [w], b: [w], start: w.start, end: w.end, differs: false })),
    { a: span.a, b: span.b, start: span.start, end: span.end, differs: true },
    ...session.agreed.filter((w) => w.start >= span.start && w.end <= next + 0.05).slice(0, 2).map((w) => ({ a: [w], b: [w], start: w.start, end: w.end, differs: false })),
  ];
  const columns = words.map((w, i): Column => ({ ...w, from: w.start, to: words[i + 1]?.start ?? w.end }));
  const template = columns.map((c) => `minmax(max-content, ${Math.max(0.12, c.to - c.from).toFixed(2)}fr)`).join(" ");
  const loudest = excerpt(demo, columns[0]?.from ?? 0, columns.at(-1)?.to ?? 0).level.reduce((n, p) => Math.max(n, p), 1);
  return (
    <div className={`gap-y-4 sm:gap-y-7 ${className}`} style={{ gridTemplateColumns: template }}>
      {columns.map((c) => {
        const level = excerpt(demo, c.from, c.to).level, bars = Math.max(2, level.length);
        return (
          <svg key={c.from} viewBox={`0 0 ${bars * 10} 160`} preserveAspectRatio="none" aria-hidden className={`h-28 w-full sm:h-44 ${c.differs ? "text-correction" : ""}`}>
            <path d={wavePath(level, bars, bars * 10, 160, loudest)} stroke="currentColor" strokeWidth={5} fill="none" />
          </svg>
        );
      })}
      {(["a", "b"] as const).map((id) => (
        <Fragment key={id}>
          <p className={`col-span-full -mb-2 border-t pt-4 font-mono text-xs text-pencil sm:-mb-5 sm:pt-6 ${id === "a" ? "border-ink/40" : "border-dashed border-ink/30"}`}>{review.reading(id === "a" ? "A" : "B", shortName(session.recognisers[id]))}</p>
          {columns.map((c) => (
            <span key={c.from} className={`pr-[0.3em] text-[1.65rem] leading-tight tracking-[-0.01em] whitespace-nowrap sm:text-4xl lg:text-5xl ${c.differs ? "text-correction" : ""}`}>
              <span className={c.differs ? "underline decoration-[3px] underline-offset-[0.18em]" : ""}>{textOf(c[id])}</span>
            </span>
          ))}
        </Fragment>
      ))}
    </div>
  );
}

function Aligned({ demo, at }: { demo: Demo; at: number }) {
  return (
    <figure className="mt-10 flex flex-col justify-center lg:mt-0">
      <Columns demo={demo} at={at} before={2} className="grid lg:hidden" />
      <Columns demo={demo} at={at} before={7} className="hidden lg:grid" />
      <figcaption className="mt-8 font-mono text-xs text-pencil">{landing.problem.source(clock(at))}</figcaption>
    </figure>
  );
}

function Silence({ demo }: { demo: Demo }) {
  const { session, peaks } = demo, span = session.spans.find((s) => s.kind === "no_speech");
  if (!span) throw new Error("The pause demo has lost its invented sentence");
  const quietFrom = Math.max(...session.speech.filter((s) => s.end <= span.start + 0.3).map((s) => s.end)), quietTo = Math.min(...session.speech.filter((s) => s.start >= span.end).map((s) => s.start));
  const from = Math.max(0, quietFrom - 5), to = Math.min(session.durationSeconds, quietTo + 5), x = (t: number) => ((t - from) / (to - from)) * 1200;
  const part = excerpt({ session, peaks }, from, to), writer = span.a.length > 0 ? session.recognisers.a : session.recognisers.b;
  return (
    <Section {...landing.silence} className={`${SCREEN} flex flex-col-reverse justify-between py-12 lg:py-16`} head={EDGE}>
      <figure className="flex flex-1 flex-col justify-center pb-10">
        <div className="relative">
          <svg viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden className="block h-52 w-full sm:h-72 lg:h-[21rem]">
            <path d={wavePath(part.level, 260, 1200, 300)} stroke="currentColor" strokeWidth={2.6} fill="none" />
          </svg>
          <div className="hatch absolute inset-y-0 grid place-items-center" style={{ left: `${x(quietFrom) / 12}%`, width: `${(x(quietTo) - x(quietFrom)) / 12}%` }}>
            <p className="bg-paper px-2 py-1 text-center text-[1.3rem] leading-tight text-correction sm:px-3 sm:text-[2rem] sm:whitespace-nowrap">
              <s className="decoration-2">{textOf(span.a.length > 0 ? span.a : span.b)}</s><DeleteLoop />
            </p>
          </div>
        </div>
        <figcaption className={`${EDGE} mt-4 font-mono text-xs text-pencil`}>{landing.silence.caption((quietTo - quietFrom).toFixed(1), shortName(writer))}</figcaption>
      </figure>
    </Section>
  );
}

const ROW = 600;

function Tape({ demo }: { demo: Demo }) {
  const { session, peaks } = demo, rows = Math.ceil(session.durationSeconds / ROW), total = minutes(session.durationSeconds);
  const flagged = coveredRegions(session.spans, session.durationSeconds);
  return (
    <figure className="flex min-w-0 flex-col justify-center">
      {Array.from({ length: rows }, (_, i) => {
        const from = i * ROW, to = Math.min(from + ROW, session.durationSeconds), wide = ((to - from) / ROW) * 1000;
        const part = excerpt({ session, peaks }, from, to);
        return (
          <div key={from} className="grid grid-cols-[2.75rem_1fr] items-center gap-3 border-t border-ink/20 py-2 sm:py-3">
            <span className="text-right font-mono text-xs text-pencil">{clock(from)}</span>
            <svg viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden className="h-9 w-full sm:h-12">
              <path d={wavePath(part.level, Math.round(wide / 4), wide, 60)} stroke="#8a857a" strokeWidth={2} fill="none" />
              {flagged.filter((s) => s.end > from && s.start < to).map((s) => (
                <rect key={s.start} x={((Math.max(from, s.start) - from) / ROW) * 1000} width={((Math.min(to, s.end) - Math.max(from, s.start)) / ROW) * 1000} y={0} height={60} fill="#c0301d" fillOpacity={0.42} />
              ))}
            </svg>
          </div>
        );
      })}
      <figcaption className="mt-4 font-mono text-xs leading-relaxed text-pencil">{landing.queue.tape(total)}</figcaption>
    </figure>
  );
}

export default function Home() {
  const phone = readDemo("phone"), long = readDemo("long"), pause = readDemo("pause"), evidence = readEvidence();
  const total = minutes(long.session.durationSeconds), listen = minutes(coveredSeconds(long.session.spans, long.session.durationSeconds));
  const percent = (n: number, of: number) => ((100 * n) / of).toFixed(0);
  const { accented } = evidence;
  return (
    <>
      <Hero demo={phone} />
      <Problem demo={phone} />
      <Section {...landing.disagreement} className={`${SCREEN} ${EDGE} grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] py-12 lg:py-16`} head="max-w-[60rem] lg:ml-auto lg:w-[52rem]">
        <Aligned demo={phone} at={69} />
      </Section>
      <Silence demo={pause} />
      <Section label={landing.queue.label} claim={landing.queue.claim(listen, total)} line={landing.queue.line} className={`${SCREEN} ${EDGE} grid content-center gap-10 py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-20`}>
        <Tape demo={long} />
        <dl className="col-span-full hidden flex-wrap gap-x-10 gap-y-3 border-t border-ink/20 pt-6 sm:flex">
          {review.keys.map(([key, does]) => (
            <div key={key} className="flex items-center gap-3"><dt className="border border-ink/40 bg-sheet px-2.5 py-1 font-mono text-sm">{key}</dt><dd className="text-pencil">{does}</dd></div>
          ))}
        </dl>
      </Section>
      <Section {...landing.note} className={`h-svh min-h-[44rem] ${EDGE} grid grid-rows-[auto_1fr] gap-8 pt-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-1 lg:gap-20 lg:pt-0 lg:*:first:self-center`}>
        <Note first={methodNote(phone.session)} lines={textParagraphs(phone.session).slice(-3)} />
      </Section>
      <Section
        label={landing.evidence.label} claim={landing.evidence.claim} className={`${SCREEN} ${EDGE} flex flex-col justify-center gap-12 py-12 lg:gap-20`}
        line={landing.evidence.line(percent(accented.caught, accented.errors), percent(accented.flaggedSeconds, accented.seconds), accented.clips)}
      >
        <div>
          <Figures accented={accented} />
          <Link href="/evidence" className="mt-8 inline-flex min-h-11 items-center text-xl underline decoration-ink/40 underline-offset-4 hover:decoration-ink">{landing.evidence.more}</Link>
        </div>
      </Section>
      <Section {...landing.local} className={`${SCREEN} ${EDGE} grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr_auto] pt-12 lg:pt-20`} head="max-w-[52rem]">
        <div className="flex flex-col justify-center py-10">
          <pre className="overflow-x-auto bg-ink p-5 font-mono max-sm:whitespace-pre-wrap text-[0.72rem] leading-relaxed text-paper sm:p-10 sm:text-base">{readLocalRun()}</pre>
          <div className="mt-6 flex flex-wrap gap-x-8 text-lg">
            <Link href="/docs#local" className="inline-flex min-h-11 items-center underline decoration-ink/40 underline-offset-4 hover:decoration-ink">{landing.local.how}</Link>
            <Link href="/local" className="inline-flex min-h-11 items-center underline decoration-ink/40 underline-offset-4 hover:decoration-ink">{landing.local.open}</Link>
          </div>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-x-8 border-t border-ink/20 py-3 font-mono text-xs text-pencil">
          <p>{landing.footer.built}</p>
          <div className="flex gap-6">
            <Link href="/docs" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink">{nav.links.docs}</Link>
            <a href={landing.footer.repo} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink">{landing.footer.source}</a>
          </div>
        </footer>
      </Section>
    </>
  );
}
