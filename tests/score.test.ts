import { describe, expect, it } from "vitest";
import type { Word } from "../lib/types";
import { chooseClips } from "../scripts/evidence/dataset";
import { score } from "../scripts/evidence/score";

const say = (text: string): Word[] => text.split(" ").filter(Boolean).map((t, i) => ({ text: t, start: i, end: i + 0.8, confidence: null }));

describe("scoring against the human transcript", () => {
  it("finds nothing wrong with a good draft", () => {
    expect(score("She paid 25 naira.", say("she paid twenty five naira"), 0, 9)).toEqual({ words: 5, errors: [] });
  });
  it("counts each kind of error once, with a time", () => {
    const { words, errors } = score("the old market opened early today for everyone", say("the old racket opened today for everyone again"), 0, 9);
    expect(words).toBe(8);
    expect(errors).toEqual([
      { kind: "substituted", reference: "market", draft: "racket", from: 2, to: 2.8 },
      { kind: "missing", reference: "early", draft: "", from: 3.8, to: 4 },
      { kind: "added", reference: "", draft: "again", from: 7, to: 7.8 },
    ]);
  });
  it("reads British and American spelling, and accents, as the same word", () => {
    expect(score("the colour of the centre in Ségou", say("the color of the center in Segou"), 0, 9).errors).toEqual([]);
  });
  it("counts every word of a clip the draft left out", () => {
    expect(score("one more thing", [], 2, 5).errors).toHaveLength(3);
  });
});

describe("the clip list", () => {
  it("takes the first six long enough sentences from each speaker", () => {
    const index = Array.from({ length: 9 }, (_, i) => `ngf_1_${i}\t${i === 0 ? "too short" : "this one is long enough"}`).join("\n") + "\nngm_2_0\tand one from another speaker";
    expect(chooseClips(index).map((c) => c.id)).toEqual(["ngf_1_1", "ngf_1_2", "ngf_1_3", "ngf_1_4", "ngf_1_5", "ngf_1_6", "ngm_2_0"]);
  });
});
