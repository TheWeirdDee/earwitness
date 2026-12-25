import type { RecogniserFailure } from "./recognisers/types";
import type { Part } from "./audio/plan";
import type { RecogniserId, Session } from "./types";

/** Every failure the API can answer with. The screens turn these into sentences. */
export type ApiError =
  | { error: "over_budget" | "too_long" | "unreadable" | "gone" | "not_ready" | "bad_request" | "failed" }
  | { error: "recogniser"; recogniser: RecogniserId; reason: RecogniserFailure };

export interface ListeningState { state: "listening"; parts: Part[]; done: number[]; prepareSeconds: number; durationSeconds: number; peaks: string }
export type SessionState =
  | { state: "preparing" }
  | ListeningState
  | { state: "ready"; session: Session; peaks: string; audioUrl: string };

export const UPLOAD_TYPES: Readonly<Record<string, string>> = {
  mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", webm: "audio/webm", flac: "audio/flac",
};
export const MAX_BYTES = 200 * 1024 * 1024;
export type Keep = 1 | 7;
