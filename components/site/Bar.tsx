import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { nav, review } from "@/content/copy";
import { Mark } from "./Mark";

interface Props {
  title: string;
  /** One short line under the name. */
  meta?: ReactNode;
  /** 0 to 1. The line under the bar fills as the review goes on. */
  progress?: number;
  children?: ReactNode;
}

/** The bar of the workspace: what is open, how far along it is, and the way out. */
export function Bar({ title, meta, progress, children }: Props) {
  return (
    <div className="sticky top-0 z-30 shrink-0 bg-paper">
      <a href="#work" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-ink focus:p-3 focus:text-paper">{review.skip}</a>
      <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-5">
        <Link href="/" aria-label={nav.toHome} className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-1.5 text-pencil hover:bg-ink/6 hover:text-ink"><ArrowLeft size={16} aria-hidden /><Mark className="size-8 text-ink" /></Link>
        <div className="min-w-0 flex-1 leading-tight">
          <h1 className="truncate font-medium tracking-[-0.01em]">{title}</h1>
          {meta && <div className="truncate text-[0.8125rem] text-pencil tabular-nums">{meta}</div>}
        </div>
        {children}
      </div>
      <div className="h-px bg-ink/12">
        {progress !== undefined && (
          <div role="progressbar" aria-label={review.progressLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} className="relative -top-px h-0.5 origin-left bg-editor transition-transform duration-300" style={{ transform: `scaleX(${progress})` }} />
        )}
      </div>
    </div>
  );
}
