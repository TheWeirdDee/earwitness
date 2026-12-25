/** Three beats of sound, then the proofreader's loop that takes a word out. The same drawing as the tab icon. */
export function Mark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="1.5 2 28.5 28" aria-hidden className={className} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M4 16h4M10 11v10M14 7v18" className="stroke-current" />
      <path d="M17 17.5c4 0 6.5-1 8.5-3.5 2-2.6 1.5-6-.8-6-2.5 0-2.9 3.7-1.7 7.5 1 3.3 2.5 6 5.5 7.5" className="stroke-correction" />
    </svg>
  );
}
