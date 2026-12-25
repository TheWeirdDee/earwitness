import { spawn } from "node:child_process";
import { open, stat } from "node:fs/promises";
import ffmpegPath from "ffmpeg-static";

export const RATE = 16000;
export const PART_SECONDS = 300;
export const OVERLAP_SECONDS = 10;
export const MAX_SECONDS = 90 * 60;
const BYTES_PER_SECOND = RATE * 2;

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

export function wavHeader(dataBytes: number): Buffer {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + dataBytes, 4);
  h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(BYTES_PER_SECOND, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(dataBytes, 40);
  return h;
}

/** One pass: 16 kHz mono PCM for the recognisers and a small mono file for playback. */
export async function convert(input: string, pcm: string, playback: string): Promise<void> {
  const binary = ffmpegPath;
  if (!binary) throw new Error("ffmpeg is missing on this platform");
  const limit = String(MAX_SECONDS + 1);
  await new Promise<void>((resolve, reject) => {
    const child = spawn(binary, [
      "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
      // only local files: an uploaded playlist must not make ffmpeg fetch anything
      "-protocol_whitelist", "file", "-i", input,
      "-map", "0:a:0", "-t", limit, "-ac", "1", "-ar", String(RATE), "-f", "s16le", pcm,
      "-map", "0:a:0", "-t", limit, "-ac", "1", "-c:a", "aac", "-b:a", "48k", "-movflags", "+faststart", "-f", "mp4", playback,
    ], { stdio: ["ignore", "ignore", "pipe"] });
    let errors = "";
    child.stderr.on("data", (chunk: Buffer) => { errors = (errors + chunk.toString()).slice(-2000); });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg failed: ${errors.trim()}`))));
  });
}

export async function pcmSeconds(pcm: string): Promise<number> {
  return (await stat(pcm)).size / BYTES_PER_SECOND;
}

export async function readPart(pcm: string, part: Part): Promise<Buffer> {
  const bytes = Math.floor(part.seconds * RATE) * 2;
  const body = Buffer.alloc(bytes);
  const file = await open(pcm, "r");
  try {
    let done = 0;
    while (done < bytes) {
      const { bytesRead } = await file.read(body, done, bytes - done, part.start * BYTES_PER_SECOND + done);
      if (bytesRead === 0) break;
      done += bytesRead;
    }
    return Buffer.concat([wavHeader(done), body.subarray(0, done)]);
  } finally {
    await file.close();
  }
}
