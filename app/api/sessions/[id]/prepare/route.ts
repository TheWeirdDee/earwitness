import { createReadStream, createWriteStream } from "node:fs";
import { mkdtemp, open, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { del, get, put } from "@vercel/blob";
import { MAX_SECONDS, planParts, sameLength } from "@/lib/audio/plan";
import { peaksFromPcm } from "@/lib/audio/peaks";
import { convert, pcmSeconds, UnreadableAudio } from "@/lib/audio/prepare";
import { giveBack, takeMinutes } from "@/lib/server/budget";
import { once } from "@/lib/server/once";
import { fail, failWith, ok } from "@/lib/server/respond";
import { SESSION_ID, type Manifest } from "@/lib/schema";
import { create, deleteSession, exists, findOriginal, openSession, paths } from "@/lib/server/store";

export const maxDuration = 300;

const PRIVATE = { access: "private", allowOverwrite: true, addRandomSuffix: false, cacheControlMaxAge: 60 } as const;

export async function POST(_: Request, { params }: RouteContext<"/api/sessions/[id]/prepare">) {
  const { id } = await params;
  return SESSION_ID.test(id) ? once(`prepare ${id}`, () => prepare(id)) : fail({ error: "gone" });
}

/** Turns the upload into what the models hear and what the reviewer plays, then deletes the upload. */
async function prepare(id: string): Promise<Response> {
  const began = performance.now();
  const dir = await mkdtemp(path.join(tmpdir(), "earwitness-"));
  let counted = 0;
  try {
    const original = await findOriginal(id);
    const ready = await openSession(id);
    if (ready.state === "gone") return fail({ error: "gone" });
    if (ready.state === "ok") {
      // Another server may be a moment away from checking that the upload is still there, and would take its absence
      // for a deleted session. So whoever wrote the manifest deletes the upload, and comparing clears up after a crash.
      return ok({ prepared: true });
    }
    const blob = original ? await get(original, { access: "private" }) : null;
    if (!original || !blob || blob.statusCode !== 200) return fail({ error: "gone" });

    const input = path.join(dir, "input"), pcm = path.join(dir, "audio.pcm"), playback = path.join(dir, "playback.m4a");
    await pipeline(Readable.from(blob.stream), createWriteStream(input));
    // A file that can't be used is deleted here too. Nothing of a refused upload is kept.
    const refuse = async (error: "unreadable" | "too_long" | "over_budget") => {
      await deleteSession(id);
      return fail({ error });
    };
    let given: number | null;
    try {
      given = await convert(input, pcm, playback);
    } catch (error) {
      if (error instanceof UnreadableAudio) return await refuse("unreadable");
      throw error;
    }
    const seconds = await pcmSeconds(pcm);
    if (seconds < 0.5) return await refuse("unreadable");
    if (seconds > MAX_SECONDS) return await refuse("too_long");
    if (!(await takeMinutes(seconds / 60))) return await refuse("over_budget");
    counted = seconds / 60;

    const small = await readFile(playback), file = await open(pcm, "r");
    const peaks = await peaksFromPcm(file, seconds * 32000).finally(() => file.close());
    await Promise.all([
      put(paths.pcm(id), createReadStream(pcm), { ...PRIVATE, contentType: "application/octet-stream" }),
      put(paths.playback(id), small, { ...PRIVATE, contentType: "audio/mp4" }),
    ]);
    const days = /\/original-7d/.test(original) ? 7 : 1, now = Date.now();
    const first = await create(paths.manifest(id), {
      id, createdAt: new Date(now).toISOString(), expiresAt: new Date(now + days * 86_400_000).toISOString(),
      durationSeconds: seconds, ...(given !== null && given > seconds && !sameLength(seconds, given) ? { fileSeconds: given } : {}), parts: planParts(seconds), peaks: Buffer.from(peaks).toString("base64"),
      prepareSeconds: Math.round((performance.now() - began) / 1000),
    } satisfies Manifest);
    if (!first) {
      await giveBack(counted);
      // If that request is already past comparing, its copy for the models is gone and this one must go too.
      if (await exists(paths.session(id))) await del(paths.pcm(id));
      return ok({ prepared: true });
    }
    if (!(await exists(original))) {
      // Only deleting the session removes the upload before this line, so take back what was just written.
      await deleteSession(id);
      await giveBack(counted);
      return fail({ error: "gone" });
    }
    counted = 0;
    await del(original);
    return ok({ prepared: true });
  } catch (error) {
    await giveBack(counted);
    return failWith(error);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
