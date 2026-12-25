import { BlobError, BlobNotFoundError, del, get, head, issueSignedToken, list, presignUrl, put } from "@vercel/blob";
import type { z } from "zod";
import { manifestSchema, SESSION_ID, type Manifest } from "../schema";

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

/** Writes a file that must not exist yet. False means another request got there first. */
export async function create(pathname: string, value: unknown): Promise<boolean> {
  try {
    await writeIfUnchanged(pathname, value, null);
    return true;
  } catch (error) {
    if (error instanceof BlobError && (await exists(pathname))) return false;
    throw error;
  }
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

async function filesOf(id: string): Promise<string[]> {
  const files: string[] = [];
  for (let cursor: string | undefined; ; ) {
    const page = await list({ prefix: paths.folder(id), cursor });
    files.push(...page.blobs.map((b) => b.pathname));
    if (!page.hasMore || !page.cursor) return files;
    cursor = page.cursor;
  }
}

/**
 * Deletes everything and looks again until nothing is left. The manifest goes first: a step that is still
 * running finds it missing after it writes, and clears up after itself.
 */
export async function deleteSession(id: string): Promise<number> {
  let removed = 0;
  for (let pass = 0; pass < 5; pass++) {
    const files = await filesOf(id), manifest = paths.manifest(id);
    if (files.length === 0) return removed;
    if (files.includes(manifest)) await del(manifest);
    const rest = files.filter((f) => f !== manifest);
    if (rest.length > 0) await del(rest);
    removed += files.length;
    if (pass > 0) await new Promise((r) => setTimeout(r, 400 * pass));
  }
  throw new Error("Some files of a session are still there after deleting it");
}

/** Whether the session was deleted while a step was still writing to it. */
export const wasDeleted = async (id: string) => !(await exists(paths.manifest(id)));

export type Lookup = { state: "ok"; manifest: Manifest } | { state: "missing" } | { state: "gone" };

/** An expired session closes at once, whenever the sweep next runs. */
export async function openSession(id: string): Promise<Lookup> {
  if (!SESSION_ID.test(id)) return { state: "gone" };
  const manifest = await readJson(paths.manifest(id), manifestSchema);
  if (!manifest) return { state: "missing" };
  return Date.parse(manifest.expiresAt) <= Date.now() ? { state: "gone" } : { state: "ok", manifest };
}
