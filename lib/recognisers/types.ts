import type { RecogniserId } from "../types";

export type RecogniserFailure = "timeout" | "rate_limited" | "unauthorised" | "bad_response" | "unavailable";

export class RecogniserError extends Error {
  constructor(readonly recogniser: RecogniserId, readonly reason: RecogniserFailure, detail: string) {
    super(`Recogniser ${recogniser.toUpperCase()}: ${reason} (${detail})`);
    this.name = "RecogniserError";
  }
}

export function reasonForStatus(status: number): RecogniserFailure {
  if (status === 401 || status === 403) return "unauthorised";
  if (status === 408 || status === 504) return "timeout";
  if (status === 429) return "rate_limited";
  return "unavailable";
}
