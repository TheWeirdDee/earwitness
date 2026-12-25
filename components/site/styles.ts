/** The buttons, in one place, so every screen has the same three. */
const base = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[0.95rem] font-medium whitespace-nowrap transition-colors disabled:opacity-45";
export const solid = `${base} bg-ink text-paper hover:bg-ink/85`;
export const outline = `${base} border border-ink/20 bg-sheet hover:border-ink/50`;
export const quiet = `${base} text-pencil hover:bg-ink/6 hover:text-ink`;
export const accent = `${base} bg-editor text-paper hover:bg-editor/90`;
