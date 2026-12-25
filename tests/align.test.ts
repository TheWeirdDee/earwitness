import { describe, expect, it } from "vitest";
import { align } from "../lib/align/align";
import { normalise } from "../lib/align/normalise";
import { silenceCheck, spans, unheard } from "../lib/align/spans";
import type { Word } from "../lib/types";

const say = (text: string, offset = 0, step = 0.4): Word[] =>
  text.split(" ").map((t, i) => ({ text: t, start: offset + i * step, end: offset + i * step + 0.3, confidence: null }));
const kinds = (a: Word[], b: Word[]) => align(a, b).map((o) => o.op);

describe("normalise", () => {
  it.each([
    ["Hello,", "hello"], ["can't", "can not"], ["they\u2019re", "they are"], ["42", "forty two"], ["100", "one hundred"],
    ["101", "101"], ["twenty-one", "twenty one"], ["1,200", "1200"], ["3.5", "3.5"], ["5%", "five percent"], ["\u2014", ""], ["1st", "first"], ["21st", "twenty first"], ["30th", "thirtieth"], ["2nd,", "second"],
  ])("%s", (input, out) => expect(normalise(input)).toBe(out));
});

describe("align", () => {
  it("pairs identical streams", () => {
    expect(new Set(kinds(say("we met at the market"), say("We met at the market.")))).toEqual(new Set(["both"]));
  });
  it("finds a substitution", () => {
    const ops = align(say("he kept the ledger safe"), say("he kept the leisure safe"));
    expect(ops.filter((o) => o.op !== "both")).toMatchObject([{ op: "differ", a: [{ text: "ledger" }], b: [{ text: "leisure" }] }]);
  });
  it("finds an insertion at each end", () => {
    expect(kinds(say("one more thing"), say("thing", 0.8))).toEqual(["onlyA", "both"]);
    expect(kinds(say("thing"), say("thing again now"))).toEqual(["both", "onlyB"]);
  });
  it("treats a number written two ways as the same", () => {
    expect(kinds(say("about 25 people"), say("about twenty five people", 0, 0.3))).toEqual(["both", "both", "both"]);
  });
  it("treats a contraction as the same", () => {
    expect(new Set(kinds(say("I can't go"), say("I can not go", 0, 0.3)))).toEqual(new Set(["both"]));
  });
  it("lets a stutter pass", () => {
    expect(new Set(kinds(say("the the market"), say("the market", 0.4)))).toEqual(new Set(["both"]));
  });
  it("still flags a repeated number or negation", () => {
    expect(kinds(say("five five people"), say("five people", 0.4))).toContain("onlyA");
    expect(kinds(say("no no people"), say("no people", 0.4))).toContain("onlyA");
  });
  it("keeps hesitation sounds in the draft without a dispute", () => {
    const a = say("so um we met"), ops = align(a, say("so we met"));
    expect(new Set(ops.map((o) => o.op))).toEqual(new Set(["both"]));
    expect(ops.flatMap((o) => o.a)).toEqual(a);
  });
  it("survives a one second clock offset", () => {
    expect(new Set(kinds(say("we met at the market"), say("we met at the market", 1)))).toEqual(new Set(["both"]));
  });
  it("never matches the same word more than 1.5 seconds apart", () => {
    expect(kinds(say("market"), say("market", 2))).toEqual(["differ"]);
  });
  it("loses no word", () => {
    const a = say("a b c d e f g"), b = say("a x c c f g h", 0.2);
    const ops = align(a, b);
    expect(ops.flatMap((o) => o.a)).toEqual(a);
    expect(ops.flatMap((o) => o.b)).toEqual(b);
  });
});

describe("spans", () => {
  it("merges disputes closer than 0.6 seconds", () => {
    expect(spans(align(say("a red fox ran"), say("a bed fox can")))).toHaveLength(1);
  });
  it("keeps distant disputes apart", () => {
    expect(spans(align(say("a red one two three four ran"), say("a bed one two three four can")))).toHaveLength(2);
  });
});

describe("silence", () => {
  const speech = [{ start: 0, end: 2 }, { start: 12, end: 15 }];
  it("flags words over a pause", () => {
    expect(silenceCheck(say("thank you for watching", 5), speech)).toMatchObject([{ start: 5 }]);
  });
  it("flags nothing when words sit on speech", () => {
    expect(silenceCheck(say("we met there"), speech)).toEqual([]);
  });
  it("finds speech with no words", () => {
    expect(unheard(speech, say("we met"))).toEqual([{ start: 12, end: 15 }]);
  });
});
