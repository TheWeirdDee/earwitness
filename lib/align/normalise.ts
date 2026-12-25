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

/** Comparison form of a word: may hold several tokens ("can't" is "can not"), or be empty. */
export function normalise(word: string): string {
  const lower = word.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%]+$/gu, "");
  const known = CONTRACTIONS[lower];
  if (known !== undefined) return known;
  for (const [suffix, full] of SUFFIXES) {
    if (lower.length > suffix.length && lower.endsWith(suffix)) return lower.slice(0, -suffix.length) + full;
  }
  const percent = lower.replace(/%$/, " percent").replace(/%/g, "");
  return percent
    .replace(/(?<=\d),(?=\d{3})/g, "")
    // keep decimal points: "3.5" must never read as "35"
    .replace(/(?<=\d)\.(?=\d)/g, "\u0000")
    .split(/[-\u2010-\u2015/\s]+/)
    .map((part) => part.replace(/[^\p{L}\p{N}\u0000]/gu, "").replace(/\u0000/g, "."))
    .filter((part) => part.length > 0)
    .map((part) => {
      const n = parseInt(part, 10);
      if (/^\d{1,3}$/.test(part) && n <= 100) return numberToWords(n);
      return /^\d{1,3}(st|nd|rd|th)$/.test(part) && n <= 100 ? ordinal(n) : part;
    })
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
