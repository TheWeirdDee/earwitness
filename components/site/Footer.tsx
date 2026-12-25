import Link from "next/link";
import { footer } from "@/content/copy";
import { Mark } from "./Mark";

const line = "flex min-h-10 items-center hover:underline hover:underline-offset-4";
const isPage = (href: string) => href.startsWith("/") && !href.endsWith(".json");

export function Footer() {
  return (
    <footer className="dusk border-t border-ink/10">
      <div className="wide grid gap-8 py-9 sm:py-10 lg:grid-cols-[1.2fr_2fr]">
        <div>
          <p className="flex items-center gap-2.5 text-xl font-semibold tracking-[-0.02em]"><Mark />{footer.name}</p>
          <p className="mt-3 max-w-[34ch] text-pencil">{footer.line}</p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {footer.groups.map((g) => (
            <nav key={g.name} aria-label={g.name}>
              <p className="text-sm text-pencil">{g.name}</p>
              <ul className="mt-2">
                {g.links.map((l) => <li key={l.href}>{isPage(l.href) ? <Link href={l.href} className={line}>{l.name}</Link> : <a href={l.href} className={line}>{l.name}</a>}</li>)}
              </ul>
            </nav>
          ))}
        </div>
        <p className="text-sm text-pencil lg:col-span-2">{footer.built}</p>
      </div>
    </footer>
  );
}
