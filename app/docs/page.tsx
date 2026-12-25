import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { cell, link, Page, Part, Table } from "@/components/docs/Prose";
import { Caret, DeleteLoop } from "@/components/review/marks";
import { docs as copy, landing } from "@/content/copy";

export const metadata: Metadata = { title: copy.title };

const m = copy.marks;
const samples: Array<{ mark: ReactNode; text: string }> = [
  { mark: <span className="text-correction underline decoration-2 underline-offset-4">{m.disputed.sample}</span>, text: m.disputed.text },
  { mark: <span className="text-correction"><Caret /><span className="text-[0.88em] italic">{m.inserted.sample}</span></span>, text: m.inserted.text },
  { mark: <span className="text-correction"><s className="decoration-[1.5px]">{m.struck.sample}</s><DeleteLoop /></span>, text: m.struck.text },
  { mark: <span className="text-correction"><Caret /> <span className="font-mono text-[0.68em]">{m.unheard.sample}</span></span>, text: m.unheard.text },
  { mark: <span className="text-editor underline decoration-1 underline-offset-4">{m.settled.sample}</span>, text: m.settled.text },
];

export default function DocsPage() {
  return (
    <Page title={copy.title} lead={copy.lead}>
      <ol className="mb-14 grid gap-x-12 sm:mb-20 lg:grid-cols-2">
        {copy.steps.map((s, i) => (
          <li key={s.name} className="grid grid-cols-[2.5rem_1fr] border-t border-ink/25 py-6 sm:py-8">
            <span className="pt-1.5 font-mono text-sm text-pencil">{i + 1}</span>
            <div><h2 className="text-2xl leading-tight font-medium tracking-tight">{s.name}</h2><p className="mt-2 max-w-[52ch] text-lg leading-snug">{s.text}</p></div>
          </li>
        ))}
      </ol>

      <Part title={copy.marksTitle}>
        <dl className="border-t border-ink/20">
          {samples.map((s) => (
            <div key={s.text} className="grid gap-x-8 gap-y-1 border-b border-ink/15 py-3 sm:grid-cols-[18rem_1fr] sm:items-baseline"><dt className="text-2xl">{s.mark}</dt><dd className="text-lg">{s.text}</dd></div>
          ))}
        </dl>
      </Part>

      <Part title={copy.localTitle} id="local">
        <p className="max-w-[60ch] text-lg">{copy.localLead}</p>
        <pre className="mt-4 overflow-x-auto bg-ink p-5 font-mono text-sm leading-relaxed text-paper">{copy.localCommands}</pre>
        {copy.localText.map((t) => <p key={t} className="mt-4 max-w-[60ch] text-lg">{t}</p>)}
        <p className="mt-4 text-lg"><Link className={link} href="/local">{copy.localLink}</Link></p>
      </Part>

      <Part title={copy.ideaTitle}>
        <p className="max-w-[60ch] text-lg">{copy.idea.before}<a className={link} href={copy.idea.href}>{copy.idea.paper}</a>.</p>
      </Part>

      <Part title={copy.creditsTitle}>
        <Table head={[copy.creditsHead.name, copy.creditsHead.use, copy.creditsHead.licence]} className="min-w-[36rem] text-lg">
          {copy.credits.map((c) => (
            <tr key={c.name}><td className={cell}><a className={link} href={c.href}>{c.name}</a></td><td className={cell}>{c.use}</td><td className={`${cell} font-mono text-sm`}>{c.licence}</td></tr>
          ))}
        </Table>
        <p className="mt-6 text-lg">{copy.creditsRest} <a className={link} href={landing.footer.repo}>{landing.footer.source}</a></p>
        <p className="mt-2 text-lg">{copy.built}</p>
      </Part>
    </Page>
  );
}
