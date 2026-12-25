import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { normalise } from "@/lib/align/normalise";
import { buildSpans } from "@/lib/session/build";
import type { Span, SpeechSegment, Word } from "@/lib/types";
import { segmentsFromProbabilities } from "@/lib/vad/segments";

interface Fixture {
  normalise: Array<[string, string]>;
  vad: { probabilities: number[]; samples: number; segments: SpeechSegment[] };
  sessions: Array<{ name: string; a: Word[]; b: Word[]; speech: SpeechSegment[]; agreed: Word[]; spans: Span[] }>;
}
const fixture = JSON.parse(readFileSync("tests/fixtures/rules.json", "utf8")) as Fixture;

/** The Python command in local/ passes the same file, so both follow one set of rules. */
describe("shared fixtures", () => {
  it.each(fixture.normalise)("compares %s as %s", (word, form) => expect(normalise(word)).toBe(form));
  it("finds the same speech", () => expect(segmentsFromProbabilities(fixture.vad.probabilities, fixture.vad.samples)).toEqual(fixture.vad.segments));
  it.each(fixture.sessions)("$name", ({ a, b, speech, agreed, spans }) => expect(buildSpans(a, b, speech)).toEqual({ agreed, spans }));
});
