import { describe, expect, it } from "vitest";
import { parseLabels } from "../lib/sorter/sorter";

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
