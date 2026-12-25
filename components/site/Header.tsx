import Link from "next/link";
import { nav } from "@/content/copy";

export function Header() {
  return (
    <header className="border-b border-ink/20">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-ink focus:p-3 focus:text-paper">{nav.skip}</a>
      <nav aria-label={nav.label} className="mx-auto flex max-w-[90rem] items-center justify-between gap-x-4 px-4 sm:px-8">
        <Link href="/" className="flex min-h-12 items-center text-lg font-medium sm:text-xl tracking-tight">{nav.home}</Link>
        <ul className="-mr-2 flex text-[0.9rem] whitespace-nowrap sm:gap-2 sm:text-[0.95rem]">
          <li><Link href="/new" className="flex min-h-11 items-center px-1.5 hover:underline hover:underline-offset-4">{nav.links.new}</Link></li>
          <li><Link href="/evidence" className="flex min-h-11 items-center px-1.5 hover:underline hover:underline-offset-4">{nav.links.evidence}</Link></li>
          <li><Link href="/privacy" className="flex min-h-11 items-center px-1.5 hover:underline hover:underline-offset-4">{nav.links.privacy}</Link></li>
          <li className="hidden sm:block"><Link href="/docs" className="flex min-h-11 items-center px-1.5 hover:underline hover:underline-offset-4">{nav.links.docs}</Link></li>
        </ul>
      </nav>
    </header>
  );
}
