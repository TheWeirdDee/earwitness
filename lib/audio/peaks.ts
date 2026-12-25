import type { FileHandle } from "node:fs/promises";
import { PEAKS_PER_SECOND } from "./constants";

/** Loudest sample in each 40 ms, as one byte, read from 16 kHz 16-bit PCM without loading the file. */
export async function peaksFromPcm(file: FileHandle, bytes: number, rate = 16000): Promise<Uint8Array> {
  const bucket = (rate / PEAKS_PER_SECOND) * 2;
  const out = new Uint8Array(Math.ceil(bytes / bucket));
  const buffer = Buffer.alloc(bucket * 2000);
  for (let at = 0; at < bytes; ) {
    const { bytesRead } = await file.read(buffer, 0, buffer.length, at);
    if (bytesRead === 0) break;
    for (let i = 0; i + 1 < bytesRead; i += 2) {
      const slot = Math.floor((at + i) / bucket);
      const level = Math.min(255, Math.abs(buffer.readInt16LE(i)) >> 7);
      if (level > (out[slot] ?? 255)) out[slot] = level;
    }
    at += bytesRead;
  }
  return out;
}
