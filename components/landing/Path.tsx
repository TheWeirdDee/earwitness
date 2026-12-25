"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, type ReactNode } from "react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * The steps in order, down one line that fills as you pass them. It scrolls like any other page: nothing is held,
 * nothing is hidden, and each picture plays once when you reach it.
 */
export function Path({ steps, pictures }: { steps: ReadonlyArray<{ name: string; line: string }>; pictures: ReactNode[] }) {
  const root = useRef<HTMLOListElement>(null);
  useGSAP(() => {
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo("[data-fill]", { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top 62%", end: "bottom 62%", scrub: true } });
      for (const row of gsap.utils.toArray<HTMLElement>("[data-step]")) {
        const find = gsap.utils.selector(row), play = gsap.timeline({ defaults: { ease: "power3.out" }, scrollTrigger: { trigger: row, start: "top 74%", once: true } });
        const from = (parts: string, vars: gsap.TweenVars, at?: gsap.Position) => {
          const found = find(parts);
          if (found.length > 0) play.from(found, vars, at);
        };
        from("[data-dot]", { scale: 0.4, backgroundColor: "#101116", duration: 0.3 }, 0);
        from("[data-reveal]", { clipPath: "inset(0 100% 0 0)", duration: 1.1, ease: "power1.inOut" }, 0);
        from("[data-word]", { opacity: 0, y: 8, duration: 0.3, stagger: 0.05 }, 0.1);
        from("[data-upper]", { x: -70, opacity: 0, duration: 0.6 }, 0.05);
        from("[data-lower]", { x: 70, opacity: 0, duration: 0.6 }, 0.05);
        from("[data-mark]", { opacity: 0, duration: 0.35 }, ">-0.1");
        from("[data-press]", { y: -5, duration: 0.28, ease: "bounce.out" }, 0.45);
        from("[data-chosen]", { opacity: 0, duration: 0.3 }, 0.65);
        from("[data-page]", { yPercent: 28, duration: 0.7 }, 0.1);
      }
    });
  }, { scope: root });

  return (
    <ol ref={root} className="relative">
      <span aria-hidden className="absolute top-3 bottom-3 left-[0.6875rem] w-0.5 bg-ink/15"><span data-fill className="block h-full origin-top bg-correction" /></span>
      {steps.map((s, i) => (
        <li key={s.name} data-step className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-4 pb-9 last:pb-0 sm:gap-x-6 lg:grid-cols-[1.5rem_minmax(0,4fr)_minmax(0,7fr)] lg:gap-x-8 lg:pb-6">
          <span aria-hidden data-dot className="relative z-1 mt-1 grid size-6 place-items-center rounded-full bg-correction text-xs font-semibold text-paper">{i + 1}</span>
          <div className="lg:pr-6">
            <h3 className="text-[1.45rem] leading-tight font-medium tracking-[-0.02em] lg:text-[1.65rem]">{s.name}</h3>
            <p className="mt-1.5 max-w-[42ch] leading-relaxed text-pencil">{s.line}</p>
          </div>
          <div aria-hidden className="col-start-2 mt-4 overflow-hidden rounded-[1.25rem] border border-ink/12 bg-sheet lg:col-start-3 lg:mt-0">{pictures[i]}</div>
        </li>
      ))}
    </ol>
  );
}
