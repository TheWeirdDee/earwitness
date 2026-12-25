import type { ApiError, SessionState } from "../api";
import type { Decision, Session, Span } from "../types";

export interface Loaded { session: Session; peaks: Uint8Array; audioUrl: string }
export type Progress = Record<string, { decision: Decision | null; listenedSeconds: number }>;

export const DEMOS = ["demo-long", "demo-pause", "demo-phone"] as const;
export type DemoId = (typeof DEMOS)[number];
export const isDemo = (id: string): id is DemoId => (DEMOS as readonly string[]).includes(id);

/** Lets the export page open with decisions the server may still be saving. */
const open = new Map<string, Loaded>();
export const remembered = (id: string) => open.get(id) ?? null;

export class SessionError extends Error {
  constructor(readonly detail: ApiError) {
    super(detail.error);
  }
}

export function decodePeaks(base64: string): Uint8Array {
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

export async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new SessionError({ error: "failed" });
  }
  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return body as T;
  throw new SessionError(body !== null && typeof body === "object" && "error" in body ? (body as ApiError) : { error: "failed" });
}

const storageKey = (id: string) => `earwitness:${id}`;

function readDevice(id: string): Progress {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey(id)) ?? "{}");
    return saved !== null && typeof saved === "object" ? (saved as Progress) : {};
  } catch {
    return {};
  }
}

/** True once someone has settled anything in this demo on this device. */
export const hasDecisions = (id: DemoId) => Object.values(readDevice(id)).some((p) => p.decision !== null);

const withProgress = (session: Session, progress: Progress): Session => ({
  ...session,
  spans: session.spans.map((s) => ({
    ...s, decision: progress[s.id]?.decision ?? s.decision, listenedSeconds: progress[s.id]?.listenedSeconds ?? s.listenedSeconds,
  })),
});

export async function openDemo(id: DemoId): Promise<Loaded> {
  const folder = `/demo/${id.slice("demo-".length)}`;
  const file = await call<{ session: Session; peaks: string }>(`${folder}/session.json`);
  const loaded = { session: withProgress(file.session, readDevice(id)), peaks: decodePeaks(file.peaks), audioUrl: `${folder}/audio.m4a` };
  open.set(id, loaded);
  return loaded;
}

export async function fetchState(id: string): Promise<Exclude<SessionState, { state: "ready" }> | { state: "ready"; loaded: Loaded }> {
  const found = await call<SessionState>(`/api/sessions/${id}`, { cache: "no-store" });
  if (found.state !== "ready") return found;
  const loaded = { session: found.session, peaks: decodePeaks(found.peaks), audioUrl: found.audioUrl };
  open.set(id, loaded);
  return { state: "ready", loaded };
}

const progressOf = (spans: readonly Span[]): Progress => Object.fromEntries(
  spans.filter((s) => s.decision !== null || s.listenedSeconds > 0)
    .map((s) => [s.id, { decision: s.decision, listenedSeconds: Math.round(s.listenedSeconds * 10) / 10 }]),
);

const SAVE_AFTER = 3000;
const waiting = new Map<string, { timer: number; send: () => Promise<unknown> }>();

/** Demo decisions stay on this device. Others are saved a few seconds after the last change. */
export function save(id: string, spans: Span[], onResult: (saved: boolean) => void): void {
  const current = open.get(id);
  if (current) open.set(id, { ...current, session: { ...current.session, spans } });
  if (isDemo(id)) {
    try {
      localStorage.setItem(storageKey(id), JSON.stringify(progressOf(spans)));
    } catch {
      onResult(false);
    }
    return;
  }
  window.clearTimeout(waiting.get(id)?.timer);
  const send = () => call(`/api/sessions/${id}/decisions`, {
    method: "PATCH", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(progressOf(spans)),
  }).then(() => onResult(true), () => onResult(false));
  const timer = window.setTimeout(() => {
    waiting.delete(id);
    void send();
  }, SAVE_AFTER);
  waiting.set(id, { timer, send });
}

export async function flush(id: string): Promise<void> {
  const pending = waiting.get(id);
  if (!pending) return;
  window.clearTimeout(pending.timer);
  waiting.delete(id);
  await pending.send();
}

export async function erase(id: string): Promise<void> {
  window.clearTimeout(waiting.get(id)?.timer);
  waiting.delete(id);
  await call(`/api/sessions/${id}`, { method: "DELETE" });
  open.delete(id);
}

export function newSessionId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");
}
