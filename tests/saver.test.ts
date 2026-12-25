import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Gone, Saver, type SaveState } from "@/lib/client/saver";
import { changesFrom, fits, merge } from "@/lib/session/progress";
import type { Progress } from "@/lib/types";

const keep = (reading: "a" | "b", listenedSeconds = 1) => ({ decision: { kind: "keep" as const, reading }, listenedSeconds });

/** A server that stores what it is sent, and lets a test hold a request open. */
function server(start: Progress = {}) {
  const box = { stored: start, sent: [] as Progress[], open: 0, most: 0, wait: null as Promise<void> | null, fail: null as Error | null };
  const send = async (changes: Progress) => {
    box.sent.push(changes);
    box.open++;
    box.most = Math.max(box.most, box.open);
    try {
      if (box.wait) await box.wait;
      if (box.fail) throw box.fail;
      box.stored = merge(box.stored, changes);
      return box.stored;
    } finally {
      box.open--;
    }
  };
  const states: SaveState[] = [], remote: Progress[] = [];
  return { box, states, remote, saver: new Saver(start, send, (s) => states.push(s), (p) => remote.push(p)) };
}

describe("saving decisions", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("joins quick decisions into one request", async () => {
    const { box, states, saver } = server();
    saver.update({ s1: keep("a") });
    await vi.advanceTimersByTimeAsync(1000);
    saver.update({ s1: keep("a"), s2: keep("b") });
    await vi.advanceTimersByTimeAsync(5000);
    expect(box.sent).toHaveLength(1);
    expect(Object.keys(box.stored)).toEqual(["s1", "s2"]);
    expect(states).toEqual(["saving", "saved"]);
  });

  it("never has two requests in flight, and the last decision wins", async () => {
    const { box, saver } = server();
    let release = () => {};
    box.wait = new Promise((r) => { release = r; });
    saver.update({ s1: keep("a") });
    await vi.advanceTimersByTimeAsync(3000);
    saver.update({ s1: keep("b") });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(box.sent).toHaveLength(1);
    box.wait = null;
    release();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(box.most).toBe(1);
    expect(box.stored["s1"]).toEqual(keep("b"));
  });

  it("says so when a save fails, tries again by itself, and loses nothing", async () => {
    const { box, states, saver } = server();
    box.fail = new Error("offline");
    saver.update({ s1: keep("a") });
    await vi.advanceTimersByTimeAsync(3000);
    expect(states.at(-1)).toBe("failed");
    expect(saver.pending()).toBe(true);
    box.fail = null;
    await vi.advanceTimersByTimeAsync(5000);
    expect(states.at(-1)).toBe("saved");
    expect(box.stored["s1"]).toEqual(keep("a"));
  });

  it("stops for good once the session is deleted", async () => {
    const { box, states, saver } = server();
    box.fail = new Gone();
    saver.update({ s1: keep("a") });
    await vi.advanceTimersByTimeAsync(3000);
    saver.update({ s1: keep("b") });
    await vi.advanceTimersByTimeAsync(120_000);
    expect(states.at(-1)).toBe("gone");
    expect(box.sent).toHaveLength(1);
  });

  it("takes in what another tab saved, and keeps its own", async () => {
    const { box, remote, saver } = server();
    box.stored = { s9: keep("b") };
    saver.update({ s1: keep("a") });
    await vi.advanceTimersByTimeAsync(3000);
    expect(remote).toEqual([{ s9: keep("b") }]);
    expect(box.stored).toEqual({ s9: keep("b"), s1: keep("a") });
    expect(saver.pending()).toBe(false);
  });

  it("saves a decision that was taken back", async () => {
    const { box, saver } = server({ s1: keep("a", 3) });
    saver.update({ s1: { decision: null, listenedSeconds: 3 } });
    expect(await saver.flush()).toBe(true);
    expect(box.stored["s1"]).toEqual({ decision: null, listenedSeconds: 3 });
  });

  it("waits longer for listening alone, and flushes it on the way out", async () => {
    const { box, saver } = server({ s1: keep("a", 3) });
    saver.update({ s1: keep("a", 8) });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(box.sent).toHaveLength(0);
    await saver.flush();
    expect(box.stored["s1"]?.listenedSeconds).toBe(8);
  });
});

describe("putting changes together", () => {
  it("adds listening up and never takes it down", () => {
    expect(merge({ s1: keep("a", 9) }, { s1: keep("b", 4) })).toEqual({ s1: keep("b", 9) });
    expect(changesFrom({ s1: keep("a", 9) }, { s1: keep("a", 4) })).toEqual({});
  });
  it("refuses spans the session doesn't have, and a reading where nobody wrote one", () => {
    const kinds = new Map([["s1", "disputed"], ["s2", "unheard"]] as const);
    expect(fits({ s1: keep("a") }, kinds)).toBe(true);
    expect(fits({ s3: keep("a") }, kinds)).toBe(false);
    expect(fits({ s2: keep("a") }, kinds)).toBe(false);
    expect(fits({ s2: { decision: { kind: "nothing_said" }, listenedSeconds: 0 } }, kinds)).toBe(true);
  });
});
