export const site = {
  name: "Earwitness",
  line: "Two models listen. You check what they disagree on.",
} as const;

export const nav = {
  home: "Earwitness",
  label: "Main",
  start: "Start a transcript",
  menu: "Open the menu",
  close: "Close the menu",
  links: [
    { name: "How it works", href: "/docs" },
    { name: "Evidence", href: "/evidence" },
    { name: "Privacy", href: "/privacy" },
    { name: "Local mode", href: "/local" },
  ],
  skip: "Skip to content",
  loading: "Opening",
} as const;

const REPO = "https://github.com/TheWeirdDee/earwitness";

export const footer = {
  name: "Earwitness",
  line: "Two speech models, one careful listener.",
  built: "Built by Divine for SLAY HACKS 2026, with Claude Code.",
  repo: { name: "Source code", href: REPO },
  groups: [
    { name: "Use it", links: [{ name: "Start a transcript", href: "/new" }, { name: "Open the example", href: "/s/demo-phone" }, { name: "Local mode", href: "/local" }] },
    { name: "Check it", links: [{ name: "Evidence", href: "/evidence" }, { name: "How it works", href: "/docs" }, { name: "Raw results", href: "/evidence/results.json" }] },
    { name: "Trust it", links: [{ name: "What happens to your audio", href: "/privacy" }, { name: "Source code", href: REPO }] },
  ],
} as const;

export const landing = {
  hero: {
    label: "Earwitness",
    claim: ["Two models listen.", "You check what they disagree on."],
    line: "Upload an interview. Earwitness compares two transcripts, flags possible errors and replays the seconds that need your ear.",
    openDemo: "Open a real interview",
    useOwn: "Use your own recording",
  },
  instrument: {
    label: "One disagreement from a real interview",
    source: "Voice of America phone interview, Abuja, 2012",
    sound: "Sound",
    draft: "Draft",
    ask: "They disagree. Listen and decide.",
    hear: "Hear it",
    stop: "Stop",
    keep: (text: string, name: string) => `Keep "${text}", heard by ${name}`,
    settled: (left: number) => `Settled by you. ${left} more to check in this interview.`,
    undo: "Undo",
    next: "Check the rest",
    heard: (name: string, text: string) => `${name} heard: ${text}`,
  },
  numbers: {
    label: "Measured results",
    caught: (n: number, of: number) => ({ value: `${n} of ${of}`, name: "errors in the draft fell inside a flag" }),
    flagged: (percent: string) => ({ value: `${percent}%`, name: "of the audio was flagged to hear again" }),
    missed: (n: number) => ({ value: String(n), name: "errors were missed" }),
    scope: (clips: number, speakers: number) => ({ value: `${clips} clips`, name: `of Nigerian English from ${speakers} speakers` }),
  },
  problem: {
    label: "The problem",
    claim: "Both versions read fine. Only the recording knows.",
    line: "A finished-looking transcript gives you no reason to doubt it. These are from one real phone interview. Play one and judge.",
    play: (time: string) => `Play the moment at ${time}`,
    stop: "Stop",
    time: "At",
  },
  how: {
    label: "How it works",
    claim: "Two transcripts in. One checked transcript out.",
    steps: [
      { name: "Add the recording", line: "Upload a file or record in the browser. No account." },
      { name: "Two models listen separately", line: "Whisper and Nova-3 each write their own transcript. Neither sees the other's. Both run at Deepgram." },
      { name: "Code lines the words up", line: "Every word has a time. Plain code compares them, and a voice detector marks where nobody spoke." },
      { name: "You listen and decide", line: "Each flag replays its own seconds. No model picks the answer or rewrites a word." },
      { name: "Export with a record of the checking", line: "Word, text or subtitles. The method note says what you heard and what is still open." },
    ],
    length: (total: string) => `${total} of audio`,
    quiet: "nobody speaking",
    formats: ["Word", "Text", "Subtitles"],
  },
  silence: {
    label: "Words over silence",
    claim: (seconds: string) => `${seconds} seconds of quiet. One model wrote a sentence.`,
    line: "Speech models can invent words when nobody is talking. Earwitness flags them for you to hear. Nothing is removed until you say so.",
    hear: "Hear the quiet",
    stop: "Stop",
    nothing: "Nothing was said",
    undo: "Put it back",
    wrote: (name: string) => `${name} wrote`,
    removed: "Removed by you",
    open: "Open this recording",
  },
  review: {
    label: "The review",
    claim: "Go straight to the parts in doubt.",
    line: "Every flag is marked on the recording and in the text. Press a key to replay, choose or correct.",
    alt: "The review screen: a transcript with marked words on the left, and the two readings of one word with play and keep buttons on the right.",
    recordings: "To hear again",
    of: (part: string, all: string) => `${part} of ${all}`,
    noisy: "A bad phone line means more flags. This one needs more than half heard again.",
  },
  evidence: {
    label: "Evidence",
    claim: "We measured what it misses.",
    title: (caught: string, missed: string) => `It caught ${caught}% of the errors. It missed ${missed}%.`,
    line: (clips: number, speakers: number) => `${clips} clips of Nigerian English read by ${speakers} speakers, checked against transcripts written by people.`,
    errors: "Errors in the draft",
    audio: "Audio",
    caught: (n: number) => `${n} flagged`,
    missed: (n: number) => `${n} missed`,
    flagged: (t: string) => `${t} flagged`,
    rest: (t: string) => `${t} not flagged`,
    rate: "Wrong words per 100",
    rows: { a: "Whisper alone", b: "Nova-3 alone", settled: "If you fix every flag correctly" },
    ideal: "The last row is a best case, worked out from the flags. No person has been timed doing it.",
    more: "See every miss",
  },
  local: {
    label: "Private recordings",
    claim: "Some interviews can't leave your laptop.",
    line: "Run both models on your own computer instead. After the first download it works with the internet off.",
    cloud: { name: "On this site", steps: ["Your recording is uploaded", "Deepgram transcribes it twice", "Groq sorts short excerpts by importance", "Deleted after 24 hours, or 7 days if you choose"] },
    own: { name: "On your computer", steps: ["Your recording stays where it is", "Whisper and Parakeet run on your machine", "You review it in the browser, with nothing sent"] },
    how: "How to run it",
    privacy: "What happens to your audio",
  },
  end: {
    claim: "Check your next interview.",
    line: "Free, no account. Up to 90 minutes in English.",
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
    line: "Nobody speaks for five seconds. One model wrote a sentence.",
    credit: "A 35-second excerpt of Interview of Blossom Ozurumba, recorded by Olaniyan Olushola, CC BY-SA 4.0.",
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
  relisten: (part: string) => `Re-listen to ${part}`,
  nothingTitle: "Nothing to re-listen to",
  filters: { substantive: "Substantive first", all: "All", silence: "Silence", trivial: "Trivial" },
  bulk: (n: number) => (n === 1 ? "Accept reading A for the one trivial span" : `Accept reading A for all ${n} trivial spans`),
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
  lead: (clips: number, speakers: number, minutes: string) =>
    `${clips} recordings of Nigerian English by ${speakers} speakers, ${minutes} minutes in all. A person wrote down what each one says. We compared.`,
  figures: {
    caught: { name: "of errors caught", line: (n: number, of: number) => `${n} of ${of} errors in the draft sat in a flagged span` },
    flagged: { name: "of the audio flagged", line: (part: string, all: string) => `${part} to hear again, out of ${all}` },
    saved: { name: "you don't re-listen to", line: () => "Everything outside a flagged span" },
    missed: { name: "errors missed", line: () => "Both models agreed, and both were wrong" },
  },
  bars: { errors: "Errors in the draft", audio: "Audio", caught: "caught", missed: "missed", flagged: "flagged", skipped: "not flagged" },
  rates: {
    title: "Word error rate",
    line: "Wrong, missing and extra words, for every 100 words spoken. Lower is better.",
    a: (name: string) => `${name} alone, the draft`,
    b: (name: string) => `${name} alone`,
    settled: "The draft, once every flagged span is settled correctly",
  },
  method: {
    title: "How it was measured",
    lines: [
      "Each speaker's first six sentences of five words or more were joined into one recording, with a second of quiet between them. Nobody picked them by ear or by result.",
      "Both recognisers transcribed every recording, and the same code the site runs marked the spans.",
      "The draft is recogniser A's reading. The reference is the dataset's human transcript.",
      "An error is a wrong, missing or extra word in the draft. Case, punctuation, number format, accents and British or American spelling don't count, using the spelling list OpenAI publishes with Whisper. It counts as caught only when it sits inside a flagged span.",
      "Flagged audio includes the extra second played on each side.",
    ],
  },
  sorter: {
    title: "The sorter",
    line: (trivial: number, disputes: number, hiding: number) =>
      `It tagged ${trivial} of ${disputes} disputes as likely trivial. ${hiding} of those hid a real error, so listening to them still pays.`,
  },
  speakers: {
    title: "Every recording",
    head: { speaker: "Speaker", length: "Length", flagged: "Flagged", words: "Words", errors: "Errors", caught: "Caught", missed: "Missed" },
    total: "All",
  },
  misses: {
    title: (n: number) => `The ${n} errors it missed`,
    line: "Each one is a place where both models agreed closely enough that nothing was flagged.",
    head: { clip: "Clip", at: "At", reference: "Spoken", a: "Draft", b: "Recogniser B" },
    none: "nothing",
  },
  silence: {
    title: "Words written over silence",
    real: (minutes: number, stretches: number, seconds: string) =>
      `In a real ${minutes}-minute radio interview, people stopped talking ${stretches} times for two seconds or more, ${seconds} in all.`,
    found: "Where nobody was speaking, a model still wrote words:",
    foundNone: "Neither model wrote words where the audio was flat.",
    at: (time: string, level: number, name: string) => `${time}, ${level} dB, ${name}`,
    constructed: (recordings: number, seconds: number, a: number, b: number) =>
      `Constructed test: 10 seconds of room tone placed inside ${recordings} of the recordings above, ${seconds} seconds in all. Whisper wrote ${a} words over it and Nova-3 wrote ${b}.`,
    flagged: (flagged: number, all: number) => `${flagged} of those ${all} were flagged.`,
    quiet: (recordings: number, by: number, words: number, alarms: number) =>
      `False alarms: the same ${recordings} recordings turned down by ${by} dB. Of ${words} words in the draft, ${alarms} ${alarms === 1 ? "was" : "were"} wrongly marked as written over silence.`,
  },
  runs: {
    title: "An hour of audio, timed",
    line: (minutes: number) => `The ${minutes}-minute interview on this site, uploaded to this site. Times count from the start.`,
    stages: { uploaded: "Uploaded", prepared: "Prepared", compared: "Compared", listened: "Both models finished" },
    refusalTitle: "When one model is missing",
    refusal: "With recogniser B's key taken away, nothing is compared. The run stops and says which one failed:",
  },
  source: {
    title: "Source",
    data: "Crowdsourced high-quality Nigerian English speech data set, by Google. OpenSLR SLR70, CC BY-SA 4.0. The words quoted on this page come from it under the same licence.",
    dataLink: "https://www.openslr.org/70/",
    run: (date: string, commit: string) => `Measured on ${date} at commit ${commit}.`,
    file: "All results as JSON",
    command: "pnpm evidence",
    repeat: "runs it again.",
  },
} as const;

export const privacy = {
  title: "What happens to your audio",
  lead: "Two companies hear or read part of it. Here is which part, where it goes and how long it stays.",
  diagram: {
    label: "The path your recording takes",
    you: { name: "Your browser", line: "Your recording" },
    us: { name: "Earwitness", line: "Private storage on Vercel. Finds silence, compares, marks." },
    deepgram: { name: "Deepgram", line: "Runs both recognisers" },
    groq: { name: "Groq", line: "Sorts disputes into trivial or substantive" },
    audio: "audio",
    words: "words and times",
    disputes: "disputed words, text only",
    labels: "labels",
    review: "transcript to check",
  },
  head: { thing: "Thing", where: "Where it goes", kept: "Kept" },
  rows: [
    { thing: "Your original file", where: "Vercel Blob, private store", kept: "Deleted when preparing finishes" },
    {
      thing: "16 kHz mono copy of your audio", where: "Deepgram, which runs both recognisers, as bytes over HTTPS",
      kept: "By us until the comparison finishes. By them, with training opted out: \u201conly for the duration necessary to process the request\u201d.",
    },
    { thing: "Playback copy, word timings, your decisions", where: "Vercel Blob, private store", kept: "24 hours or 7 days, or until you delete" },
    {
      thing: "Disputed words with a few words of context", where: "Groq, which runs gpt-oss-20b. Text only",
      kept: "By them: \u201cBy default, Groq does not retain customer data for inference requests.\u201d Groq may log requests for up to 30 days to fix faults or stop abuse.",
    },
    { thing: "Audio to any language model", where: "Never sent", kept: "" },
    { thing: "Accounts, emails, analytics on your content", where: "Never collected", kept: "" },
  ],
  expiry: "An expired session stops opening at that minute. Its files are erased by a job that runs once a day.",
  link: "The link is the key. Anyone with it can open the session until it's deleted.",
  localMode: "Use local mode for recordings whose consent doesn't cover upload.",
  localLink: "Run it on your own computer",
  demos: "The example recordings are published under open licences and credited where they appear. A phone number read out on air was cut from one.",
  termsTitle: "The terms quoted here",
  terms: [
    { name: "Deepgram, model improvement opt-out", href: "https://developers.deepgram.com/docs/the-deepgram-model-improvement-partnership-program" },
    { name: "Groq, your data", href: "https://console.groq.com/docs/your-data" },
  ],
} as const;

export const docs = {
  title: "How it works",
  lead: "Two recognisers listen, code compares, and you settle what's left.",
  steps: [
    { name: "Two models listen separately", text: "OpenAI's Whisper large-v2 and Deepgram's Nova-3 each transcribe the whole recording. They come from different companies, so they are less likely to make the same mistake in the same place." },
    { name: "A third finds the silence", text: "Silero VAD marks where somebody is speaking. It hears sound and never sees a word." },
    { name: "Code lines the words up", text: "Words match when they read the same, after case, punctuation and number format are set aside, and sit within 1.5 seconds of each other. Everything left over is a dispute. Disputes closer than 0.6 seconds are joined into one." },
    { name: "Words over silence are flagged", text: "If less than a fifth of a word's time overlaps speech, for half a second or longer, it is struck out for you to check. That holds even when both models wrote it." },
    { name: "A small model sorts the queue", text: "gpt-oss-20b, run by Groq, reads the disputed words and tags each one trivial or substantive. It can only answer with labels. Code rejects anything else and never lets a changed number, a changed name or a \u201cnot\u201d count as trivial." },
    { name: "You settle each span", text: "Replay the exact seconds, keep one reading, type your own, or mark that nothing was said. No language model writes a word of your transcript." },
  ],
  marksTitle: "The marks",
  marks: {
    disputed: { sample: "fifty five", text: "The models disagree. The draft shows Whisper's reading." },
    inserted: { sample: "you know,", text: "Only the second model heard this." },
    struck: { sample: "thank you for watching", text: "Words over no speech." },
    unheard: { sample: "speech here, no words", text: "Somebody spoke for 1.5 seconds or more and neither model wrote anything." },
    settled: { sample: "sixty five", text: "You settled it." },
  },
  localTitle: "On your own computer",
  localLead: "For recordings that can't leave your laptop. Install uv, get the source, then:",
  localCommands: "git clone https://github.com/TheWeirdDee/earwitness\ncd earwitness/local\nuv run earwitness-local interview.m4a",
  localText: [
    "It runs Whisper small.en and NVIDIA's Parakeet TDT 0.6B v2 on your processor and follows the same rules as this site. The first run downloads both models, about 1 GB. After that it works with the network off.",
    "It writes interview.earwitness.json beside the recording. Open the two files together to review and export. That page reads them in your browser and sends nothing.",
  ],
  localLink: "Open a local session",
  ideaTitle: "Where the idea comes from",
  idea: {
    before: "Koenecke, Choi, Mei, Schellmann and Sloane transcribed the same recordings twice and compared the two runs. They found that \u201croughly 1% of audio transcriptions contained entire hallucinated phrases or sentences\u201d. Earwitness borrows that comparison. ",
    paper: "Careless Whisper: Speech-to-Text Hallucination Harms, FAccT 2024",
    href: "https://arxiv.org/abs/2402.08021",
  },
  creditsTitle: "Credits and licences",
  creditsHead: { name: "Name", use: "What it does here", licence: "Licence" },
  credits: [
    { name: "Whisper large-v2, OpenAI", use: "Recogniser A, run by Deepgram", licence: "MIT", href: "https://github.com/openai/whisper" },
    { name: "Nova-3, Deepgram", use: "Recogniser B", licence: "Commercial API", href: "https://deepgram.com" },
    { name: "gpt-oss-20b, OpenAI", use: "Sorts disputes, run by Groq", licence: "Apache 2.0", href: "https://huggingface.co/openai/gpt-oss-20b" },
    { name: "Silero VAD", use: "Finds silence", licence: "MIT", href: "https://github.com/snakers4/silero-vad" },
    { name: "Whisper small.en, through faster-whisper", use: "Local recogniser A", licence: "MIT", href: "https://github.com/SYSTRAN/faster-whisper" },
    { name: "Parakeet TDT 0.6B v2, NVIDIA", use: "Local recogniser B", licence: "CC BY 4.0", href: "https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2" },
    { name: "sherpa-onnx", use: "Runs Parakeet locally", licence: "Apache 2.0", href: "https://github.com/k2-fsa/sherpa-onnx" },
    { name: "FFmpeg, through ffmpeg-static", use: "Reads and converts audio", licence: "GPL 3.0", href: "https://ffmpeg.org" },
    { name: "Nigerian English speech data set, Google", use: "The evidence", licence: "CC BY-SA 4.0", href: "https://www.openslr.org/70/" },
    { name: "Interview of Blossom Ozurumba, Olaniyan Olushola", use: "Example recording", licence: "CC BY-SA 4.0", href: "https://commons.wikimedia.org/wiki/File:Interview_of_Blossom_Ozurumba.ogg" },
    { name: "Obiora Ani interview, Voice of America", use: "Example recording", licence: "Public domain", href: "https://av.voanews.com/Videoroot/Archive/MediaAssets2/english/2012_01/mpuga-obiora-14jan2012.mp3" },
    { name: "Newsreader and IBM Plex Mono", use: "Typefaces", licence: "SIL OFL 1.1", href: "https://fonts.google.com/specimen/Newsreader" },
    { name: "Phosphor", use: "Icons", licence: "MIT", href: "https://phosphoricons.com" },
  ],
  creditsRest: "Every package and its licence is listed in the README.",
  built: "Built for SLAY HACKS 2026 with Claude Code.",
} as const;
