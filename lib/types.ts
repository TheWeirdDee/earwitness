import type { z } from "zod";
import type { decisionSchema, progressSchema, sessionSchema } from "./schema";

/** The shapes live in schema.ts, which also checks them. These are their names. */
export type Session = z.infer<typeof sessionSchema>;
export type Span = Session["spans"][number];
export type Word = Session["agreed"][number];
export type SpeechSegment = Session["speech"][number];
export type Decision = z.infer<typeof decisionSchema>;
/** What a person has done to a session so far, by span. */
export type Progress = z.infer<typeof progressSchema>;
export type SpanKind = Span["kind"];
export type SorterLabel = NonNullable<Span["label"]>;
export type RecogniserId = "a" | "b";
