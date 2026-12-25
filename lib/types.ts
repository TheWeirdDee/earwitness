export type RecogniserId = "a" | "b";
export interface Word { text: string; start: number; end: number; confidence: number | null }
export interface SpeechSegment { start: number; end: number }
export type SpanKind = "disputed" | "no_speech" | "unheard";
export type SorterLabel = "trivial" | "substantive";
export type Decision =
  | { kind: "keep"; reading: RecogniserId }
  | { kind: "typed"; text: string }
  | { kind: "nothing_said" }
  | { kind: "bulk_trivial"; reading: RecogniserId };

export interface Span {
  id: string; kind: SpanKind; start: number; end: number;
  a: Word[]; b: Word[];
  label: SorterLabel | null; decision: Decision | null; listenedSeconds: number;
}

export interface Session {
  id: string; source: "cloud" | "local" | "demo";
  durationSeconds: number;
  recognisers: { a: string; b: string; vad: string };
  speech: SpeechSegment[]; agreed: Word[]; spans: Span[];
  expiresAt: string | null; createdAt: string;
}
