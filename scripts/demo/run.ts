/** Sends a recording through a running Earwitness and saves the session: pnpm session <live|local> <file> <out folder> */
import { randomBytes } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { upload } from "@vercel/blob/client";
import { z } from "zod";
import { UPLOAD_TYPES } from "../../lib/api";
import { MAX_SECONDS, PART_SECONDS } from "../../lib/audio/plan";
import { convert } from "../../lib/audio/prepare";
import { sessionSchema } from "../../lib/server/schema";

/** What the site answers is checked before it is used, like any other input. */
const listening = z.object({ state: z.literal("listening"), parts: z.array(z.unknown()).min(1).max(MAX_SECONDS / PART_SECONDS) });
const finished = z.object({ state: z.literal("ready"), session: sessionSchema, peaks: z.base64() });

const [where, file = "", out = ""] = process.argv.slice(2);
const site = where === "live" ? "https://earwitness-three.vercel.app" : "http://localhost:3000";
const began = performance.now();
const took = () => `${((performance.now() - began) / 1000).toFixed(0)} s`;
const id = randomBytes(16).toString("hex"), extension = path.extname(file).slice(1).toLowerCase();
const api = `${site}/api/sessions/${id}`;
const timings: Record<string, string> = {};
const stage = (name: string) => { timings[name] = took(); console.log(`${name} at ${took()}`); };

/** Tries again after a dropped connection or a busy recogniser. */
async function steady<T>(step: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await step();
    } catch (error) {
      if (attempt >= 5) throw error;
      console.log("  no luck, trying again");
      await new Promise((r) => setTimeout(r, 10_000 * (attempt + 1)));
    }
  }
}

const post = (url: string) => steady(async () => {
  const response = await fetch(url, { method: "POST", signal: AbortSignal.timeout(305_000) });
  await response.body?.cancel();
  if (!response.ok) throw new Error(`The site answered ${response.status}`);
});
const state = () => steady(async (): Promise<unknown> => (await fetch(api, { cache: "no-store" })).json());

const type = UPLOAD_TYPES[extension] ?? "audio/mpeg";
const bytes = await readFile(file);
await steady(() => upload(`s/${id}/original-1d.${extension}`, new Blob([bytes], { type }), {
  access: "private", handleUploadUrl: `${site}/api/upload`, multipart: true, contentType: type,
}));
stage("uploaded");
await post(`${api}/prepare`);
stage("prepared");
const queue = listening.parse(await state()).parts.map((_, i) => i);
await Promise.all([1, 2, 3].map(async () => {
  for (let n = queue.shift(); n !== undefined; n = queue.shift()) await post(`${api}/chunks/${n}`);
}));
stage("listened");
await post(`${api}/finalize`);
stage("compared");
const ready = finished.parse(await state());
await mkdir(out, { recursive: true });
await writeFile(path.join(out, "session.json"), JSON.stringify({ session: ready.session, peaks: ready.peaks, timings }));
// The same conversion the site does, made here from the file you already have.
const spare = path.join(out, "audio.pcm");
await convert(file, spare, path.join(out, "audio.m4a"));
await rm(spare);
await fetch(api, { method: "DELETE" });
const gone = (await fetch(api, { cache: "no-store" })).status === 410;
console.log(`Saved ${ready.session.spans.length} spans. ${gone ? "The site's copy is deleted." : "The site's copy may still be there."}`);
