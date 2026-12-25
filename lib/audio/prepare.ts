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

/** The file is not audio we can read, which is different from a full disk or a converter that couldn't run. */
export class UnreadableAudio extends Error {}

/** Only plain audio containers. Playlists and lists of files are formats too, and those are refused. */
const FORMATS = "mp3,mov,mp4,m4a,3gp,3g2,mj2,wav,w64,ogg,matroska,webm,flac,aac";
const CONVERT_LIMIT = 230_000;

/** Plenty for speech. It also halves the file's index, which a browser must read before the first sound. */
export const PLAYBACK_RATE = 24_000;

// Only local files: an uploaded playlist must not make ffmpeg fetch anything.
const from = (input: string) => ["-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-protocol_whitelist", "file", "-format_whitelist", FORMATS, "-i", input];

/** Whether ffmpeg was content. What it says can quote the file, so only the outcome is kept. */
function run(args: string[]): Promise<boolean> {
  const binary = ffmpegPath;
  if (!binary) throw new Error("ffmpeg is missing on this platform");
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { stdio: "ignore", timeout: CONVERT_LIMIT, killSignal: "SIGKILL" });
    child.on("error", reject);
    child.on("close", (code, signal) => (signal ? reject(new Error(`ffmpeg was stopped by ${signal}`)) : resolve(code === 0)));
  });
}

/** One pass: 16 kHz mono PCM for the recognisers and a small mono file for playback. */
export async function convert(input: string, pcm: string, playback: string): Promise<void> {
  const limit = String(MAX_SECONDS + 1);
  const done = await run([
    ...from(input),
    "-map", "0:a:0", "-t", limit, "-ac", "1", "-ar", String(RATE), "-f", "s16le", pcm,
    "-map", "0:a:0", "-t", limit, "-ac", "1", "-ar", String(PLAYBACK_RATE), "-c:a", "aac", "-b:a", "48k", "-movflags", "+faststart", "-f", "mp4", playback,
  ]);
  if (done) return;
  // An unreadable upload is deleted, so make sure whose fault it was. This reads the start again and writes nothing.
  if (await run([...from(input), "-map", "0:a:0", "-t", "10", "-f", "null", "-"])) throw new Error("ffmpeg can read this file but couldn't convert it");
  throw new UnreadableAudio("ffmpeg can't read this file");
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
