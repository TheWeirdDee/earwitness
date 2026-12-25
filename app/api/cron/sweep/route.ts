import { del, list } from "@vercel/blob";
import { failWith, ok } from "@/lib/server/respond";
import { deleteSession, openSession } from "@/lib/server/store";

export const maxDuration = 300;
const DAY = 86_400_000;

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
    let sessions = 0;
    for (const [id, since] of oldest) {
      const found = await openSession(id);
      if (found.state === "gone" || (found.state === "missing" && Date.now() - since > DAY)) {
        await deleteSession(id);
        sessions++;
      }
    }
    const budgets = (await list({ prefix: "budget/" })).blobs.filter((b) => Date.now() - b.uploadedAt.getTime() > 2 * DAY);
    if (budgets.length > 0) await del(budgets.map((b) => b.pathname));
    return ok({ sessions });
  } catch (error) {
    return failWith(error);
  }
}
