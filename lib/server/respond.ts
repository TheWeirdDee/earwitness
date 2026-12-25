import type { ApiError } from "../api";
import { RecogniserError } from "../recognisers/types";

const STATUS: Readonly<Record<ApiError["error"], number>> = {
  over_budget: 429, too_long: 413, unreadable: 422, gone: 410, not_ready: 409, bad_request: 400, failed: 500, recogniser: 502,
};
const headers = { "Cache-Control": "private, no-store" };

export const ok = (body: unknown) => Response.json(body, { headers });
export const fail = (body: ApiError) => Response.json(body, { status: STATUS[body.error], headers });

export function failWith(error: unknown): Response {
  if (error instanceof RecogniserError) return fail({ error: "recogniser", recogniser: error.recogniser, reason: error.reason });
  console.error(error instanceof Error ? `${error.name}: ${error.message}` : "unknown error");
  return fail({ error: "failed" });
}
