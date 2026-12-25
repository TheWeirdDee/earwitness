import { describe, expect, it } from "vitest";
import { guard } from "@/lib/session/label";
import type { Word } from "@/lib/types";

const say = (text: string): Word[] => text.split(" ").filter(Boolean).map((t, i) => ({ text: t, start: i, end: i + 0.8, confidence: null }));
const judge = (a: string, b: string) => guard({ a: say(a), b: say(b) }, "trivial");

describe("code has the last word on the sorter", () => {
  it.each([
    ["Bagbell,", "Bagwell,"], ["Ngbeke and Ngborie", "Ngueke and Ngorye"], ["65", "fifty five"], ["did go", "did not go"],
    ["", "and then we all went home"],
  ])("keeps %s against %s substantive", (a, b) => expect(judge(a, b)).toBe("substantive"));
  it.each([["", "Yeah."], ["theatre", "theater"], ["Non-stop", "Nonstop"], ["", "you know,"], ["I", "I I"]])(
    "lets %s against %s be trivial", (a, b) => expect(judge(a, b)).toBe("trivial"));
  it("never lowers a label", () => expect(guard({ a: say("so"), b: [] }, "substantive")).toBe("substantive"));
});
