import { createReadStream, createWriteStream } from "node:fs";
import { mkdtemp, open, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { del, get, put } from "@vercel/blob";
import { MAX_SECONDS, planParts } from "@/lib/audio/plan";
import { peaksFromPcm } from "@/lib/audio/peaks";
import { convert, pcmSeconds } from "@/lib/audio/prepare";
import { takeBudget } from "@/lib/server/budget";
import { fail, failWith, ok } from "@/lib/server/respond";
import { SESSION_ID, type Manifest } from "@/lib/server/schema";
import { deleteSession, exists, findOriginal, paths, writeJson } from "@/lib/server/store";

export const maxDuration = 300;

const PRIVATE = { access: "private", allowOverwrite: true, addRandomSuffix: false, cacheControlMaxAge: 60 } as const;

export async function POST(_: Request, { params }: RouteContext<"/api/sessions/[id]/prepare">) {
  const { id } = await params;
  if (!SESSION_ID.test(id)) return fail({ error: "gone" });
  const began = performance.now();
  const dir = await mkdtemp(path.join(tmpdir(), "earwitness-"));
  try {
    if (await exists(paths.manifest(id))) return ok({ prepared: true });
    const original = await findOriginal(id);
    const blob = original ? await get(original, { access: "private" }) : null;
    if (!original || !blob || blob.statusCode !== 200) return fail({ error: "gone" });

    const input = path.join(dir, "input"), pcm = path.join(dir, "audio.pcm"), playback = path.join(dir, "playback.m4a");
    await pipeline(Readable.from(blob.stream), createWriteStream(input));
    // A file that can't be used is deleted here too. Nothing of a refused upload is kept.
    const refuse = async (error: "unreadable" | "too_long" | "over_budget") => {
      await deleteSession(id);
      return fail({ error });
    };
    try {
      await convert(input, pcm, playback);
    } catch {
      return await refuse("unreadable");
    }
    const seconds = await pcmSeconds(pcm);
    if (seconds < 0.5) return await refuse("unreadable");
    if (seconds > MAX_SECONDS) return await refuse("too_long");
    if (!(await takeBudget(seconds / 60))) return await refuse("over_budget");

    const file = await open(pcm, "r");
    const peaks = await peaksFromPcm(file, seconds * 32000).finally(() => file.close());
    await Promise.all([
      put(paths.pcm(id), createReadStream(pcm), { ...PRIVATE, contentType: "application/octet-stream" }),
      put(paths.playback(id), await readFile(playback), { ...PRIVATE, contentType: "audio/mp4" }),
    ]);
    const days = /\/original-7d/.test(original) ? 7 : 1, now = Date.now();
    await writeJson(paths.manifest(id), {
      id, createdAt: new Date(now).toISOString(), expiresAt: new Date(now + days * 86_400_000).toISOString(),
      durationSeconds: seconds, parts: planParts(seconds), peaks: Buffer.from(peaks).toString("base64"),
      prepareSeconds: Math.round((performance.now() - began) / 1000),
    } satisfies Manifest);
    await del(original);
    return ok({ prepared: true });
  } catch (error) {
    return failWith(error);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
