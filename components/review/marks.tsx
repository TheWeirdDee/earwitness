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

/** The marginal query: a ringed question mark. */
export function Query({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`h-5 w-5 ${className}`} {...stroke}>
      <path d="M20.8 11.2 C21.3 16.5 17.3 21.2 12 21.2 C6.7 21.2 2.9 17 3 11.8 C3.1 6.6 7.3 2.7 12.4 2.9 C16.4 3 19.6 5.4 20.6 9" />
      <path d="M9.3 9.3 C9.5 7.5 10.7 6.7 12.2 6.8 C13.9 6.9 14.9 8.1 14.6 9.6 C14.2 11.5 12 11.5 12 14" />
      <path d="M12 17 L12 17.1" strokeWidth={2.4} />
    </svg>
  );
}

/** A tick, for a span the person has settled. */
export function Settled({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`h-5 w-5 ${className}`} {...stroke}>
      <path d="M4 13 C6 14.5 7.5 16.5 9 19 C11.5 12.5 15 8 20.5 4.5" />
    </svg>
  );
}
