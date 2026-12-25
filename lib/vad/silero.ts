import path from "node:path";
import * as ort from "onnxruntime-node";
import type { SpeechSegment } from "../types";
import { segmentsFromProbabilities, VAD_DEFAULTS, VAD_RATE, VAD_WINDOW, type VadOptions } from "./segments";

const CONTEXT = 64;
const MODEL = path.join(process.cwd(), "lib/vad/silero_vad.onnx");
let session: Promise<ort.InferenceSession> | null = null;

async function load(): Promise<ort.InferenceSession> {
  session ??= ort.InferenceSession.create(MODEL, { intraOpNumThreads: 1, interOpNumThreads: 1 });
  try {
    return await session;
  } catch (error) {
    session = null;
    throw error;
  }
}

/** Speech probability for each 32 ms window of 16 kHz mono samples in [-1, 1]. */
export async function speechProbabilities(samples: Float32Array): Promise<Float32Array> {
  const model = await load();
  const out = new Float32Array(Math.ceil(samples.length / VAD_WINDOW));
  const rate = new ort.Tensor("int64", BigInt64Array.from([BigInt(VAD_RATE)]), []);
  let state = new ort.Tensor("float32", new Float32Array(2 * 128), [2, 1, 128]);
  let context = new Float32Array(CONTEXT);
  for (let i = 0; i < out.length; i++) {
    const input = new Float32Array(CONTEXT + VAD_WINDOW);
    input.set(context);
    input.set(samples.subarray(i * VAD_WINDOW, (i + 1) * VAD_WINDOW), CONTEXT);
    const result = await model.run({ input: new ort.Tensor("float32", input, [1, input.length]), state, sr: rate });
    const probability = result.output?.data[0], next = result.stateN?.data;
    if (typeof probability !== "number" || !(next instanceof Float32Array)) {
      throw new Error("The voice detector returned an unexpected shape");
    }
    out[i] = probability;
    state = new ort.Tensor("float32", next, [2, 1, 128]);
    context = input.slice(-CONTEXT);
  }
  return out;
}

export async function detectSpeech(samples: Float32Array, options: VadOptions = VAD_DEFAULTS): Promise<SpeechSegment[]> {
  return segmentsFromProbabilities(await speechProbabilities(samples), samples.length, options);
}
