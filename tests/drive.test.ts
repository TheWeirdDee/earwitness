import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { drive, type Stage } from "@/components/session/drive";
import type { SessionState } from "@/lib/api";
import type { Session } from "@/lib/types";

const id = "0123456789abcdef0123456789abcdef";
const session: Session = {
  id, source: "cloud", durationSeconds: 600, recognisers: { a: "Whisper", b: "Nova-3", vad: "Silero VAD" },
  speech: [], agreed: [], spans: [], expiresAt: null, createdAt: "2026-12-25T00:00:00Z",
};

type Answer = Response | "dropped" | undefined;
/** A pretend server that keeps what a real one would, so the browser's side can be tested without one. */
const server = {
  prepared: false, compared: false, done: new Set<number>(), asked: [] as string[],
  /** Answers given once, in order, in place of the real one. */
  instead: new Map<string, Answer[]>(),
};
const refuse = (status: number, body: object) => Response.json(body, { status });
const parts = [0, 1, 2, 3].map((index) => ({ index, start: index * 290, seconds: 300 }));

async function answer(url: string, init?: RequestInit): Promise<Response> {
  const step = `${init?.method ?? "GET"} ${url.replace(`/api/sessions/${id}`, "")}`.trim();
  server.asked.push(step);
  const other = server.instead.get(step)?.shift();
  if (other === "dropped") throw new TypeError("Failed to fetch");
  if (other) return other;
  if (step.endsWith("/prepare")) server.prepared = true;
  if (step.endsWith("/finalize")) server.compared = true;
  const part = /chunks\/(\d+)$/.exec(step);
  if (part) server.done.add(Number(part[1]));
  if (step !== "GET") return Response.json({});
  const state: SessionState = !server.prepared ? { state: "preparing" }
    : server.compared ? { state: "ready", session, peaks: "", audioUrl: "https://store.test/a" }
      : { state: "listening", parts, done: [...server.done], prepareSeconds: 3, durationSeconds: 600, peaks: "" };
  return Response.json(state);
}

/** Runs the drive to its end without waiting for its pauses. Returns every stage it showed. */
async function run(active = () => true): Promise<Stage[]> {
  const stages: Stage[] = [], finished = drive(id, (stage) => stages.push(stage), active);
  await vi.runAllTimersAsync();
  await finished;
  return stages;
}
const names = (stages: Stage[]) => stages.map((s) => s.at).filter((at, i, all) => at !== all[i - 1]);
const asked = (step: string) => server.asked.filter((s) => s === step).length;

beforeEach(() => {
  Object.assign(server, { prepared: false, compared: false, done: new Set(), asked: [], instead: new Map() });
  vi.useFakeTimers();
  vi.stubGlobal("navigator", {});
  vi.stubGlobal("fetch", answer);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("from upload to ready", () => {
  it("prepares, has every part heard once, compares and opens", async () => {
    const stages = await run();
    expect(names(stages)).toEqual(["preparing", "listening", "comparing", "ready"]);
    expect(parts.map((p) => asked(`POST /chunks/${p.index}`))).toEqual([1, 1, 1, 1]);
    expect(asked("POST /finalize")).toBe(1);
  });
  it("picks up from the parts already done", async () => {
    Object.assign(server, { prepared: true, done: new Set([0, 2]) });
    expect(names(await run())).toEqual(["listening", "comparing", "ready"]);
    expect(parts.map((p) => asked(`POST /chunks/${p.index}`))).toEqual([0, 1, 0, 1]);
    expect(asked("POST /prepare")).toBe(0);
  });
  it("asks again after a dropped connection", async () => {
    server.instead.set("POST /chunks/1", ["dropped", "dropped"]).set("POST /finalize", ["dropped"]);
    expect(names(await run()).at(-1)).toBe("ready");
    expect(asked("POST /chunks/1")).toBe(3);
  });
  it("finds a preparing that finished after the line dropped, and doesn't ask for it twice", async () => {
    server.instead.set("POST /prepare", ["dropped"]);
    const waiting = run();
    server.prepared = true;
    expect(names(await waiting).at(-1)).toBe("ready");
    expect(asked("POST /prepare")).toBeLessThanOrEqual(1);
  });
  it("waits when a model is busy", async () => {
    server.instead.set("POST /chunks/0", [refuse(502, { error: "recogniser", recogniser: "a", reason: "rate_limited" })]);
    expect(names(await run()).at(-1)).toBe("ready");
    expect(asked("POST /chunks/0")).toBe(2);
  });
  it("never compares when a part failed, and says which", async () => {
    const detail = { error: "recogniser", recogniser: "b", reason: "unauthorised" };
    server.instead.set("POST /chunks/3", [refuse(502, detail)]);
    const last = (await run()).at(-1);
    expect(last).toMatchObject({ at: "listening", work: { failed: [{ part: 3, detail }] } });
    expect(asked("POST /finalize")).toBe(0);
  });
  it.each(["unreadable", "too_long", "over_budget", "gone"] as const)("stops at once when preparing answers %s", async (error) => {
    server.instead.set("POST /prepare", [refuse(422, { error })]);
    expect((await run()).at(-1)).toEqual({ at: "stopped", detail: { error } });
    expect(asked("POST /prepare")).toBe(1);
  });
  it("stops when the session is deleted halfway", async () => {
    server.instead.set("POST /chunks/2", [refuse(410, { error: "gone" })]);
    expect((await run()).at(-1)).toEqual({ at: "stopped", detail: { error: "gone" } });
    expect(asked("POST /finalize")).toBe(0);
  });
  it("lets one tab do the work while another follows it", async () => {
    let held: Promise<unknown> = Promise.resolve(), busy = false;
    vi.stubGlobal("navigator", { locks: { request: async (_: string, ...rest: unknown[]) => {
      const work = rest.at(-1) as (lock: object | null) => Promise<unknown>;
      if (rest.length > 1 && busy) return work(null);
      busy = true;
      const mine = held.then(() => work({}));
      held = mine.catch(() => undefined);
      return mine;
    } } });
    const [first, second] = await Promise.all([run(), run()]);
    expect([first, second].map((s) => s?.at(-1)?.at)).toEqual(["ready", "ready"]);
    expect(parts.map((p) => asked(`POST /chunks/${p.index}`))).toEqual([1, 1, 1, 1]);
    expect(asked("POST /prepare")).toBe(1);
  });
});
