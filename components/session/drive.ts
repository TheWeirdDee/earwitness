import type { ApiError, ListeningState } from "@/lib/api";
import { call, fetchState, SessionError, type Loaded } from "@/lib/client/sessions";

export interface Failure { part: number; detail: ApiError }
export interface Listening extends Pick<ListeningState, "parts" | "prepareSeconds" | "durationSeconds" | "peaks"> { done: number[]; failed: Failure[] }

export type Stage =
  | { at: "opening" }
  | { at: "preparing" }
  | { at: "listening"; work: Listening }
  | { at: "comparing"; work: Listening }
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
export async function drive(id: string, show: (stage: Stage) => void, active: () => boolean): Promise<void> {
  const url = `/api/sessions/${id}`;
  try {
    let found = await steady(() => fetchState(id), active);
    if (found.state === "preparing") {
      show({ at: "preparing" });
      found = await prepare(id, active);
    }
    if (found.state === "ready") return show({ at: "ready", loaded: found.loaded });
    if (found.state === "preparing") return show({ at: "stopped", detail: { error: "failed" } });

    let work: Listening = { ...found, failed: [] };
    show({ at: "listening", work });
    const queue = work.parts.map((p) => p.index).filter((n) => !work.done.includes(n));
    const listen = async (part: number) => {
      for (let attempt = 0; active(); attempt++) {
        try {
          await steady(() => call(`${url}/chunks/${part}`, { method: "POST" }), active);
          work = { ...work, done: [...work.done, part] };
          break;
        } catch (error) {
          const detail = detailOf(error), pause = BUSY_WAITS[attempt];
          if (detail.error === "recogniser" && detail.reason === "rate_limited" && pause !== undefined) {
            await wait(pause);
            continue;
          }
          work = { ...work, failed: [...work.failed, { part, detail }] };
          break;
        }
      }
      if (active()) show({ at: "listening", work });
    };
    await Promise.all(Array.from({ length: PARALLEL }, async () => {
      for (let part = queue.shift(); part !== undefined && active(); part = queue.shift()) await listen(part);
    }));
    // Nothing is compared until both recognisers have heard every part.
    if (!active() || work.done.length < work.parts.length) return;
    show({ at: "comparing", work });
    await steady(() => call(`${url}/finalize`, { method: "POST" }), active);
    const ready = await steady(() => fetchState(id), active);
    show(ready.state === "ready" ? { at: "ready", loaded: ready.loaded } : { at: "stopped", detail: { error: "failed" } });
  } catch (error) {
    show({ at: "stopped", detail: detailOf(error) });
  }
}
