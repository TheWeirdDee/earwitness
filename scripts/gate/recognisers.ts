/** Gates 1 to 4 and 6: pnpm gate <clip.wav, 16 kHz mono> ... Raw outputs go to internal/gate/. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { align } from "../../lib/align/align";
import { silenceCheck, spans, unheard } from "../../lib/align/spans";
import { transcribe } from "../../lib/recognisers/deepgram";
import { sortDisputes } from "../../lib/sorter/sorter";
import { detectSpeech } from "../../lib/vad/silero";
import { samplesFromWav } from "../../lib/wav";
import type { Word } from "../../lib/types";

const text = (words: Word[]) => words.map((w) => w.text).join(" ");
const out = "internal/gate";
const { DEEPGRAM_API_KEY, GROQ_API_KEY } = process.env;

async function run(file: string) {
  const name = path.basename(file, path.extname(file));
  const wav = new Uint8Array(await readFile(file));
  const speech = await detectSpeech(samplesFromWav(wav));
  console.log(`\n${name}\n  speech: ${speech.map((s) => `${s.start.toFixed(2)}-${s.end.toFixed(2)}`).join(", ")}`);
  if (!DEEPGRAM_API_KEY) {
    console.log("  recognisers not run: DEEPGRAM_API_KEY is empty");
    return;
  }
  const [a, b] = await Promise.all([transcribe("a", wav, DEEPGRAM_API_KEY), transcribe("b", wav, DEEPGRAM_API_KEY)]);
  await writeFile(`${out}/${name}.a.json`, JSON.stringify(a.raw, null, 1));
  await writeFile(`${out}/${name}.b.json`, JSON.stringify(b.raw, null, 1));
  const ops = align(a.words, b.words), found = spans(ops);
  const paired = ops.reduce((n, o) => n + (o.op === "both" ? o.a.length : 0), 0);
  const shifts = ops.flatMap((o) => (o.op === "both" ? [(o.b[0]?.start ?? 0) - (o.a[0]?.start ?? 0)] : []));
  console.log(`  A ${a.words.length} words, B ${b.words.length} words, ${((100 * paired) / Math.max(1, a.words.length)).toFixed(1)}% of A paired`);
  console.log(`  clock difference B-A: first ${shifts[0]?.toFixed(2)} s, last ${shifts.at(-1)?.toFixed(2)} s`);
  for (const s of found) console.log(`  disputed ${s.start.toFixed(2)}-${s.end.toFixed(2)}: A "${text(s.a)}" | B "${text(s.b)}"`);
  for (const [id, words] of [["A", a.words], ["B", b.words]] as const) {
    for (const s of silenceCheck(words, speech)) console.log(`  ${id} over no speech ${s.start.toFixed(2)}-${s.end.toFixed(2)}: "${text(s.words)}"`);
  }
  for (const s of unheard(speech, [...a.words, ...b.words])) console.log(`  speech with no words ${s.start.toFixed(2)}-${s.end.toFixed(2)}`);
  if (GROQ_API_KEY) {
    const sorted = await sortDisputes(found.map((s, i) => ({ id: `s${i}`, a: text(s.a), b: text(s.b), before: "", after: "" })), GROQ_API_KEY);
    await writeFile(`${out}/${name}.sorter.txt`, sorted.raw);
    console.log(`  sorter: ${sorted.labels ? JSON.stringify([...sorted.labels]) : "reply rejected"}`);
  }
}

await mkdir(out, { recursive: true });
for (const file of process.argv.slice(2)) await run(file);
