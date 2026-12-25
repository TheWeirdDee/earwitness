export const site = {
  name: "Earwitness",
  line: "Two models listen. You re-listen only where they disagree.",
} as const;

export const nav = {
  home: "Earwitness",
  label: "Main",
  links: { new: "Transcribe", evidence: "Evidence", privacy: "Your audio", docs: "How it works" },
  skip: "Skip to content",
  loading: "Opening",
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

export const demos = {
  "demo-long": {
    title: "A 58-minute radio interview",
    line: "Two Nigerian speakers on a bad connection.",
    credit: "Interview of Blossom Ozurumba, recorded by Olaniyan Olushola, CC BY-SA 4.0. 28 seconds with a phone number were cut.",
  },
  "demo-pause": {
    title: "A pause with a sentence in it",
    line: "Nobody speaks for five seconds. One model wrote a question.",
    credit: "A 40-second excerpt of Interview of Blossom Ozurumba, recorded by Olaniyan Olushola, CC BY-SA 4.0.",
  },
  "demo-phone": {
    title: "A 4-minute phone interview",
    line: "Obiora Ani on Nigeria's fuel subsidy.",
    credit: "Voice of America interview with Obiora Ani, 14 January 2012, public domain.",
  },
} as const;

export const upload = {
  title: "Upload or record",
  examplesTitle: "Open an example",
  yoursTitle: "Use your own",
  drop: "Drop a recording here, or choose a file",
  formats: "MP3, M4A, WAV, OGG, WebM or FLAC. Up to 90 minutes and 200 MB. English only.",
  choose: "Choose a file",
  record: "Record now",
  recording: "Recording",
  stop: "Stop and transcribe",
  discard: "Discard",
  level: "Microphone level",
  keepTitle: "How long to keep it",
  noMic: "This browser can't record. Upload a file instead.",
  tooShort: "That recording is empty. Try again.",
  uploading: "Uploading",
  tooBig: "This file is over 200 MB. Save it as an MP3 or M4A and try again, or use the local command.",
  keep: { day: "24 hours", week: "7 days" },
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
  title: "Listening",
  waiting: "waiting",
  working: "working",
  tagging: "sorting what's left",
  finished: "done",
  done: (seconds: number) => `done, ${seconds} s`,
  parts: (done: number, total: number) => `${done} of ${total} parts`,
  closeTab: "You can close this tab. This link picks up where it stopped.",
  partFailed: (part: number, reason: string) => `Part ${part} failed (${reason})`,
  timedOut: (id: "A" | "B") => `recogniser ${id} timed out`,
  retry: "Retry part",
  busy: (id: "A" | "B") => `recogniser ${id} is busy`,
  noAnswer: (id: "A" | "B") => `recogniser ${id} didn't answer`,
  network: "the connection dropped",
  tryAgain: "Try again",
  stopped: "This stopped partway. Nothing finished is lost.",
  tooLong: "This file is longer than 90 minutes. Split it, or use the local command. It has been deleted.",
  unreadable: "That isn't an audio file we can read. It has been deleted.",
  down: (id: "A" | "B") =>
    `Recogniser ${id} isn't answering. Nothing is compared until both have listened.`,
} as const;

export const review = {
  pageTitle: "Review",
  kinds: {
    disputed: "The models disagree",
    no_speech: "Words over no speech",
    unheard: "Speech here, no words",
  },
  unheardMark: "speech here, no words",
  reading: (id: "A" | "B", name: string) => `${id}, ${name}`,
  noWords: "no words",
  play: "Play",
  pause: "Pause",
  playAll: "Play from here",
  wider: "wider",
  speed: "Speed",
  previous: "Previous",
  next: "Next",
  keepA: "Keep A",
  keepB: "Keep B",
  type: "Type what you hear",
  nothing: "Nothing was said",
  skip: "Skip",
  undo: "Undo",
  save: "Save",
  cancel: "Cancel",
  typeLabel: "What you hear",
  settledAs: {
    a: "You kept A",
    b: "You kept B",
    typed: "You typed this",
    nothing: "You heard nothing",
    bulk: "Accepted without listening",
  },
  position: (at: number, total: number) => `${at} of ${total}`,
  queueLabel: "Queue",
  tapeLabel: "The whole recording",
  galleyLabel: "Transcript",
  keysLabel: "Keys",
  filterLabel: "Show",
  emptyFilter: "Nothing here.",
  saveFailed: "Your last change wasn't saved. Check your connection and settle one more span to try again.",
  audioFailed: "The audio didn't load. Reload the page to try again.",
  legend: { speech: "speech", silence: "silence", open: "to check", settled: "settled" },
  trivial: "likely trivial",
  substantive: "substantive",
  keys: [
    ["Space", "replay"],
    ["1", "keep A"],
    ["2", "keep B"],
    ["E", "type"],
    ["X", "nothing was said"],
    ["S", "skip"],
    ["J K", "move"],
    ["Z", "undo"],
  ],
  counter: (settled: number, total: number, left: string, length: string) =>
    `${settled} of ${total} settled. ${left} left to listen, of ${length}.`,
  landingCounter: (listen: number, total: number) => `Re-listen to ${listen} of ${total} minutes`,
  nothingTitle: "Nothing to re-listen to",
  filters: { substantive: "Substantive first", all: "All", silence: "Silence", trivial: "Trivial" },
  bulk: (n: number) => `Accept reading A for all ${n} trivial spans`,
  bulkConfirm: "These won't be listened to. The method note will say so.",
  bulkAccept: "Accept them",
  nothingFlagged:
    "Both recognisers agreed on every word and found no words over silence. That doesn't prove the transcript is right. The evidence page shows how often agreement is still wrong.",
  allSettled: (total: number, listened: string) => `All ${total} settled. ${listened} re-listened`,
  deleted: "This session was deleted. Nothing of it is kept.",
  evidenceLink: "See the evidence",
  startAgain: "Transcribe a recording",
  demo: (credit: string) => `Example recording. ${credit} Your decisions here stay on this device.`,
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
  back: "Back to review",
  preparing: "Making the file",
  failed: "The file couldn't be made. Try again.",
  open: (n: number) => (n === 1 ? "1 span is unsettled. It prints with both readings." : `${n} spans are unsettled. They print with both readings.`),
  files: {
    docx: { name: "Word", line: "Transcript and method note, .docx" },
    txt: { name: "Plain text", line: "Transcript and method note, .txt" },
    srt: { name: "Captions", line: "Timed captions, .srt" },
  },
  deleteAsk: "The audio, the transcript and your decisions will be gone for good.",
  deleteYes: "Delete it",
  deleteNo: "Keep it",
  deleteFailed: "That didn't delete. Try again.",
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
  open: "Open the session",
  close: "Close this session",
  howTo: "Make the file on your own computer first:",
  command: "uv run earwitness-local interview.m4a",
  showExport: "Export",
  showReview: "Back to review",
  unsaved: "Your decisions live in this tab only. Export before you close it.",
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
