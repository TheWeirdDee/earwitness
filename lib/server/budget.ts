import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { z } from "zod";

/** Each upload costs about a dozen writes, and the free plan has 2,000 a month. */
const DEFAULT_MINUTES = 300, UPLOADS = 60;
const schema = z.object({ minutes: z.number(), uploads: z.number().default(0) });
type Used = z.infer<typeof schema>;
const today = () => `budget/${new Date().toISOString().slice(0, 10)}.json`;

function limit(): number {
  const set = Number(process.env.DAILY_MINUTE_BUDGET);
  return Number.isFinite(set) && set > 0 ? set : DEFAULT_MINUTES;
}

async function used(): Promise<Used & { etag: string | null }> {
  const found = await get(today(), { access: "private", useCache: false });
  if (!found || found.statusCode !== 200) return { minutes: 0, uploads: 0, etag: null };
  return { ...schema.parse(await new Response(found.stream).json()), etag: found.blob.etag };
}

export async function hasBudget(): Promise<boolean> {
  const { minutes, uploads } = await used();
  return minutes < limit() && uploads < UPLOADS;
}

/** Changes today's totals, or says no when they would go over. A clash with another request is tried again. */
async function spend(minutes: number, uploads: number): Promise<boolean> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const now = await used(), next: Used = { minutes: Math.max(0, now.minutes + minutes), uploads: now.uploads + uploads };
    if ((minutes > 0 && next.minutes > limit()) || (uploads > 0 && next.uploads > UPLOADS)) return false;
    try {
      await put(today(), JSON.stringify(next), {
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

export const takeMinutes = (minutes: number) => spend(minutes, 0);
export const takeUpload = () => spend(0, 1);

/** For audio that was counted and then never sent to a recogniser. */
export async function giveBack(minutes: number): Promise<void> {
  if (minutes > 0) await spend(-minutes, 0).catch(() => false);
}
