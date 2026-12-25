export const site = {
  name: "Earwitness",
  line: "Two models listen. You re-listen only where they disagree.",
} as const;

export const landing = {
  hero: {
    label: "Earwitness",
    claim: "Two models listen. You re-listen only where they disagree.",
    line: "Upload an interview. Get a transcript that shows where to check it.",
    openDemo: "Open a real interview",
    useOwn: "Use your own recording",
  },
  problem: {
    label: "The problem",
    claim: "An AI transcript looks finished. That's the problem.",
    line: "It mishears names and can write words nobody said.",
  },
  disagreement: {
    label: "Disagreement",
    claim: "Where two recognisers differ, one of them is wrong.",
    line: "Their words are lined up by time and every difference is marked.",
  },
  silence: {
    label: "Silence",
    claim: "Words over no speech get struck out.",
    line: "Words written in the quiet are flagged even when both models agree.",
    pauseOnly: "Nothing was said here. Nothing is written here.",
  },
  queue: {
    label: "The queue",
    claim: (listen: string, total: string) => `${listen} minutes, not ${total}.`,
    line: "Each flagged span replays its exact seconds. One key settles it.",
  },
  note: {
    label: "The note",
    claim: "A method note your supervisor can read.",
    line: "Every export states what was re-listened to and corrected.",
  },
  evidence: {
    label: "Evidence",
    claim: "We measured what it misses.",
    line: (caught: string, flagged: string, n: number) =>
      `${caught}% of errors caught while flagging ${flagged}% of the audio, on ${n} clips of accented English.`,
  },
  local: {
    label: "Private recordings",
    claim: "Some interviews can't leave your laptop.",
    line: "One command runs both recognisers on your machine.",
  },
} as const;

export const upload = {
  title: "Upload or record",
  demos: {
    long: "A long research interview",
    pause: "A voice note with a long pause",
    phone: "A short accented-English phone interview",
  },
  keep: { day: "Keep for 24 hours", week: "Keep for 7 days" },
  deletion: "Your original file is deleted as soon as it's prepared.",
  readMore: "Read what happens to your audio.",
  progress: (percent: number, sent: string, total: string) => `${percent}%, ${sent} of ${total} MB`,
  cancel: "Cancel",
  failed: (percent: number) => `The upload stopped at ${percent}%. Try again.`,
  micDenied: "Your browser blocked the microphone. Allow it in the address bar, or upload a file.",
  tooLong: (length: string) =>
    `This file is ${length}. Earwitness takes up to 90 minutes. Split it, or use the local command.`,
  wrongType: "That isn't an audio file we can read.",
  dailyLimit:
    "Earwitness has transcribed all it can today. The examples still work, and the local command has no limit.",
} as const;

export const processing = {
  prepare: "Preparing audio",
  a: "Recogniser A (Whisper)",
  b: "Recogniser B (Nova-3)",
  silence: "Finding silence",
  compare: "Comparing",
  waiting: "waiting",
  done: (seconds: number) => `done, ${seconds} s`,
  parts: (done: number, total: number) => `${done} of ${total} parts`,
  closeTab: "You can close this tab. This link picks up where it stopped.",
  partFailed: (part: number, reason: string) => `Part ${part} failed (${reason})`,
  timedOut: (id: "A" | "B") => `recogniser ${id} timed out`,
  retry: "Retry part",
  down: (id: "A" | "B") =>
    `Recogniser ${id} isn't answering. Nothing is compared until both have listened.`,
} as const;

export const review = {
  kinds: {
    disputed: "The models disagree",
    no_speech: "Words over no speech",
    unheard: "Speech here, no words",
  },
  unheardMark: "speech here, no words",
  readingA: "A, Whisper",
  readingB: "B, Nova-3",
  play: "Play",
  wider: "wider",
  keepA: "Keep A",
  keepB: "Keep B",
  type: "Type what you hear",
  nothing: "Nothing was said",
  skip: "Skip",
  trivial: "likely trivial",
  substantive: "substantive",
  keys: {
    Space: "replay",
    "1": "keep A",
    "2": "keep B",
    E: "type",
    X: "nothing was said",
    S: "skip",
    "J K": "move",
    Z: "undo",
  },
  counter: (settled: number, total: number, left: string, length: string) =>
    `${settled} of ${total} settled. ${left} left to listen, of ${length}.`,
  landingCounter: (listen: string, total: string) => `Re-listen to ${listen} of ${total} minutes`,
  filters: { substantive: "Substantive first", all: "All", silence: "Silence", trivial: "Trivial" },
  bulk: (n: number) => `Accept reading A for all ${n} trivial spans`,
  bulkConfirm: "These won't be listened to. The method note will say so.",
  nothingFlagged:
    "Both recognisers agreed on every word and found no words over silence. That doesn't prove the transcript is right. The evidence page shows how often agreement is still wrong.",
  allSettled: (total: number, listened: string) => `All ${total} settled. ${listened} re-listened`,
  deleted: "This session was deleted. Nothing of it is kept.",
  demo: "Example recording, used with permission. Your decisions here stay on this device.",
  export: "Export",
} as const;

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

export interface NoteCounts {
  a: string;
  b: string;
  vad: string;
  spans: number;
  flagged: string;
  total: string;
  relistened: string;
  corrected: number;
  confirmed: number;
  removed: number;
  acceptedUnheard: number;
  unsettled: number;
}

export const exporting = {
  title: "Export",
  timecodes: "Paragraph timecodes",
  unsettled: (a: string, b: string) =>
    `[unsettled: ${a ? `"${a}"` : "no words"} / ${b ? `"${b}"` : "no words"}]`,
  unsettledSpeech: "[unsettled: speech here, no words]",
  docTitle: "Interview transcript",
  noteTitle: "Method note",
  deleteNow: "Delete this session now",
  deleted: "Deleted. Audio, transcript and decisions are gone.",
  note: (c: NoteCounts) =>
    `Two speech recognisers (${c.a} and ${c.b}) transcribed this recording independently. ` +
    `Earwitness aligned their words by time and used a voice-activity detector (${c.vad}) to find passages with no speech. ` +
    `${count(c.spans, "span")} covering ${c.flagged} of ${c.total} ${c.spans === 1 ? "was" : "were"} flagged. ` +
    `The researcher re-listened to ${c.relistened}, corrected ${count(c.corrected, "span")}, confirmed ${c.confirmed} and ` +
    `removed ${count(c.removed, "passage")} transcribed over silence. ` +
    `${count(c.acceptedUnheard, "trivial difference")} ${c.acceptedUnheard === 1 ? "was" : "were"} accepted without listening. ` +
    `${count(c.unsettled, "span")} ${c.unsettled === 1 ? "is" : "are"} unsettled. ` +
    `Passages where both recognisers agreed were not re-listened to.`,
} as const;

export const local = {
  title: "Open a local session",
  pickSession: "The .earwitness.json file",
  pickAudio: "The audio file",
  fixed: "Local session. This page makes no network calls with your audio or text.",
  wrongFile: "This file wasn't made by the Earwitness local command.",
} as const;

export const evidence = {
  title: "Evidence",
} as const;

export const privacy = {
  title: "What happens to your audio",
  head: { thing: "Thing", where: "Where it goes", kept: "Kept" },
  rows: {
    original: {
      thing: "Your original file",
      where: "Vercel Blob, private store",
      kept: "Deleted when preparing finishes",
    },
    parts: {
      thing: "16 kHz mono parts of your audio",
      where: "Deepgram, which runs both recognisers, as bytes over HTTPS",
      kept: (terms: string) => `By us until the session expires. By them: ${terms}`,
    },
    session: {
      thing: "Playback copy, word timings, your decisions",
      where: "Vercel Blob, private store",
      kept: "24 hours or 7 days, or until you delete",
    },
    disputes: {
      thing: "Disputed words with a few words of context",
      where: "Groq (gpt-oss-20b), text only",
      kept: (terms: string) => `By them: ${terms}`,
    },
    audioToLanguageModel: { thing: "Audio to any language model", where: "Never sent", kept: "" },
    accounts: {
      thing: "Accounts, emails, analytics on your content",
      where: "Never collected",
      kept: "",
    },
  },
  link: "The link is the key. Anyone with it can open the session until it's deleted.",
  localMode: "Use local mode for recordings whose consent doesn't cover upload.",
  demos: "Demo recordings are used with permission, names redacted.",
} as const;

export const docs = {
  title: "How it works",
} as const;
