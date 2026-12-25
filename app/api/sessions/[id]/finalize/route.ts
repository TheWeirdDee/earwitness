import { del } from "@vercel/blob";
import { stitch, type Chunk } from "@/lib/align/stitch";
import { once } from "@/lib/server/once";
import { fail, failWith, ok } from "@/lib/server/respond";
import { chunkSchema } from "@/lib/schema";
import { create, deleteSession, exists, findOriginal, openSession, paths, readJson, wasDeleted } from "@/lib/server/store";
import { buildSpans } from "@/lib/session/build";
import { labelSpans } from "@/lib/session/label";
import { RECOGNISERS } from "@/lib/session/names";
import type { Session } from "@/lib/types";

export const maxDuration = 300;

/** Joins the parts, marks every span, and deletes the audio sent to the recognisers. */
export async function POST(_: Request, { params }: RouteContext<"/api/sessions/[id]/finalize">) {
  const { id } = await params;
  return once(`finalize ${id}`, () => compare(id));
}

async function compare(id: string): Promise<Response> {
  try {
    const found = await openSession(id);
    if (found.state !== "ok") return fail({ error: "gone" });
    const { manifest } = found, used = [paths.pcm(id), ...manifest.parts.map((p) => paths.chunk(id, p.index))];
    if (await exists(paths.session(id))) {
      // Asked again. The earlier try may have stopped before it cleared up, and deleting twice does no harm.
      await del(used);
      return ok({ ready: true });
    }
    const chunks = await Promise.all(manifest.parts.map((p) => readJson(paths.chunk(id, p.index), chunkSchema)));
    const complete = chunks.filter((c): c is Chunk => c !== null);
    if (complete.length !== chunks.length) return fail({ error: "not_ready" });

    const { a, b, speech } = stitch(complete);
    const { agreed, spans } = buildSpans(a, b, speech);
    await create(paths.session(id), {
      id, source: "cloud", durationSeconds: manifest.durationSeconds, fileSeconds: manifest.fileSeconds, recognisers: RECOGNISERS, speech, agreed,
      spans: await labelSpans(spans, agreed, process.env.GROQ_API_KEY),
      expiresAt: manifest.expiresAt, createdAt: manifest.createdAt,
    } satisfies Session);
    if (await wasDeleted(id)) {
      await deleteSession(id);
      return fail({ error: "gone" });
    }
    // The upload is normally gone by now. This catches one left by a server that stopped halfway through preparing.
    const left = await findOriginal(id);
    await del(left ? [...used, left] : used);
    return ok({ ready: true });
  } catch (error) {
    return failWith(error);
  }
}
