import { fail, failWith, ok } from "@/lib/server/respond";
import { progressSchema } from "@/lib/server/schema";
import { openSession, paths, writeJson } from "@/lib/server/store";

export async function PATCH(request: Request, { params }: RouteContext<"/api/sessions/[id]/decisions">) {
  try {
    const { id } = await params;
    const body = progressSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return fail({ error: "bad_request" });
    const found = await openSession(id);
    if (found.state !== "ok") return fail({ error: "gone" });
    await writeJson(paths.progress(id), body.data);
    return ok({ saved: Object.keys(body.data).length });
  } catch (error) {
    return failWith(error);
  }
}
