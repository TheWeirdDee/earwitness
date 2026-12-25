import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Across, link, Page, Part, terminal } from "@/components/docs/Prose";
import { Caret, DeleteLoop } from "@/components/review/marks";
import { Field } from "@/components/site/Field";
import { outline } from "@/components/site/styles";
import { docs as copy, footer, review } from "@/content/copy";
import { readDemo, readEvidence, readSound, spanAt, strokes } from "@/lib/landing";
import { shortName } from "@/lib/session/names";
import { textOf } from "@/lib/session/settle";

export const metadata: Metadata = { title: copy.title };

const m = copy.marks;
const samples: Array<{ mark: ReactNode; text: string }> = [
  { mark: <span className="text-correction underline decoration-2 underline-offset-[5px]">{m.disputed.sample}</span>, text: m.disputed.text },
  { mark: <span className="text-correction"><Caret /><span className="italic">{m.inserted.sample}</span></span>, text: m.inserted.text },
  { mark: <span className="text-correction"><s className="decoration-[1.5px]">{m.struck.sample}</s><DeleteLoop /></span>, text: m.struck.text },
  { mark: <span className="text-correction"><Caret /> <span className="font-sans text-[0.72em]">{m.unheard.sample}</span></span>, text: m.unheard.text },
  { mark: <span className="text-editor">{m.settled.sample}</span>, text: m.settled.text },
];

/** A small picture for each step, drawn from the example interviews. */
function pictures(): ReactNode[] {
  const { session } = readDemo("phone"), strike = spanAt(session.spans, 97), { phone } = readSound(), wave = (d: string) => <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden className="h-full w-full" fill="none" strokeWidth={2.5} strokeLinecap="round"><path d={d} vectorEffect="non-scaling-stroke" className="stroke-ink/75" /></svg>;
  const chip = "rounded-lg px-2.5 py-1 font-serif text-lg";
  return [
    <ul key="1" className="grid h-full content-center gap-2">
      {(["a", "b"] as const).map((id) => <li key={id} className="flex items-baseline justify-between gap-4 rounded-lg bg-ink/7 px-3 py-2"><span className="truncate font-serif text-lg">the strike has been <span className="text-correction">{textOf(strike[id])}</span></span><span className="shrink-0 text-sm text-pencil">{shortName(session.recognisers[id])}</span></li>)}
    </ul>,
    <div key="2" className="h-full overflow-hidden rounded-xl"><Field of="pause" sizes="(min-width: 64rem) 32vw, 95vw" className="h-full w-full" /></div>,
    <div key="3" className="grid h-full content-center gap-1.5">
      {(["bowled", "bullied"] as const).map((w) => <p key={w} className="flex justify-center gap-1.5">{["has", "been"].map((x) => <span key={x} className={`${chip} bg-ink/7`}>{x}</span>)}<span className={`${chip} w-24 bg-correction/14 text-center text-correction`}>{w}</span><span className={`${chip} bg-ink/7`}>by</span></p>)}
    </div>,
    <p key="4" className="hatch grid h-full place-content-center rounded-xl"><span className="bg-sheet px-3 py-1 font-serif text-xl text-correction"><s>{m.struck.sample}</s><DeleteLoop /></span></p>,
    <ul key="5" className="grid h-full content-center gap-1.5 text-[0.95rem]">
      {[["65 / fifty five", false], ["bowled / bullied", false], ["yeah / yes", true]].map(([text, minor]) => <li key={String(text)} className={`flex justify-between rounded-lg px-3 py-1.5 ${minor ? "text-pencil outline-1 outline-ink/15 outline-dashed" : "bg-ink/7"}`}><span className="font-serif text-lg leading-tight">{text}</span>{minor && <span>{review.filters.minor}</span>}</li>)}
    </ul>,
    <div key="6" className="grid h-full content-center gap-3"><div className="h-12">{wave(strokes(phone, 90).quiet)}</div><p className="flex justify-center gap-2">{["Space", "1", "2", "E", "X"].map((k) => <kbd key={k} className="grid h-10 min-w-10 place-content-center rounded-lg border-2 border-b-4 border-ink/25 bg-paper px-2.5 font-sans font-medium">{k}</kbd>)}</p></div>,
  ];
}

export default function DocsPage() {
  const art = pictures(), { accented } = readEvidence();
  return (
    <Page title={copy.title} lead={copy.lead} sound="phone">
      <section aria-label={copy.title} className="border-b border-ink/12 bg-sheet">
        <ol className="wide grid sm:grid-cols-2 lg:grid-cols-3">
          {copy.steps.map((s, i) => (
            <li key={s.name} className={`flex flex-col border-ink/12 py-7 sm:px-7 ${i > 0 ? "max-sm:border-t" : ""} ${i % 2 === 1 ? "sm:max-lg:border-l" : "sm:max-lg:pl-0"} ${i > 1 ? "sm:max-lg:border-t" : ""} ${i % 3 > 0 ? "lg:border-l" : "lg:pl-0"} ${i > 2 ? "lg:border-t" : ""} ${i % 3 === 2 ? "lg:pr-0" : ""}`}>
              <div aria-hidden className="h-36">{art[i]}</div>
              <h2 className="mt-5 text-[1.45rem] leading-tight font-medium tracking-[-0.02em]"><span className="mr-2 text-correction">{i + 1}</span>{s.name}</h2>
              <p className="mt-2 leading-relaxed text-pencil">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <Part title={copy.marksTitle}>
        <dl className="border-t border-ink/12">
          {samples.map((s) => (
            <div key={s.text} className="grid gap-x-8 gap-y-1 border-b border-ink/12 py-4 sm:grid-cols-[19rem_1fr] sm:items-baseline"><dt className="font-serif text-[1.65rem] leading-snug">{s.mark}</dt><dd className="text-lg">{s.text}</dd></div>
          ))}
        </dl>
      </Part>

      <Across title={copy.limitsTitle} tone="sheet">
        <ol className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-x-7">
          {copy.limits(accented.errors - accented.caught, accented.errors).map((l, i) => <li key={l} className="grid grid-cols-[2rem_1fr] border-t border-ink/12 py-4 text-lg leading-relaxed lg:block"><span className="font-mono text-sm leading-[2.1] text-correction lg:mb-1 lg:block">{i + 1}</span>{l}</li>)}
        </ol>
      </Across>

      <Part title={copy.localTitle} id="local" line={copy.localLead}>
        <pre tabIndex={0} className={terminal}>{copy.localCommands}</pre>
        <div className="mt-6 grid gap-x-12 gap-y-4 text-lg leading-relaxed sm:grid-cols-2">{copy.localText.map((t) => <p key={t}>{t}</p>)}</div>
        <Link className={`${outline} mt-6`} href="/local">{copy.localLink}</Link>
      </Part>

      <Part title={copy.ideaTitle} tone="sheet">
        <p className="font-serif text-[clamp(1.5rem,2.3vw,2.25rem)] leading-snug">{copy.idea.before}<a className={link} href={copy.idea.href}>{copy.idea.paper}</a>.</p>
      </Part>

      <Across title={copy.creditsTitle} line={<>{copy.creditsRest} <a className={link} href={footer.repo.href}>{footer.repo.name}</a>. {copy.built}</>}>
        <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {copy.credits.map((c) => (
            <li key={c.name} className="border-t border-ink/12 py-3">
              <p className="flex items-baseline justify-between gap-4"><a className={`${link} font-medium`} href={c.href}>{c.name}</a><span className="shrink-0 text-sm text-pencil">{c.licence}</span></p>
              <p className="text-[0.95rem] text-pencil">{c.use}</p>
            </li>
          ))}
        </ul>
      </Across>
    </Page>
  );
}
