import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import ffmpegPath from "ffmpeg-static";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { asWav, convert, UnreadableAudio } from "@/lib/audio/prepare";
import { methodNote } from "@/lib/export/text";
import type { Session } from "@/lib/types";

/** A stand-in for the file store, with the same rules about overwriting. It costs nothing to break. */
const store = vi.hoisted(() => {
  class BlobError extends Error {}
  class BlobNotFoundError extends BlobError {}
  class BlobPreconditionFailedError extends BlobError {}
  const files = new Map<string, { data: Buffer; etag: string }>(), hooks = { beforePut: null as null | ((path: string) => void) };
  let version = 0;
  const bytesOf = async (body: unknown): Promise<Buffer> => {
    if (typeof body === "string") return Buffer.from(body);
    if (body instanceof Uint8Array) return Buffer.from(body);
    const parts: Buffer[] = [];
    for await (const part of body as AsyncIterable<Buffer>) parts.push(Buffer.from(part));
    return Buffer.concat(parts);
  };
  return {
    files, hooks, BlobError, BlobNotFoundError, BlobPreconditionFailedError,
    put: async (path: string, body: unknown, options: { allowOverwrite?: boolean; ifMatch?: string }) => {
      const data = await bytesOf(body);
      hooks.beforePut?.(path);
      const held = files.get(path);
      if (options.ifMatch && held?.etag !== options.ifMatch) throw new BlobPreconditionFailedError("changed");
      if (held && !options.allowOverwrite) throw new BlobError("already exists");
      files.set(path, { data, etag: String(++version) });
    },
    get: async (path: string) => {
      const held = files.get(path);
      return held ? { statusCode: 200, stream: new Response(new Uint8Array(held.data)).body, blob: { etag: held.etag } } : null;
    },
    head: async (path: string) => {
      if (!files.has(path)) throw new BlobNotFoundError("none");
      return {};
    },
    del: async (paths: string | string[]) => { for (const p of [paths].flat()) files.delete(p); },
    list: async ({ prefix }: { prefix: string }) => ({ blobs: [...files.keys()].filter((p) => p.startsWith(prefix)).map((pathname) => ({ pathname, uploadedAt: new Date() })), hasMore: false }),
    issueSignedToken: async ({ pathname }: { pathname: string }) => pathname,
    presignUrl: async (pathname: string) => ({ presignedUrl: `https://store.test/${pathname}` }),
  };
});
vi.mock("@vercel/blob", () => store);

const { POST: prepare } = await import("@/app/api/sessions/[id]/prepare/route");
const { POST: listen } = await import("@/app/api/sessions/[id]/chunks/[n]/route");
const { POST: finalize } = await import("@/app/api/sessions/[id]/finalize/route");
const { PATCH: decide } = await import("@/app/api/sessions/[id]/decisions/route");
const { GET: read, DELETE: erase } = await import("@/app/api/sessions/[id]/route");
const { GET: sweep } = await import("@/app/api/cron/sweep/route");
const { GET: room, POST: pass } = await import("@/app/api/upload/route");

const id = "0123456789abcdef0123456789abcdef", original = `s/${id}/original-1d-xyz.wav`;
const asked = new Request("https://earwitness.test"), at = { params: Promise.resolve({ id }) }, first = { params: Promise.resolve({ id, n: "0" }) };
const names = () => [...store.files.keys()].map((p) => p.replace(`s/${id}/`, "")).filter((p) => !p.startsWith("budget/")).sort();
const minutes = () => {
  const [day] = [...store.files].filter(([p]) => p.startsWith("budget/"));
  return day ? (JSON.parse(day[1].data.toString()) as { minutes: number }).minutes : 0;
};
const upload = (data: Uint8Array) => store.files.set(original, { data: Buffer.from(data), etag: "0" });

/** Two seconds of a quiet tone. */
const tone = asWav(new Uint8Array(new Int16Array(32000).map((_, i) => Math.round(900 * Math.sin(i / 9))).buffer));
const calls = { deepgram: 0 };
/** A minute of sound as an M4A with its index first, so it still opens, and still says one minute, when the rest is damaged. */
async function minuteOfSound(): Promise<Buffer> {
  const folder = await mkdtemp(path.join(tmpdir(), "earwitness-test-")), file = path.join(folder, "minute.m4a");
  execFileSync(ffmpegPath ?? "ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "anoisesrc=d=60:a=0.1:r=16000:seed=7", "-c:a", "aac", "-b:a", "48k", "-movflags", "+faststart", file]);
  const bytes = await readFile(file);
  await rm(folder, { recursive: true });
  return bytes;
}

beforeEach(() => {
  store.files.clear();
  store.hooks.beforePut = null;
  calls.deepgram = 0;
  vi.stubEnv("GROQ_API_KEY", "");
  vi.stubGlobal("fetch", async (url: string, init?: { headers?: Record<string, string> }) => {
    if (url.startsWith("https://store.test/")) {
      const held = store.files.get(url.slice("https://store.test/".length)), [from = 0, to = 0] = (init?.headers?.["Range"] ?? "").match(/\d+/g)?.map(Number) ?? [];
      return held ? new Response(new Uint8Array(held.data.subarray(from, to + 1)), { status: 206 }) : new Response("", { status: 404 });
    }
    calls.deepgram++;
    const word = url.includes("nova") ? "fuel" : "shoes";
    return Response.json({ results: { channels: [{ alternatives: [{ words: [{ word, start: 0.2, end: 0.9, confidence: 0.8 }] }] }] } });
  });
});

describe("handing out an upload pass", () => {
  const ask = (pathname: string) => pass(new Request("https://earwitness.test/api/upload", {
    method: "POST", body: JSON.stringify({ type: "blob.generate-client-token", payload: { pathname, multipart: false, clientPayload: null } }),
  }));
  const good = `s/${id}/original-1d.mp3`, day = `budget/${new Date().toISOString().slice(0, 10)}.json`;
  const spent = (used: object) => store.files.set(day, { data: Buffer.from(JSON.stringify(used)), etag: "b" });
  const says = async (answer: Response) => [answer.status, await answer.json()];
  beforeEach(() => vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_teststore_secret"));

  it("gives one for a recording, and counts it", async () => {
    expect((await room()).status).toBe(200);
    const answer = await ask(good);
    expect([answer.status, await answer.json()]).toEqual([200, { type: "blob.generate-client-token", clientToken: expect.stringMatching(/^vercel_blob_client_teststore_/) as string }]);
    expect(JSON.parse(store.files.get(day)?.data.toString() ?? "{}")).toEqual({ minutes: 0, uploads: 1 });
  });
  it.each([
    ["the finished session", `s/${id}/session.json`], ["another folder", "budget/original-1d.mp3"], ["a file that isn't audio", `s/${id}/original-1d.exe`], ["a longer stay", `s/${id}/original-30d.mp3`],
  ])("gives none for %s", async (_, pathname) => {
    expect(await says(await ask(pathname))).toEqual([400, { error: "bad_request" }]);
    expect(store.files.size).toBe(0);
  });
  it("turns away what isn't a request for one", async () => {
    for (const body of ["not json", "null", "{}", JSON.stringify({ type: "blob.generate-client-token" })]) {
      expect((await pass(new Request("https://earwitness.test/api/upload", { method: "POST", body }))).status, body).toBe(400);
    }
  });
  it.each([["minutes", { minutes: 300, uploads: 1 }], ["uploads", { minutes: 1, uploads: 60 }]])("says the day is full when its %s are used up", async (_, used) => {
    spent(used);
    expect(await says(await room())).toEqual([429, { error: "over_budget" }]);
    expect(await says(await ask(good))).toEqual([429, { error: "over_budget" }]);
  });
  it("doesn't call a storage fault a full day", async () => {
    const { get } = store;
    store.get = async () => { throw new store.BlobError("the store is down"); };
    expect(await says(await room())).toEqual([500, { error: "failed" }]);
    expect(await says(await ask(good))).toEqual([500, { error: "failed" }]);
    store.get = get;
    store.hooks.beforePut = () => { throw new store.BlobError("the store is down"); };
    expect(await says(await ask(good))).toEqual([500, { error: "failed" }]);
  });
});

describe("preparing an upload", () => {
  it("counts the minutes once and deletes the upload, even when asked twice at the same time", async () => {
    upload(tone);
    const answers = await Promise.all([prepare(asked, at), prepare(asked, at)]);
    expect(answers.map((a) => a.status)).toEqual([200, 200]);
    expect(names()).toEqual(["audio.pcm", "manifest.json", "playback.m4a"]);
    expect(minutes()).toBeCloseTo(2 / 60, 2);
    expect((await prepare(asked, at)).status).toBe(200);
    expect(minutes()).toBeCloseTo(2 / 60, 2);
  });
  it("deletes an upload that an earlier try left behind", async () => {
    upload(tone);
    await prepare(asked, at);
    upload(tone);
    await prepare(asked, at);
    await listen(asked, first);
    await finalize(asked, at);
    expect(names()).not.toContain("original-1d-xyz.wav");
  });
  it("keeps the session when a second server asks at the worst moment", async () => {
    vi.resetModules();
    const { POST: elsewhere } = await import("@/app/api/sessions/[id]/prepare/route");
    upload(tone);
    // The manifest has just been written, and the server that wrote it hasn't looked for the upload yet.
    const { head } = store;
    let asks = 0;
    store.head = async (path: string) => {
      if (path === original && ++asks === 1) expect((await elsewhere(asked, at)).status).toBe(200);
      return head(path);
    };
    const answer = await prepare(asked, at);
    store.head = head;
    expect([asks, answer.status]).toEqual([1, 200]);
    expect(names()).toEqual(["audio.pcm", "manifest.json", "playback.m4a"]);
  });
  it("ends with one whole session and one charge when two servers prepare at once", async () => {
    vi.resetModules();
    const { POST: elsewhere } = await import("@/app/api/sessions/[id]/prepare/route");
    upload(tone);
    const answers = await Promise.all([prepare(asked, at), elsewhere(asked, at)]);
    expect(answers.map((a) => a.status)).toEqual([200, 200]);
    expect(names()).toEqual(["audio.pcm", "manifest.json", "playback.m4a"]);
    expect(minutes()).toBeCloseTo(2 / 60, 2);
  });
  it("gives the minutes back when storing fails, so another try can work", async () => {
    upload(tone);
    store.hooks.beforePut = (path) => { if (path.endsWith("audio.pcm")) throw new Error("the store is down"); };
    expect((await prepare(asked, at)).status).toBe(500);
    expect(minutes()).toBe(0);
    store.hooks.beforePut = null;
    expect((await prepare(asked, at)).status).toBe(200);
  });
  it("keeps the upload when the day's total can't be written, because that is not a full day", async () => {
    upload(tone);
    store.hooks.beforePut = (path) => { if (path.startsWith("budget/")) throw new store.BlobError("the store is down"); };
    const answer = await prepare(asked, at);
    expect([answer.status, await answer.json()]).toEqual([500, { error: "failed" }]);
    expect(names()).toEqual(["original-1d-xyz.wav"]);
    store.hooks.beforePut = null;
    expect((await prepare(asked, at)).status).toBe(200);
  });
  it("turns an upload away, and deletes it, only when the day really is full", async () => {
    upload(tone);
    store.files.set(`budget/${new Date().toISOString().slice(0, 10)}.json`, { data: Buffer.from(JSON.stringify({ minutes: 300, uploads: 9 })), etag: "b" });
    const answer = await prepare(asked, at);
    expect([answer.status, await answer.json()]).toEqual([429, { error: "over_budget" }]);
    expect(names()).toEqual([]);
  });
  it("tells a full disk from a file that isn't audio", async () => {
    const folder = await mkdtemp(path.join(tmpdir(), "earwitness-test-")), good = path.join(folder, "good"), bad = path.join(folder, "bad"), nowhere = path.join(folder, "missing", "out");
    await Promise.all([writeFile(good, tone), writeFile(bad, "not audio at all")]);
    const failure = (input: string) => convert(input, nowhere, nowhere).then(() => null, (error: unknown) => error);
    expect(await failure(good)).not.toBeInstanceOf(UnreadableAudio);
    expect(await failure(good)).toBeInstanceOf(Error);
    expect(await failure(bad)).toBeInstanceOf(UnreadableAudio);
    await rm(folder, { recursive: true });
  });
  it.each([["a minute of noise", minuteOfSound], ["the phone interview", () => readFile("public/demo/phone/audio.m4a")]])("never takes damage inside %s for a fault of ours", async (_, sound) => {
    const file = await sound();
    let seed = 1;
    for (let i = Math.floor(file.length / 4); i < file.length; i++) file[i] = (seed = (seed * 48_271) % 2_147_483_647) & 255;
    upload(file);
    const answer = await prepare(asked, at);
    // Versions of ffmpeg differ in how much damage they put up with. Refused and deleted, or kept with its missing part known.
    if (answer.status === 422) return expect(names()).toEqual([]);
    expect(answer.status).toBe(200);
    const { durationSeconds, fileSeconds } = JSON.parse(store.files.get(`s/${id}/manifest.json`)?.data.toString() ?? "{}") as { durationSeconds: number; fileSeconds?: number };
    expect(fileSeconds).toBeGreaterThan(durationSeconds * 2);
  });
  it("says so when a file was cut off, and says nothing about a whole one", async () => {
    const file = await minuteOfSound(), session = async () => {
      await prepare(asked, at);
      await listen(asked, first);
      await finalize(asked, at);
      return ((await (await read(asked, at)).json()) as { session: Session }).session;
    };
    upload(file.subarray(0, Math.floor(file.length * 0.6)));
    const cut = await session();
    expect(cut.fileSeconds).toBeCloseTo(60, 0);
    expect(cut.durationSeconds).toBeLessThan(40);
    expect(methodNote(cut)).toContain("The file gave its length as 1 min");
    store.files.clear();
    upload(file);
    const whole = await session();
    expect([Math.round(whole.durationSeconds), whole.fileSeconds]).toEqual([60, undefined]);
    expect(methodNote(whole)).not.toContain("gave its length");
  });
  it("brings nothing back if the session is deleted while it works", async () => {
    upload(tone);
    store.hooks.beforePut = (path) => { if (path.endsWith("manifest.json")) store.files.clear(); };
    expect((await prepare(asked, at)).status).toBe(410);
    expect(names()).toEqual([]);
  });
  it.each([
    ["a playlist that points somewhere else", "#EXTM3U\n#EXT-X-TARGETDURATION:10\n#EXTINF:10,\nfile:///etc/passwd\n#EXT-X-ENDLIST\n"],
    ["a list of files", "ffconcat version 1.0\nfile /etc/passwd\n"], ["text", "not audio at all"],
  ])("refuses %s and keeps none of it", async (_, text) => {
    upload(Buffer.from(text));
    const answer = await prepare(asked, at);
    expect([answer.status, await answer.json()]).toEqual([422, { error: "unreadable" }]);
    expect(names()).toEqual([]);
    expect(minutes()).toBe(0);
  });
});

describe("the rest of a session", () => {
  const ready = async () => {
    upload(tone);
    await prepare(asked, at);
    await listen(asked, first);
    await finalize(asked, at);
  };
  const save = (body: unknown) => decide(new Request("https://earwitness.test", { method: "PATCH", body: JSON.stringify(body) }), at);
  const spans = () => (JSON.parse(store.files.get(`s/${id}/session.json`)?.data.toString() ?? "{}") as Session).spans;

  it("pays each recogniser once for a part, however often it is asked for", async () => {
    upload(tone);
    await prepare(asked, at);
    await Promise.all([listen(asked, first), listen(asked, first)]);
    await listen(asked, first);
    expect(calls.deepgram).toBe(2);
  });
  it("won't compare until every part is there", async () => {
    upload(tone);
    await prepare(asked, at);
    expect((await finalize(asked, at)).status).toBe(409);
  });
  it("deletes the models' copy of the audio after comparing, and finishes the job if it was cut short", async () => {
    await ready();
    expect(names()).toEqual(["manifest.json", "playback.m4a", "session.json"]);
    store.files.set(`s/${id}/audio.pcm`, { data: Buffer.from("left"), etag: "x" });
    expect((await finalize(asked, at)).status).toBe(200);
    expect(names()).not.toContain("audio.pcm");
  });
  it("keeps what two tabs save at once", async () => {
    await ready();
    const [span] = spans();
    expect(span).toBeDefined();
    const answers = await Promise.all([
      save({ [span?.id ?? ""]: { decision: { kind: "nothing_said" }, listenedSeconds: 1 } }), save({ [span?.id ?? ""]: { decision: { kind: "nothing_said" }, listenedSeconds: 7 } }),
    ]);
    expect(answers.map((a) => a.status)).toEqual([200, 200]);
    const state = (await (await read(asked, at)).json()) as { session: Session };
    expect(state.session.spans[0]).toMatchObject({ decision: { kind: "nothing_said" }, listenedSeconds: 7 });
  });
  it("turns away decisions about spans that aren't there", async () => {
    await ready();
    expect((await save({ s99: { decision: null, listenedSeconds: 1 } })).status).toBe(400);
    expect((await save({ s1: { decision: { kind: "typed", text: "" }, listenedSeconds: 1 } })).status).toBe(400);
  });
  it("leaves nothing after a delete, not even a late save", async () => {
    await ready();
    const name = spans()[0]?.id ?? "";
    store.hooks.beforePut = (path) => { if (path.endsWith("progress.json")) store.files.clear(); };
    expect((await save({ [name]: { decision: null, listenedSeconds: 1 } })).status).toBe(410);
    expect(names()).toEqual([]);
    store.hooks.beforePut = null;
    await ready();
    expect((await erase(asked, at)).status).toBe(200);
    expect(names()).toEqual([]);
    expect((await read(asked, at)).status).toBe(410);
  });
  it("closes an expired session at once, and the sweep erases it", async () => {
    vi.stubEnv("CRON_SECRET", "test");
    await ready();
    const file = `s/${id}/manifest.json`, manifest = JSON.parse(store.files.get(file)?.data.toString() ?? "{}") as object;
    const run = (secret: string) => sweep(new Request("https://earwitness.test", { headers: { authorization: `Bearer ${secret}` } }));
    expect(await (await run("test")).json()).toEqual({ sessions: 0, failed: 0 });
    store.files.set(file, { data: Buffer.from(JSON.stringify({ ...manifest, expiresAt: "2026-01-01T00:00:00.000Z" })), etag: "y" });
    expect((await read(asked, at)).status).toBe(410);
    expect((await run("wrong")).status).toBe(401);
    expect(await (await run("test")).json()).toEqual({ sessions: 1, failed: 0 });
    expect(names()).toEqual([]);
  });
});
