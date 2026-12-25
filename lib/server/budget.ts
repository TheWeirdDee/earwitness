import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { z } from "zod";

const DEFAULT_MINUTES = 300;
const schema = z.object({ minutes: z.number() });
const today = () => `budget/${new Date().toISOString().slice(0, 10)}.json`;

function limit(): number {
  const set = Number(process.env.DAILY_MINUTE_BUDGET);
  return Number.isFinite(set) && set > 0 ? set : DEFAULT_MINUTES;
}

async function used(): Promise<{ minutes: number; etag: string | null }> {
  const found = await get(today(), { access: "private", useCache: false });
  if (!found || found.statusCode !== 200) return { minutes: 0, etag: null };
  return { minutes: schema.parse(await new Response(found.stream).json()).minutes, etag: found.blob.etag };
}

export async function hasBudget(): Promise<boolean> {
  return (await used()).minutes < limit();
}

/** Takes minutes from today's budget, or says no. A clash with another upload is tried again. */
export async function takeBudget(minutes: number): Promise<boolean> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const now = await used();
    if (now.minutes + minutes > limit()) return false;
    try {
      await put(today(), JSON.stringify({ minutes: now.minutes + minutes }), {
        access: "private", contentType: "application/json", addRandomSuffix: false,
        ...(now.etag ? { allowOverwrite: true, ifMatch: now.etag } : { allowOverwrite: false }),
      });
      return true;
    } catch (error) {
      if (now.etag && !(error instanceof BlobPreconditionFailedError)) throw error;
    }
  }
  return false;
}
