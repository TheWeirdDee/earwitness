import type { ApiError, ListeningState } from "@/lib/api";
import { call, fetchState, SessionError, type Loaded } from "@/lib/client/sessions";

export interface Failure { part: number; detail: ApiError }
export interface Listening extends Pick<ListeningState, "parts" | "prepareSeconds" | "durationSeconds" | "peaks"> { done: number[]; failed: Failure[] }

/** `watching`: another tab of this browser does the work, and this one follows. */
export type Stage =
  | { at: "opening" }
  | { at: "preparing"; watching?: boolean }
  | { at: "listening"; work: Listening; watching?: boolean }
  | { at: "comparing"; work: Listening; watching?: boolean }
  | { at: "ready"; loaded: Loaded }
  | { at: "stopped"; detail: ApiError };

const PARALLEL = 3, BUSY_WAITS = [8_000, 20_000, 40_000], DROPPED_WAITS = [2_000, 6_000, 15_000];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const detailOf = (error: unknown): ApiError => (error instanceof SessionError ? error.detail : { error: "failed" });

/** Asks again after a dropped connection. Every step is safe to repeat, so nothing is done twice. */
async function steady<T>(step: () => Promise<T>, active: () => boolean): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await step();
    } catch (error) {
      const pause = DROPPED_WAITS[attempt];
      if (detailOf(error).error !== "failed" || pause === undefined || !active()) throw error;
      await wait(pause);
    }
  }
}

/** Preparing goes on at the server when the line drops, so look for its result before asking again. */
async function prepare(id: string, active: () => boolean) {
  try {
    await call(`/api/sessions/${id}/prepare`, { method: "POST" });
  } catch (error) {
    if (detailOf(error).error !== "failed") throw error;
    for (let look = 0; look < 12 && active(); look++) {
      await wait(5_000);
      const found = await steady(() => fetchState(id), active);
      if (found.state !== "preparing") return found;
    }
    await call(`/api/sessions/${id}/prepare`, { method: "POST" });
  }
  return steady(() => fetchState(id), active);
}

/** Does whatever the session still needs. Opening the link again picks up from the parts already done. */
async function work(id: string, show: (stage: Stage) => void, open: () => boolean): Promise<void> {
  const url = `/api/sessions/${id}`;
  // Three parts are heard at a time. When one finds the session gone, the others stop and say nothing more.
  let over = false;
  const active = () => open() && !over;
  try {
    let found = await steady(() => fetchState(id), active);
    if (!active()) return;
    if (found.state === "preparing") {
      show({ at: "preparing" });
      found = await prepare(id, active);
    }
    if (!active()) return;
    if (found.state === "ready") return show({ at: "ready", loaded: found.loaded });
    if (found.state === "preparing") return show({ at: "stopped", detail: { error: "failed" } });

    let now: Listening = { ...found, failed: [] };
    show({ at: "listening", work: now });
    const queue = now.parts.map((p) => p.index).filter((n) => !now.done.includes(n));
    const listen = async (part: number) => {
      for (let attempt = 0; active(); attempt++) {
        try {
          await steady(() => call(`${url}/chunks/${part}`, { method: "POST" }), active);
          now = { ...now, done: [...now.done, part] };
          break;
        } catch (error) {
          const detail = detailOf(error), pause = BUSY_WAITS[attempt];
          if (detail.error === "gone") throw error;
          if (detail.error === "recogniser" && detail.reason === "rate_limited" && pause !== undefined) {
            await wait(pause);
            continue;
          }
          now = { ...now, failed: [...now.failed, { part, detail }] };
          break;
        }
      }
      if (active()) show({ at: "listening", work: now });
    };
    await Promise.all(Array.from({ length: PARALLEL }, async () => {
      for (let part = queue.shift(); part !== undefined && active(); part = queue.shift()) await listen(part);
    }));
    // Nothing is compared until both models have heard every part.
    if (!active() || now.done.length < now.parts.length) return;
    show({ at: "comparing", work: now });
    await steady(() => call(`${url}/finalize`, { method: "POST" }), active);
    const ready = await steady(() => fetchState(id), active);
    show(ready.state === "ready" ? { at: "ready", loaded: ready.loaded } : { at: "stopped", detail: { error: "failed" } });
  } catch (error) {
    over = true;
    show({ at: "stopped", detail: detailOf(error) });
  }
}

const LOOK_EVERY = 4000;

/** Follows a session another tab is working on, from what the server has so far. */
async function watch(id: string, show: (stage: Stage) => void, active: () => boolean): Promise<void> {
  while (active()) {
    try {
      const found = await fetchState(id);
      if (!active() || found.state === "ready") return;
      if (found.state === "preparing") show({ at: "preparing", watching: true });
      else show({ at: found.done.length === found.parts.length ? "comparing" : "listening", work: { ...found, failed: [] }, watching: true });
    } catch (error) {
      if (detailOf(error).error === "gone") return;
    }
    await wait(LOOK_EVERY);
  }
}

/** One tab at a time does the work, so opening a link twice never transcribes anything twice. */
export async function drive(id: string, show: (stage: Stage) => void, active: () => boolean): Promise<void> {
  if (!("locks" in navigator)) return work(id, show, active);
  const name = `earwitness:${id}`;
  const mine = await navigator.locks.request(name, { ifAvailable: true }, async (lock) => {
    if (lock) await work(id, show, active);
    return lock !== null;
  });
  if (mine) return;
  let waiting = true;
  void watch(id, show, () => waiting && active());
  // The other tab finished, or closed. Either way this one takes it from there.
  await navigator.locks.request(name, async () => {
    waiting = false;
    if (active()) await work(id, show, active);
  });
}
