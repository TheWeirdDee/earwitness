import { z } from "zod";

export const SESSION_ID = /^[0-9a-f]{32}$/;

const word = z.object({ text: z.string(), start: z.number(), end: z.number(), confidence: z.number().nullable() });
const segment = z.object({ start: z.number(), end: z.number() });

export const decisionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("keep"), reading: z.enum(["a", "b"]) }),
  z.object({ kind: z.literal("typed"), text: z.string().max(2000) }),
  z.object({ kind: z.literal("nothing_said") }),
  z.object({ kind: z.literal("bulk_trivial"), reading: z.enum(["a", "b"]) }),
]);

export const progressSchema = z.record(z.string().regex(/^s\d{1,5}$/), z.object({
  decision: decisionSchema.nullable(), listenedSeconds: z.number().min(0).max(86_400),
}));
export type Progress = z.infer<typeof progressSchema>;

export const chunkSchema = z.object({
  start: z.number(), seconds: z.number(), a: z.array(word), b: z.array(word), speech: z.array(segment),
});

export const sessionSchema = z.object({
  id: z.string(), source: z.enum(["cloud", "local", "demo"]), durationSeconds: z.number().positive(),
  recognisers: z.object({ a: z.string(), b: z.string(), vad: z.string() }),
  speech: z.array(segment), agreed: z.array(word),
  spans: z.array(z.object({
    id: z.string(), kind: z.enum(["disputed", "no_speech", "unheard"]), start: z.number(), end: z.number(),
    a: z.array(word), b: z.array(word), label: z.enum(["trivial", "substantive"]).nullable(),
    decision: decisionSchema.nullable(), listenedSeconds: z.number(),
  })),
  expiresAt: z.string().nullable(), createdAt: z.string(),
});

export const manifestSchema = z.object({
  id: z.string(), createdAt: z.string(), expiresAt: z.string(), durationSeconds: z.number(),
  parts: z.array(z.object({ index: z.number(), start: z.number(), seconds: z.number() })),
  prepareSeconds: z.number(), peaks: z.string(),
});
export type Manifest = z.infer<typeof manifestSchema>;
