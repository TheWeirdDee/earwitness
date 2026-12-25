import { BlobError, BlobPreconditionFailedError, del } from "@vercel/blob";
import { fail, failWith, ok } from "@/lib/server/respond";
import { progressSchema, sessionSchema } from "@/lib/server/schema";
import { openSession, paths, readJson, readVersioned, wasDeleted, writeIfUnchanged } from "@/lib/server/store";
import { fits, merge } from "@/lib/session/progress";
import type { SpanKind } from "@/lib/types";

const MAX_BODY = 2_000_000, CLASHES = 5;

/** A finished session's spans never change, so one read of them serves every save this instance sees. */
const known = new Map<string, ReadonlyMap<string, SpanKind>>();

async function kindsOf(id: string): Promise<ReadonlyMap<string, SpanKind> | null> {
  const held = known.get(id);
  if (held) return held;
  const session = await readJson(paths.session(id), sessionSchema);
  if (!session) return null;
  const kinds = new Map(session.spans.map((s) => [s.id, s.kind]));
  if (known.size > 50) known.clear();
  known.set(id, kinds);
  return kinds;
}

/** Adds these changes to what is stored. Two tabs saving at once both keep their work. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/sessions/[id]/decisions">) {
  try {
    const { id } = await params;
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return fail({ error: "bad_request" });
    const body = progressSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return fail({ error: "bad_request" });
    const found = await openSession(id);
    if (found.state !== "ok") return fail({ error: "gone" });
    const kinds = await kindsOf(id);
    if (!kinds) return fail({ error: "not_ready" });
    if (!fits(body.data, kinds)) return fail({ error: "bad_request" });

    for (let attempt = 0; ; attempt++) {
      const stored = await readVersioned(paths.progress(id), progressSchema);
      const progress = merge(stored?.value ?? {}, body.data);
      try {
        await writeIfUnchanged(paths.progress(id), progress, stored?.etag ?? null);
        if (await wasDeleted(id)) {
          await del(paths.progress(id));
          return fail({ error: "gone" });
        }
        return ok({ progress });
      } catch (error) {
        // Somebody else saved first. Read theirs and add these on top of it.
        const clash = error instanceof BlobPreconditionFailedError || (!stored && error instanceof BlobError);
        if (!clash || attempt >= CLASHES) throw error;
      }
    }
  } catch (error) {
    return failWith(error);
  }
}
