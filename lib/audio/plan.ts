export const RATE = 16000;
export const BYTES_PER_SECOND = RATE * 2;
export const PART_SECONDS = 300;
export const OVERLAP_SECONDS = 10;
export const MAX_SECONDS = 90 * 60;

/** Two lengths of one recording differ by a frame or two, never by seconds. */
export const sameLength = (heard: number, expected: number) => Math.abs(heard - expected) <= Math.max(2, expected * 0.01);

export interface Part { index: number; start: number; seconds: number }

/** Parts of 300 seconds plus 10 of overlap. A tail shorter than the overlap is already covered. */
export function planParts(totalSeconds: number): Part[] {
  const parts: Part[] = [];
  for (let start = 0; start < totalSeconds; start += PART_SECONDS) {
    if (parts.length > 0 && totalSeconds - start <= OVERLAP_SECONDS) break;
    parts.push({ index: parts.length, start, seconds: Math.min(PART_SECONDS + OVERLAP_SECONDS, totalSeconds - start) });
  }
  return parts;
}

/** The byte range of one part inside the PCM file, always on a sample boundary. */
export function byteRange(part: Part): { from: number; length: number } {
  return { from: Math.floor(part.start * RATE) * 2, length: Math.floor(part.seconds * RATE) * 2 };
}
