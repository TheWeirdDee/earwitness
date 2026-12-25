const CONTRACTIONS: Readonly<Record<string, string>> = {
  "can't": "can not", cannot: "can not", "won't": "will not", "shan't": "shall not",
  "i'm": "i am", "let's": "let us", "it's": "it is", "that's": "that is", "there's": "there is",
  "what's": "what is", "who's": "who is", "where's": "where is", "here's": "here is",
  "he's": "he is", "she's": "she is", gonna: "going to", wanna: "want to", gotta: "got to",
};

const SUFFIXES: ReadonlyArray<readonly [string, string]> = [
  ["n't", " not"], ["'re", " are"], ["'ve", " have"], ["'ll", " will"], ["'d", " would"],
];

const ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

const ORDINALS: Readonly<Record<string, string>> = {
  one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth",
};

function ordinal(n: number): string {
  const words = numberToWords(n).split(" "), last = words.pop() ?? "";
  return [...words, ORDINALS[last] ?? (last.endsWith("y") ? `${last.slice(0, -1)}ieth` : `${last}th`)].join(" ");
}

function numberToWords(n: number): string {
  if (n < 20) return ONES[n] ?? "";
  if (n === 100) return "one hundred";
  const ten = TENS[Math.floor(n / 10)] ?? "";
  return n % 10 === 0 ? ten : `${ten} ${ONES[n % 10] ?? ""}`;
}

/** Hesitation sounds. One recogniser writes them down and the other tidies them away. */
const HESITATION = /^(u+m+|u+h+|e+r+m*|a+h+|m+|h+m+|mhm+|mmhm+|uhhuh)$/;

const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
const DECIMAL = /^\d+\.\d+$/;

/** Drops punctuation from both ends, but keeps a closing percent sign. */
function trimEdges(word: string): string {
  const chars = [...word];
  let from = 0, to = chars.length;
  while (from < to && !LETTER_OR_DIGIT.test(chars[from] ?? "")) from++;
  while (to > from && chars[to - 1] !== "%" && !LETTER_OR_DIGIT.test(chars[to - 1] ?? "")) to--;
  return chars.slice(from, to).join("");
}

/** Years are said in two halves: "2026" is "twenty twenty six". */
const YEAR = /^(1[1-9]|20)([1-9]\d)$/;

function spellOut(part: string): string {
  const year = YEAR.exec(part);
  if (year) return `${numberToWords(Number(year[1]))} ${numberToWords(Number(year[2]))}`;
  const n = Number.parseInt(part, 10);
  if (/^\d{1,3}$/.test(part) && n <= 100) return numberToWords(n);
  return /^\d{1,3}(st|nd|rd|th)$/.test(part) && n <= 100 ? ordinal(n) : part;
}

/** Comparison form of a word: may hold several tokens ("can't" is "can not"), or be empty. */
export function normalise(word: string): string {
  const written = trimEdges(word.replaceAll(/[\u2018\u2019]/g, "'")), lower = written.toLowerCase();
  const known = CONTRACTIONS[lower];
  if (known !== undefined) return known;
  for (const [suffix, full] of SUFFIXES) {
    if (lower.length > suffix.length && lower.endsWith(suffix)) return lower.slice(0, -suffix.length) + full;
  }
  return written
    .replaceAll("%", " percent ")
    .replaceAll(/(?<=\d),(?=\d{3})/g, "")
    .split(/[-\u2010-\u2015/\s]/)
    // "3.5" must never read as "35"
    .map((part) => (DECIMAL.test(part) ? part : part.replaceAll(/[^\p{L}\p{N}]/gu, "")))
    // "Er" and "mm" are hesitations. "ER" is a place in a hospital, and the M in "M-Pesa" is part of its name.
    .filter((part) => part !== "" && !(HESITATION.test(part.toLowerCase()) && part !== part.toUpperCase()))
    .map((part) => spellOut(part.toLowerCase()))
    .join(" ");
}

const NUMBERS = new Set([...ONES, ...TENS.filter(Boolean), "hundred", "thousand", "million", "billion", "half", "percent"]);
const NEGATIONS = new Set(["not", "no", "never", "none", "nothing", "nobody", "neither", "nor", "without"]);

/** The numbers and negations in a reading, in order. Two readings that differ here never differ trivially. */
export function weightyTokens(text: string): string {
  return text.split(/\s+/).flatMap((w) => normalise(w).split(" "))
    .filter((t) => NUMBERS.has(t) || NEGATIONS.has(t) || /\d/.test(t) || (t.endsWith("th") && NUMBERS.has(t.slice(0, -2))))
    .join(" ");
}
