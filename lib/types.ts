export type RecogniserId = "a" | "b";
export interface Word { text: string; start: number; end: number; confidence: number | null }
export interface SpeechSegment { start: number; end: number }
export type SpanKind = "disputed" | "no_speech" | "unheard";
export type SorterLabel = "trivial" | "substantive";
export type Decision =
  | { kind: "keep"; reading: RecogniserId }
  | { kind: "typed"; text: string }
  | { kind: "nothing_said" };

export interface Span {
  id: string; kind: SpanKind; start: number; end: number;
  a: Word[]; b: Word[];
  label: SorterLabel | null; decision: Decision | null; listenedSeconds: number;
}

/** What a person has done to a session so far, by span. */
export type Progress = Record<string, { decision: Decision | null; listenedSeconds: number }>;

export interface Session {
  id: string; source: "cloud" | "local" | "demo";
  durationSeconds: number;
  recognisers: { a: string; b: string; vad: string };
  speech: SpeechSegment[]; agreed: Word[]; spans: Span[];
  expiresAt: string | null; createdAt: string;
}
