import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { cell, link, Page, Part, Table } from "@/components/docs/Prose";
import { privacy as copy } from "@/content/copy";

export const metadata: Metadata = { title: copy.title };

const d = copy.diagram;

function Stop({ name, line, strong = false }: { name: string; line: string; strong?: boolean }) {
  return (
    <div className={`flex flex-col justify-center border p-4 sm:p-5 ${strong ? "border-ink bg-ink text-paper" : "border-ink/40 bg-sheet"}`}>
      <p className="text-2xl leading-tight font-medium">{name}</p>
      <p className={`mt-1 leading-snug ${strong ? "text-paper/80" : "text-pencil"}`}>{line}</p>
    </div>
  );
}

/** Two arrows, there and back, with what travels on each. Upright on a phone, level on a laptop. */
function Way({ there, back, sound }: { there: ReactNode; back: ReactNode; sound: boolean }) {
  const arrow = "flex items-center gap-2 font-mono text-xs leading-tight";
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
    <Page title={copy.title} lead={copy.lead}>
      <figure aria-label={d.label} className="mb-16 lg:grid lg:grid-cols-[minmax(0,1fr)_9rem_minmax(0,1.25fr)_11rem_minmax(0,1.1fr)] lg:grid-rows-[minmax(8.5rem,1fr)_minmax(8.5rem,1fr)] lg:gap-y-6">
        <div className="grid lg:row-span-2"><Stop {...d.you} /></div>
        <div className="grid lg:row-span-2"><Way there={d.audio} back={d.review} sound /></div>
        <div className="grid lg:row-span-2"><Stop {...d.us} strong /></div>
        <Way there={d.audio} back={d.words} sound />
        <Stop {...d.deepgram} />
        <div className="max-lg:mt-6 lg:contents"><Way there={d.disputes} back={d.labels} sound={false} /><Stop {...d.groq} /></div>
      </figure>

      <Table head={[copy.head.thing, copy.head.where, copy.head.kept]} className="min-w-[44rem] text-lg leading-snug">
        {copy.rows.map((r) => (
          <tr key={r.thing}>
            <td className={`${cell} w-[30%] py-4 font-medium`}>{r.thing}</td>
            <td className={`${cell} w-[33%] py-4`}>{r.where}</td>
            <td className={`${cell} py-4 text-pencil`}>{r.kept}</td>
          </tr>
        ))}
      </Table>

      <div className="grid gap-8 py-14 text-2xl leading-snug sm:py-20 lg:grid-cols-3 lg:gap-12">
        <p>{copy.link}</p>
        <p>{copy.expiry}</p>
        <p>{copy.localMode} <Link className={link} href="/docs#local">{copy.localLink}</Link>.</p>
      </div>

      <Part title={copy.termsTitle}>
        <ul className="space-y-1 text-lg">{copy.terms.map((t) => <li key={t.href}><a className={link} href={t.href}>{t.name}</a></li>)}</ul>
        <p className="mt-6 max-w-[60ch] text-lg">{copy.demos}</p>
      </Part>
    </Page>
  );
}
