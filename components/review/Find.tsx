"use client";

import { ArrowDown, MagnifyingGlass, X } from "@phosphor-icons/react";
import { useRef, useState, type RefObject } from "react";
import { review } from "@/content/copy";
import { reveal } from "./Galley";

const plain = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[\u2018\u2019]/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, " ").replace(/\s+/g, " ").trim();

/** "12:40" is a time and "1:02:03" is too. Null means the text is a word to look for. */
export function readTime(text: string): number | null {
  const parts = /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)$/.exec(text.trim());
  return parts ? Number(parts[1] ?? 0) * 3600 + Number(parts[2]) * 60 + Number(parts[3]) : null;
}

/** Where a phrase starts, as positions in a list of pieces of text. */
export function findPhrase(pieces: readonly string[], phrase: string): number[] {
  const wanted = plain(phrase);
  if (wanted === "") return [];
  let all = " ";
  const starts = pieces.map((piece) => {
    const at = all.length, text = plain(piece);
    if (text !== "") all += `${text} `;
    return at;
  });
  const hits = new Set<number>();
  for (let at = all.indexOf(` ${wanted}`); at !== -1; at = all.indexOf(` ${wanted}`, at + 1)) {
    const index = starts.findLastIndex((s, i) => s <= at + 1 && plain(pieces[i] ?? "") !== "");
    if (index !== -1) hits.add(index);
  }
  return [...hits];
}

interface Props { root: RefObject<HTMLDivElement | null>; onTime(seconds: number): void }

/** Jumps through the transcript by word or by time. */
export function Find({ root, onTime }: Props) {
  const [text, setText] = useState("");
  const [found, setFound] = useState<{ query: string; at: number; total: number } | null>(null);
  const field = useRef<HTMLInputElement>(null);

  const clear = () => {
    root.current?.querySelector("[data-found]")?.removeAttribute("data-found");
    setFound(null);
  };
  const go = () => {
    if (text.trim() === "") return clear();
    const words = [...(root.current?.querySelectorAll<HTMLElement>("[data-t]") ?? [])], time = readTime(text);
    root.current?.querySelector("[data-found]")?.removeAttribute("data-found");
    if (time !== null) {
      const word = words.findLast((w) => Number(w.dataset.t) <= time) ?? words[0];
      word?.setAttribute("data-found", "");
      reveal(word);
      onTime(time);
      return setFound(null);
    }
    const hits = findPhrase(words.map((w) => w.textContent ?? ""), text);
    const at = hits.length === 0 ? 0 : found?.query === text ? (found.at % hits.length) + 1 : 1;
    const word = words[hits[at - 1] ?? -1];
    word?.setAttribute("data-found", "");
    reveal(word);
    setFound({ query: text, at, total: hits.length });
  };

  return (
    <form role="search" className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-ink/15 bg-sheet pl-3 focus-within:border-editor sm:max-w-80" onSubmit={(e) => {
      e.preventDefault();
      go();
    }}>
      <MagnifyingGlass size={18} aria-hidden className="shrink-0 text-pencil" />
      <input
        ref={field} type="text" enterKeyHint="search" autoComplete="off" spellCheck={false} value={text} aria-label={review.find} placeholder={review.find}
        className="min-h-10 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-pencil sm:text-[0.95rem]"
        onChange={(e) => {
          setText(e.target.value);
          clear();
        }}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          setText("");
          clear();
          field.current?.blur();
        }}
      />
      <span role="status" className={`shrink-0 text-[0.8125rem] tabular-nums ${found?.total === 0 ? "text-correction" : "text-pencil"}`}>
        {found && (found.total === 0 ? review.findNone : review.findCount(found.at, found.total))}
      </span>
      {found && found.total > 1 && <button type="submit" aria-label={review.findNext} className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-ink/6"><ArrowDown size={16} /></button>}
      {text !== "" && (
        <button type="button" aria-label={review.findClear} className="mr-1 grid size-9 shrink-0 place-items-center rounded-lg hover:bg-ink/6" onClick={() => {
          setText("");
          clear();
          field.current?.focus();
        }}><X size={16} /></button>
      )}
    </form>
  );
}
