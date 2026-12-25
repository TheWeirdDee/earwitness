/**
 * OpenSLR SLR70, "Crowdsourced high-quality Nigerian English speech data set", Google, CC BY-SA 4.0.
 * The two archives are 1.1 GB. Only the clips on our fixed list are read out of them, by byte range.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";

export const DATA = "internal/data/slr70";
const BASE = "https://www.openslr.org/resources/70";
const PER_SPEAKER = 6, MIN_WORDS = 5;

export interface Clip { id: string; speaker: string; text: string }

async function get(url: string, range?: [number, number]): Promise<Buffer> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { headers: range ? { Range: `bytes=${range[0]}-${range[1]}` } : {}, signal: AbortSignal.timeout(90_000) });
      if (response.status !== (range ? 206 : 200)) throw new Error(`${response.status} for ${url}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt >= 5) throw error;
      await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
    }
  }
}

/** The first six sentences of five words or more from every speaker, in file order. No choice by ear or by result. */
export function chooseClips(index: string): Clip[] {
  const rows = index.split("\n").map((line) => line.trim().split("\t")).filter((r) => r.length >= 2)
    .map(([id = "", text = ""]) => ({ id, speaker: id.split("_").slice(0, 2).join("_"), text: text.replaceAll('\\"', '"') }))
    .filter((c) => c.text.split(/\s+/).length >= MIN_WORDS).sort((a, b) => a.id.localeCompare(b.id));
  const taken = new Map<string, number>();
  return rows.filter((c) => {
    const n = taken.get(c.speaker) ?? 0;
    taken.set(c.speaker, n + 1);
    return n < PER_SPEAKER;
  });
}

interface Entry { at: number; packed: number; method: number }

async function directory(url: string): Promise<Map<string, Entry>> {
  const size = Number((await fetch(url, { method: "HEAD" })).headers.get("content-length"));
  const tail = await get(url, [size - 65_557, size - 1]), end = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  const length = tail.readUInt32LE(end + 12), start = tail.readUInt32LE(end + 16);
  const list = await get(url, [start, start + length - 1]), found = new Map<string, Entry>();
  for (let i = 0; i + 46 <= list.length && list.readUInt32LE(i) === 0x02014b50; ) {
    const name = list.readUInt16LE(i + 28), extra = list.readUInt16LE(i + 30), comment = list.readUInt16LE(i + 32);
    found.set(list.toString("utf8", i + 46, i + 46 + name), { method: list.readUInt16LE(i + 10), packed: list.readUInt32LE(i + 20), at: list.readUInt32LE(i + 42) });
    i += 46 + name + extra + comment;
  }
  return found;
}

export async function loadDataset(): Promise<Clip[]> {
  mkdirSync(`${DATA}/wav`, { recursive: true });
  const all: Clip[] = [];
  for (const sex of ["female", "male"] as const) {
    const index = `${DATA}/line_index_${sex}.tsv`;
    if (!existsSync(index)) writeFileSync(index, await get(`${BASE}/line_index_${sex}.tsv`));
    const clips = chooseClips(readFileSync(index, "utf8"));
    all.push(...clips);
    const missing = clips.filter((c) => !existsSync(`${DATA}/wav/${c.id}.wav`));
    if (missing.length === 0) continue;
    const url = `${BASE}/en_ng_${sex}.zip`, entries = await directory(url);
    const byId = new Map([...entries].map(([name, entry]) => [name.split("/").at(-1)?.replace(/\.wav$/, "") ?? "", entry]));
    console.log(`${missing.length} ${sex} clips to fetch`);
    await Promise.all([0, 1, 2, 3].map(async () => {
      for (let clip = missing.shift(); clip; clip = missing.shift()) {
        const entry = byId.get(clip.id);
        if (!entry) throw new Error(`${clip.id} is not in the archive`);
        const raw = await get(url, [entry.at, entry.at + 30 + 512 + entry.packed]);
        const body = 30 + raw.readUInt16LE(26) + raw.readUInt16LE(28), packed = raw.subarray(body, body + entry.packed);
        writeFileSync(`${DATA}/wav/${clip.id}.wav`, entry.method === 0 ? packed : inflateRawSync(packed));
      }
    }));
  }
  return all;
}
