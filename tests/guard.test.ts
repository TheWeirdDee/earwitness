import { describe, expect, it } from "vitest";
import { guard } from "@/lib/session/label";
import type { Word } from "@/lib/types";

const say = (text: string): Word[] => text.split(" ").filter(Boolean).map((t, i) => ({ text: t, start: i, end: i + 0.8, confidence: null }));
const judge = (a: string, b: string) => guard({ a: say(a), b: say(b) }, "trivial");

describe("code has the last word on the sorter", () => {
  it.each([
    ["a name written two ways", "Bagbell,", "Bagwell,"], ["two names", "Ngbeke and Ngborie", "Ngueke and Ngorye"],
    ["a name only one heard", "", "like Claire,"], ["a name without its capital", "ada", "ade"], ["a place with a word lost", "Port Harcourt", "Port"],
    ["a number", "65", "fifty five"], ["a year", "1990", "1919"], ["a lost not", "did go", "did not go"], ["a lost never", "he paid", "he never paid"],
    ["missing words", "", "and then we all went home"], ["one missing word", "", "there."], ["a short omission", "of the", ""], ["a doubled word nobody else heard", "", "the the"],
    ["a different tense", "I try", "I'm trying"], ["a different person", "he", "she"], ["like, which can be a verb", "I like it", "I it"], ["a swapped pair", "man bites dog", "dog bites man"],
    ["filled and filed", "filled", "filed"], ["poured and pored", "poured", "pored"], ["scoured and scored", "scoured", "scored"], ["refilled and refiled", "refilled", "refiled"], ["tours and tors", "tours", "tors"],
  ])("keeps %s substantive", (_, a, b) => {
    expect(judge(a, b)).toBe("substantive");
    expect(judge(b, a)).toBe("substantive");
  });
  it.each([
    ["a filler", "", "Yeah."], ["a filler phrase", "", "you know,"], ["two fillers", "yes,", "yeah."], ["a filler inside", "you know, go on", "go on"],
    ["British spelling", "theatre", "theater"], ["another", "the defence", "the defense"], ["another", "favourite", "favorite"], ["another", "organised", "organized"], ["another", "travelled", "traveled"], ["another", "labelling", "labeling"], ["another", "neighbours", "neighbors"], ["another", "behaviour", "behavior"], ["another", "metre", "meter"], ["another", "colour", "color"], ["another", "analysed", "analyzed"],
    ["a hyphen", "Non-stop", "Nonstop"], ["a space", "non belief", "nonbelief"], ["a repeat", "I", "I I"], ["a number written out", "9", "nine"],
  ])("lets %s stay trivial", (_, a, b) => {
    expect(judge(a, b)).toBe("trivial");
    expect(judge(b, a)).toBe("trivial");
  });
  it("never lowers a label and never adds one", () => {
    expect(guard({ a: say("so"), b: [] }, "substantive")).toBe("substantive");
    expect(guard({ a: say("so"), b: [] }, null)).toBeNull();
  });
});
