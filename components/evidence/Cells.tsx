import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { landing } from "@/content/copy";

/** Every error in the draft as one square, so the misses are seen at their true size. */
export function Cells({ caught, missed, more = false }: { caught: number; missed: number; more?: boolean }) {
  const copy = landing.evidence;
  return (
    <figure className="min-w-0">
      <p className="mb-3 text-lg font-medium">{copy.cellsTitle(caught + missed)}</p>
      <div role="img" aria-label={copy.cells(caught, missed)} className="grid grid-cols-[repeat(15,1fr)] gap-1 sm:gap-1.5">
        {Array.from({ length: caught + missed }, (_, i) => <span key={i} className={`aspect-[4/3] rounded-[3px] sm:rounded-[5px] ${i < caught ? "bg-ink/85" : "bg-correction"}`} />)}
      </div>
      <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-1">
        <span className="flex gap-6">
          <span className="flex items-center gap-2"><span aria-hidden className="size-3.5 rounded-[3px] bg-ink/85" />{copy.caught(caught)}</span>
          <span className="flex items-center gap-2 text-correction"><span aria-hidden className="size-3.5 rounded-[3px] bg-correction" />{copy.missed(missed)}</span>
        </span>
        {more && <Link href="/evidence" className="inline-flex min-h-11 items-center gap-1.5 underline decoration-ink/40 underline-offset-[5px] hover:decoration-ink">{copy.more}<ArrowRight /></Link>}
      </figcaption>
    </figure>
  );
}
