/** pnpm fixtures: writes the cases that hold the local Python rules to these TypeScript ones. */
import { readFileSync, writeFileSync } from "node:fs";
import { normalise } from "../lib/align/normalise";
import { buildSpans } from "../lib/session/build";
import { segmentsFromProbabilities } from "../lib/vad/segments";
import type { SpeechSegment, Word } from "../lib/types";

const say = (line: string, from = 0, each = 0.4): Word[] => line.split(" ").filter(Boolean).map((text, i) => ({ text, start: from + i * each, end: from + i * each + each * 0.8, confidence: null }));
const all: SpeechSegment[] = [{ start: 0, end: 60 }];
const cases: Array<{ name: string; a: Word[]; b: Word[]; speech: SpeechSegment[] }> = [
  { name: "identical", a: say("we walked to the old market"), b: say("we walked to the old market"), speech: all },
  { name: "substitution", a: say("the price of shoes went up"), b: say("the price of fuel went up"), speech: all },
  { name: "insertion at the start", a: say("so we left early"), b: say("we left early", 0.4), speech: all },
  { name: "insertion at the end", a: say("we left early today"), b: say("we left early"), speech: all },
  { name: "a number written two ways", a: say("it cost 65 naira"), b: say("it cost sixty-five naira"), speech: all },
  { name: "a year", a: say("back in 2026 we met"), b: say("back in twenty twenty six we met"), speech: all },
  { name: "a changed number", a: say("it cost 65 naira"), b: say("it cost fifty-five naira"), speech: all },
  { name: "a stutter", a: say("we we went home"), b: say("we went home", 0.4), speech: all },
  { name: "a contraction", a: say("I can't go"), b: say("I cannot go"), speech: all },
  { name: "a hesitation", a: say("um I think so"), b: say("I think so", 0.4), speech: all },
  { name: "one second out", a: say("we walked to the old market"), b: say("we walked to the old market", 1), speech: all },
  { name: "agreed words over silence", a: [...say("good morning"), ...say("thank you for watching", 5)], b: [...say("good morning"), ...say("thank you for watching", 5)], speech: [{ start: 0, end: 1 }] },
  { name: "one invents over silence", a: [...say("good morning"), ...say("I will ask a question", 5)], b: say("good morning"), speech: [{ start: 0, end: 1 }] },
  { name: "right words at the wrong moment", a: [...say("good morning"), ...say("tell me about the farm", 3)], b: [...say("good morning"), ...say("tell me about the farm", 7)], speech: [{ start: 0, end: 1 }, { start: 6.9, end: 9.2 }] },
  { name: "speech nobody wrote", a: say("good morning"), b: say("good morning"), speech: [{ start: 0, end: 1 }, { start: 4, end: 8 }] },
  { name: "nothing at all", a: [], b: [], speech: [] },
  {
    name: "a word over silence that runs on past the next one", b: say("good morning"), speech: [{ start: 0, end: 1 }],
    a: [...say("good morning"), { text: "thank", start: 5, end: 7, confidence: null }, { text: "you", start: 5.4, end: 5.8, confidence: null }],
  },
  { name: "an abbreviation that looks like a hesitation", a: say("he went to the yard"), b: say("he went to the ER"), speech: all },
  { name: "a letter that looks like a hesitation", a: say("I sent it by Pesa"), b: say("I sent it by M-Pesa"), speech: all },
];
const { session } = JSON.parse(readFileSync("public/demo/phone/session.json", "utf8")) as { session: { agreed: Word[]; spans: Array<{ a: Word[]; b: Word[] }>; speech: SpeechSegment[] } };
const stream = (key: "a" | "b") => [...session.agreed, ...session.spans.flatMap((s) => s[key])].sort((x, y) => x.start - y.start);
cases.push({ name: "a real four-minute interview", a: stream("a"), b: stream("b"), speech: session.speech });

const words = ["Can't", "\u201cDon\u2019t,\u201d", "65%", "3.5", "1,250", "twenty-one", "21st", "the.", "\u2014", "Umm,", "we're", "caf\u00e9", "Olú", "and/or", "100", "it's", "B.B.C.", "he'd", "2026.", "1935", "1900", "2005", "ER.", "Er,", "ER-trained", "M", "M-Pesa", "Mm-m", "mm"];
const probabilities = Array.from({ length: 400 }, (_, i) => (i % 97 < 40 ? 0.9 : i % 97 < 46 ? 0.42 : i % 13 === 0 ? 0.6 : 0.05));
writeFileSync("tests/fixtures/rules.json", JSON.stringify({
  normalise: words.map((w) => [w, normalise(w)]),
  vad: { probabilities, samples: 400 * 512 - 100, segments: segmentsFromProbabilities(probabilities, 400 * 512 - 100) },
  sessions: cases.map((c) => ({ ...c, ...buildSpans(c.a, c.b, c.speech) })),
}));
