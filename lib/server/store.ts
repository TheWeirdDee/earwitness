import { BlobNotFoundError, del, get, head, issueSignedToken, list, presignUrl, put } from "@vercel/blob";
import type { z } from "zod";
import { manifestSchema, SESSION_ID, type Manifest } from "./schema";

/**
 * Every session lives under s/{id}/. The free plan allows 2,000 writes a month, so audio is one
 * object read by byte range, and nothing is written twice without need.
 */
export const paths = {
  folder: (id: string) => `s/${id}/`,
  original: (id: string) => `s/${id}/original`,
  manifest: (id: string) => `s/${id}/manifest.json`,
  pcm: (id: string) => `s/${id}/audio.pcm`,
  playback: (id: string) => `s/${id}/playback.m4a`,
  chunk: (id: string, n: number) => `s/${id}/chunks/${n}.json`,
  session: (id: string) => `s/${id}/session.json`,
  progress: (id: string) => `s/${id}/progress.json`,
};

export async function readJson<T extends z.ZodType>(pathname: string, schema: T): Promise<z.infer<T> | null> {
  const found = await get(pathname, { access: "private", useCache: false });
  if (!found || found.statusCode !== 200) return null;
  return schema.parse(await new Response(found.stream).json());
}

export async function readVersioned<T extends z.ZodType>(pathname: string, schema: T): Promise<{ value: z.infer<T>; etag: string } | null> {
  const found = await get(pathname, { access: "private", useCache: false });
  if (!found || found.statusCode !== 200) return null;
  return { value: schema.parse(await new Response(found.stream).json()), etag: found.blob.etag };
}

/** Writes only over the version that was read, or only if there was none. Otherwise it throws. */
export async function writeIfUnchanged(pathname: string, value: unknown, etag: string | null): Promise<void> {
  await put(pathname, JSON.stringify(value), {
    access: "private", contentType: "application/json", addRandomSuffix: false, ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
  });
}

export async function writeJson(pathname: string, value: unknown): Promise<void> {
  await put(pathname, JSON.stringify(value), { access: "private", contentType: "application/json", allowOverwrite: true, addRandomSuffix: false });
}

export async function exists(pathname: string): Promise<boolean> {
  try {
    await head(pathname);
    return true;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return false;
    throw error;
  }
}

/** A link to one private object. The browser and range reads use it, and it dies with the clock. */
export async function signedUrl(pathname: string, seconds: number): Promise<string> {
  const validUntil = Date.now() + seconds * 1000;
  const token = await issueSignedToken({ pathname, operations: ["get"], validUntil });
  const { presignedUrl } = await presignUrl(token, { operation: "get", pathname, access: "private", validUntil });
  return presignedUrl;
}

export async function findOriginal(id: string): Promise<string | null> {
  const { blobs } = await list({ prefix: paths.original(id), limit: 1 });
  return blobs[0]?.pathname ?? null;
}

export async function deleteSession(id: string): Promise<number> {
  let removed = 0;
  for (let cursor: string | undefined; ; ) {
    const page = await list({ prefix: paths.folder(id), cursor });
    if (page.blobs.length > 0) await del(page.blobs.map((b) => b.pathname));
    removed += page.blobs.length;
    if (!page.hasMore || !page.cursor) return removed;
    cursor = page.cursor;
  }
}

export type Lookup = { state: "ok"; manifest: Manifest } | { state: "missing" } | { state: "gone" };

/** An expired session closes at once, whenever the sweep next runs. */
export async function openSession(id: string): Promise<Lookup> {
  if (!SESSION_ID.test(id)) return { state: "gone" };
  const manifest = await readJson(paths.manifest(id), manifestSchema);
  if (!manifest) return { state: "missing" };
  return Date.parse(manifest.expiresAt) <= Date.now() ? { state: "gone" } : { state: "ok", manifest };
}
