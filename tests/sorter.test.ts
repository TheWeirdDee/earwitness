import { describe, expect, it } from "vitest";
import { guard } from "../lib/session/label";
import { parseLabels } from "../lib/sorter/sorter";
import type { Word } from "../lib/types";

describe("sorter reply", () => {
  it("accepts ids and labels", () => {
    expect(parseLabels('{"labels":[{"id":"s1","label":"trivial"}]}', ["s1"])?.get("s1")).toBe("trivial");
  });
  it.each([
    ["transcript text in a field", '{"labels":[{"id":"s1","label":"trivial","text":"the ledger"}]}'],
    ["prose around the JSON", 'Here you go: {"labels":[{"id":"s1","label":"trivial"}]}'],
    ["an unknown label", '{"labels":[{"id":"s1","label":"the ledger"}]}'],
    ["an unknown id", '{"labels":[{"id":"s9","label":"trivial"}]}'],
    ["a repeated id", '{"labels":[{"id":"s1","label":"trivial"},{"id":"s1","label":"substantive"}]}'],
    ["a missing id", '{"labels":[]}'],
  ])("drops a reply with %s", (_, text) => expect(parseLabels(text, ["s1"])).toBeNull());
});

describe("the rule over the sorter", () => {
  const words = (text: string): Word[] => text.split(" ").filter(Boolean).map((t, i) => ({ text: t, start: i, end: i + 0.5, confidence: null }));
  it.each([
    ["65", "fifty five"], ["they can", "they can not"], ["he paid", "he never paid"], ["", "and then she paid them all back"], ["1990", "1919"],
  ])('never lets "%s" against "%s" be trivial', (a, b) => {
    expect(guard({ a: words(a), b: words(b) }, "trivial")).toBe("substantive");
  });
  it("leaves real trivia and missing tags alone", () => {
    expect(guard({ a: words("yes,"), b: words("yeah.") }, "trivial")).toBe("trivial");
    expect(guard({ a: words("fuel"), b: words("shoes") }, null)).toBeNull();
  });
});
