import { describe, expect, it } from "vitest";
import * as copy from "@/content/copy";
import { readDemo, readEvidence } from "@/lib/landing";
import { coveredSeconds } from "@/lib/session/settle";

/** The numbers copy.ts writes in words, held against the files they came from. */
const everything = JSON.stringify(copy);

describe("numbers written in words", () => {
  it("has the length of the pause right", () => {
    const { session } = readDemo("pause"), invented = session.spans.find((s) => s.kind === "no_speech");
    const before = session.speech.findLast((s) => s.end <= (invented?.start ?? 0) + 0.5), after = session.speech.find((s) => s.start >= (invented?.end ?? 0) - 0.5);
    expect(everything).toContain("Nobody speaks for five seconds.");
    expect(Math.round((after?.start ?? 0) - (before?.end ?? 0))).toBe(5);
  });
  it("has the hour-long run right", () => {
    const { long } = readEvidence().runs, seconds = Number.parseInt(long.stages.at(-1)?.at ?? "", 10);
    expect(everything).toContain("A one-hour interview took about 4 and a half minutes");
    expect(Math.round(seconds / 30) / 2).toBe(4.5);
    expect(long.minutes).toBeGreaterThan(55);
  });
  it("has the number of joined recordings right", () => {
    expect(everything).toContain("all 31 joined recordings");
    expect(readEvidence().accented.perSpeaker).toHaveLength(31);
  });
  it("has the long example right", () => {
    const { session } = readDemo("long");
    expect(copy.docs.limits(1, 2).join(" ")).toContain("The 58-minute example needs 31 minutes heard again.");
    expect([Math.round(session.durationSeconds / 60), Math.round(coveredSeconds(session.spans, session.durationSeconds) / 60)]).toEqual([58, 31]);
  });
});
