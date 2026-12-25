import { describe, expect, it } from "vitest";
import { parseWords } from "@/lib/recognisers/deepgram";
import { RecogniserError } from "@/lib/recognisers/types";

const reply = (...words: Array<[string, number, number]>) => ({
  results: { channels: [{ alternatives: [{ words: words.map(([word, start, end]) => ({ word, start, end, confidence: 0.9 })) }] }] },
});

describe("a recogniser's reply", () => {
  it("keeps every word, puts them in order and pulls stray times inside the audio", () => {
    expect(parseWords("a", reply(["two", 1, 1.4], ["one", 0.5, 0.9], ["three", 9.8, 10.6]), 10).map((w) => [w.text, w.start, w.end]))
      .toEqual([["one", 0.5, 0.9], ["two", 1, 1.4], ["three", 9.8, 10]]);
  });
  it("never lets a word end before it starts", () => expect(parseWords("a", reply(["odd", 4, 3]), 10)[0]).toMatchObject({ start: 4, end: 4 }));
  it.each([["no words field", { results: {} }], ["nothing", null], ["a word far past the end", reply(["ghost", 60, 61])], ["a time before the start", reply(["ghost", -9, 1])]])(
    "refuses %s", (_, raw) => expect(() => parseWords("b", raw, 10)).toThrow(RecogniserError));
  it("takes a silent recording as no words", () => expect(parseWords("a", reply(), 10)).toEqual([]));
});
