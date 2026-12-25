import { z } from "zod";
import { BYTES_PER_SECOND } from "../audio/plan";
import type { RecogniserId, Word } from "../types";
import { reasonForStatus, RecogniserError } from "./types";

/** Two unrelated models behind one API: OpenAI's Whisper large-v2 and Deepgram's own Nova-3. */
export const MODELS: Readonly<Record<RecogniserId, string>> = { a: "whisper-large", b: "nova-3" };

const reply = z.object({
  results: z.object({
    channels: z.array(z.object({
      alternatives: z.array(z.object({
        words: z.array(z.object({
          word: z.string(), punctuated_word: z.string().optional(),
          start: z.number(), end: z.number(), confidence: z.number(),
        })),
      })).min(1),
    })).min(1),
  }),
});

const SLACK = 2;

/** Words in order, inside the audio. Times a little off are pulled in, and times that make no sense refuse the reply. */
export function parseWords(id: RecogniserId, raw: unknown, seconds: number): Word[] {
  const parsed = reply.safeParse(raw);
  const words = parsed.success ? parsed.data.results.channels[0]?.alternatives[0]?.words : undefined;
  if (!words) throw new RecogniserError(id, "bad_response", "no word timestamps");
  if (words.some((w) => w.start < -SLACK || w.start > seconds + SLACK || w.end > seconds + 2 * SLACK)) {
    throw new RecogniserError(id, "bad_response", "word times outside the audio");
  }
  const inside = (t: number) => Math.min(Math.max(t, 0), seconds);
  return words
    .map((w) => ({ text: w.punctuated_word ?? w.word, start: inside(w.start), end: inside(Math.max(w.start, w.end)), confidence: w.confidence }))
    .sort((x, y) => x.start - y.start);
}

export function requestUrl(id: RecogniserId): string {
  // mip_opt_out keeps the audio out of Deepgram's model improvement program.
  const query = new URLSearchParams({ model: MODELS[id], language: "en", punctuate: "true", mip_opt_out: "true" });
  return `https://api.deepgram.com/v1/listen?${query}`;
}

export async function transcribe(
  id: RecogniserId, wav: Uint8Array<ArrayBuffer>, apiKey: string, timeout = 130_000,
): Promise<{ words: Word[]; raw: unknown }> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(requestUrl(id), {
        method: "POST", body: wav, signal: AbortSignal.timeout(timeout),
        headers: { Authorization: `Token ${apiKey}`, "Content-Type": "audio/wav" },
      });
      if (!response.ok) {
        await response.body?.cancel();
        throw new RecogniserError(id, reasonForStatus(response.status), String(response.status));
      }
      const raw: unknown = await response.json();
      return { words: parseWords(id, raw, (wav.byteLength - 44) / BYTES_PER_SECOND), raw };
    } catch (error) {
      const failure = error instanceof RecogniserError ? error
        : new RecogniserError(id, error instanceof DOMException && error.name === "TimeoutError" ? "timeout" : "unavailable", "network");
      // A 429 goes back to the caller. Retrying at once would only hit the limit again.
      if (attempt >= 1 || failure.reason === "unauthorised" || failure.reason === "bad_response" || failure.reason === "rate_limited") throw failure;
    }
  }
}
