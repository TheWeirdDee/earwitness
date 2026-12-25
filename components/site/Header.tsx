"use client";

import { List, X } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { nav } from "@/content/copy";
import { Mark } from "./Mark";

const start = "inline-flex min-h-11 items-center rounded-xl bg-ink px-3 text-sm font-medium min-[24rem]:px-4 whitespace-nowrap text-paper hover:bg-ink/85 sm:px-5 sm:text-[0.95rem]";

export function Header() {
  const path = usePathname(), [openOn, setOpenOn] = useState<string | null>(null), box = useRef<HTMLDivElement>(null), toggle = useRef<HTMLButtonElement>(null);
  // The menu belongs to the page it was opened on, so going anywhere closes it.
  const open = openOn === path;

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenOn(null);
      toggle.current?.focus();
    };
    const press = (e: PointerEvent) => {
      if (e.target instanceof Node && !box.current?.contains(e.target)) setOpenOn(null);
    };
    addEventListener("keydown", key);
    addEventListener("pointerdown", press);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("pointerdown", press);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-ink focus:p-3 focus:text-paper">{nav.skip}</a>
      <div ref={box} className="wide flex h-[4.5rem] items-center justify-between gap-2 sm:gap-4">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 text-xl font-semibold tracking-[-0.02em]"><Mark /><span className="max-[22rem]:sr-only">{nav.home}</span></Link>
        <nav aria-label={nav.label} className="hidden lg:block">
          <ul className="flex gap-1">
            {nav.links.map((l) => (
              <li key={l.href}><Link href={l.href} aria-current={path === l.href ? "page" : undefined} className="flex min-h-11 items-center rounded-lg px-3.5 text-[0.95rem] text-pencil hover:text-ink aria-[current=page]:text-ink">{l.name}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-1.5">
          <Link href="/new" className={start}>{nav.start}</Link>
          <button ref={toggle} type="button" aria-expanded={open} aria-controls="menu" aria-label={open ? nav.close : nav.menu} onClick={() => setOpenOn(open ? null : path)} className="grid size-11 place-items-center rounded-xl hover:bg-ink/10 lg:hidden">
            {open ? <X size={22} /> : <List size={22} />}
          </button>
        </div>
        {open && (
          <nav id="menu" aria-label={nav.label} className="absolute inset-x-0 top-full border-y border-ink/10 bg-paper lg:hidden">
            <ul className="wide py-3">
              {nav.links.map((l) => (
                <li key={l.href} className="border-b border-ink/10 last:border-0"><Link href={l.href} onClick={() => setOpenOn(null)} aria-current={path === l.href ? "page" : undefined} className="flex min-h-14 items-center text-lg aria-[current=page]:text-correction">{l.name}</Link></li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}
