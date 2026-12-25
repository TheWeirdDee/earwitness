import type { Chunk } from "../align/stitch";
import type { RecogniserId } from "../types";
import { transcribe } from "../recognisers/deepgram";
import { samplesFromWav } from "../wav";
import { detectSpeech } from "../vad/silero";

/** One part through both recognisers and the voice detector. It fails if either recogniser fails. */
export async function listen(wav: Uint8Array<ArrayBuffer>, start: number, keys: Readonly<Record<RecogniserId, string>>): Promise<Chunk> {
  const samples = samplesFromWav(wav);
  const [a, b, speech] = await Promise.all([transcribe("a", wav, keys.a), transcribe("b", wav, keys.b), detectSpeech(samples)]);
  return { start, seconds: samples.length / 16000, a: a.words, b: b.words, speech };
}
