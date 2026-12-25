import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { KeyOfSound, Unplugged } from "@/components/art/Art";
import { Across, link, Page } from "@/components/docs/Prose";
import { outline } from "@/components/site/styles";
import { privacy as copy } from "@/content/copy";

export const metadata: Metadata = { title: copy.title };

const d = copy.diagram;

function Stop({ name, line, strong = false }: { name: string; line: string; strong?: boolean }) {
  return (
    <div className={`flex flex-col justify-center rounded-[1.25rem] border p-5 sm:p-6 ${strong ? "border-ink bg-ink text-paper" : "border-ink/20 bg-paper"}`}>
      <p className="text-2xl leading-tight font-medium">{name}</p>
      <p className={`mt-1 leading-snug ${strong ? "text-paper/80" : "text-pencil"}`}>{line}</p>
    </div>
  );
}

/** Two arrows, there and back, with what travels on each. Upright on a phone, level on a laptop. */
function Way({ there, back, sound }: { there: ReactNode; back: ReactNode; sound: boolean }) {
  const arrow = "flex items-center gap-2 text-sm leading-tight";
  return (
    <div className="flex justify-around gap-4 py-3 lg:flex-col lg:justify-center lg:gap-5 lg:px-3 lg:py-0">
      <div className={`${arrow} lg:flex-col lg:items-stretch lg:gap-1.5 ${sound ? "text-correction" : ""}`}>
        <span>{there}</span>
        <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden className="hidden h-2.5 w-full lg:block"><path d="M0 5H98M93 1L98.5 5L93 9" fill="none" stroke="currentColor" strokeWidth={sound ? 2.5 : 1.3} vectorEffect="non-scaling-stroke" /></svg>
        <svg viewBox="0 0 10 40" aria-hidden className="h-10 w-2.5 lg:hidden"><path d="M5 0V38M1 33L5 38.5L9 33" fill="none" stroke="currentColor" strokeWidth={sound ? 2.5 : 1.3} /></svg>
      </div>
      <div className={`${arrow} lg:flex-col-reverse lg:items-stretch lg:gap-1.5`}>
        <span className="lg:text-right">{back}</span>
        <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden className="hidden h-2.5 w-full lg:block"><path d="M100 5H2M7 1L1.5 5L7 9" fill="none" stroke="currentColor" strokeWidth={1.3} vectorEffect="non-scaling-stroke" /></svg>
        <svg viewBox="0 0 10 40" aria-hidden className="h-10 w-2.5 lg:hidden"><path d="M5 40V2M1 7L5 1.5L9 7" fill="none" stroke="currentColor" strokeWidth={1.3} /></svg>
      </div>
    </div>
  );
}

export default function PrivacyPage() {
  return (
    <Page title={copy.title} lead={copy.lead} art={<KeyOfSound className="mx-auto w-full max-w-2xl" />}>
      <section aria-label={d.label} className="border-b border-ink/12 bg-sheet">
        <figure className="wide py-10 lg:grid lg:grid-cols-[minmax(0,1fr)_10rem_minmax(0,1.25fr)_12rem_minmax(0,1.1fr)] lg:grid-rows-[minmax(8.5rem,1fr)_minmax(8.5rem,1fr)] lg:gap-y-5 lg:py-12">
          <div className="grid lg:row-span-2"><Stop {...d.you} /></div>
          <div className="grid lg:row-span-2"><Way there={d.audio} back={d.review} sound /></div>
          <div className="grid lg:row-span-2"><Stop {...d.us} strong /></div>
          <Way there={d.audio} back={d.words} sound />
          <Stop {...d.deepgram} />
          <div className="max-lg:mt-6 lg:contents"><Way there={d.disputes} back={d.labels} sound={false} /><Stop {...d.groq} /></div>
        </figure>
      </section>

      <Across title={copy.rowsTitle}>
        <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          {copy.rows.map((r) => (
            <li key={r.thing} className="border-t border-ink/12 py-5">
              <h3 className="text-xl leading-snug font-medium tracking-[-0.01em]">{r.thing}</h3>
              <dl className="mt-2 space-y-1 leading-relaxed text-pencil">
                <div className="grid grid-cols-[5.5rem_1fr] gap-x-3"><dt>{copy.whereLabel}</dt><dd className={r.kept ? "text-ink" : "font-medium text-editor"}>{r.where}</dd></div>
                {r.kept && <div className="grid grid-cols-[5.5rem_1fr] gap-x-3"><dt>{copy.keptLabel}</dt><dd className="text-ink">{r.kept}</dd></div>}
              </dl>
            </li>
          ))}
          <li className="border-t border-ink/12 py-5">
            <h3 className="text-xl leading-snug font-medium tracking-[-0.01em]">{copy.termsTitle}</h3>
            <ul className="mt-1">{copy.terms.map((t) => <li key={t.href}><a className={`${link} inline-flex min-h-9 items-center text-pencil`} href={t.href}>{t.name}</a></li>)}</ul>
          </li>
        </ul>
      </Across>

      <section className="bg-sheet">
        <div className="wide grid items-center gap-x-14 gap-y-10 py-11 lg:grid-cols-[4fr_9fr] lg:py-14">
          <div className="max-lg:order-last"><Unplugged className="w-full max-w-md" /><Link href="/local" className={`${outline} mt-5`}>{copy.localLink}</Link></div>
          <div>
            <ul className="grid gap-x-10 gap-y-7 md:grid-cols-3">{copy.notes.map((n) => <li key={n.name}><h2 className="text-[1.45rem] leading-tight font-medium tracking-[-0.02em]">{n.name}</h2><p className="mt-2.5 leading-relaxed text-pencil">{n.text}</p></li>)}</ul>
            <p className="mt-8 border-t border-ink/12 pt-4 text-[0.95rem] text-pencil">{copy.demos}</p>
          </div>
        </div>
      </section>
    </Page>
  );
}
