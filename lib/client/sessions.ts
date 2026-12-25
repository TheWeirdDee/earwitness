import type { ApiError, SessionState } from "../api";
import { demoFile, demoFolder, isDemo, type DemoId } from "../demos";
import { progressOf } from "../session/progress";
import type { Decision, Progress, Session, Span } from "../types";
import { Gone, Saver, type SaveState } from "./saver";

export interface Loaded { session: Session; peaks: Uint8Array; audioUrl: string }

const savers = new Map<string, Saver>();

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

/** Checked by hand, because this runs on the home page and the schema library would weigh more than the page's own code. */
const isDecision = (d: unknown): d is Decision => typeof d === "object" && d !== null && "kind" in d && (
  d.kind === "nothing_said" || (d.kind === "keep" && "reading" in d && (d.reading === "a" || d.reading === "b")) ||
  (d.kind === "typed" && "text" in d && typeof d.text === "string"));

/** Kept for this visit only, when the browser blocks storage. */
const unsaved = new Map<string, string>();
export function storedDemo(id: DemoId): string {
  try {
    return unsaved.get(id) ?? localStorage.getItem(storageKey(id)) ?? "{}";
  } catch {
    return "{}";
  }
}

/** What this device kept of a demo. Anything it can't read is skipped, not trusted. */
export function parseProgress(text: string): Progress {
  try {
    const saved: unknown = JSON.parse(text);
    if (saved === null || typeof saved !== "object") return {};
    return Object.fromEntries(Object.entries(saved).flatMap(([span, entry]: [string, unknown]) => {
      if (entry === null || typeof entry !== "object") return [];
      const decision = "decision" in entry && isDecision(entry.decision) ? entry.decision : null;
      const seconds = "listenedSeconds" in entry && typeof entry.listenedSeconds === "number" && entry.listenedSeconds >= 0 ? entry.listenedSeconds : 0;
      return [[span, { decision, listenedSeconds: seconds }]];
    }));
  } catch {
    return {};
  }
}

const KEPT = "earwitness-kept";
export function watchDemo(changed: () => void): () => void {
  addEventListener("storage", changed);
  addEventListener(KEPT, changed);
  return () => {
    removeEventListener("storage", changed);
    removeEventListener(KEPT, changed);
  };
}

/** Settles one flag of an example from outside its review screen, in the same record that screen opens. */
export function keepInDemo(id: DemoId, span: string, decision: Decision | null, listened: number): void {
  const now = parseProgress(storedDemo(id)), heard = Math.round(((now[span]?.listenedSeconds ?? 0) + listened) * 10) / 10;
  const text = JSON.stringify({ ...now, [span]: { decision, listenedSeconds: heard } });
  open.delete(id);
  try {
    localStorage.setItem(storageKey(id), text);
  } catch {
    unsaved.set(id, text);
  }
  dispatchEvent(new Event(KEPT));
}

const withProgress = (session: Session, progress: Progress): Session => ({
  ...session,
  spans: session.spans.map((s) => ({
    ...s, decision: progress[s.id]?.decision ?? s.decision, listenedSeconds: progress[s.id]?.listenedSeconds ?? s.listenedSeconds,
  })),
});

export async function openDemo(id: DemoId): Promise<Loaded> {
  const file = await call<{ session: Session; peaks: string }>(demoFile(id));
  const loaded = { session: withProgress(file.session, parseProgress(storedDemo(id))), peaks: decodePeaks(file.peaks), audioUrl: `${demoFolder(id)}/audio.m4a` };
  open.set(id, loaded);
  return loaded;
}

export async function fetchState(id: string): Promise<Exclude<SessionState, { state: "ready" }> | { state: "ready"; loaded: Loaded }> {
  // Coming back from the export page, the last decision may still be on its way.
  await savers.get(id)?.flush();
  const found = await call<SessionState>(`/api/sessions/${id}`, { cache: "no-store" });
  if (found.state !== "ready") return found;
  const loaded = { session: found.session, peaks: decodePeaks(found.peaks), audioUrl: found.audioUrl };
  open.set(id, loaded);
  return { state: "ready", loaded };
}

/** A request that outlives its page may carry 64 KB. */
const KEEPALIVE_MAX = 60_000;

export interface SaveHandlers { onState(state: SaveState): void; onRemote(progress: Progress): void }

/** Sends the decisions of an uploaded session to the server, one save at a time. */
export function openSaver(id: string, session: Session, { onState, onRemote }: SaveHandlers): Saver {
  savers.get(id)?.stop();
  const send = async (changes: Progress): Promise<Progress> => {
    const body = JSON.stringify(changes);
    try {
      return (await call<{ progress: Progress }>(`/api/sessions/${id}/decisions`, {
        method: "PATCH", keepalive: body.length < KEEPALIVE_MAX, headers: { "Content-Type": "application/json" }, body,
      })).progress;
    } catch (error) {
      throw error instanceof SessionError && error.detail.error === "gone" ? new Gone() : error;
    }
  };
  const saver = new Saver(progressOf(session.spans), send, onState, onRemote);
  savers.set(id, saver);
  return saver;
}

/** Keeps what is on screen for the export page. A demo is also written to this device, or says it couldn't be. */
export function remember(id: string, spans: Span[]): boolean {
  const current = open.get(id);
  if (current) open.set(id, { ...current, session: { ...current.session, spans } });
  if (!isDemo(id)) return true;
  try {
    localStorage.setItem(storageKey(id), JSON.stringify(progressOf(spans)));
    return true;
  } catch {
    return false;
  }
}

export function forgetDemo(id: DemoId): void {
  unsaved.delete(id);
  try {
    localStorage.removeItem(storageKey(id));
  } catch {
    // Storage is off, so nothing was kept.
  }
}

/** The name of a file someone uploaded. It is kept on their device and never sent. */
const nameKey = (id: string) => `earwitness:name:${id}`;
export function nameFile(id: string, name: string): void {
  try {
    localStorage.setItem(nameKey(id), name);
  } catch {
    // A session without its name still works.
  }
}
export function fileName(id: string): string | null {
  try {
    return localStorage.getItem(nameKey(id));
  } catch {
    return null;
  }
}

export async function erase(id: string): Promise<void> {
  savers.get(id)?.stop();
  await call(`/api/sessions/${id}`, { method: "DELETE" });
  savers.delete(id);
  open.delete(id);
  try {
    localStorage.removeItem(nameKey(id));
  } catch {
    // Storage is off, so no name was kept.
  }
}

export function newSessionId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");
}
