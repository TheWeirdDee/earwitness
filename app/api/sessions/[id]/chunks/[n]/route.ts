import { del } from "@vercel/blob";
import { byteRange } from "@/lib/audio/plan";
import { asWav } from "@/lib/audio/prepare";
import { once } from "@/lib/server/once";
import { fail, failWith, ok } from "@/lib/server/respond";
import { create, exists, openSession, paths, signedUrl, wasDeleted } from "@/lib/server/store";
import { listen } from "@/lib/session/part";

export const maxDuration = 300;

/** One part, both recognisers and the voice detector. Asking again for a finished part does nothing. */
export async function POST(_: Request, { params }: RouteContext<"/api/sessions/[id]/chunks/[n]">) {
  const { id, n } = await params;
  return once(`part ${id} ${n}`, () => hear(id, n));
}

async function hear(id: string, n: string): Promise<Response> {
  try {
    const found = await openSession(id);
    if (found.state !== "ok") return fail({ error: "gone" });
    const part = found.manifest.parts.find((p) => String(p.index) === n);
    if (!part) return fail({ error: "bad_request" });
    if (await exists(paths.chunk(id, part.index))) return ok({ part: part.index });

    const { from, length } = byteRange(part);
    const audio = await fetch(await signedUrl(paths.pcm(id), 600), { headers: { Range: `bytes=${from}-${from + length - 1}` } });
    if (audio.status !== 206) {
      await audio.body?.cancel();
      // The audio goes once everything is compared, so a late request for a part has nothing to do.
      return (await exists(paths.session(id))) ? ok({ part: part.index }) : fail({ error: "failed" });
    }
    const wav = asWav(new Uint8Array(await audio.arrayBuffer()));
    const key = process.env.DEEPGRAM_API_KEY ?? "";
    await create(paths.chunk(id, part.index), await listen(wav, part.start, { a: key, b: key }));
    if (await wasDeleted(id)) {
      await del(paths.chunk(id, part.index));
      return fail({ error: "gone" });
    }
    return ok({ part: part.index });
  } catch (error) {
    return failWith(error);
  }
}
