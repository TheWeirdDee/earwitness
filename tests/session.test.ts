import { describe, expect, it } from "vitest";
import { stitch, type Chunk } from "../lib/align/stitch";
import { splitUnsettled, toDocx } from "../lib/export/docx";
import { methodNote, toSrt, toTxt } from "../lib/export/text";
import { buildSpans } from "../lib/session/build";
import { countSession, coveredSeconds } from "../lib/session/settle";
import type { Decision, Session, SpeechSegment, Word } from "../lib/types";

const say = (text: string, offset = 0, step = 0.4): Word[] =>
  text.split(" ").map((t, i) => ({ text: t, start: offset + i * step, end: offset + i * step + 0.3, confidence: null }));

function session(a: Word[], b: Word[], speech: SpeechSegment[], durationSeconds = 60): Session {
  return {
    id: "t", source: "local", durationSeconds, recognisers: { a: "Whisper", b: "Nova-3", vad: "Silero VAD" },
    speech, ...buildSpans(a, b, speech), expiresAt: null, createdAt: "2026-12-25T00:00:00Z",
  };
}
const decide = (s: Session, ...decisions: Array<Decision | null>): Session =>
  ({ ...s, spans: s.spans.map((span, i) => ({ ...span, decision: decisions[i] ?? null })) });

describe("buildSpans", () => {
  it("never loses a word, however the models time them", () => {
    let seed = 7;
    const random = () => (seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647;
    for (let round = 0; round < 400; round++) {
      const words = (tag: string): Word[] => Array.from({ length: 14 }, (_, i) => {
        const start = i * 0.5 + random() * 0.4;
        return { text: random() < 0.6 ? `same${i}` : `${tag}${i}`, start, end: start + random() * 2.5, confidence: null };
      }).sort((x, y) => x.start - y.start);
      const a = words("a"), b = words("b"), from = random() * 6, built = buildSpans(a, b, [{ start: from, end: from + random() * 3 }]);
      const kept = new Set([...built.agreed, ...built.spans.flatMap((s) => s.a)].map((w) => w.text)), other = new Set([...kept, ...built.spans.flatMap((s) => s.b.map((w) => w.text))]);
      expect(a.filter((w) => !kept.has(w.text)), `round ${round}`).toEqual([]);
      expect(b.filter((w) => !other.has(w.text)), `round ${round}`).toEqual([]);
    }
  });
  const speech = [{ start: 0, end: 3 }, { start: 14, end: 20 }];
  it("flags agreed words inside silence", () => {
    const words = [...say("we met there"), ...say("thank you for watching", 6)];
    const { spans, agreed } = buildSpans(words, words, speech.slice(0, 1));
    expect(spans).toMatchObject([{ kind: "no_speech", start: 6 }]);
    expect(spans[0]?.a).toHaveLength(4);
    expect(spans[0]?.b).toHaveLength(4);
    expect(agreed).toHaveLength(3);
  });
  it("flags words only one recogniser wrote over silence", () => {
    const { spans } = buildSpans([...say("we met there"), ...say("thank you for watching", 6)], say("we met there"), speech);
    expect(spans.map((s) => s.kind)).toEqual(["no_speech", "unheard"]);
    expect(spans[0]?.b).toEqual([]);
  });
  it("mends words written a few seconds late over a pause", () => {
    const { spans, agreed } = buildSpans(say("we met there again", 6), say("we met there again", 1), [{ start: 0, end: 3 }]);
    expect(spans).toEqual([]);
    expect(agreed.map((w) => w.start)).toEqual(say("we met there again", 1).map((w) => w.start));
  });
  it("trusts a matching word on speech over a badly timed one", () => {
    const a = [{ text: "there", start: 2.9, end: 4.5, confidence: null }], b = [{ text: "there", start: 2.5, end: 2.9, confidence: null }];
    expect(buildSpans(a, b, speech).spans.filter((s) => s.kind !== "unheard")).toEqual([]);
  });
  it("loses no word", () => {
    const a = [...say("one two three four"), ...say("over the quiet part", 8), ...say("and back again", 15)];
    const b = [...say("one too three four", 0.1), ...say("and bach again", 15.1)];
    const { spans, agreed } = buildSpans(a, b, speech);
    expect(agreed.length + spans.flatMap((s) => s.a).length).toBe(a.length);
    expect(spans.map((s) => s.kind)).toEqual(["disputed", "no_speech", "disputed"]);
  });
});

describe("stitch", () => {
  it("gives the same spans cut in two as whole", () => {
    const words = "the women kept a small ledger and none of them agreed with any other book in the whole market that year";
    const a = say(words, 0, 1), b = say(words.replace("ledger", "leisure").replace("whole", "hall"), 0.05, 1);
    const speech = a.map((w) => ({ start: w.start, end: w.end + 0.05 }));
    const slice = (start: number, end: number): Chunk => {
      const cut = <T extends { start: number; end: number }>(xs: T[]) =>
        xs.filter((x) => x.start >= start && x.end <= end).map((x) => ({ ...x, start: x.start - start, end: x.end - start }));
      return { start, seconds: end - start, a: cut(a), b: cut(b), speech: cut(speech) };
    };
    const joined = stitch([slice(9, 21), slice(0, 15)]);
    const texts = (x: ReturnType<typeof buildSpans>) => x.spans.map((s) => [s.kind, s.a.map((w) => w.text), s.b.map((w) => w.text)]);
    expect(texts(buildSpans(joined.a, joined.b, joined.speech))).toEqual(texts(buildSpans(a, b, speech)));
    expect(joined.a.map((w) => w.text)).toEqual(a.map((w) => w.text));
  });
  it("drops a guess at the edge of a part", () => {
    const quiet = [{ start: 0, end: 4 }];
    const out = stitch([
      { start: 0, seconds: 20, a: [...say("we met"), ...say("said goodbye", 19)], b: say("we met"), speech: quiet },
      { start: 10, seconds: 20, a: say("market women", 9), b: say("market women", 9), speech: [{ start: 9, end: 10 }] },
    ]);
    expect(out.a.map((w) => w.text)).toEqual(["we", "met", "market", "women"]);
  });
});

describe("exports", () => {
  const speech = [{ start: 0, end: 4 }];
  const base = session(
    [...say("he kept the ledger safe"), ...say("thank you for watching", 8)], say("he kept the leisure safe"), speech);

  it("prints both readings of an unsettled span", () => {
    expect(toTxt(base, true)).toContain('[0:00] he kept the [unsettled: "ledger" / "leisure"] safe');
    expect(toTxt(base, false)).toContain('[unsettled: "thank you for watching" / no words]');
  });
  it("counts what the researcher did", () => {
    const done = decide(base, { kind: "keep", reading: "b" }, { kind: "nothing_said" });
    expect(countSession(done)).toMatchObject({ corrected: 1, removed: 1, confirmed: 0, unsettled: 0, spans: 2 });
    expect(methodNote(done)).toContain("corrected 1 span, confirmed 0 and removed 1 passage transcribed over silence");
    expect(toTxt(done, false).startsWith("he kept the leisure safe\n\nTwo speech recognisers")).toBe(true);
  });
  it("says how many spans were settled without being played", () => {
    const settled = decide(base, { kind: "keep", reading: "a" }, { kind: "nothing_said" });
    const heard = { ...settled, spans: settled.spans.map((s, i) => ({ ...s, listenedSeconds: i === 0 ? 4 : 0 })) };
    expect(countSession(heard)).toMatchObject({ unplayed: 1, unsettled: 0 });
    expect(methodNote(heard)).toContain("1 span was settled without being played.");
    expect(methodNote({ ...heard, spans: heard.spans.map((s) => ({ ...s, listenedSeconds: 4 })) })).not.toContain("without being played");
  });
  it("counts overlapping padding once", () => {
    expect(coveredSeconds([{ start: 5, end: 6 }, { start: 7, end: 8 }], 60)).toBe(5);
    expect(coveredSeconds([{ start: 0, end: 1 }], 1.5)).toBe(1.5);
  });
  it("writes valid cues", () => {
    const long = session(say("a much longer passage of speech that has to be broken over several different captions before it ends", 0, 0.5),
      say("a much longer passage of speech that has to be broken over several different captions before it ends", 0, 0.5), [{ start: 0, end: 30 }]);
    const cues = toSrt(long).trim().split("\n\n");
    let last = 0;
    cues.forEach((cue, i) => {
      const [n, times, ...lines] = cue.split("\n");
      expect(n).toBe(String(i + 1));
      expect(times).toMatch(/^\d\d:\d\d:\d\d,\d{3} --> \d\d:\d\d:\d\d,\d{3}$/);
      const [from = 0, to = 0] = (times ?? "").split(" --> ").map((t) => {
        const [h = 0, m = 0, s = 0] = t.replace(",", ".").split(":").map(Number);
        return h * 3600 + m * 60 + s;
      });
      expect(from).toBeGreaterThanOrEqual(last);
      expect(to).toBeGreaterThan(from);
      last = to;
      expect(lines.length).toBeLessThanOrEqual(2);
      lines.forEach((line) => expect(line.length).toBeLessThanOrEqual(42));
    });
  });
  it("marks unsettled brackets and writes a Word file", async () => {
    expect(splitUnsettled('he [unsettled: "a" / no words] ran').map((p) => p.unsettled)).toEqual([false, true, false]);
    const bytes = new Uint8Array(await (await toDocx(base, true)).arrayBuffer());
    expect([bytes[0], bytes[1]]).toEqual([0x50, 0x4b]);
  });
});

describe("captions at the very end of a recording", () => {
  const times = (srt: string) => [...srt.matchAll(/(\d\d):(\d\d):(\d\d),(\d{3})/g)].map(([, h, m, sec, ms]) => Number(h) * 3600 + Number(m) * 60 + Number(sec) + Number(ms) / 1000);
  it.each([1, 40, 400])("keeps a typed correction of %i words inside the recording, in order", (count) => {
    const made = session(say("so that is", 58.6), say("so that was", 58.6), [{ start: 0, end: 60 }]);
    const decision: Decision = { kind: "typed", text: Array.from({ length: count }, (_, i) => `word${i}`).join(" ") };
    const found = times(toSrt({ ...made, spans: made.spans.map((x) => ({ ...x, start: 59.9, end: 60, decision })) }));
    expect(found.length).toBeGreaterThan(0);
    expect(Math.max(...found)).toBeLessThanOrEqual(60);
    expect(found).toEqual([...found].sort((x, y) => x - y));
  });
});
