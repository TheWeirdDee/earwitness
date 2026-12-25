export interface BarsProps { many: string; few: string }

/** A waveform with fewer strokes on a phone, so they stay strokes. */
export function Bars({ many, few, className }: BarsProps & { className: string }) {
  return (
    <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden className={`stroke-ink/80 ${className}`} fill="none" strokeWidth={2.5} strokeLinecap="round">
      <path d={many} vectorEffect="non-scaling-stroke" className="hidden sm:block" />
      <path d={few} vectorEffect="non-scaling-stroke" className="sm:hidden" />
    </svg>
  );
}
