import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import type { Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Bars } from "@/components/landing/Bars";
import { Instrument, type Token } from "@/components/landing/Instrument";
import { Pairs, type Pair } from "@/components/landing/Pairs";
import { Quiet } from "@/components/landing/Quiet";
import { demos, landing, review } from "@/content/copy";
import { methodNote } from "@/lib/export/text";
import { clock, partOf, spoken } from "@/lib/format";
import { readDemo, readEvidence, readLocalRun, readSound, spanAt, strokes, wavePath, type Demo, type Sound } from "@/lib/landing";
import { shortName } from "@/lib/session/names";
import { coveredSeconds, textOf, timeline, type Item } from "@/lib/session/settle";
import type { Evidence } from "@/lib/evidence";
import shot from "@/public/shots/review.png";

export const viewport: Viewport = { themeColor: "#101116" };

const H2 = "claim text-[clamp(2.1rem,4.3vw,3.75rem)]";
const LEAD = "text-lg leading-relaxed text-pencil sm:text-xl";
const button = "inline-flex min-h-13 items-center gap-2 rounded-2xl px-6 text-lg font-medium";
const more = "inline-flex min-h-11 items-center gap-1.5 underline decoration-ink/40 underline-offset-[5px] hover:decoration-ink";

const namesOf = ({ session }: Demo) => ({ a: shortName(session.recognisers.a), b: shortName(session.recognisers.b) });
const sum = (n: number, of: number) => ((100 * n) / of).toFixed(0);

/** The hero plays one sentence of the phone interview, from its first word to its last. */
const SENTENCE = { from: 203.1, to: 206.97 };
/** About how many seconds of tape one letter covers. */
const LETTER = 0.044;

function tape(items: readonly Item[], { from, to }: Sound): Token[] {
  const out: Token[] = [];
  let free = 0;
  for (const i of items) {
    const { start, end } = i.type === "word" ? i.word : i.span;
    if (start < from || end > to) continue;
    const [a, b] = i.type === "word" ? [i.word.text, i.word.text] : [textOf(i.span.a), textOf(i.span.b)], x = Math.max(start, free);
    free = i.type === "word" ? x + LETTER * (a.length + 1) : end;
    out.push({ start, end, x, a, b, differs: i.type === "span" });
  }
  return out;
}

function Hero({ demo, sound }: { demo: Demo; sound: Sound }) {
  const { session } = demo, items = timeline(session);
  const tokens = tape(items, sound);
  return (
    <section aria-label={landing.hero.label} className="wide pt-10 pb-16 sm:pt-14 lg:pb-24">
      <h1 className="claim text-[clamp(2.6rem,5.75vw,5.25rem)]">{landing.hero.claim.map((l) => <span key={l} className="sm:block">{l} </span>)}</h1>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-x-12 gap-y-6 lg:mt-7">
        <p className={`${LEAD} max-w-[52ch]`}>{landing.hero.line}</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/s/demo-phone?at=205" className={`${button} bg-ink text-paper hover:bg-ink/85`}>{landing.hero.openDemo}</Link>
          <Link href="/new" className={`${button} border border-ink/25 hover:border-ink/60`}>{landing.hero.useOwn}</Link>
        </div>
      </div>
      <div className="mt-10 lg:mt-11">
        <Instrument tokens={tokens} from={sound.from} to={sound.to} begin={SENTENCE.from} rest={SENTENCE.to} wave={strokes(sound, 400, tokens.filter((t) => t.differs))}
          total={session.durationSeconds} others={session.spans.length - 1} audioUrl="/demo/phone/audio.m4a" names={namesOf(demo)} />
      </div>
    </section>
  );
}

function Numbers({ evidence: { accented: e } }: { evidence: Evidence }) {
  const n = landing.numbers, cells = [n.caught(e.caught, e.errors), n.flagged(sum(e.flaggedSeconds, e.seconds)), n.missed(e.errors - e.caught), n.scope(e.clips, e.speakers)];
  return (
    <section aria-label={n.label} className="border-y border-ink/12">
      <dl className="wide grid grid-cols-2 lg:grid-cols-4">
        {cells.map((c, i) => (
          <div key={c.name} className={`flex flex-col-reverse justify-end py-7 pr-5 lg:py-9 lg:pl-7 lg:first:pl-0 ${i > 0 ? "lg:border-l lg:border-ink/12" : ""}`}>
            <dt className="mt-1 max-w-[24ch] text-[0.95rem] leading-snug text-pencil">{c.name}</dt>
            <dd className="text-[1.6rem] font-medium tracking-[-0.03em] sm:text-[2rem]">{c.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Flagged words in the phone interview that both read as if they belonged. */
const MOMENTS = [69, 97, 132.5, 208.2];

function Problem({ demo }: { demo: Demo }) {
  const { session } = demo, items = timeline(session);
  const pairs = MOMENTS.map((at): Pair => {
    const span = spanAt(session.spans, at), here = items.findIndex((i) => i.type === "span" && i.span === span);
    /** Agreed words on one side of the flag, up to the next flag or the end of the sentence. */
    const run = (step: 1 | -1, most: number) => {
      const words: string[] = [];
      for (let i = here + step; words.length < most; i += step) {
        const item = items[i];
        if (item?.type !== "word" || (step === -1 && /[.?!]$/.test(item.word.text))) break;
        words.push(item.word.text);
        if (/[.?!]$/.test(item.word.text)) break;
      }
      return (step === 1 ? words : words.reverse()).join(" ");
    };
    return { start: Math.max(0, span.start - 1.6), end: span.end + 1.2, before: run(-1, 4), a: textOf(span.a), b: textOf(span.b), after: run(1, 2) };
  });
  return (
    <section aria-label={landing.problem.label} className="wide grid gap-x-16 gap-y-10 py-20 lg:grid-cols-[5fr_7fr] lg:py-32">
      <div>
        <h2 className={H2}>{landing.problem.claim}</h2>
        <p className={`${LEAD} mt-5 max-w-[40ch]`}>{landing.problem.line}</p>
      </div>
      <Pairs pairs={pairs} audioUrl="/demo/phone/audio.m4a" names={namesOf(demo)} />
    </section>
  );
}

function How({ demo, pause }: { demo: Demo; pause: Demo }) {
  const { session, peaks } = demo, names = namesOf(demo), copy = landing.how, span = spanAt(session.spans, 97);
  const items = timeline(session), here = items.findIndex((i) => i.type === "span" && i.span === span);
  const words = items.slice(here - 3, here + 3).flatMap((i) => (i.type === "word" ? [{ at: i.word.start, a: i.word.text, b: i.word.text, differs: false }] : [{ at: i.span.start, a: textOf(i.span.a), b: textOf(i.span.b), differs: true }]));
  const box = "rounded-2xl border border-ink/12 bg-sheet p-5 sm:p-6";
  const pictures: ReactNode[] = [
    <div key="record" className={box}>
      <Bars many={wavePath(peaks, 130, 1000, 100)} few={wavePath(peaks, 54, 1000, 100)} className="h-20 w-full" />
      <p className="mt-3 text-sm text-pencil">{copy.length(spoken(session.durationSeconds))}</p>
    </div>,
    <div key="listen" className="grid gap-3 sm:grid-cols-2">
      {(["a", "b"] as const).map((id) => (
        <div key={id} className={box}>
          <p className="text-sm text-pencil">{names[id]}</p>
          <p className="mt-2 font-serif text-xl leading-snug">{words.map((w) => w[id]).join(" ")}</p>
        </div>
      ))}
    </div>,
    <div key="compare" className={`${box} overflow-x-auto`}>
      <ul className="flex w-max gap-1.5">
        {words.map((w) => (
          <li key={w.at} className={`rounded-lg px-2.5 py-2 font-serif text-lg leading-snug ${w.differs ? "bg-correction/15 text-correction" : "bg-ink/6"}`}>
            <span className="block font-mono text-[0.7rem] text-pencil">{clock(w.at)}{(w.at % 1).toFixed(1).slice(1)}</span><span className="block">{w.a}</span><span className="block">{w.b}</span>
          </li>
        ))}
        <li className="hatch grid min-w-32 place-content-center rounded-lg px-3 text-sm"><span className="bg-sheet px-1.5 text-pencil">{copy.quiet}</span></li>
      </ul>
    </div>,
    <ul key="decide" className="grid grid-cols-2 gap-2">
      {review.keys.slice(0, 5).map(([key, does]) => (
        <li key={key} className="flex items-center gap-3 rounded-xl border border-ink/12 bg-sheet px-4 py-3 first:col-span-2"><kbd className="grid min-w-9 place-content-center rounded-md border border-ink/25 px-2 py-0.5 font-mono text-sm">{key}</kbd>{does}</li>
      ))}
    </ul>,
    <div key="note" className={box}>
      <p className="flex gap-2">{copy.formats.map((f) => <span key={f} className="rounded-md border border-ink/20 px-2.5 py-1 text-sm">{f}</span>)}</p>
      <p className="mt-4 line-clamp-4 font-serif text-lg leading-snug">{methodNote(pause.session)}</p>
    </div>,
  ];
  return (
    <section aria-label={copy.label} className="border-t border-ink/12">
      <div className="wide py-20 lg:py-32">
        <h2 className={`${H2} max-w-[18ch]`}>{copy.claim}</h2>
        <ol className="relative mt-12 lg:mt-16">
          <div aria-hidden className="absolute top-3 bottom-3 left-[7px] w-0.5 bg-ink/15"><div className="path h-full bg-correction" /></div>
          {copy.steps.map((s, i) => (
            <li key={s.name} className="relative grid items-center gap-x-16 gap-y-6 pb-14 pl-10 last:pb-0 sm:pl-14 lg:grid-cols-[5fr_7fr] lg:pb-20">
              <span aria-hidden className="absolute top-1.5 left-0 size-4 rounded-full border-2 border-correction bg-paper lg:top-1/2 lg:-mt-12" />
              <div>
                <h3 className="text-[1.6rem] leading-tight font-medium tracking-[-0.02em] sm:text-[1.9rem]">{s.name}</h3>
                <p className="mt-2.5 max-w-[44ch] text-lg text-pencil">{s.line}</p>
              </div>
              <div className="min-w-0">{pictures[i]}</div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Silence({ demo, sound }: { demo: Demo; sound: Sound }) {
  const { session } = demo, span = session.spans.find((s) => s.kind === "no_speech");
  if (!span) throw new Error("The pause demo has lost its invented sentence");
  const gap = { start: Math.max(...session.speech.filter((s) => s.end <= span.start + 0.3).map((s) => s.end)), end: Math.min(...session.speech.filter((s) => s.start >= span.end).map((s) => s.start)) };
  const byA = span.a.length > 0, copy = landing.silence, words = session.agreed;
  return (
    <section aria-label={copy.label} className="wide pb-20 lg:pb-32">
      <div className="mb-10 grid gap-x-16 gap-y-5 lg:mb-12 lg:grid-cols-[7fr_5fr] lg:items-end">
        <h2 className={`${H2} max-w-[17ch]`}>{copy.claim((gap.end - gap.start).toFixed(1))}</h2>
        <p className={`${LEAD} max-w-[44ch]`}>{copy.line}</p>
      </div>
      <Quiet from={sound.from} to={sound.to} gap={gap} phrase={textOf(byA ? span.a : span.b)} name={shortName(byA ? session.recognisers.a : session.recognisers.b)}
        before={textOf(words.filter((w) => w.end <= gap.start).slice(-4))} after={textOf(words.filter((w) => w.start >= gap.end - 0.3).slice(0, 4))} wave={{ many: strokes(sound, 230).quiet, few: strokes(sound, 72).quiet }} audioUrl="/demo/pause/audio.m4a" />
    </section>
  );
}

function Review({ recordings }: { recordings: Array<{ href: string; name: string; demo: Demo }> }) {
  const copy = landing.review;
  return (
    <section aria-label={copy.label} className="day">
      <div className="wide py-20 lg:py-32">
        <div className="grid gap-x-16 gap-y-5 lg:grid-cols-[7fr_5fr] lg:items-end">
          <h2 className={`${H2} max-w-[14ch]`}>{copy.claim}</h2>
          <p className={`${LEAD} max-w-[44ch]`}>{copy.line}</p>
        </div>
        <Link href="/s/demo-phone?at=205" className="mt-10 rise block overflow-hidden rounded-[1.25rem] border border-ink/15 shadow-[0_40px_80px_-40px_rgb(32_33_35/0.35)] lg:mt-14"><Image src={shot} alt={copy.alt} sizes="(min-width: 86rem) 80rem, 95vw" className="w-full" /></Link>
        <h3 className="mt-14 text-lg text-pencil">{copy.recordings}</h3>
        <ul className="mt-3 border-t border-ink/15">
          {recordings.map(({ href, name, demo: { session } }) => {
            const hear = coveredSeconds(session.spans, session.durationSeconds), share = (100 * hear) / session.durationSeconds;
            return (
              <li key={href} className="border-b border-ink/15">
                <Link href={href} className="group grid items-center gap-x-8 gap-y-3 py-5 sm:grid-cols-[1.3fr_1.6fr_auto]">
                  <span className="text-xl font-medium tracking-[-0.01em] group-hover:underline group-hover:underline-offset-4">{name}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-ink/12"><span className="grow block h-full rounded-full bg-correction" style={{ width: `${share}%` }} /></span>
                  <span className="text-pencil tabular-nums sm:min-w-56 sm:text-right">{partOf(hear, session.durationSeconds)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 max-w-[60ch] text-pencil">{copy.noisy}</p>
      </div>
    </section>
  );
}

function Measured({ evidence: { accented: e } }: { evidence: Evidence }) {
  const copy = landing.evidence, missed = e.errors - e.caught, per = (r: { errors: number; words: number }) => (100 * r.errors) / r.words;
  const bars = [
    { name: copy.errors, part: e.caught / e.errors, first: copy.caught(e.caught), second: copy.missed(missed), tone: "bg-editor", rest: "bg-correction" },
    { name: copy.audio, part: e.flaggedSeconds / e.seconds, first: copy.flagged(spoken(e.flaggedSeconds)), second: copy.rest(spoken(e.seconds - e.flaggedSeconds)), tone: "bg-correction", rest: "bg-ink/20" },
  ];
  const rows = [{ name: copy.rows.a, value: per(e.a) }, { name: copy.rows.b, value: per(e.b) }, { name: copy.rows.settled, value: per(e.settled) }];
  return (
    <section aria-label={copy.label} className="border-t border-ink/12">
      <div className="wide grid gap-x-20 gap-y-14 py-20 lg:grid-cols-[1fr_1fr] lg:py-32">
        <div>
          <h2 className={H2}>{copy.title(sum(e.caught, e.errors), sum(missed, e.errors))}</h2>
          <p className={`${LEAD} mt-5 max-w-[44ch]`}>{copy.line(e.clips, e.speakers)}</p>
          <Link href="/evidence" className={`${more} mt-4 text-lg`}>{copy.more}<ArrowRight /></Link>
        </div>
        <div className="space-y-12">
          {bars.map((b) => (
            <div key={b.name}>
              <p className="text-lg font-medium">{b.name}</p>
              <div className="grow mt-3 flex h-12 gap-1"><span className={`rounded-l-lg ${b.tone}`} style={{ width: `${100 * b.part}%` }} /><span className={`flex-1 rounded-r-lg ${b.rest}`} /></div>
              <p className="mt-2 flex justify-between text-pencil"><span>{b.first}</span><span>{b.second}</span></p>
            </div>
          ))}
          <div>
            <p className="text-lg font-medium">{copy.rate}</p>
            <dl className="mt-2">
              {rows.map((r) => (
                <div key={r.name} className="grid grid-cols-[1fr_auto] items-baseline gap-4 border-b border-ink/12 py-3"><dt className="text-pencil">{r.name}</dt><dd className="text-2xl font-medium tabular-nums">{r.value.toFixed(1)}</dd></div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-pencil">{copy.ideal}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Local() {
  const copy = landing.local;
  return (
    <section aria-label={copy.label} className="border-t border-ink/12">
      <div className="wide py-20 lg:py-32">
        <div className="grid gap-x-16 gap-y-5 lg:grid-cols-[7fr_5fr] lg:items-end">
          <h2 className={`${H2} max-w-[15ch]`}>{copy.claim}</h2>
          <p className={`${LEAD} max-w-[44ch]`}>{copy.line}</p>
        </div>
        <div className="mt-12 grid gap-4 lg:mt-14 lg:grid-cols-[4fr_4fr_6fr]">
          {[copy.cloud, copy.own].map((w) => (
            <div key={w.name} className="rounded-2xl border border-ink/12 p-6">
              <h3 className="text-xl font-medium">{w.name}</h3>
              <ol className="mt-4 space-y-3">
                {w.steps.map((s) => <li key={s} className="grid grid-cols-[1rem_1fr] gap-2.5 text-pencil"><span aria-hidden className={`mt-[0.6em] size-1.5 rounded-full ${w === copy.own ? "bg-editor" : "bg-correction"}`} />{s}</li>)}
              </ol>
            </div>
          ))}
          <pre className="overflow-x-auto rounded-2xl bg-sheet p-5 font-mono text-[0.72rem] leading-[1.75] text-ink/90 sm:p-6 sm:text-[0.78rem]">{readLocalRun()}</pre>
        </div>
        <p className="mt-6 flex flex-wrap gap-x-8"><Link href="/docs#local" className={more}>{copy.how}</Link><Link href="/privacy" className={more}>{copy.privacy}</Link></p>
      </div>
    </section>
  );
}

export default function Home() {
  const phone = readDemo("phone"), pause = readDemo("pause"), long = readDemo("long"), evidence = readEvidence(), sound = readSound();
  return (
    <div className="night">
      <Hero demo={phone} sound={sound.phone} />
      <Numbers evidence={evidence} />
      <Problem demo={phone} />
      <How demo={phone} pause={pause} />
      <Silence demo={pause} sound={sound.pause} />
      <Review recordings={[{ href: "/s/demo-pause", name: demos["demo-pause"].title, demo: pause }, { href: "/s/demo-phone", name: demos["demo-phone"].title, demo: phone }, { href: "/s/demo-long", name: demos["demo-long"].title, demo: long }]} />
      <Measured evidence={evidence} />
      <Local />
      <section className="border-t border-ink/12">
        <div className="wide flex flex-wrap items-end justify-between gap-x-12 gap-y-8 py-24 lg:py-36">
          <div>
            <h2 className="claim text-[clamp(2.6rem,6.1vw,5.5rem)]">{landing.end.claim}</h2>
            <p className={`${LEAD} mt-4`}>{landing.end.line}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/new" className={`${button} bg-ink text-paper hover:bg-ink/85`}>{landing.hero.useOwn}</Link>
            <Link href="/s/demo-phone?at=205" className={`${button} border border-ink/25 hover:border-ink/60`}>{landing.hero.openDemo}</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
