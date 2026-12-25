/** Proofreaders' marks, drawn as strokes so they sit in a line of text. */
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** The dele: the loop that ends a strike. */
export function DeleteLoop({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 22 24" aria-hidden className={`inline-block h-[1.15em] w-[1.05em] align-[-0.2em] ${className}`} {...stroke}>
      <path d="M0 13.5 C5 13.5 9 13 12 10 C15.5 6.5 15 2 12 2 C8.5 2 8 7 9.5 12 C10.8 16.5 13 20 17 21.5" />
    </svg>
  );
}

/** The caret: something belongs here. */
export function Caret({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 12" aria-hidden className={`inline-block h-[0.6em] w-[0.7em] align-[-0.28em] ${className}`} {...stroke}>
      <path d="M1.5 11 L7 1.5 L12.5 11" />
    </svg>
  );
}
