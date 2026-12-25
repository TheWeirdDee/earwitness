import { del, list } from "@vercel/blob";
import { failWith, ok } from "@/lib/server/respond";
import { deleteSession, openSession } from "@/lib/server/store";

export const maxDuration = 300;
/** The longest anyone can choose is seven days. A day on top covers the upload, which is a little older than its session. */
const DAY = 86_400_000, LONGEST = 8 * DAY;

/** Once a day: erase expired sessions and uploads nobody finished. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  try {
    const oldest = new Map<string, number>();
    for (let cursor: string | undefined; ; ) {
      const page = await list({ prefix: "s/", cursor });
      for (const blob of page.blobs) {
        const id = blob.pathname.split("/")[1] ?? "";
        oldest.set(id, Math.min(oldest.get(id) ?? Infinity, blob.uploadedAt.getTime()));
      }
      if (!page.hasMore || !page.cursor) break;
      cursor = page.cursor;
    }
    let sessions = 0, failed = 0;
    for (const [id, since] of oldest) {
      try {
        const age = Date.now() - since, state = age > LONGEST ? "gone" : (await openSession(id)).state;
        if (state === "ok" || (state === "missing" && age <= DAY)) continue;
        await deleteSession(id);
        sessions++;
      } catch {
        // One session that won't go must not keep the others. The next sweep tries it again.
        failed++;
      }
    }
    const budgets = (await list({ prefix: "budget/" })).blobs.filter((b) => Date.now() - b.uploadedAt.getTime() > 2 * DAY);
    if (budgets.length > 0) await del(budgets.map((b) => b.pathname));
    return ok({ sessions, failed });
  } catch (error) {
    return failWith(error);
  }
}
