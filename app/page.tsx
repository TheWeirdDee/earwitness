import type { Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { figuresOf } from "@/components/evidence/Figures";
import { Note } from "@/components/landing/Note";
import { Voice, type Said } from "@/components/landing/Voice";
import { landing, nav, review } from "@/content/copy";
import { methodNote, textParagraphs } from "@/lib/export/text";
import { clock, minutes } from "@/lib/format";
import { excerpt, readDemo, readEvidence, readLocalRun, spanAt, wavePath, type Demo } from "@/lib/landing";
import { shortName } from "@/lib/session/names";
import { coveredRegions, coveredSeconds, textOf, timeline } from "@/lib/session/settle";
import type { Evidence } from "@/lib/evidence";

export const viewport: Viewport = { themeColor: "#0c0a09" };

const EDGE = "mx-auto w-full max-w-[110rem] px-4 sm:px-8";
const CLAIM = "loud text-[clamp(2.7rem,7.1vw,8rem)]";
const button = "inline-flex min-h-13 items-center px-6 text-lg font-medium";
const quiet = "inline-flex min-h-11 items-center underline decoration-ink/50 underline-offset-4 hover:decoration-ink";

const Line = ({ children }: { children: ReactNode }) => <p className="max-w-[34ch] text-lg leading-snug text-pencil sm:text-[1.45rem]">{children}</p>;

/** The stretch the hero picture was drawn from. scripts/art/spectrogram.py has the command. */
const PHRASE = { from: 205.15, to: 207.1 };

function Hero({ demo }: { demo: Demo }) {
  const { session } = demo, { from, to } = PHRASE;
  const words: Said[] = timeline(session).flatMap((item) => {
    const { start, end } = item.type === "word" ? item.word : item.span;
    if (start < from || end > to) return [];
    return [item.type === "word" ? { text: item.word.text, start, end } : { text: textOf(item.span.a), other: textOf(item.span.b), start, end }];
  });
  return (
    <section aria-label={landing.hero.label} className="grid h-svh min-h-[42rem] grid-rows-[1fr_auto]">
      <Voice words={words} from={from} to={to} audioUrl="/demo/phone/audio.m4a" names={{ a: shortName(session.recognisers.a), b: shortName(session.recognisers.b) }} />
      <div className={`${EDGE} pt-6 pb-6 sm:pt-9 sm:pb-9`}>
        <h1 className={CLAIM}>{landing.hero.claim}</h1>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-10 gap-y-5 sm:mt-8">
          <Line>{landing.hero.line}</Line>
          <div className="flex flex-wrap gap-3">
            <Link href="/s/demo-phone" className={`${button} bg-ink text-paper hover:bg-correction`}>{landing.hero.openDemo}</Link>
            <Link href="/new" className={`${button} border border-ink/60 hover:border-ink hover:bg-ink/10`}>{landing.hero.useOwn}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Two sentences of the draft in which every flagged word reads as if it belonged. */
const DRAFT = { from: 196, to: 208.8 };

function Problem({ demo }: { demo: Demo }) {
  const items = timeline(demo.session).filter((i) => {
    const { start, end } = i.type === "word" ? i.word : i.span;
    return start >= DRAFT.from && end <= DRAFT.to && (i.type === "word" || i.span.a.length > 0);
  });
  return (
    <section aria-label={landing.problem.label} className={`${EDGE} flex min-h-svh flex-col justify-between gap-10 py-14 lg:py-20`}>
      <div>
        <h2 className={CLAIM}>{landing.problem.claim}</h2>
        <div className="mt-5 sm:mt-8"><Line>{landing.problem.line}</Line></div>
      </div>
      <figure className="lg:ml-[25%]">
        <blockquote className="font-serif text-[1.7rem] leading-[1.26] sm:text-[2.5rem] lg:text-[clamp(2.6rem,3.7vw,4.2rem)]">
          {items.map((i) => (i.type === "word" ? `${i.word.text} ` : <span key={i.span.id}><mark className="band">{textOf(i.span.a)}</mark> </span>))}
        </blockquote>
        <figcaption className="mt-5 text-sm text-pencil sm:text-base">{landing.problem.source}</figcaption>
      </figure>
    </section>
  );
}

function Disagreement({ demo }: { demo: Demo }) {
  const { session } = demo, span = spanAt(session.spans, 69), place = session.spans.indexOf(span);
  const before = textOf(session.agreed.filter((w) => w.start < span.start && w.start >= (session.spans[place - 1]?.end ?? 0) - 0.05));
  const after = textOf(session.agreed.filter((w) => w.start >= span.start).slice(0, 1)).replace(/,$/, "");
  return (
    <section aria-label={landing.disagreement.label} className="grid min-h-svh grid-rows-[auto_1fr]">
      <div className={`${EDGE} flex flex-wrap items-end justify-between gap-x-12 gap-y-5 py-12 lg:py-14`}>
        <h2 className="loud max-w-[19.5ch] text-[clamp(2.7rem,5.4vw,6.2rem)]">{landing.disagreement.claim}</h2>
        <Line>{landing.disagreement.line}</Line>
      </div>
      <div className="grid lg:grid-cols-2">
        {(["a", "b"] as const).map((id) => (
          <figure key={id} className={`flex flex-col justify-between gap-4 p-4 sm:p-8 ${id === "a" ? "bg-ink text-paper" : "bg-[#c0301d] text-ink"}`}>
            <figcaption className="flex justify-between text-base sm:text-lg"><span>{landing.disagreement.heard(shortName(session.recognisers[id]))}</span><span className="font-mono text-sm">{clock(span.start)}</span></figcaption>
            <p className="font-serif text-xl leading-snug sm:text-[2rem]">
              {before}
              <span className={`-ml-[0.04em] block whitespace-nowrap tracking-[-0.05em] ${id === "a" ? "text-[clamp(8rem,min(26vw,41svh),26rem)] leading-[0.98]" : "text-[clamp(4.6rem,min(12.6vw,24svh),13rem)] leading-[1.02]"}`}>{textOf(span[id])}</span>
              <span className="block">{after}</span>
            </p>
          </figure>
        ))}
      </div>
    </section>
  );
}

const QUIET = { from: 6.9, to: 16.4 };

function Silence({ demo }: { demo: Demo }) {
  const { session } = demo, span = session.spans.find((s) => s.kind === "no_speech");
  if (!span) throw new Error("The pause demo has lost its invented sentence");
  const start = Math.max(...session.speech.filter((s) => s.end <= span.start + 0.3).map((s) => s.end)), end = Math.min(...session.speech.filter((s) => s.start >= span.end).map((s) => s.start));
  const at = (t: number) => ((t - QUIET.from) / (QUIET.to - QUIET.from)) * 100, byA = span.a.length > 0;
  return (
    <section aria-label={landing.silence.label} className="grid min-h-svh grid-rows-[1fr_auto]">
      <figure className="relative min-h-[24rem]">
        <Image src="/art/silence.webp" alt="" fill sizes="100vw" className="object-fill" />
        <div className="absolute inset-y-0 flex flex-col justify-center px-3 sm:px-8" style={{ left: `${at(start)}%`, width: `${at(end) - at(start)}%` }}>
          <p className="font-serif text-[clamp(1.7rem,5.2vw,5.6rem)] leading-[1.02] tracking-[-0.02em] text-correction"><s className="strike no-underline">{textOf(byA ? span.a : span.b)}</s></p>
          <figcaption className="mt-5 max-w-[30ch] text-sm text-pencil sm:text-base">{landing.silence.caption((end - start).toFixed(1), shortName(byA ? session.recognisers.a : session.recognisers.b))}</figcaption>
        </div>
      </figure>
      <div className={`${EDGE} flex flex-wrap items-end justify-between gap-x-12 gap-y-5 py-10 lg:py-14`}>
        <h2 className={`${CLAIM} max-w-[14ch]`}>{landing.silence.claim}</h2>
        <Line>{landing.silence.line}</Line>
      </div>
    </section>
  );
}

const ROW = 600;

function Queue({ demo }: { demo: Demo }) {
  const { session, peaks } = demo, length = session.durationSeconds, total = minutes(length), flagged = coveredRegions(session.spans, length);
  return (
    <section aria-label={landing.queue.label} className="min-h-svh bg-[#2342a8] text-ink">
      <div className={`${EDGE} flex min-h-svh flex-col justify-between gap-6 py-12 lg:py-14`}>
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
          <h2 className="loud text-[clamp(4rem,12.4vw,14rem)] leading-[0.84]">{landing.queue.claim(minutes(coveredSeconds(session.spans, length)), total).map((l) => <span key={l} className="block">{l}</span>)}</h2>
          <p className="max-w-[30ch] text-lg leading-snug sm:text-[1.45rem]">{landing.queue.line}</p>
        </div>
        <figure>
          {Array.from({ length: Math.ceil(length / ROW) }, (_, i) => {
            const from = i * ROW, to = Math.min(from + ROW, length), wide = ((to - from) / ROW) * 1000;
            return (
              <div key={from} className="grid grid-cols-[2.75rem_1fr] items-center gap-3 border-t border-ink/30 py-1.5">
                <span className="font-mono text-xs">{clock(from)}</span>
                <svg viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden className="h-9 w-full sm:h-8">
                  <path d={wavePath(excerpt({ session, peaks }, from, to).level, Math.round(wide / 3), wide, 40)} stroke="#f6f1e7" strokeOpacity={0.45} strokeWidth={1.3} fill="none" />
                  {flagged.filter((s) => s.end > from && s.start < to).map((s) => (
                    <rect key={s.start} x={((Math.max(from, s.start) - from) / ROW) * 1000} width={((Math.min(to, s.end) - Math.max(from, s.start)) / ROW) * 1000} y={0} height={40} fill="#f6f1e7" />
                  ))}
                </svg>
              </div>
            );
          })}
          <figcaption className="mt-3 text-sm sm:text-base">{landing.queue.tape(total)}</figcaption>
        </figure>
        <dl className="hidden flex-wrap gap-x-9 gap-y-3 sm:flex">
          {review.keys.map(([key, does]) => (
            <div key={key} className="flex items-center gap-2.5 text-lg"><dt className="bg-ink px-2.5 py-1 font-mono text-sm text-[#0c0a09]">{key}</dt><dd>{does}</dd></div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Measured({ evidence }: { evidence: Evidence }) {
  const { accented } = evidence, percent = (n: number, of: number) => ((100 * n) / of).toFixed(0);
  return (
    <section aria-label={landing.evidence.label} className={`${EDGE} flex min-h-svh flex-col justify-between gap-8 py-14 lg:py-16`}>
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
        <h2 className={`${CLAIM} max-w-[13ch]`}>{landing.evidence.claim}</h2>
        <div>
          <Line>{landing.evidence.line(percent(accented.caught, accented.errors), percent(accented.flaggedSeconds, accented.seconds), accented.clips)}</Line>
          <Link href="/evidence" className={`${quiet} mt-2 text-lg sm:text-[1.45rem]`}>{landing.evidence.more}</Link>
        </div>
      </div>
      <dl className="border-b border-ink/40">
        {figuresOf(accented).map((f) => (
          <div key={f.name} className="grid grid-cols-[8.5rem_1fr] items-center gap-x-5 border-t border-ink/40 py-2.5 sm:grid-cols-[minmax(0,5fr)_minmax(0,5fr)_minmax(0,4fr)] sm:py-1.5">
            <dd className={`loud order-1 text-[3.2rem] whitespace-nowrap sm:text-[clamp(4rem,7.4vw,8rem)] ${f.red ? "text-correction" : ""}`}>{f.value}</dd>
            <dt className="order-2 text-xl leading-tight font-medium sm:text-3xl">{f.name}</dt>
            <dd className="order-3 col-start-2 text-sm leading-snug text-pencil sm:col-start-auto sm:text-lg">{f.line}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Local() {
  return (
    <section aria-label={landing.local.label} className="relative isolate flex min-h-svh flex-col overflow-hidden">
      <Image src="/art/settled.webp" alt="" fill sizes="100vw" className="-z-10 !top-auto !h-[52%] object-fill opacity-90" />
      <div className={`${EDGE} grid flex-1 content-between gap-10 pt-14 pb-10 lg:pt-20`}>
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
          <h2 className={`${CLAIM} max-w-[12ch]`}>{landing.local.claim}</h2>
          <div>
            <Line>{landing.local.line}</Line>
            <p className="mt-2 flex flex-wrap gap-x-7 text-lg sm:text-[1.45rem]"><Link href="/docs#local" className={quiet}>{landing.local.how}</Link><Link href="/local" className={quiet}>{landing.local.open}</Link></p>
          </div>
        </div>
        <pre className="max-w-full overflow-x-auto justify-self-start bg-paper/90 p-4 font-mono text-[0.72rem] leading-relaxed whitespace-pre-wrap sm:p-8 sm:text-lg sm:whitespace-pre">{readLocalRun()}</pre>
      </div>
      <footer className="bg-paper">
        <div className={`${EDGE} flex flex-wrap items-center justify-between gap-x-8 py-2`}>
          <p>{landing.footer.built}</p>
          <p className="flex gap-7"><Link href="/docs" className={quiet}>{nav.links.docs}</Link><a href={landing.footer.repo} className={quiet}>{landing.footer.source}</a></p>
        </div>
      </footer>
    </section>
  );
}

export default function Home() {
  const phone = readDemo("phone");
  return (
    <div className="night">
      <Hero demo={phone} />
      <Problem demo={phone} />
      <Disagreement demo={phone} />
      <Silence demo={readDemo("pause")} />
      <Queue demo={readDemo("long")} />
      <section aria-label={landing.note.label} className={`${EDGE} grid h-svh min-h-[42rem] grid-rows-[auto_minmax(0,1fr)] gap-8 pt-12 lg:grid-cols-2 lg:grid-rows-1 lg:gap-16 lg:pt-0`}>
        <div className="flex flex-col justify-between gap-5 lg:py-20">
          <h2 className="loud text-[clamp(2.7rem,6.6vw,7.4rem)]">{landing.note.claim}</h2>
          <Line>{landing.note.line}</Line>
        </div>
        <Note first={methodNote(phone.session)} lines={textParagraphs(phone.session).slice(-3)} />
      </section>
      <Measured evidence={readEvidence()} />
      <Local />
    </div>
  );
}
