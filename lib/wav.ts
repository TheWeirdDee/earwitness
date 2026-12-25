/** Reads 16 kHz mono 16-bit PCM from a WAV file, walking its chunks. */
export function samplesFromWav(bytes: Uint8Array): Float32Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  if (bytes.byteLength < 44 || tag(0) !== "RIFF" || tag(8) !== "WAVE") throw new Error("Not a WAV file");
  for (let at = 12; at + 8 <= bytes.byteLength; ) {
    const size = view.getUint32(at + 4, true);
    if (tag(at) === "fmt " && (view.getUint16(at + 8, true) !== 1 || view.getUint16(at + 10, true) !== 1 ||
        view.getUint32(at + 12, true) !== 16000 || view.getUint16(at + 22, true) !== 16)) {
      throw new Error("Expected 16 kHz mono 16-bit PCM");
    }
    if (tag(at) === "data") {
      const count = Math.floor(Math.min(size, bytes.byteLength - at - 8) / 2);
      const out = new Float32Array(count);
      for (let i = 0; i < count; i++) out[i] = view.getInt16(at + 8 + i * 2, true) / 32768;
      return out;
    }
    at += 8 + size + (size % 2);
  }
  throw new Error("No audio in this WAV file");
}
