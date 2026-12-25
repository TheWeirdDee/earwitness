import { del } from "@vercel/blob";
import { stitch, type Chunk } from "@/lib/align/stitch";
import { fail, failWith, ok } from "@/lib/server/respond";
import { chunkSchema } from "@/lib/server/schema";
import { exists, openSession, paths, readJson, writeJson } from "@/lib/server/store";
import { buildSpans } from "@/lib/session/build";
import { labelSpans } from "@/lib/session/label";
import { RECOGNISERS } from "@/lib/session/names";
import type { Session } from "@/lib/types";

export const maxDuration = 300;

/** Joins the parts, marks every span, and deletes the audio sent to the recognisers. */
export async function POST(_: Request, { params }: RouteContext<"/api/sessions/[id]/finalize">) {
  try {
    const { id } = await params;
    const found = await openSession(id);
    if (found.state !== "ok") return fail({ error: "gone" });
    if (await exists(paths.session(id))) return ok({ ready: true });
    const { manifest } = found;
    const chunks = await Promise.all(manifest.parts.map((p) => readJson(paths.chunk(id, p.index), chunkSchema)));
    const complete = chunks.filter((c): c is Chunk => c !== null);
    if (complete.length !== chunks.length) return fail({ error: "not_ready" });

    const { a, b, speech } = stitch(complete);
    const { agreed, spans } = buildSpans(a, b, speech);
    await writeJson(paths.session(id), {
      id, source: "cloud", durationSeconds: manifest.durationSeconds, recognisers: RECOGNISERS, speech, agreed,
      spans: await labelSpans(spans, agreed, process.env.GROQ_API_KEY),
      expiresAt: manifest.expiresAt, createdAt: manifest.createdAt,
    } satisfies Session);
    await del([paths.pcm(id), ...manifest.parts.map((p) => paths.chunk(id, p.index))]);
    return ok({ ready: true });
  } catch (error) {
    return failWith(error);
  }
}
