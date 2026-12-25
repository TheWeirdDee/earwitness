import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { fingerprint, parseLocalFile } from "@/components/local/LocalScreen";
import { sameLength } from "@/lib/audio/plan";
import { findPhrase, readTime } from "@/components/review/Find";
import { playedBetween } from "@/components/review/usePlayer";
import { queueOf, reduce, startReview, type ReviewAction, type ReviewState } from "@/components/review/useReview";
import { around, timeline } from "@/lib/session/settle";
import type { Span, Word } from "@/lib/types";

const say = (text: string, at = 0): Word[] => text.split(" ").filter(Boolean).map((t, i) => ({ text: t, start: at + i, end: at + i + 0.8, confidence: null }));
const span = (id: string, start: number, more: Partial<Span> = {}): Span => ({ id, kind: "disputed", start, end: start + 1, a: say("fuel", start), b: say("shoes", start), label: "substantive", decision: null, listenedSeconds: 0, ...more });
const run = (state: ReviewState, ...actions: ReviewAction[]) => actions.reduce(reduce, state);
const A = { kind: "keep", reading: "a" } as const, B = { kind: "keep", reading: "b" } as const;

describe("the review queue", () => {
  const spans = [span("s1", 10), span("s2", 20, { label: "trivial" }), span("s3", 30, { kind: "no_speech", b: [] }), span("s4", 40)];
  const start = startReview({ spans, at: null });

  it("puts likely minor differences last", () => expect(queueOf(spans, "open").map((s) => s.id)).toEqual(["s1", "s3", "s4", "s2"]));
  it("moves on after a decision and ends on nothing", () => {
    expect(run(start, { type: "decide", id: "s1", decision: A }).selected).toBe("s3");
    const done = run(start, ...["s1", "s3", "s4", "s2"].map((id) => ({ type: "decide", id, decision: A }) as const));
    expect(done.selected).toBeNull();
    expect(queueOf(done.spans, "open")).toEqual([]);
  });
  it("stays put when a settled one is changed, and undoes one step at a time", () => {
    const twice = run(start, { type: "decide", id: "s1", decision: A }, { type: "select", id: "s1" }, { type: "decide", id: "s1", decision: B });
    expect(twice.selected).toBe("s1");
    const back = run(twice, { type: "undo" });
    expect(back.spans[0]?.decision).toEqual(A);
    expect(run(back, { type: "undo" }, { type: "undo" }).spans[0]?.decision).toBeNull();
  });
  it("goes back to everything when a filter runs dry", () => {
    const quiet = run(start, { type: "filter", filter: "no_speech" }, { type: "decide", id: "s3", decision: { kind: "nothing_said" } });
    expect(quiet).toMatchObject({ filter: "open", selected: "s1" });
  });
  it("opens at the moment a link names", () => expect(startReview({ spans, at: 31 }).selected).toBe("s3"));
  it("takes decisions from another tab without losing what was heard here", () => {
    const synced = run(start, { type: "listened", id: "s1", seconds: 6 }, { type: "sync", progress: { s1: { decision: B, listenedSeconds: 2 } } });
    expect(synced.spans[0]?.decision).toEqual(B);
    expect(synced.heard["s1"]).toBe(6);
  });
});

describe("words beside a span", () => {
  it("keeps an open neighbour marked as open", () => {
    const items = timeline({ agreed: [...say("the prices of", 0), ...say("have skyrocketed", 6)], spans: [span("s1", 3), span("s2", 4), span("s3", 5, { decision: B })] });
    expect(around(items, "s2", 3)).toEqual({
      before: [{ text: "prices of", state: "agreed" }, { text: "fuel", state: "open" }],
      after: [{ text: "shoes", state: "settled" }, { text: "have skyrocketed", state: "agreed" }],
    });
    expect(around(items, "nope", 3)).toEqual({ before: [], after: [] });
  });
});

describe("counting what was played", () => {
  it.each([
    ["normal play", 10, 10.05, 0.05, 1, 0.05], ["double speed", 10, 10.1, 0.05, 2, 0.1], ["a jump ahead", 10, 40, 0.05, 1, 0],
    ["a jump back", 10, 4, 0.05, 1, 0], ["a stall", 10, 10, 2, 1, 0],
  ])("%s", (_, before, after, elapsed, rate, played) => expect(playedBetween(before, after, elapsed, rate)).toBeCloseTo(played));
});

describe("finding a place", () => {
  it.each([["12:40", 760], ["1:02:03", 3723], ["0:05", 5], ["205", null], ["12:60", null], ["fuel", null]])("reads %s", (text, at) => expect(readTime(text)).toBe(at));
  it("finds a phrase across words, whatever the case and punctuation", () => {
    const pieces = ["Because", "of", "the", "removal", "of the subsidy,", "the", "prices", "of"];
    expect(findPhrase(pieces, "of the")).toEqual([1, 4]);
    expect(findPhrase(pieces, "SUBSIDY the")).toEqual([4]);
    expect(findPhrase(pieces, "price")).toEqual([6]);
    expect(findPhrase(pieces, "diesel")).toEqual([]);
    expect(findPhrase(pieces, " ,")).toEqual([]);
  });
});

describe("local files", () => {
  it("knows a recording that belongs to another transcript", () => {
    expect(sameLength(261.4, 261.2)).toBe(true);
    expect(sameLength(255, 261)).toBe(false);
    expect(sameLength(3520, 3502)).toBe(true);
  });
  it("tells two recordings of one length apart", async () => {
    const [one, other] = await Promise.all(["the first interview", "another interview"].map((text) => fingerprint(new Blob([text.padEnd(32)]))));
    // The same sum Python's hashlib gives the offline command.
    expect(one).toBe(createHash("sha256").update("the first interview".padEnd(32)).digest("hex"));
    expect(other).not.toBe(one);
  });
  it.each(["", "not json", "{}", '{"session":{},"peaks":""}', "null"])("turns away %j", (text) => expect(parseLocalFile(text)).toBeNull());
});
