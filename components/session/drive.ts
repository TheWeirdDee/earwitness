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

const PARALLEL = 3, BUSY_WAITS = [8_000, 20_000, 40_000];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const detailOf = (error: unknown): ApiError => (error instanceof SessionError ? error.detail : { error: "failed" });

/** Does whatever the session still needs. Opening the link again picks up from the parts already done. */
export async function drive(id: string, show: (stage: Stage) => void, active: () => boolean): Promise<void> {
  const url = `/api/sessions/${id}`;
  try {
    let found = await fetchState(id);
    if (found.state === "preparing") {
      show({ at: "preparing" });
      await call(`${url}/prepare`, { method: "POST" });
      found = await fetchState(id);
    }
    if (found.state === "ready") return show({ at: "ready", loaded: found.loaded });
    if (found.state === "preparing") return show({ at: "stopped", detail: { error: "failed" } });

    let work: Listening = { ...found, failed: [] };
    show({ at: "listening", work });
    const queue = work.parts.map((p) => p.index).filter((n) => !work.done.includes(n));
    const listen = async (part: number) => {
      for (let attempt = 0; active(); attempt++) {
        try {
          await call(`${url}/chunks/${part}`, { method: "POST" });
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
    await call(`${url}/finalize`, { method: "POST" });
    const ready = await fetchState(id);
    show(ready.state === "ready" ? { at: "ready", loaded: ready.loaded } : { at: "stopped", detail: { error: "failed" } });
  } catch (error) {
    show({ at: "stopped", detail: detailOf(error) });
  }
}
