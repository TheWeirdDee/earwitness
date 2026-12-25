import { spawn } from "node:child_process";
import { stat } from "node:fs/promises";
import ffmpegPath from "ffmpeg-static";
import { BYTES_PER_SECOND, MAX_SECONDS, RATE } from "./plan";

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

/** Wraps raw PCM as a WAV file the recognisers accept. */
export function asWav(pcm: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(44 + pcm.byteLength);
  out.set(wavHeader(pcm.byteLength));
  out.set(pcm, 44);
  return out;
}
