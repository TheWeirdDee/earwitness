import type { SessionState } from "@/lib/api";
import { fail, failWith, ok } from "@/lib/server/respond";
import { progressSchema, SESSION_ID, sessionSchema } from "@/lib/server/schema";
import { deleteSession, exists, findOriginal, openSession, paths, readJson, signedUrl } from "@/lib/server/store";

export async function GET(_: Request, { params }: RouteContext<"/api/sessions/[id]">) {
  try {
    const { id } = await params;
    const found = await openSession(id);
    if (found.state === "gone") return fail({ error: "gone" });
    if (found.state === "missing") {
      return (await findOriginal(id)) ? ok({ state: "preparing" } satisfies SessionState) : fail({ error: "gone" });
    }
    const { manifest } = found;
    const session = await readJson(paths.session(id), sessionSchema);
    if (!session) {
      const done = await Promise.all(manifest.parts.map((p) => exists(paths.chunk(id, p.index))));
      return ok({
        state: "listening", parts: manifest.parts, done: manifest.parts.filter((_p, i) => done[i]).map((p) => p.index),
        prepareSeconds: manifest.prepareSeconds, durationSeconds: manifest.durationSeconds, peaks: manifest.peaks,
      } satisfies SessionState);
    }
    const progress = (await readJson(paths.progress(id), progressSchema)) ?? {};
    const secondsLeft = (Date.parse(manifest.expiresAt) - Date.now()) / 1000;
    return ok({
      state: "ready", peaks: manifest.peaks,
      session: { ...session, spans: session.spans.map((s) => ({ ...s, ...progress[s.id] })) },
      audioUrl: await signedUrl(paths.playback(id), Math.min(12 * 3600, secondsLeft)),
    } satisfies SessionState);
  } catch (error) {
    return failWith(error);
  }
}

export async function DELETE(_: Request, { params }: RouteContext<"/api/sessions/[id]">) {
  try {
    const { id } = await params;
    if (!SESSION_ID.test(id)) return fail({ error: "gone" });
    return ok({ deleted: await deleteSession(id) });
  } catch (error) {
    return failWith(error);
  }
}
