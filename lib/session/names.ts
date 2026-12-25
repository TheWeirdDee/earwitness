export const RECOGNISERS = {
  a: "OpenAI Whisper large-v2", b: "Deepgram Nova-3", vad: "Silero VAD",
} as const;

/** What a small label calls a recogniser. */
export function shortName(recogniser: string): string {
  return ["Whisper", "Nova-3", "Parakeet"].find((name) => recogniser.includes(name)) ?? recogniser;
}
