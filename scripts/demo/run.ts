/** Sends a recording through a running Earwitness and saves the session: pnpm session <site> <file> <out folder> */
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { upload } from "@vercel/blob/client";
import { UPLOAD_TYPES, type SessionState } from "../../lib/api";

const [site = "", file = "", out = ""] = process.argv.slice(2);
const began = performance.now();
const took = () => `${((performance.now() - began) / 1000).toFixed(0)} s`;
const id = randomBytes(16).toString("hex"), extension = path.extname(file).slice(1).toLowerCase();
const api = `${site}/api/sessions/${id}`;
const timings: Record<string, string> = {};
const stage = (name: string) => { timings[name] = took(); console.log(`${name} at ${took()}`); };

async function post(url: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, { method: "POST", signal: AbortSignal.timeout(305_000) });
    if (response.ok) return void (await response.body?.cancel());
    const reason = await response.text();
    console.log(`  ${response.status} ${reason.slice(0, 200)}`);
    if (attempt >= 3) throw new Error(`${url} failed`);
    await new Promise((r) => setTimeout(r, 10_000 * (attempt + 1)));
  }
}

const type = UPLOAD_TYPES[extension] ?? "audio/mpeg";
await upload(`s/${id}/original-1d.${extension}`, new Blob([await readFile(file)], { type }), {
  access: "private", handleUploadUrl: `${site}/api/upload`, multipart: true, contentType: type,
});
stage("uploaded");
await post(`${api}/prepare`);
stage("prepared");
const state = (await (await fetch(api)).json()) as SessionState;
if (state.state !== "listening") throw new Error(`Unexpected state: ${JSON.stringify(state).slice(0, 200)}`);
const queue = state.parts.map((p) => p.index);
await Promise.all([1, 2, 3].map(async () => {
  for (let n = queue.shift(); n !== undefined; n = queue.shift()) await post(`${api}/chunks/${n}`);
}));
stage(`listened to ${state.parts.length} parts`);
await post(`${api}/finalize`);
stage("compared");
const ready = (await (await fetch(api)).json()) as SessionState;
if (ready.state !== "ready") throw new Error("The session never became ready");
await mkdir(out, { recursive: true });
await writeFile(path.join(out, "session.json"), JSON.stringify({ session: ready.session, peaks: ready.peaks, timings }));
await writeFile(path.join(out, "audio.m4a"), new Uint8Array(await (await fetch(ready.audioUrl)).arrayBuffer()));
const { deleted } = (await (await fetch(api, { method: "DELETE" })).json()) as { deleted: number };
const after = await fetch(api);
console.log(`${ready.session.spans.length} spans, ${ready.session.agreed.length} agreed words. Deleted ${deleted} files, session now answers ${after.status}.`);
