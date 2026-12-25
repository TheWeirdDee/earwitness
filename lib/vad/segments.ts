import type { SpeechSegment } from "../types";

export const VAD_RATE = 16000;
export const VAD_WINDOW = 512;

export interface VadOptions { threshold: number; minSpeechMs: number; minSilenceMs: number; padMs: number }
/** Silero's own defaults, except silence: pauses inside a sentence are not worth marking. */
export const VAD_DEFAULTS: VadOptions = { threshold: 0.5, minSpeechMs: 250, minSilenceMs: 300, padMs: 30 };

/** Turns per-window speech probabilities into segments, following Silero's reference algorithm. */
export function segmentsFromProbabilities(
  probabilities: ArrayLike<number>, totalSamples: number, options: VadOptions = VAD_DEFAULTS,
): SpeechSegment[] {
  const minSpeech = (VAD_RATE * options.minSpeechMs) / 1000;
  const minSilence = (VAD_RATE * options.minSilenceMs) / 1000;
  const pad = (VAD_RATE * options.padMs) / 1000;
  const off = Math.max(options.threshold - 0.15, 0.01);
  const raw: SpeechSegment[] = [];
  let start = -1, quietSince = -1;
  for (let i = 0; i < probabilities.length; i++) {
    const p = probabilities[i] ?? 0, at = i * VAD_WINDOW;
    if (p >= options.threshold) {
      quietSince = -1;
      if (start < 0) start = at;
    } else if (p < off && start >= 0) {
      if (quietSince < 0) quietSince = at;
      if (at - quietSince >= minSilence) {
        if (quietSince - start > minSpeech) raw.push({ start, end: quietSince });
        start = -1;
        quietSince = -1;
      }
    }
  }
  if (start >= 0 && totalSamples - start > minSpeech) raw.push({ start, end: totalSamples });
  return raw.map((s, i) => {
    const before = raw[i - 1]?.end ?? -Infinity, after = raw[i + 1]?.start ?? Infinity;
    const left = Math.min(pad, (s.start - before) / 2), right = Math.min(pad, (after - s.end) / 2);
    return {
      start: Math.max(0, s.start - left) / VAD_RATE,
      end: Math.min(totalSamples, s.end + right) / VAD_RATE,
    };
  });
}
