"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface Step { name: string; line: string }

/** How far you scroll for each step, as a share of the window. */
const STRIDE = 0.62;

/**
 * On a laptop the section holds still while its steps go by, one per stop, and the picture beside them changes.
 * On a phone it is a plain list with each picture under its step.
 */
export function Steps({ claim, steps, pictures }: { claim: ReactNode; steps: readonly Step[]; pictures: ReactNode[] }) {
  const root = useRef<HTMLDivElement>(null), [on, setOn] = useState(0);
  useEffect(() => {
    let frame = 0;
    const look = () => {
      frame = 0;
      const top = root.current?.getBoundingClientRect().top ?? 0;
      setOn(Math.min(steps.length - 1, Math.max(0, Math.round((72 - top) / (window.innerHeight * STRIDE)))));
    };
    const move = () => {
      frame ||= requestAnimationFrame(look);
    };
    move();
    addEventListener("scroll", move, { passive: true });
    addEventListener("resize", move);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", move);
      removeEventListener("resize", move);
    };
  }, [steps.length]);
  const go = (i: number) => {
    const top = (root.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 72 + i * window.innerHeight * STRIDE;
    window.scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <div ref={root} className="relative">
      {steps.map((s, i) => <span key={s.name} aria-hidden className="rest absolute left-0 hidden h-px w-px lg:block" style={{ top: `${i * STRIDE * 100}svh` }} />)}
      <div className="wide py-14 lg:sticky lg:top-[4.5rem] lg:grid lg:min-h-[calc(100svh-4.5rem)] lg:grid-cols-[5fr_7fr] lg:items-stretch lg:gap-x-14 lg:py-[clamp(1rem,4.7svh,3rem)]">
        <div className="flex flex-col justify-between gap-y-8 lg:gap-y-[clamp(0.75rem,3svh,2rem)]">
          {claim}
          <ol className="space-y-9 lg:space-y-0">
            {steps.map((s, i) => (
              <li key={s.name} aria-current={on === i ? "step" : undefined} className="lg:border-t lg:border-ink/12">
                <button type="button" onClick={() => go(i)} className="group hidden w-full items-start gap-4 py-[clamp(0.5rem,1.7svh,1.4rem)] text-left lg:flex">
                  <span className={`mt-[0.42rem] h-3 w-3 shrink-0 rounded-full border-2 transition-colors ${on === i ? "border-correction bg-correction" : i < on ? "border-correction" : "border-ink/30"}`} />
                  <span className="min-w-0">
                    <span className={`block text-[clamp(1.1rem,2.7svh,1.3rem)] leading-tight font-medium tracking-[-0.015em] transition-colors ${on === i ? "" : "text-pencil group-hover:text-ink"}`}>{s.name}</span>
                    <span className={`grid transition-[grid-template-rows,opacity] duration-300 ${on === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}><span className="overflow-hidden text-pencil"><span className="block pt-1.5">{s.line}</span></span></span>
                  </span>
                </button>
                <div className="lg:hidden">
                  <h3 className="text-[1.5rem] leading-tight font-medium tracking-[-0.02em]"><span className="mr-2.5 text-correction">{i + 1}</span>{s.name}</h3>
                  <p className="mt-1.5 text-lg text-pencil">{s.line}</p>
                  <div className="mt-4 h-[21rem] overflow-hidden rounded-[1.25rem] border border-ink/12 bg-sheet">{pictures[i]}</div>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div aria-hidden className="relative hidden overflow-hidden rounded-[1.25rem] border border-ink/12 bg-sheet lg:block">
          {pictures.map((p, i) => (
            <div key={i} className={`absolute inset-0 transition-[opacity,transform] duration-500 ${on === i ? "" : `pointer-events-none opacity-0 ${i < on ? "-translate-y-6" : "translate-y-6"}`}`}>{p}</div>
          ))}
        </div>
      </div>
      {/* The room to scroll through. It comes after the picture, so a tall one pushes the next section down and never lies over it. */}
      <div aria-hidden className="hidden lg:block" style={{ height: `${(steps.length - 1) * STRIDE * 100}svh` }} />
    </div>
  );
}
