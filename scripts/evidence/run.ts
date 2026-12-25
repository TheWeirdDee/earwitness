/**
 * pnpm evidence: measures Earwitness against human transcripts and writes public/evidence/results.json.
 * Raw recogniser output is kept in internal/evidence, so a second run costs nothing. Delete it to start clean.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import ffmpegPath from "ffmpeg-static";
import { overlap } from "../../lib/align/spans";
import type { Chunk } from "../../lib/align/stitch";
import { asWav } from "../../lib/audio/prepare";
import { evidenceSchema, type Evidence } from "../../lib/evidence";
import { RecogniserError } from "../../lib/recognisers/types";
import { buildSpans } from "../../lib/session/build";
import { disputesOf, guard } from "../../lib/session/label";
import { RECOGNISERS } from "../../lib/session/names";
import { listen } from "../../lib/session/part";
import { coveredSeconds, textOf } from "../../lib/session/settle";
import { SORTER_MODEL, sortDisputes } from "../../lib/sorter/sorter";
import type { Session, Span, Word } from "../../lib/types";
import { DATA, loadDataset, type Clip } from "./dataset";
import { score, type ScoredError } from "./score";

const ffmpeg = ffmpegPath ?? "ffmpeg", CACHE = "internal/evidence", RATE = 16000;
const GAP = 1, PAUSE = 10, QUIETER = 25, SUBSET = 10;
const key = process.env.DEEPGRAM_API_KEY ?? "";
mkdirSync(CACHE, { recursive: true });

function pcmOf(file: string, filter: string[] = []): Buffer {
  return execFileSync(ffmpeg, ["-v", "error", "-i", file, ...filter, "-ac", "1", "-ar", String(RATE), "-f", "s16le", "-"], { maxBuffer: 1 << 30 });
}
const seconds = (pcm: Buffer) => pcm.length / 2 / RATE;

/** A steady hush at about -65 dB, the same every run. Pure digital silence never happens in a room. */
function roomTone(length: number): Buffer {
  const out = Buffer.alloc(Math.round(length * RATE) * 2);
  let state = 20261225, low = 0;
  for (let i = 0; i < out.length; i += 2) {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    low = low * 0.9 + (state / 2_147_483_648 - 0.5) * 60;
    out.writeInt16LE(Math.round(low), i);
  }
  return out;
}

async function heard(name: string, pcm: Buffer): Promise<Chunk> {
  const file = `${CACHE}/${name}.json`;
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8")) as Chunk;
  for (let attempt = 0; ; attempt++) {
    try {
      const chunk = await listen(asWav(pcm), 0, { a: key, b: key });
      writeFileSync(file, JSON.stringify(chunk));
      console.log(`  ${name}: ${chunk.a.length} and ${chunk.b.length} words`);
      return chunk;
    } catch (error) {
      if (attempt >= 4) throw error;
      await new Promise((r) => setTimeout(r, 8000 * (attempt + 1)));
    }
  }
}

interface Placed extends Clip { from: number; to: number }

/** One speaker's clips joined with a second of room tone, so a file is like a short recording. */
function join(clips: Clip[], filter: string[] = [], pauseAfter = -1): { pcm: Buffer; placed: Placed[]; pause: { from: number; to: number } | null } {
  const parts: Buffer[] = [], placed: Placed[] = [];
  let at = 0, pause: { from: number; to: number } | null = null;
  const add = (part: Buffer) => {
    parts.push(part);
    at += seconds(part);
  };
  clips.forEach((clip, i) => {
    const from = at;
    add(pcmOf(`${DATA}/wav/${clip.id}.wav`, filter));
    placed.push({ ...clip, from, to: at });
    if (i === pauseAfter) {
      const start = at;
      add(roomTone(PAUSE));
      pause = { from: start, to: at };
    } else add(roomTone(GAP));
  });
  return { pcm: Buffer.concat(parts), placed, pause };
}

const middle = (w: { start: number; end: number }) => (w.start + w.end) / 2;
const during = (words: readonly Word[], from: number, to: number) => words.filter((w) => middle(w) >= from && middle(w) < to);

/** A wrong or extra word is caught if it sits in a flagged span. A missing one is caught if a span fills its gap. */
function isCaught(error: ScoredError, spans: readonly Span[]): boolean {
  const slack = error.kind === "missing" ? 0.1 : 0.01;
  return spans.some((s) => error.kind === "missing"
    ? s.start <= error.to + slack && s.end >= error.from - slack
    : (error.from + error.to) / 2 >= s.start - slack && (error.from + error.to) / 2 <= s.end + slack);
}

/** The commit this ran at, read from .git itself. */
function commit(): string {
  const head = readFileSync(".git/HEAD", "utf8").trim(), ref = head.startsWith("ref: ") ? head.slice(5) : null;
  if (ref === null) return head;
  if (existsSync(`.git/${ref}`)) return readFileSync(`.git/${ref}`, "utf8").trim();
  return readFileSync(".git/packed-refs", "utf8").split("\n").find((line) => line.endsWith(` ${ref}`))?.split(" ")[0] ?? "unknown";
}

const clips = await loadDataset();
const speakers = [...new Set(clips.map((c) => c.speaker))].map((speaker) => ({ speaker, clips: clips.filter((c) => c.speaker === speaker) }));
console.log(`${clips.length} clips from ${speakers.length} speakers`);

const accented: Evidence["accented"] = {
  clips: clips.length, speakers: speakers.length, seconds: 0, flaggedSeconds: 0, errors: 0, caught: 0,
  a: { errors: 0, words: 0 }, b: { errors: 0, words: 0 }, settled: { errors: 0, words: 0 },
  disputes: 0, trivial: 0, trivialHidingErrors: 0, untagged: 0, perSpeaker: [], misses: [],
};
const tagging: Array<{ span: Span; dispute: ReturnType<typeof disputesOf>[number]; hidesError: boolean }> = [];

for (const { speaker, clips: own } of speakers) {
  const { pcm, placed } = join(own), chunk = await heard(speaker, pcm), length = seconds(pcm);
  const { spans, agreed } = buildSpans(chunk.a, chunk.b, chunk.speech);
  const row = { speaker, clips: own.length, seconds: length, flaggedSeconds: coveredSeconds(spans, length), words: 0, errors: 0, caught: 0 };
  const errors: ScoredError[] = [];
  for (const clip of placed) {
    const from = clip.from - GAP / 2, to = clip.to + GAP / 2;
    const a = score(clip.text, during(chunk.a, from, to), clip.from, clip.to), b = score(clip.text, during(chunk.b, from, to), clip.from, clip.to);
    row.words += a.words;
    row.errors += a.errors.length;
    accented.b.errors += b.errors.length;
    accented.b.words += b.words;
    errors.push(...a.errors);
    for (const error of a.errors) {
      if (isCaught(error, spans)) row.caught++;
      else accented.misses.push({
        clip: clip.id, at: Math.max(0, error.from - clip.from), kind: error.kind, reference: error.reference, a: error.draft,
        b: textOf(chunk.b.filter((w) => w.end > error.from - 0.05 && w.start < error.to + 0.05)),
      });
    }
  }
  accented.perSpeaker.push(row);
  accented.seconds += row.seconds;
  accented.flaggedSeconds += row.flaggedSeconds;
  accented.errors += row.errors;
  accented.caught += row.caught;
  accented.a.words += row.words;
  const disputes = disputesOf(spans, agreed);
  for (const dispute of disputes) {
    const span = spans.find((s) => s.id === dispute.id);
    if (span) tagging.push({ span, dispute: { ...dispute, id: `d${tagging.length + 1}` }, hidesError: errors.some((e) => isCaught(e, [span])) });
  }
}
accented.a.errors = accented.errors;
accented.settled = { errors: accented.errors - accented.caught, words: accented.a.words };
accented.disputes = tagging.length;

const tagFile = `${CACHE}/tags.json`;
const tags = existsSync(tagFile) ? (JSON.parse(readFileSync(tagFile, "utf8")) as Record<string, Span["label"]>) : {};
for (let i = 0; i < tagging.length; i += 40) {
  const batch = tagging.slice(i, i + 40).map((t) => t.dispute);
  if (batch.every((d) => tags[d.id])) continue;
  try {
    const { labels } = await sortDisputes(batch, process.env.GROQ_API_KEY ?? "");
    for (const [id, label] of labels ?? []) tags[id] = label;
    writeFileSync(tagFile, JSON.stringify(tags));
  } catch (error) {
    console.log(`  sorter: ${error instanceof Error ? error.message : "failed"}`);
  }
  await new Promise((r) => setTimeout(r, 32_000));
}
for (const { span, dispute, hidesError } of tagging) {
  const label = guard(span, tags[dispute.id] ?? null);
  if (label === null) accented.untagged++;
  if (label !== "trivial") continue;
  accented.trivial++;
  if (hidesError) accented.trivialHidingErrors++;
  if (process.env.SHOW) console.log(`  trivial${hidesError ? ", hides an error" : ""}: ${dispute.before.split(" ").slice(-3).join(" ")} [${dispute.a} | ${dispute.b}] ${dispute.after.split(" ").slice(0, 3).join(" ")}`);
}

const constructed = { recordings: 0, silentSeconds: 0, wordsA: 0, wordsB: 0, wordsFlagged: 0 };
const quiet = { recordings: 0, quieterBy: QUIETER, words: 0, falseAlarms: 0 };
for (const { speaker, clips: own } of speakers.slice(0, SUBSET)) {
  const paused = join(own, [], 2), chunk = await heard(`${speaker}-pause`, paused.pcm);
  if (paused.pause) {
    const { from, to } = paused.pause, a = during(chunk.a, from, to), b = during(chunk.b, from, to);
    const flagged = new Set(buildSpans(chunk.a, chunk.b, chunk.speech).spans.flatMap((s) => [...s.a, ...s.b]).map((w) => `${w.text}${w.start}`));
    constructed.recordings++;
    constructed.silentSeconds += to - from;
    constructed.wordsA += a.length;
    constructed.wordsB += b.length;
    constructed.wordsFlagged += [...a, ...b].filter((w) => flagged.has(`${w.text}${w.start}`)).length;
  }
  const hushed = join(own, ["-af", `volume=-${QUIETER}dB`]), low = await heard(`${speaker}-quiet`, hushed.pcm);
  quiet.recordings++;
  quiet.words += low.a.length;
  quiet.falseAlarms += buildSpans(low.a, low.b, low.speech).spans.filter((s) => s.kind === "no_speech").reduce((n, s) => n + s.a.length, 0);
}

/** Loudness of a stretch of audio, to check with a second instrument that a pause is a pause. */
function level(file: string, from: number, to: number): number {
  const pcm = pcmOf(file, ["-ss", String(from), "-t", String(Math.max(0.1, to - from))]);
  let sum = 0;
  for (let i = 0; i + 1 < pcm.length; i += 2) sum += (pcm.readInt16LE(i) / 32768) ** 2;
  return Math.round(10 * Math.log10(sum / Math.max(1, pcm.length / 2) + 1e-10));
}

const { session, timings } = JSON.parse(readFileSync("public/demo/long/session.json", "utf8")) as { session: Session; timings: Record<string, string> };
const SILENT_LEVEL = -60, LONG_PAUSE = 2;
const pauses = session.speech.slice(1).map((s, i) => ({ start: session.speech[i]?.end ?? 0, end: s.start })).filter((p) => p.end - p.start >= LONG_PAUSE);
const invented = session.spans.filter((s) => s.kind === "no_speech").flatMap((s) => {
  const loud = level("public/demo/long/audio.m4a", s.start, s.end);
  const by = s.a.length > 0 && s.b.length > 0 ? "both" as const : s.a.length > 0 ? "a" as const : "b" as const;
  return loud <= SILENT_LEVEL && overlap(s.start, s.end, session.speech) < 0.2 ? [{ at: s.start, by, text: textOf(s.a.length > 0 ? s.a : s.b), level: loud }] : [];
});

const sample = join(speakers[0]?.clips.slice(0, 1) ?? []).pcm;
const refusal = await listen(asWav(sample), 0, { a: key, b: "" }).then(
  () => ({ removed: "b", answer: "It compared anyway", compared: true }),
  (error: unknown) => ({ removed: "b", answer: error instanceof RecogniserError ? error.message : "failed", compared: false }),
);

const results: Evidence = evidenceSchema.parse({
  commit: commit(), date: new Date().toISOString(),
  models: { ...RECOGNISERS, sorter: SORTER_MODEL }, accented,
  silence: {
    real: {
      source: "Interview of Blossom Ozurumba", minutes: session.durationSeconds / 60, stretches: pauses.length,
      silentSeconds: pauses.reduce((n, p) => n + p.end - p.start, 0), invented,
    },
    constructed, quiet,
  },
  runs: { long: { minutes: session.durationSeconds / 60, stages: Object.entries(timings).map(([name, at]) => ({ name, at })) }, refusal },
} satisfies Evidence);
mkdirSync("public/evidence", { recursive: true });
writeFileSync("public/evidence/results.json", JSON.stringify(results, null, 1));
const pct = (n: number, of: number) => `${((100 * n) / of).toFixed(1)}%`;
console.log(`Caught ${pct(accented.caught, accented.errors)} of ${accented.errors} errors while flagging ${pct(accented.flaggedSeconds, accented.seconds)} of ${(accented.seconds / 60).toFixed(1)} min`);
console.log(`Word error rate: A ${pct(accented.a.errors, accented.a.words)}, B ${pct(accented.b.errors, accented.b.words)}, settled ${pct(accented.settled.errors, accented.settled.words)}`);
