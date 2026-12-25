/**
 * Turns a saved run into a demo the site can open: tags every dispute, in batches the free tier allows,
 * and can cut out one passage as a demo of its own.
 * pnpm demo <run folder> <public folder> [from] [to]
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import ffmpeg from "ffmpeg-static";
import { labelSpans } from "../../lib/session/label";
import { PEAKS_PER_SECOND } from "../../lib/audio/constants";
import { PLAYBACK_RATE } from "../../lib/audio/prepare";
import { RECOGNISERS } from "../../lib/session/names";
import type { Session } from "../../lib/types";

const [from = "", to = "", first, last] = process.argv.slice(2);
interface Saved { session: Session; peaks: string; timings?: Record<string, string> }
const saved = JSON.parse(readFileSync(`${from}/session.json`, "utf8")) as Saved;
let { session } = saved, peaks = Buffer.from(saved.peaks, "base64");
const clip: string[] = [];

if (first !== undefined && last !== undefined) {
  const lo = Number(first), hi = Number(last);
  const inside = (x: { start: number; end: number }) => x.start >= lo && x.end <= hi;
  const from0 = (t: number) => Math.round((t - lo) * 1000) / 1000;
  const move = <T extends { start: number; end: number }>(x: T): T => ({ ...x, start: from0(x.start), end: from0(x.end) });
  const spans = session.spans.filter(inside);
  session = {
    ...session, durationSeconds: from0(hi), agreed: session.agreed.filter(inside).map(move),
    spans: spans.map((s, i) => ({ ...move(s), id: `s${i + 1}`, a: s.a.map((w) => move(w)), b: s.b.map((w) => move(w)) })),
    speech: session.speech.filter((s) => s.end > lo && s.start < hi).map((s) => move({ start: Math.max(lo, s.start), end: Math.min(hi, s.end) })),
  };
  peaks = peaks.subarray(Math.floor(lo * PEAKS_PER_SECOND), Math.ceil(hi * PEAKS_PER_SECOND));
  clip.push("-ss", String(lo), "-t", String(hi - lo));
}
if (session.spans.some((s) => s.kind === "disputed" && s.label === null)) {
  const spans = await labelSpans(session.spans, session.agreed, process.env.GROQ_API_KEY, { batches: Infinity, pause: 32_000 });
  session = { ...session, spans };
}
mkdirSync(to, { recursive: true });
session = { ...session, id: "demo", source: "demo", expiresAt: null, recognisers: { ...RECOGNISERS } };
writeFileSync(`${to}/session.json`, JSON.stringify({ session, peaks: peaks.toString("base64"), timings: saved.timings }));
execFileSync(ffmpeg ?? "ffmpeg", ["-v", "error", "-y", ...clip, "-i", `${from}/audio.m4a`, "-ac", "1", "-ar", String(PLAYBACK_RATE), "-c:a", "aac", "-b:a", "40k", "-movflags", "+faststart", `${to}/audio.m4a`]);
const untagged = session.spans.filter((s) => s.kind === "disputed" && s.label === null).length;
console.log(`${session.spans.length} spans, ${untagged} disputes left untagged`);
