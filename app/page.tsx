import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Cells } from "@/components/evidence/Cells";
import { Instrument, type Token } from "@/components/landing/Instrument";
import { Moments, type Moment } from "@/components/landing/Moments";
import { Path } from "@/components/landing/Path";
import { Quiet } from "@/components/landing/Quiet";
import { Glide } from "@/components/motion/Glide";
import { Field } from "@/components/site/Field";
import { demos, exporting, landing } from "@/content/copy";
import { methodNote } from "@/lib/export/text";
import { clock, spoken } from "@/lib/format";
import { readDemo, readEvidence, readLocalRun, readSound, spanAt, strokes, type Demo, type Sound } from "@/lib/landing";
import { shortName } from "@/lib/session/names";
import { coveredSeconds, textOf, timeline, type Item } from "@/lib/session/settle";
import type { Evidence } from "@/lib/evidence";
import shot from "@/public/shots/review.png";
import first from "@/public/sound/moment-1.webp";
import second from "@/public/sound/moment-2.webp";
import third from "@/public/sound/moment-3.webp";

const H2 = "claim text-[clamp(2rem,3.5vw,3.4rem)]";
const LEAD = "text-lg leading-relaxed text-pencil";
const button = "inline-flex min-h-12 items-center gap-2 rounded-xl px-5 text-[1.05rem] font-medium";
const SECTION = "border-t border-ink/12 py-12 lg:py-16";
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

/** A section's claim on the left and its explanation on the right, in one row. */
function Head({ claim, line, children }: { claim: string; line: string; children?: ReactNode }) {
  return (
    <div data-rise className="mb-8 grid gap-x-14 gap-y-4 lg:mb-10 lg:grid-cols-[7fr_5fr] lg:items-end">
      <h2 className={H2}>{claim}</h2>
      <div><p className={`${LEAD} max-w-[52ch]`}>{line}</p>{children}</div>
    </div>
  );
}

function Hero({ demo, sound }: { demo: Demo; sound: Sound }) {
  const { session } = demo, tokens = tape(timeline(session), sound), doubt = spanAt(session.spans, DOUBT);
  return (
    <section aria-label={landing.hero.label} data-hero className="relative overflow-hidden">
      <div aria-hidden className="absolute inset-x-0 top-0 h-[30rem] overflow-hidden lg:h-[24.5rem]">
        <div data-drift className="absolute inset-0 lg:left-[34%]">
          <Field of="sentence" first className="h-full w-full opacity-40 max-lg:object-cover" />
          <Field of="sentence" className="heard absolute inset-0 h-full w-full max-lg:object-cover" />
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
    <section aria-label={n.label} className="border-t border-ink/12 bg-sheet">
      <dl className="wide grid grid-cols-2 lg:grid-cols-4">
        {cells.map((c, i) => (
          <div key={c.name} className={`flex flex-col-reverse justify-end py-5 pr-4 lg:py-6 lg:pl-7 lg:first:pl-0 ${i > 0 ? "lg:border-l lg:border-ink/12" : ""}`}>
            <dt className="mt-1 max-w-[26ch] text-[0.95rem] leading-snug text-pencil">{c.name}</dt>
            <dd className={`text-[1.9rem] leading-tight font-medium tracking-[-0.03em] sm:text-[2.4rem] ${i === 2 ? "text-correction" : ""}`}>{c.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Flagged words in the phone interview that both read as if they belonged. `pnpm pictures` draws these same stretches. */
const MOMENTS = [{ at: 69, from: 67.4, to: 71.6, picture: first }, { at: 97, from: 95.4, to: 99.2, picture: second }, { at: 132.5, from: 131, to: 135, picture: third }];

function Problem({ demo }: { demo: Demo }) {
  const { session } = demo, items = timeline(session);
  const moments = MOMENTS.map(({ at, from, to, picture }): Moment => {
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
    return { picture, from, to, start: span.start, end: span.end, before: run(-1, 4), a: textOf(span.a), b: textOf(span.b), after: run(1, 2) };
  });
  return (
    <section aria-label={landing.problem.label} className={SECTION}>
      <div className="wide">
        <Head claim={landing.problem.claim} line={landing.problem.line} />
        <Moments moments={moments} audioUrl="/demo/phone/audio.m4a" names={namesOf(demo)} />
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
    <section aria-label={copy.label} className={SECTION}>
      <div className="wide">
        <Head claim={copy.claim((gap.end - gap.start).toFixed(1))} line={copy.line} />
        <div data-rise>
          <Quiet from={sound.from} to={sound.to} gap={gap} phrase={textOf(byA ? span.a : span.b)} name={shortName(byA ? session.recognisers.a : session.recognisers.b)}
            before={textOf(words.filter((w) => w.end <= gap.start).slice(-4))} after={textOf(words.filter((w) => w.start >= gap.end - 0.3).slice(0, 4))} flag={{ demo: "demo-pause", id: span.id, start: span.start, end: span.end, audioUrl: "/demo/pause/audio.m4a" }} />
        </div>
      </div>
    </section>
  );
}

const CAPS = ["Space", "1", "2", "E", "X"] as const;

function How({ demo, pause }: { demo: Demo; pause: Demo }) {
  const { session } = demo, names = namesOf(demo), copy = landing.how, span = spanAt(session.spans, 97), items = timeline(session), here = items.findIndex((i) => i.type === "span" && i.span === span);
  const row = items.slice(here - 4, here + 5).map((i) => (i.type === "word" ? { at: i.word.start, a: i.word.text, b: i.word.text, differs: false } : { at: i.span.start, a: textOf(i.span.a), b: textOf(i.span.b), differs: true })), words = row.slice(1, -2);
  const chosen = spanAt(session.spans, DOUBT), spot = items.findIndex((i) => i.type === "span" && i.span === chosen), side = (from: number, to: number) => items.slice(from, to).flatMap((i) => (i.type === "word" ? [i.word.text] : [])).join(" ");
  const minutes = Array.from({ length: Math.floor(session.durationSeconds / 60) + 1 }, (_, m) => m);
  const pictures: ReactNode[] = [
    <div key="record" className="p-4 sm:p-5">
      <p className="flex justify-between gap-4 text-sm text-pencil"><span className="truncate">{landing.instrument.source}</span><span className="font-mono">{clock(Math.round(session.durationSeconds))}</span></p>
      <div data-reveal className="mt-3 h-28 overflow-hidden rounded-lg bg-paper sm:h-32"><Field of="phone" sizes="(min-width: 64rem) 46rem, 95vw" className="h-full w-full" /></div>
      <p className="relative mt-2 h-4 font-mono text-xs text-pencil">{minutes.map((m) => <span key={m} className="absolute top-0" style={{ left: `${(6000 * m) / session.durationSeconds}%` }}>{m}:00</span>)}</p>
    </div>,
    <div key="listen" className="grid sm:grid-cols-2">
      {(["a", "b"] as const).map((id) => (
        <div key={id} className={`p-4 sm:p-6 ${id === "b" ? "border-t border-ink/12 sm:border-t-0 sm:border-l" : ""}`}>
          <p className="text-sm text-pencil">{names[id]}</p>
          <p className="mt-2 font-serif text-[1.35rem] leading-snug sm:text-[1.6rem]">{words.map((w) => <span key={w.at} data-word className="inline-block">{w[id]}&nbsp;</span>)}</p>
        </div>
      ))}
    </div>,
    <div key="compare" className="overflow-hidden p-4 sm:p-6">
      <div className="flex gap-1.5 font-serif text-[1.05rem] sm:gap-2 sm:text-[1.35rem]">
        {row.map((w, i) => (
          <div key={w.at} className={`relative flex-auto ${i < 2 || i > 5 ? "max-sm:hidden" : ""}`}>
            {w.differs && <span data-mark className="absolute -inset-x-1 -inset-y-1.5 rounded-xl border border-correction/60 bg-correction/14" />}
            <p className="relative px-1 font-mono text-[0.7rem] text-pencil">{w.at.toFixed(1)}</p>
            <p data-upper className={`relative mt-1.5 rounded-lg px-1.5 py-1 whitespace-nowrap sm:px-2.5 ${w.differs ? "text-correction" : "bg-ink/8"}`}>{w.a}</p>
            <p data-lower className={`relative mt-1.5 rounded-lg px-1.5 py-1 whitespace-nowrap sm:px-2.5 ${w.differs ? "text-correction" : "bg-ink/8"}`}>{w.b}</p>
          </div>
        ))}
      </div>
    </div>,
    <div key="decide" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 p-4 sm:p-6">
      <p className="font-serif text-[1.35rem] leading-snug sm:text-[1.7rem]">{side(spot - 3, spot)} <s className="text-pencil decoration-[1.5px]">{textOf(chosen.a)}</s> <span data-chosen className="text-editor underline decoration-[1.5px] underline-offset-[0.22em]">{textOf(chosen.b)}</span> {side(spot + 1, spot + 2)}</p>
      <div>
        <p className="flex gap-1.5">{CAPS.map((k) => <span key={k} {...(k === "2" ? { "data-press": "" } : {})} className={`grid h-11 min-w-11 place-content-center rounded-lg border-2 px-3 font-medium ${k === "2" ? "translate-y-0.5 border-editor bg-editor/15 text-editor" : "border-b-4 border-ink/25"}`}>{k}</span>)}</p>
        <p data-chosen className="mt-2 text-sm text-editor">{copy.chosen}</p>
      </div>
    </div>,
    <div key="note" className="relative h-60 overflow-hidden px-4 pt-4 sm:h-52 sm:px-6 sm:pt-5">
      <p className="flex gap-2">{copy.formats.map((f) => <span key={f} className="rounded-lg border border-ink/25 px-2.5 py-1 text-sm">{f}</span>)}</p>
      <div data-page className="day mt-4 h-full rounded-t-xl px-5 pt-4 sm:px-7">
        <p className="font-serif text-xl">{exporting.noteTitle}</p>
        <p className="mt-1.5 font-serif leading-relaxed">{methodNote(pause.session)}</p>
      </div>
    </div>,
  ];
  return (
    <section id="how" aria-label={copy.label} className={SECTION}>
      <div className="wide">
        <Head claim={copy.claim} line={copy.line}><Link href="/docs" className={`${more} mt-1`}>{copy.docs}<ArrowRight aria-hidden /></Link></Head>
        <Path steps={copy.steps} pictures={pictures} />
      </div>
    </section>
  );
}

function Review({ recordings }: { recordings: Array<{ href: string; name: string; demo: Demo }> }) {
  const copy = landing.review;
  return (
    <section aria-label={copy.label} className="day py-12 lg:py-16">
      <div className="wide grid items-center gap-x-12 gap-y-9 lg:grid-cols-[4fr_7fr]">
        <div data-rise>
          <h2 className={H2}>{copy.claim}</h2>
          <p className={`${LEAD} mt-4`}>{copy.line}</p>
          <ul className="mt-6 border-t border-ink/15">
            {recordings.map(({ href, name, demo: { session } }) => {
              const hear = coveredSeconds(session.spans, session.durationSeconds), share = (100 * hear) / session.durationSeconds;
              return (
                <li key={href} className="border-b border-ink/15">
                  <Link href={href} className="group block py-3.5">
                    <span className="flex items-center justify-between gap-4 text-lg font-medium group-hover:underline group-hover:underline-offset-4">{name}<ArrowRight aria-hidden /></span>
                    <span className="mt-2 flex items-center gap-4 text-sm text-pencil tabular-nums"><span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-ink/12"><span className="block h-full rounded-full bg-correction" style={{ width: `${share}%` }} /></span>{copy.of(spoken(hear), spoken(session.durationSeconds))}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm text-pencil">{copy.noisy}</p>
        </div>
        <Link data-rise href="/s/demo-phone?at=205" className="group block min-w-0">
          <span className="block overflow-hidden rounded-[1.25rem] border border-ink/15 shadow-[0_30px_60px_-36px_rgb(32_33_35/0.45)]"><Image src={shot} alt={copy.alt} sizes="(min-width: 64rem) 60vw, 160vw" className="w-[165%] max-w-none object-cover object-left-top sm:w-full" /></span>
          <span className="mt-3 inline-flex min-h-11 items-center gap-1.5 underline decoration-ink/40 underline-offset-[5px] group-hover:decoration-ink">{copy.caption}<ArrowRight aria-hidden /></span>
        </Link>
      </div>
    </section>
  );
}

function Measured({ evidence: { accented: e } }: { evidence: Evidence }) {
  const copy = landing.evidence, missed = e.errors - e.caught, per = (r: { errors: number; words: number }) => (100 * r.errors) / r.words;
  const rows = [{ name: copy.rows.a, value: per(e.a), best: false }, { name: copy.rows.b, value: per(e.b), best: false }, { name: copy.rows.settled, value: per(e.settled), best: true }], most = Math.max(...rows.map((r) => r.value));
  return (
    <section aria-label={copy.label} className={SECTION}>
      <div className="wide">
        <Head claim={copy.title(percent(e.caught, e.errors), percent(missed, e.errors))} line={copy.line(e.clips, e.speakers)} />
        <div data-rise className="grid items-start gap-x-16 gap-y-10 lg:grid-cols-2">
          <Cells caught={e.caught} missed={missed} more />
          <div>
            <p className="text-lg font-medium">{copy.audio}</p>
            <div aria-hidden className="mt-3 flex h-12 gap-1"><span className="rounded-l-lg bg-correction" style={{ width: `${(100 * e.flaggedSeconds) / e.seconds}%` }} /><span className="flex-1 rounded-r-lg bg-ink/20" /></div>
            <p className="mt-2 flex justify-between text-pencil"><span>{copy.flagged(spoken(e.flaggedSeconds))}</span><span>{copy.rest(spoken(e.seconds - e.flaggedSeconds))}</span></p>
            <p className="mt-7 border-t border-ink/12 pt-6 text-lg font-medium">{copy.rate}</p>
            <dl className="mt-3 space-y-3.5">
              {rows.map((r) => (
                <div key={r.name} className="grid grid-cols-[1fr_auto] items-end gap-x-4">
                  <dt className="text-pencil">{r.name}</dt><dd className="text-lg font-medium tabular-nums">{r.value.toFixed(1)}</dd>
                  <span aria-hidden className="col-span-2 mt-1.5 h-3 rounded-full bg-ink/10"><span className={`block h-full rounded-full ${r.best ? "hatch border border-ink/50" : "bg-ink/70"}`} style={{ width: `${(100 * r.value) / most}%` }} /></span>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-pencil">{copy.ideal}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Local() {
  const copy = landing.local;
  return (
    <section aria-label={copy.label} className={SECTION}>
      <div className="wide">
        <Head claim={copy.claim} line={copy.line}><p className="mt-1 flex flex-wrap gap-x-7"><Link href="/local" className={more}>{copy.how}<ArrowRight aria-hidden /></Link><Link href="/privacy" className={more}>{copy.privacy}<ArrowRight aria-hidden /></Link></p></Head>
        <div data-rise className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_auto]">
          {[copy.cloud, copy.own].map((w) => (
            <div key={w.name} className="rounded-[1.25rem] border border-ink/12 bg-sheet p-6">
              <h3 className="text-xl font-medium">{w.name}</h3>
              <ol className="relative mt-4 space-y-3.5">
                <span aria-hidden className={`absolute top-2 bottom-3 left-[0.3125rem] w-0.5 ${w === copy.own ? "bg-editor/50" : "bg-correction/50"}`} />
                {w.steps.map((s) => <li key={s} className="relative grid grid-cols-[0.75rem_1fr] gap-3.5 leading-snug"><span aria-hidden className={`mt-[0.35em] size-3 rounded-full ${w === copy.own ? "bg-editor" : "bg-correction"}`} />{s}</li>)}
              </ol>
            </div>
          ))}
          <figure className="min-w-0 rounded-[1.25rem] border border-ink/12 bg-black/35 p-5 md:col-span-2 xl:col-span-1 sm:p-6">
            <figcaption className="text-sm text-pencil">{copy.run}</figcaption>
            <pre tabIndex={0} className="mt-3 overflow-x-auto font-mono text-[0.72rem] leading-[1.75] text-ink/90 sm:text-[0.8rem]">{readLocalRun()}</pre>
          </figure>
        </div>
      </div>
    </section>
  );
}

function End() {
  return (
    <section aria-label={landing.end.claim} className="relative overflow-hidden border-t border-ink/12">
      <Field of="long" className="absolute inset-0 h-full w-full object-cover" />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-paper from-30% via-paper/60 via-60% to-paper/0" />
      <div data-rise className="wide relative py-14 lg:py-20">
        <h2 className="claim text-[clamp(2.4rem,4.6vw,4.4rem)]">{landing.end.claim}</h2>
        <p className={`${LEAD} mt-3 !text-ink/85`}>{landing.end.line}</p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <Link href="/new" className={`${button} bg-correction text-paper hover:bg-correction/85`}>{landing.hero.useOwn}<ArrowRight aria-hidden /></Link>
          <Link href="/s/demo-phone?at=205" className={`${button} border border-ink/35 bg-paper/60 hover:border-ink/70`}>{landing.hero.openDemo}</Link>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const phone = readDemo("phone"), pause = readDemo("pause"), long = readDemo("long"), evidence = readEvidence(), sound = readSound();
  return (
    <div className="night">
      <Glide />
      <Hero demo={phone} sound={sound.phone} />
      <Numbers evidence={evidence} />
      <Problem demo={phone} />
      <Silence demo={pause} sound={sound.pause} />
      <How demo={phone} pause={pause} />
      <Review recordings={[{ href: "/s/demo-phone", name: demos["demo-phone"].title, demo: phone }, { href: "/s/demo-pause", name: demos["demo-pause"].title, demo: pause }, { href: "/s/demo-long", name: demos["demo-long"].title, demo: long }]} />
      <Measured evidence={evidence} />
      <Local />
      <End />
    </div>
  );
}
