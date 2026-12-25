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

/** The file is not audio we can read, or too damaged. A full disk or a converter that couldn't run is something else. */
export class UnreadableAudio extends Error {}

/** Only plain audio containers. Playlists and lists of files are formats too, and those are refused. */
const FORMATS = "mp3,mov,mp4,m4a,3gp,3g2,mj2,wav,w64,ogg,matroska,webm,flac,aac";
const CONVERT_LIMIT = 230_000;

/** Plenty for speech. It also halves the file's index, which a browser must read before the first sound. */
export const PLAYBACK_RATE = 24_000;

// Only local files: an uploaded playlist must not make ffmpeg fetch anything.
const from = (input: string) => ["-hide_banner", "-loglevel", "info", "-nostats", "-nostdin", "-y", "-protocol_whitelist", "file", "-format_whitelist", FORMATS, "-i", input];

/** The length a file gives itself. Null when it gives none, or when ffmpeg had to guess it from the bitrate. */
function lengthIn(said: string): number | null {
  const [, hours, minutes, seconds] = /^ {2}Duration: (\d+):(\d\d):(\d\d\.\d+)/m.exec(said) ?? [];
  return seconds === undefined || said.includes("Estimating duration from bitrate") ? null : Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
}

const HEARD = 65_536;

/** Whether ffmpeg was content, and the length the file gave. Anything else it says can quote the file, so it is dropped. */
function run(args: string[]): Promise<{ done: boolean; length: number | null }> {
  const binary = ffmpegPath;
  if (!binary) throw new Error("ffmpeg is missing on this platform");
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { stdio: ["ignore", "ignore", "pipe"], timeout: CONVERT_LIMIT, killSignal: "SIGKILL" });
    let said = "";
    child.stderr.setEncoding("utf8").on("data", (text: string) => {
      if (said.length < HEARD) said += text;
    });
    child.on("error", reject);
    child.on("close", (code, signal) => (signal ? reject(new Error(`ffmpeg was stopped by ${signal}`)) : resolve({ done: code === 0, length: lengthIn(said) })));
  });
}

/**
 * One pass: 16 kHz mono PCM for the recognisers and a small mono file for playback.
 * Returns the length the file gives itself, so the caller can tell when less than that could be read.
 */
export async function convert(input: string, pcm: string, playback: string): Promise<number | null> {
  const limit = String(MAX_SECONDS + 1);
  const { done, length } = await run([
    ...from(input),
    "-map", "0:a:0", "-t", limit, "-ac", "1", "-ar", String(RATE), "-f", "s16le", pcm,
    "-map", "0:a:0", "-t", limit, "-ac", "1", "-ar", String(PLAYBACK_RATE), "-c:a", "aac", "-b:a", "48k", "-movflags", "+faststart", "-f", "mp4", playback,
  ]);
  if (done) return length;
  // An unreadable upload is deleted, so make sure whose fault it was. This reads all of it again, because the damage can be anywhere, and writes nothing.
  if ((await run([...from(input), "-map", "0:a:0", "-t", limit, "-f", "null", "-"])).done) throw new Error("ffmpeg can read this file but couldn't convert it");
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
