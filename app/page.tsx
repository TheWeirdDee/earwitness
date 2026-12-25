import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import type { Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Bars } from "@/components/landing/Bars";
import { Instrument, type Token } from "@/components/landing/Instrument";
import { Pairs, type Pair } from "@/components/landing/Pairs";
import { Quiet } from "@/components/landing/Quiet";
import { Steps } from "@/components/landing/Steps";
import { Listeners, Signature, Tally, TwoPages, Unplugged } from "@/components/art/Art";
import { Field } from "@/components/site/Field";
import { demos, exporting, landing, review } from "@/content/copy";
import { methodNote } from "@/lib/export/text";
import { clock, spoken } from "@/lib/format";
import { readDemo, readEvidence, readLocalRun, readSound, spanAt, strokes, wavePath, type Demo, type Sound } from "@/lib/landing";
import { shortName } from "@/lib/session/names";
import { coveredSeconds, textOf, timeline, type Item } from "@/lib/session/settle";
import type { Evidence } from "@/lib/evidence";
import shot from "@/public/shots/review.png";

export const viewport: Viewport = { themeColor: "#101116" };

const H2 = "claim text-[clamp(2.1rem,min(3.9vw,7svh),4.5rem)]";
const LEAD = "text-lg leading-relaxed text-pencil 2xl:text-xl";
const button = "inline-flex min-h-12 items-center gap-2 rounded-xl px-5 text-[1.05rem] font-medium";
/** One stop of the scroll. It fills the window on a laptop. */
const STOP = "stop border-t border-ink/12 py-14 lg:py-12";
const more = "inline-flex min-h-11 items-center gap-1.5 underline decoration-ink/40 underline-offset-[5px] hover:decoration-ink";

const namesOf = ({ session }: Demo) => ({ a: shortName(session.recognisers.a), b: shortName(session.recognisers.b) });
const percent = (n: number, of: number) => ((100 * n) / of).toFixed(0);

/** The hero plays one sentence of the phone interview, from its first word to its last. */
const SENTENCE = { from: 203.1, to: 206.97 };
/** Inside its flagged word. */
const DOUBT = 206.2;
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
  const { session } = demo, tokens = tape(timeline(session), sound), doubt = spanAt(session.spans, DOUBT);
  return (
    <section aria-label={landing.hero.label} data-hero className="rest relative overflow-hidden">
      <div aria-hidden className="absolute inset-x-0 top-0 h-[30rem] overflow-hidden lg:h-[24.5rem]">
        <div className="absolute inset-0 lg:left-[34%]">
          <Field first className="h-full w-full opacity-40 max-lg:object-cover" />
          <Field className="heard absolute inset-0 h-full w-full max-lg:object-cover" />
          <span className="playhead absolute inset-y-0 w-px bg-ink/70" />
        </div>
        <span className="absolute inset-0 bg-gradient-to-r from-paper from-[34%] via-paper/45 via-[52%] to-paper/0 to-[68%] max-lg:from-paper/75 max-lg:via-paper/70 max-lg:to-paper/60" />
        <span className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-paper to-paper/0 lg:h-10" />
      </div>
      <div className="wide relative pt-9 pb-12 lg:pt-10 lg:pb-14">
        <h1 className="claim text-[clamp(2.5rem,5.1vw,4.6rem)]">{landing.hero.claim.map((l) => <span key={l} className="lg:block">{l} </span>)}</h1>
        <p className="mt-3.5 max-w-[60ch] text-lg leading-relaxed text-ink/85">{landing.hero.line}</p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link href="/s/demo-phone?at=205" className={`${button} bg-correction text-paper hover:bg-correction/85`}>{landing.hero.openDemo}<ArrowRight aria-hidden /></Link>
          <Link href="/new" className={`${button} border border-ink/35 bg-paper/60 hover:border-ink/70`}>{landing.hero.useOwn}</Link>
        </div>
        <div className="mt-7">
          <Instrument tokens={tokens} from={sound.from} to={sound.to} begin={SENTENCE.from} rest={SENTENCE.to} wave={strokes(sound, 400, tokens.filter((t) => t.differs))}
            total={session.durationSeconds} flags={session.spans.length} flag={{ demo: "demo-phone", id: doubt.id, start: doubt.start, end: doubt.end, audioUrl: "/demo/phone/audio.m4a" }} names={namesOf(demo)} />
        </div>
      </div>
    </section>
  );
}

function Numbers({ evidence: { accented: e } }: { evidence: Evidence }) {
  const n = landing.numbers, cells = [n.caught(e.caught, e.errors, percent(e.caught, e.errors)), n.flagged(percent(e.flaggedSeconds, e.seconds)), n.missed(e.errors - e.caught), n.scope(e.clips, e.speakers)];
  return (
    <section aria-label={n.label} className="border-t border-ink/12">
      <dl className="wide grid grid-cols-2 lg:grid-cols-4">
        {cells.map((c, i) => (
          <div key={c.name} className={`flex flex-col-reverse justify-end py-5 pr-5 lg:py-6 lg:pl-7 lg:first:pl-0 ${i > 0 ? "lg:border-l lg:border-ink/12" : ""}`}>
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
    <section aria-label={landing.problem.label} className={STOP}>
      <div className="wide grid items-center gap-x-14 gap-y-10 lg:grid-cols-[5fr_7fr]">
        <div>
          <h2 className={H2}>{landing.problem.claim}</h2>
          <p className={`${LEAD} mt-4 max-w-[44ch]`}>{landing.problem.line}</p>
          <TwoPages className="mt-7 w-full max-w-xl" />
        </div>
        <Pairs pairs={pairs} audioUrl="/demo/phone/audio.m4a" names={namesOf(demo)} />
      </div>
    </section>
  );
}

const CAPS = [["1", "col-span-2"], ["2", "col-span-2"], ["E", "col-span-2"], ["X", "col-span-2"], ["Space", "col-span-8"]] as const;

function How({ demo, pause }: { demo: Demo; pause: Demo }) {
  const { session, peaks } = demo, names = namesOf(demo), copy = landing.how, span = spanAt(session.spans, 97);
  const items = timeline(session), here = items.findIndex((i) => i.type === "span" && i.span === span);
  const words = items.slice(here - 4, here + 3).flatMap((i) => (i.type === "word" ? [{ at: i.word.start, a: i.word.text, b: i.word.text, differs: false }] : [{ at: i.span.start, a: textOf(i.span.a), b: textOf(i.span.b), differs: true }]));
  const near = words.slice(1, -1), does = new Map<string, string>(review.keys.map(([key, act]) => [key, act]));
  const pictures: ReactNode[] = [
    <div key="record" className="flex h-full flex-col justify-between p-5 sm:p-8">
      <p className="flex justify-between text-pencil"><span>{landing.instrument.source}</span><span className="font-mono text-sm">{clock(Math.round(session.durationSeconds))}</span></p>
      <Bars many={wavePath(peaks, 120, 1000, 100)} few={wavePath(peaks, 54, 1000, 100)} className="h-[58%] w-full" />
      <p className="relative h-8 border-t border-ink/12 font-mono text-xs text-pencil">{[0, 1, 2, 3, 4].map((m) => <span key={m} className="absolute top-0 border-l border-ink/25 pt-2 pl-1.5" style={{ left: `${(6000 * m) / session.durationSeconds}%` }}>{m}:00</span>)}</p>
    </div>,
    <div key="listen" className="flex h-full flex-col justify-between gap-4 p-5 sm:p-8">
      <Listeners className="min-h-0 w-full flex-1" />
      <div className="grid grid-cols-2 gap-4 sm:gap-8">
        {(["a", "b"] as const).map((id) => (
          <div key={id}>
            <p className="text-sm text-pencil">{names[id]}</p>
            <p className="mt-1 font-serif text-lg leading-snug sm:text-[1.6rem]">{near.map((w) => <span key={w.at} className={w.differs ? "text-correction" : ""}>{w[id]} </span>)}</p>
          </div>
        ))}
      </div>
    </div>,
    <div key="compare" className="flex h-full flex-col p-5 sm:p-8">
      <div className="grid grid-cols-[3.5rem_1fr_1fr] gap-x-4 pb-2 text-sm text-pencil"><span /><span>{names.a}</span><span>{names.b}</span></div>
      <ul className="flex flex-1 flex-col">
        {words.map((w) => (
          <li key={w.at} className={`grid flex-1 grid-cols-[3.5rem_1fr_1fr] items-center gap-x-4 border-t border-ink/10 font-serif text-lg sm:text-[1.45rem] ${w.differs ? "-mx-3 rounded-xl border-transparent bg-correction/15 px-3 text-correction" : ""}`}>
            <span className="font-mono text-xs text-pencil">{clock(w.at)}{(w.at % 1).toFixed(1).slice(1)}</span><span>{w.a}</span><span>{w.b}</span>
          </li>
        ))}
      </ul>
    </div>,
    <div key="decide" className="flex h-full flex-col justify-between gap-5 p-5 sm:p-8">
      <p className="font-serif text-xl leading-snug sm:text-[2rem]">{near.slice(0, 3).map((w) => w.a).join(" ")} <span className="text-correction">{textOf(span.a)}</span> <span className="text-pencil">/</span> <span className="text-correction">{textOf(span.b)}</span></p>
      <ul className="grid flex-1 grid-cols-8 gap-2 sm:gap-3">
        {CAPS.map(([key, wide]) => (
          <li key={key} className={`${wide} flex flex-col justify-between rounded-xl border-2 border-b-[6px] border-ink/30 bg-paper p-2.5 sm:rounded-2xl sm:p-4`}>
            <span className={`text-xl leading-none font-medium sm:text-3xl ${key === "Space" ? "text-correction" : ""}`}>{key}</span><span className="text-xs leading-tight text-pencil sm:text-base">{does.get(key)}</span>
          </li>
        ))}
      </ul>
    </div>,
    <div key="note" className="relative h-full overflow-hidden px-5 pt-5 sm:px-10 sm:pt-9">
      <p className="flex gap-2">{copy.formats.map((f) => <span key={f} className="rounded-lg border border-ink/25 px-3 py-1.5 text-sm sm:text-base">{f}</span>)}</p>
      <div className="day mt-5 h-full rounded-t-2xl px-5 pt-5 sm:mt-7 sm:px-9 sm:pt-8 lg:mt-[clamp(1rem,3.5svh,1.75rem)] lg:pt-[clamp(1.1rem,4svh,2rem)]">
        <p className="font-serif text-xl sm:text-3xl lg:text-[clamp(1.35rem,4svh,1.875rem)]">{exporting.noteTitle}</p>
        <p className="mt-3 font-serif text-base leading-relaxed sm:text-[1.3rem] lg:text-[clamp(0.95rem,2.75svh,1.3rem)]">{methodNote(pause.session)}</p>
      </div>
    </div>,
  ];
  return (
    <section id="how" aria-label={copy.label} className="border-t border-ink/12">
      <Steps claim={<div><h2 className={H2}>{copy.claim}</h2><Link href="/docs" className={`${more} mt-2 text-pencil`}>{copy.docs}<ArrowRight /></Link></div>} steps={copy.steps} pictures={pictures} />
    </section>
  );
}

function Silence({ demo, sound }: { demo: Demo; sound: Sound }) {
  const { session } = demo, span = session.spans.find((s) => s.kind === "no_speech");
  if (!span) throw new Error("The pause demo has lost its invented sentence");
  const gap = { start: Math.max(...session.speech.filter((s) => s.end <= span.start + 0.3).map((s) => s.end)), end: Math.min(...session.speech.filter((s) => s.start >= span.end).map((s) => s.start)) };
  const byA = span.a.length > 0, copy = landing.silence, words = session.agreed;
  return (
    <section aria-label={copy.label} className={STOP}>
      <div className="wide">
      <div className="mb-7 grid gap-x-14 gap-y-4 lg:grid-cols-[7fr_5fr] lg:items-end">
        <h2 className={H2}>{copy.claim((gap.end - gap.start).toFixed(1))}</h2>
        <p className={`${LEAD} max-w-[44ch]`}>{copy.line}</p>
      </div>
      <Quiet from={sound.from} to={sound.to} gap={gap} phrase={textOf(byA ? span.a : span.b)} name={shortName(byA ? session.recognisers.a : session.recognisers.b)}
        before={textOf(words.filter((w) => w.end <= gap.start).slice(-4))} after={textOf(words.filter((w) => w.start >= gap.end - 0.3).slice(0, 4))} wave={{ many: strokes(sound, 230).quiet, few: strokes(sound, 72).quiet }} flag={{ demo: "demo-pause", id: span.id, start: span.start, end: span.end, audioUrl: "/demo/pause/audio.m4a" }} />
      </div>
    </section>
  );
}

function Review({ recordings }: { recordings: Array<{ href: string; name: string; demo: Demo }> }) {
  const copy = landing.review;
  return (
    <section aria-label={copy.label} className={`day ${STOP}`}>
      <div className="wide grid items-center gap-x-12 gap-y-9 lg:grid-cols-[4fr_8fr]">
        <div>
          <h2 className={H2}>{copy.claim}</h2>
          <p className={`${LEAD} mt-4`}>{copy.line}</p>
          <ul className="mt-6 border-t border-ink/15">
            {recordings.map(({ href, name, demo: { session } }) => {
              const hear = coveredSeconds(session.spans, session.durationSeconds), share = (100 * hear) / session.durationSeconds;
              return (
                <li key={href} className="border-b border-ink/15">
                  <Link href={href} className="group block py-3">
                    <span className="flex items-center justify-between gap-4 font-medium group-hover:underline group-hover:underline-offset-4">{name}<ArrowRight aria-hidden /></span>
                    <span className="mt-1.5 flex items-center gap-4 text-sm text-pencil tabular-nums"><span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-ink/12"><span className="block h-full rounded-full bg-correction" style={{ width: `${share}%` }} /></span>{copy.of(spoken(hear), spoken(session.durationSeconds))}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm text-pencil">{copy.noisy}</p>
        </div>
        <Link href="/s/demo-phone?at=205" className="block overflow-hidden rounded-[1.25rem] border border-ink/15 shadow-[0_40px_80px_-40px_rgb(32_33_35/0.45)]"><Image src={shot} alt={copy.alt} sizes="(min-width: 64rem) 64vw, 95vw" className="w-full" /></Link>
      </div>
    </section>
  );
}

function Measured({ evidence: { accented: e } }: { evidence: Evidence }) {
  const copy = landing.evidence, missed = e.errors - e.caught, per = (r: { errors: number; words: number }) => (100 * r.errors) / r.words;
  const rows = [{ name: copy.rows.a, value: per(e.a), best: false }, { name: copy.rows.b, value: per(e.b), best: false }, { name: copy.rows.settled, value: per(e.settled), best: true }], most = Math.max(...rows.map((r) => r.value));
  return (
    <section aria-label={copy.label} className={STOP}>
      <div className="wide grid items-center gap-x-16 gap-y-10 lg:grid-cols-2">
        <div>
          <h2 className={H2}>{copy.title(percent(e.caught, e.errors), percent(missed, e.errors))}</h2>
          <p className={`${LEAD} mt-4`}>{copy.line(e.clips, e.speakers)}</p>
          <div className="mt-8 border-t border-ink/12 pt-6">
            <p className="text-lg font-medium">{copy.audio}</p>
            <div aria-hidden className="mt-3 flex h-10 gap-1"><span className="rounded-l-lg bg-correction" style={{ width: `${(100 * e.flaggedSeconds) / e.seconds}%` }} /><span className="flex-1 rounded-r-lg bg-ink/20" /></div>
            <p className="mt-2 flex justify-between text-pencil"><span>{copy.flagged(spoken(e.flaggedSeconds))}</span><span>{copy.rest(spoken(e.seconds - e.flaggedSeconds))}</span></p>
          </div>
          <div className="mt-6 border-t border-ink/12 pt-6">
            <p className="text-lg font-medium">{copy.rate}</p>
            <dl className="mt-2 space-y-2.5">
              {rows.map((r) => (
                <div key={r.name} className="grid grid-cols-[1fr_auto] items-end gap-x-4">
                  <dt className="text-pencil">{r.name}</dt><dd className="font-medium tabular-nums">{r.value.toFixed(1)}</dd>
                  <span aria-hidden className="col-span-2 mt-1 h-2 rounded-full bg-ink/10"><span className={`block h-full rounded-full ${r.best ? "hatch border border-ink/50" : "bg-ink/55"}`} style={{ width: `${(100 * r.value) / most}%` }} /></span>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-pencil">{copy.ideal}</p>
          </div>
        </div>
        <figure>
          <Tally caught={e.caught} missed={missed} label={copy.tally(e.caught, missed)} className="max-h-[64svh] w-full" />
          <figcaption className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-ink/12 pt-4">
            <span className="flex gap-6"><span className="flex items-center gap-2"><span aria-hidden className="h-5 w-1.5 rounded-full bg-ink" />{copy.caught(e.caught)}</span><span className="flex items-center gap-2 text-correction"><span aria-hidden className="h-5 w-1.5 rounded-full bg-correction" />{copy.missed(missed)}</span></span>
            <Link href="/evidence" className={more}>{copy.more}<ArrowRight /></Link>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

function Local() {
  const copy = landing.local;
  return (
    <section aria-label={copy.label} className={STOP}>
      <div className="wide grid items-center gap-x-14 gap-y-10 lg:grid-cols-[5fr_7fr]">
        <div>
          <h2 className={H2}>{copy.claim}</h2>
          <p className={`${LEAD} mt-4 max-w-[44ch]`}>{copy.line}</p>
          <Unplugged className="mt-6 w-full max-w-lg" />
          <p className="mt-4 flex flex-wrap gap-x-8"><Link href="/local" className={more}>{copy.how}</Link><Link href="/privacy" className={more}>{copy.privacy}</Link></p>
        </div>
        <div className="grid min-w-0 gap-3.5 sm:grid-cols-2">
          {[copy.cloud, copy.own].map((w) => (
            <div key={w.name} className="rounded-[1.25rem] border border-ink/12 bg-sheet p-6">
              <h3 className="text-xl font-medium">{w.name}</h3>
              <ol className="mt-3 space-y-2.5">
                {w.steps.map((s) => <li key={s} className="grid grid-cols-[0.75rem_1fr] gap-2.5 leading-snug text-pencil"><span aria-hidden className={`mt-[0.45em] size-2 rounded-full ${w === copy.own ? "bg-editor" : "bg-correction"}`} />{s}</li>)}
              </ol>
            </div>
          ))}
          <figure className="min-w-0 rounded-[1.25rem] border border-ink/12 p-5 sm:col-span-2 sm:p-6">
            <figcaption className="text-sm text-pencil">{copy.run}</figcaption>
            <pre className="mt-3 font-mono text-[0.72rem] leading-[1.8] whitespace-pre-wrap text-ink/90 sm:text-[0.82rem]">{readLocalRun()}</pre>
          </figure>
        </div>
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
      <section className="rest border-t border-ink/12 py-12 lg:py-10">
        <div className="wide grid items-center gap-x-10 gap-y-8 lg:grid-cols-[6fr_6fr]">
          <div>
            <h2 className="claim text-[clamp(2.6rem,5.4vw,6.5rem)]">{landing.end.claim}</h2>
            <p className={`${LEAD} mt-4`}>{landing.end.line}</p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link href="/new" className={`${button} bg-ink text-paper hover:bg-ink/85`}>{landing.hero.useOwn}</Link>
              <Link href="/s/demo-phone?at=205" className={`${button} border border-ink/25 hover:border-ink/60`}>{landing.hero.openDemo}</Link>
            </div>
          </div>
          <Signature className="w-full overflow-visible" />
        </div>
      </section>
    </div>
  );
}
