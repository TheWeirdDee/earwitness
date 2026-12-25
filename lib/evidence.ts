import { z } from "zod";

const rate = z.object({ errors: z.number(), words: z.number() });

export const evidenceSchema = z.object({
  commit: z.string(), date: z.string(),
  models: z.object({ a: z.string(), b: z.string(), vad: z.string(), sorter: z.string() }),
  accented: z.object({
    clips: z.number(), speakers: z.number(), seconds: z.number(), flaggedSeconds: z.number(),
    errors: z.number(), caught: z.number(),
    a: rate, b: rate, settled: rate,
    disputes: z.number(), trivial: z.number(), trivialHidingErrors: z.number(), untagged: z.number(),
    perSpeaker: z.array(z.object({ speaker: z.string(), clips: z.number(), seconds: z.number(), flaggedSeconds: z.number(), words: z.number(), errors: z.number(), caught: z.number() })),
    misses: z.array(z.object({ clip: z.string(), at: z.number(), reference: z.string(), a: z.string(), b: z.string(), kind: z.enum(["substituted", "missing", "added"]) })),
  }),
  silence: z.object({
    real: z.object({ source: z.string(), minutes: z.number(), stretches: z.number(), silentSeconds: z.number(), invented: z.array(z.object({ at: z.number(), by: z.enum(["a", "b", "both"]), text: z.string(), level: z.number() })) }),
    constructed: z.object({ recordings: z.number(), silentSeconds: z.number(), wordsA: z.number(), wordsB: z.number(), wordsFlagged: z.number() }),
    quiet: z.object({ recordings: z.number(), quieterBy: z.number(), words: z.number(), falseAlarms: z.number() }),
  }),
  runs: z.object({
    long: z.object({ minutes: z.number(), stages: z.array(z.object({ name: z.string(), at: z.string() })) }),
    refusal: z.object({ removed: z.string(), answer: z.string(), compared: z.boolean() }),
  }),
});
export type Evidence = z.infer<typeof evidenceSchema>;
