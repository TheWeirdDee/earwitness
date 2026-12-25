const TOP = [3, 6, 9, 5, 7], BOTTOM = [3, 6, 4, 5, 7];

/** Two traces of one sound. They match, except in one place. */
export function Mark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" aria-hidden className={className} strokeWidth={2.6} strokeLinecap="round" fill="none">
      {TOP.map((up, i) => {
        const x = 4 + i * 5, odd = i === 2;
        return <path key={x} d={`M${x} 12.2V${12.2 - up}M${x} 15.8V${15.8 + (BOTTOM[i] ?? 0)}`} className={odd ? "stroke-correction" : "stroke-current"} />;
      })}
    </svg>
  );
}
