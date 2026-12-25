export const site = {
  name: "Earwitness",
  line: "Two models listen. You check what they disagree on.",
} as const;

export const nav = {
  home: "Earwitness",
  toHome: "Earwitness, home page",
  label: "Main",
  start: "Start a transcript",
  menu: "Open the menu",
  close: "Close the menu",
  links: [
    { name: "How it works", href: "/#how" },
    { name: "Evidence", href: "/evidence" },
    { name: "Privacy", href: "/privacy" },
    { name: "Local mode", href: "/local" },
  ],
  skip: "Skip to content",
} as const;

const REPO = "https://github.com/TheWeirdDee/earwitness";

export const footer = {
  name: "Earwitness",
  line: "Two speech models listen. You decide.",
  built: "Built by Divine for SLAY HACKS 2026, with Claude Code.",
  repo: { name: "Source code", href: REPO },
  groups: [
    { name: "Use it", links: [{ name: "Start a transcript", href: "/new" }, { name: "Open the example", href: "/s/demo-phone" }, { name: "Local mode", href: "/local" }] },
    { name: "Check it", links: [{ name: "Evidence", href: "/evidence" }, { name: "Technical docs", href: "/docs" }, { name: "Raw results", href: "/evidence/results.json" }] },
    { name: "Trust it", links: [{ name: "What happens to your audio", href: "/privacy" }, { name: "Source code", href: REPO }] },
  ],
} as const;

export const lost = {
  missing: { title: "Nothing recorded here", line: "The page you asked for doesn't exist. If you followed a link to a session, check that you copied all of it." },
  broken: { title: "This page stopped working", line: "Decisions you had already saved are kept. Try again, or go back to the start." },
  retry: "Try again",
  home: "Go to the home page",
  start: "Start a transcript",
} as const;

export const landing = {
  hero: {
    label: "Earwitness",
    claim: ["Catch transcription mistakes", "before you quote them."],
    line: "Two speech models transcribe the same interview. Earwitness flags disagreements and words over silence, so you can listen and decide.",
    openDemo: "Try a real interview",
    useOwn: "Upload a recording",
  },
  instrument: {
    label: "One disagreement from a real interview",
    source: "Voice of America phone interview, Abuja, 2012",
    sound: "Sound",
    draft: "Draft",
    ask: "They disagree. Listen and decide.",
    hear: "Hear it",
    stop: "Stop",
    loading: "Loading",
    keep: (text: string, name: string) => `Keep "${text}", heard by ${name}`,
    settled: (left: number) => (left === 0 ? "Saved. Every flag in this interview is settled." : `Saved in the full example. ${left} more to check there.`),
    undo: "Undo",
    next: "Open the full example",
    heard: (name: string, text: string) => `${name} heard: ${text}`,
  },
  numbers: {
    label: "Measured results",
    caught: (n: number, of: number, percent: string) => ({ value: `${percent}%`, name: `of draft errors were inside a flag, ${n} of ${of}` }),
    flagged: (percent: string) => ({ value: `${percent}%`, name: "of the audio fell inside a flag" }),
    missed: (n: number) => ({ value: String(n), name: "errors had no flag. We list every one" }),
    scope: (clips: number, speakers: number) => ({ value: `${clips} clips`, name: `of Nigerian English, ${speakers} speakers` }),
  },
  problem: {
    label: "The problem",
    claim: "Both versions read fine. Only the recording knows.",
    line: "Nothing in a finished transcript tells you to doubt it. These are from one real phone interview. Play one and judge.",
    play: (time: string) => `Play the moment at ${time}`,
    stop: "Stop",
  },
  how: {
    label: "How it works",
    claim: "Two transcripts in. You decide what needs correcting.",
    docs: "Read the technical docs",
    steps: [
      { name: "Add the recording", line: "Upload a file or record in the browser. No account." },
      { name: "Two models listen separately", line: "Whisper and Nova-3 come from different companies. Neither sees what the other wrote. Both run at Deepgram." },
      { name: "Code lines the words up", line: "Every word has a time. Plain code compares them, and a voice detector marks where nobody spoke." },
      { name: "You listen and decide", line: "Each flag replays its own seconds. A small language model sorts the list, and never writes or changes a word." },
      { name: "Export with a record of the checking", line: "Word, text or subtitles. The method note says what you heard and what is still open." },
    ],
    formats: ["Word", "Text", "Subtitles"],
  },
  silence: {
    label: "Words over silence",
    claim: (seconds: string) => `${seconds} seconds of quiet. One model wrote a sentence.`,
    line: "The voice detector found no speech in the dark part. Earwitness flags the words written there, and removes nothing until you say so.",
    hear: "Hear the quiet",
    stop: "Stop",
    nothing: "Nothing was said",
    undo: "Put it back",
    wrote: (name: string) => `${name} wrote`,
    removed: "Removed by you, and saved in the full example",
    open: "Open this recording",
  },
  review: {
    label: "The review",
    claim: "Go straight to the parts in doubt.",
    line: "Every flag is marked on the recording and in the text. Press a key to replay, choose or correct.",
    alt: "The review screen: a transcript with marked words on the left, and the two readings of one word with play and keep buttons on the right.",
    of: (part: string, all: string) => `${part} of ${all}`,
    noisy: "A bad phone line means more flags. This one needs more than half heard again.",
  },
  evidence: {
    label: "Evidence",
    claim: "We measured what it misses.",
    title: (caught: string, missed: string) => `It flagged ${caught}% of the errors. It missed ${missed}%.`,
    line: (clips: number, speakers: number) => `${clips} clips of Nigerian English read by ${speakers} speakers, checked against transcripts written by people.`,
    audio: "Audio",
    caught: (n: number) => `${n} flagged`,
    missed: (n: number) => `${n} missed`,
    flagged: (t: string) => `${t} flagged`,
    rest: (t: string) => `${t} not flagged`,
    tally: (caught: number, missed: number) => `${caught + missed} errors drawn as tally marks. ${caught} were inside a flag and ${missed} were missed.`,
    rate: "Wrong words per 100",
    rows: { a: "Whisper alone", b: "Nova-3 alone", settled: "Best case, if every flag were fixed correctly" },
    ideal: "The best case is an estimate worked out by code. No person has done it, and nobody has been timed.",
    more: "See every miss",
  },
  local: {
    label: "Private recordings",
    claim: "Some interviews can't leave your laptop.",
    line: "Run both models on your own computer instead. After the first download it works with the internet off.",
    cloud: { name: "On this site", steps: ["Your recording is uploaded", "Deepgram transcribes it twice", "Groq sorts short excerpts by importance", "Deleted after 24 hours, or 7 days if you choose"] },
    own: { name: "On your computer", steps: ["Your recording stays where it is", "Whisper and Parakeet run on your machine", "You review it in the browser, with nothing sent", "You save the result yourself"] },
    run: "A real run on a laptop, with the 4-minute example",
    how: "How to run it",
    privacy: "What happens to your audio",
  },
  end: {
    claim: "Check your next interview.",
    line: "Free, with no account. Up to 90 minutes, in English.",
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
  title: "Start a transcript",
  examplesTitle: "Or try one of ours",
  examplesLine: "No upload, no waiting. Each one is a real recording.",
  exampleFacts: (length: string, flags: number, left: string) => `${length}. ${flags === 1 ? "1 flag" : `${flags} flags`}, ${left} to hear.`,
  yoursTitle: "Your recording",
  drop: "Drop a recording here",
  formats: "MP3, M4A, WAV, OGG, WebM or FLAC. Up to 90 minutes and 200 MB. English only.",
  choose: "Choose a file",
  record: "Record now",
  asking: "Allow the microphone in your browser",
  recording: "Recording",
  stop: "Stop",
  discard: "Discard",
  level: "Microphone level",
  noMic: "This browser can't record. Choose a file instead.",
  noDevice: "No microphone could be opened. Check that one is connected and that no other app is using it.",
  tooShort: "That recording is empty. Try again.",
  ended: { limit: "Recording stopped at the 90-minute limit. Everything up to there is kept.", lost: "The microphone was disconnected. Everything up to there is kept." },
  reading: "Reading the file",
  facts: (length: string | null, size: string) => (length ? `${length}, ${size} MB` : `${size} MB`),
  another: "Choose another",
  saveRecording: "Save it to this device",
  whereTitle: "Where it goes",
  where: [
    "Deepgram transcribes the audio twice, with two different models. We opt out of training on it.",
    "Groq sorts the short passages where they differ. It gets those words and a few around them, never the sound.",
    "Your original file is deleted once it's prepared.",
  ],
  readMore: "Read what happens to your audio",
  keepLocal: "Can't upload it? Use your own computer",
  keepTitle: "Delete the rest after",
  keep: { day: "24 hours", week: "7 days" },
  permission: "I have permission to transcribe this recording.",
  start: "Start",
  uploading: "Uploading",
  uploadingLine: "Keep this tab open until the upload is done.",
  tooBig: "This file is over 200 MB. Save it as an MP3 or M4A and try again, or use local mode.",
  progress: (percent: number, sent: string, total: string) => `${percent}%, ${sent} of ${total} MB`,
  cancel: "Cancel",
  failed: (percent: number) => `The upload stopped at ${percent}%. Your file is still here, so you can try again.`,
  micDenied: "Your browser blocked the microphone. Allow it in the address bar, or choose a file.",
  tooLong: (length: string) =>
    `This file is ${length}. Earwitness takes up to 90 minutes. Split it, or use local mode.`,
  wrongType: "That isn't an audio file we can read. Use MP3, M4A, WAV, OGG, WebM or FLAC.",
  dailyLimit:
    "Earwitness has transcribed all it can today. The examples still work, and local mode has no limit.",
} as const;

export const processing = {
  title: "Transcribing",
  steps: {
    prepare: { name: "Prepare the audio", line: "Make one clean copy, then delete your original." },
    listen: { name: "Listen, part by part", line: "Two speech models and a voice detector each take every part." },
    compare: { name: "Compare word by word", line: "Line both transcripts up and flag where they differ." },
  },
  state: { waiting: "Waiting", working: "Working", done: "Done" },
  parts: (done: number, total: number) => `${done} of ${total}`,
  partsLabel: "Parts of the recording",
  noSound: "The sound appears here once it's prepared",
  keepOpen: "Keep this tab open. If you close it, open this link again and it carries on from the parts already done.",
  elsewhere: "Another tab is already working on this. This one follows along, and takes over if you close the other.",
  pace: "A one-hour interview took about 4 and a half minutes when we tested it.",
  partFailed: (parts: readonly number[], reason: string) => `${parts.length === 1 ? "Part" : "Parts"} ${new Intl.ListFormat("en-GB").format(parts.map(String))} failed: ${reason}.`,
  timedOut: (id: "A" | "B") => `${id === "A" ? "Whisper" : "Nova-3"} took too long`,
  retry: "Try the failed parts again",
  busy: (id: "A" | "B") => `${id === "A" ? "Whisper" : "Nova-3"} is busy`,
  noAnswer: (id: "A" | "B") => `${id === "A" ? "Whisper" : "Nova-3"} didn't answer`,
  network: "the connection dropped",
  tryAgain: "Try again",
  stopped: "This stopped partway. Nothing finished is lost.",
  tooLong: "This file is longer than 90 minutes. Split it, or use local mode. It has been deleted.",
  unreadable: "We can't read this file. It isn't audio, or it's damaged. It has been deleted.",
  down: (id: "A" | "B") =>
    `${id === "A" ? "Whisper" : "Nova-3"} isn't answering. Nothing is compared until both models have listened.`,
} as const;

export const review = {
  pageTitle: "Review",
  untitled: "Your recording",
  cut: (file: string, heard: string) => `This file says it is ${file} long, but only ${heard} could be read. It may be cut off or damaged, so check it against your original.`,
  kinds: {
    disputed: "The models disagree",
    no_speech: "Words, but no speech",
    unheard: "Speech, but no words",
  },
  why: {
    no_speech: "The voice detector found no speech here. Listen before you decide.",
    unheard: "Somebody speaks here, and neither model wrote a word.",
    minor: "Possibly minor. Still check it.",
  },
  unheardMark: "speech here, no words",
  noWords: "No words",
  keep: (name: string) => `Keep ${name}'s words`,
  context: "In the transcript",
  play: "Play",
  pause: "Pause",
  loading: "Loading",
  wider: "Wider",
  reset: "Reset",
  speed: "Speed",
  previous: "Previous",
  next: "Next",
  type: "Type what you hear",
  nothing: "Nothing was said",
  undo: "Undo",
  save: "Save",
  cancel: "Cancel",
  typeLabel: "What you hear",
  settledAs: {
    keep: (name: string) => `You kept ${name}'s words`,
    typed: "You typed this",
    nothing: "You marked that nothing was said",
  },
  position: (at: number, total: number) => `${at} of ${total}`,
  queueLabel: "What to check",
  openQueue: "Show the readings",
  closeQueue: "Hide the readings",
  tapeLabel: "The whole recording",
  galleyLabel: "Transcript",
  filterLabel: "Show",
  filters: { open: "To check", no_speech: "No speech", unheard: "No words", minor: "Possibly minor", settled: "Reviewed" },
  find: "Find a word or a time",
  findClear: "Clear the search",
  findNone: "Not found",
  findCount: (at: number, total: number) => `${at} of ${total}`,
  findNext: "Next match",
  legendLabel: "What the marks mean",
  legend: { disputed: "models disagree", no_speech: "words over no speech", unheard: "speech without words", settled: "settled by you" },
  saving: { saved: "Saved", saving: "Saving", failed: "Not saved", gone: "This session has been deleted", device: "Kept on this device", deviceFailed: "Not kept: this browser blocks storage" },
  retrySave: "Try again",
  blocked: "Your browser stopped the audio from starting.",
  audioFailed: "The audio didn't load.",
  retryAudio: "Load it again",
  keysLabel: "Keys",
  keys: [
    ["Space", "play"],
    ["1", "keep the first reading"],
    ["2", "keep the second"],
    ["E", "type"],
    ["X", "nothing was said"],
    ["J K", "next, previous"],
    ["Z", "undo"],
  ],
  counter: (settled: number, total: number) => `${settled} of ${total} reviewed`,
  left: (left: string) => `${left} unresolved`,
  progressLabel: "Reviewed",
  nothingTitle: "Nothing was flagged",
  nothingFlagged: "Both models wrote the same words, and none of them sit over silence. Agreement isn't proof: both can make the same mistake.",
  doneTitle: (total: number) => (total === 1 ? "The one flag is settled" : `All ${total} flags are settled`),
  doneLine: (played: string) => `You played back ${played} of audio.`,
  doneUnplayed: (n: number) => (n === 1 ? "You settled 1 without playing it." : `You settled ${n} without playing them.`),
  lookBack: "Look over your decisions",
  deleted: "This session was deleted. Nothing of it is kept.",
  evidenceLink: "See the evidence",
  startAgain: "Transcribe a recording",
  startOver: "Start this example over",
  demo: (credit: string) => `Example recording. ${credit}`,
  export: "Export",
  back: "Back to review",
  skip: "Skip to the transcript",
} as const;

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

export interface NoteCounts {
  a: string;
  b: string;
  vad: string;
  spans: number;
  flagged: string;
  total: string;
  file: string | null;
  relistened: string;
  corrected: number;
  confirmed: number;
  removed: number;
  unplayed: number;
  unsettled: number;
}

export const exporting = {
  title: "Export",
  titleOf: (name: string) => `Export: ${name}`,
  timecodes: "Start each paragraph with its time",
  back: "Back to review",
  preparing: "Making the file",
  download: "Download",
  made: (name: string) => `${name} downloaded.`,
  failed: "The file couldn't be made. Try again.",
  open: (n: number) => (n === 1
    ? "1 flag is still open. The files print both readings there, in brackets."
    : `${n} flags are still open. The files print both readings there, in brackets.`),
  allSettled: "Every flag is settled.",
  unfinished: "This isn't ready to export yet.",
  unfinishedLine: "The models haven't finished. The session page shows how far they are, and carries on if they stopped.",
  unreachable: "This session didn't open.",
  unreachableLine: "Nothing in it has changed. Check your connection, then try again.",
  toSession: "Open the session",
  filesTitle: "Files",
  filesLine: "They are made in this browser. Nothing is sent.",
  previewTitle: "What the file says",
  files: {
    docx: { name: "Word", line: "Transcript and method note, .docx" },
    txt: { name: "Plain text", line: "Transcript and method note, .txt" },
    srt: { name: "Captions", line: "Timed captions without the note, .srt" },
  },
  more: (n: number) => (n === 1 ? "1 more paragraph in the file" : `${n} more paragraphs in the file`),
  keepTitle: "This session",
  expires: (when: string) => `Deletes itself on ${when}.`,
  link: "Copy the private link",
  linkCopied: "Copied. Anyone with this link can open, change or delete this session.",
  linkFailed: "Your browser blocked copying. Copy the address from the address bar.",
  deleteAsk: "The audio, the transcript and your decisions will be deleted here for good. Files you downloaded stay with you.",
  deleteYes: "Delete it",
  deleteNo: "Keep it",
  deleting: "Deleting",
  deleteFailed: "That didn't delete. Try again.",
  unsettled: (a: string, b: string) =>
    `[unsettled: ${a ? `"${a}"` : "no words"} / ${b ? `"${b}"` : "no words"}]`,
  unsettledSpeech: "[unsettled: speech here, no words]",
  docTitle: "Interview transcript",
  noteTitle: "Method note",
  deleteNow: "Delete this session now",
  deleted: "Deleted. The audio, transcript and decisions are gone from Earwitness.",
  deletedLine: "Files you downloaded are still on your device.",
  note: (c: NoteCounts) =>
    `Two speech recognisers (${c.a} and ${c.b}) transcribed this recording independently. ` +
    `Earwitness aligned their words by time and used a voice-activity detector (${c.vad}) to find passages with no speech. ` +
    (c.file === null ? "" : `The file gave its length as ${c.file}, but only ${c.total} could be read. `) +
    `${count(c.spans, "span")} covering ${c.flagged} of ${c.total} ${c.spans === 1 ? "was" : "were"} flagged. ` +
    `The researcher played back ${c.relistened} of audio, corrected ${count(c.corrected, "span")}, confirmed ${c.confirmed} and ` +
    `removed ${count(c.removed, "passage")} transcribed over silence. ` +
    (c.unplayed > 0 ? `${count(c.unplayed, "span")} ${c.unplayed === 1 ? "was" : "were"} settled without being played. ` : "") +
    `${count(c.unsettled, "span")} ${c.unsettled === 1 ? "is" : "are"} unsettled. ` +
    `Passages where both recognisers agreed were not flagged for checking.`,
} as const;

export const local = {
  title: "Local mode",
  lead: "Transcribe on your own computer, then check the result here. Your audio and text never leave the machine.",
  makeTitle: "Make the transcript",
  make: [
    "Get the code and install uv, a free Python tool.",
    "Run the command on your recording. The first run downloads two speech models, about 1 GB.",
    "It writes a file ending in .earwitness.json next to the recording.",
  ],
  openTitle: "Open it here",
  pickSession: "The .earwitness.json file",
  pickAudio: "The recording it came from",
  choose: "Choose",
  fixed: "This page reads both files in your browser and sends nothing.",
  changed: "That file changed after you chose it. Choose it again.",
  wrongFile: "This file wasn't made by the Earwitness local command.",
  wrongAudio: (heard: string, expected: string) => `This recording is ${heard} long and the transcript is for one of ${expected}. Choose the recording it was made from.`,
  otherAudio: "This recording is the right length, but it isn't the file the transcript was made from. Choose the original.",
  lengthOnly: "This file was made by an older version, so only the length of the recording was checked.",
  badAudio: "Your browser can't play that recording. Choose the original, or save it as an MP3.",
  open: "Open the session",
  opening: "Opening",
  command: "cd local\nuv run earwitness-local interview.m4a",
  copy: "Copy",
  copied: "Copied",
  source: "Source and setup notes",
  tabOnly: "Kept in this tab only",
  saveCopy: "Save a copy",
  unsaved: "Your decisions disappear when this tab closes. Save a copy to carry on later, or export when you're done.",
} as const;

export const evidence = {
  title: "Evidence",
  tally: "Every error in the draft, counted in fives",
  lead: (clips: number, speakers: number, minutes: string) =>
    `${clips} clips of Nigerian English, ${speakers} speakers, ${minutes} minutes. People had already written down what each one says, so we could count every mistake.`,
  
  figures: {
    caught: { name: "of the errors were flagged", line: (n: number, of: number) => `${n} of the ${of} errors in the draft` },
    flagged: { name: "of the audio was flagged", line: (part: string, all: string) => `${part} to hear again, out of ${all}` },
    saved: { name: "was outside the flags", line: () => "Not a measure of time saved. Nobody has been timed" },
    missed: { name: "errors were missed", line: () => "In the draft, with no flag on them" },
  },
  rates: {
    title: "Wrong words per 100",
    line: "Wrong, missing and extra words for every 100 spoken. Lower is better.",
    a: (name: string) => `${name}, the draft`,
    b: (name: string) => name,
    settled: "Best case: the draft, if every flag were settled correctly",
    ideal: "The best case is an estimate worked out by code. No person did the settling.",
  },
  method: {
    title: "How we measured",
    lines: [
      "Six sentences per speaker, the first six of five words or more, joined with a second of quiet between them. Nobody picked them by ear or by result.",
      "Both models transcribed all 31 joined recordings. The code that runs this site placed the flags.",
      "The draft is Whisper's transcript. The reference is the one that came with the clips, written by people.",
      "An error is a wrong, missing or extra word. Case, punctuation, number format, accents and British or American spelling don't count, using the spelling list OpenAI publishes with Whisper.",
      "An error counts as flagged only if it sits inside a flag. A flag doesn't fix it. A person has to listen. Flagged time includes the extra second played on each side.",
    ],
  },
  sorter: {
    title: "Is “possibly minor” safe to skip?",
    value: (hiding: number, trivial: number) => `${hiding} of ${trivial}`,
    line: (trivial: number, disputes: number, hiding: number) =>
      `No. The sorter called ${trivial} of ${disputes} disagreements possibly minor, and ${hiding} of those hid a real error. So there is no button to accept them all.`,
  },
  speakers: {
    title: "Speaker by speaker",
    line: "Each bar is one speaker's errors in the draft. Dark was flagged, red was missed.",
    row: (caught: number, errors: number) => `${caught} of ${errors} flagged`,
    none: "no errors",
    detail: (words: number, length: string, flagged: string) => `${words} words, ${length}, ${flagged} flagged`,
  },
  misses: {
    title: (n: number) => `All ${n} it missed`,
    line: "Nothing marked these, because the two transcripts lined up there. The first word is what was said. The second is what the draft has.",
    spoken: "Said",
    draft: "Draft",
    none: "nothing",
    second: (text: string) => `Nova-3: ${text}`,
    where: (clip: string, at: string) => `${clip} at ${at} s`,
  },
  silence: {
    title: "Words over silence",
    line: "Three separate tests. The first is real speech. We built the other two.",
    real: {
      value: (n: number) => `${n} phrases`,
      name: "invented in a real interview",
      line: (minutes: number, stretches: number, seconds: string) => `In a ${minutes}-minute radio interview, people stopped talking ${stretches} times for two seconds or more, ${seconds} in all. Whisper wrote these there:`,
    },
    at: (time: string, level: number) => `${time}, ${level} dB`,
    constructed: {
      value: (n: number) => `${n} words`,
      name: "invented over room tone",
      line: (recordings: number, seconds: number) => `We put 10 seconds of room tone into ${recordings} of the test recordings, ${seconds} seconds in all. Neither model wrote anything there.`,
      some: (recordings: number, seconds: number, flagged: number, words: number) => `We put 10 seconds of room tone into ${recordings} of the test recordings, ${seconds} seconds in all. ${flagged} of the ${words} words written there were flagged.`,
    },
    quiet: {
      value: (alarms: number, words: number) => `${alarms} of ${words}`,
      name: "quiet words wrongly struck",
      line: (recordings: number, by: number) => `We turned ${recordings} recordings down by ${by} dB, to see if soft speech would be taken for silence.`,
    },
  },
  runs: {
    title: "An hour of audio, timed",
    line: (minutes: number, total: string) => `The ${minutes}-minute interview from the examples, uploaded to this site. Ready to review after ${total}.`,
    stages: { uploaded: "Upload", prepared: "Prepare", listened: "Two models listen", compared: "Compare" },
    refusalTitle: "When one model is missing",
    refusal: "In a test run we took Nova-3's key away. The run stopped and named the model, and gave no half-checked transcript:",
  },
  source: {
    title: "Where the clips come from",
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
    us: { name: "Earwitness", line: "Private storage on Vercel. Finds silence, compares and flags." },
    deepgram: { name: "Deepgram", line: "Runs both speech models" },
    groq: { name: "Groq", line: "Tags each disagreement as minor or not" },
    audio: "audio",
    words: "words and times",
    disputes: "a few words, never sound",
    labels: "tags",
    review: "transcript to check",
  },
  keptLabel: "How long",
  whereLabel: "Where",
  rowsTitle: "Thing by thing",
  rows: [
    { thing: "Your original file", where: "Private storage on Vercel.", kept: "Deleted when preparing finishes." },
    { thing: "A plain copy for the models", where: "Deepgram, over HTTPS. It runs both speech models.", kept: "Here, until the comparison finishes. There, with training opted out, “only for the duration necessary to process the request”." },
    { thing: "Playback copy, words and your decisions", where: "Private storage on Vercel.", kept: "24 hours or 7 days, whichever you chose, or until you delete them." },
    { thing: "The words in dispute, with a few around them", where: "Groq, as text. It runs gpt-oss-20b.", kept: "“By default, Groq does not retain customer data for inference requests.” It may keep logs for up to 30 days to fix faults or stop abuse." },
    { thing: "Your audio, to a language model", where: "Never sent.", kept: "" },
    { thing: "Your file's name", where: "Never sent. It stays in this browser.", kept: "" },
    { thing: "Accounts, emails, analytics", where: "Never collected.", kept: "" },
  ],
  notes: [
    { name: "The link is the key", text: "There are no accounts. Anyone with a session's link can open, change or delete it, so share it the way you'd share the recording." },
    { name: "Expiry is exact, erasing is daily", text: "A session stops opening the minute it expires. Its files are erased by a job that runs once a day. “Delete this session” erases them at once." },
    { name: "Get permission first", text: "Ask the people you recorded. If their consent doesn't cover uploading, run Earwitness on your own computer instead." },
  ],
  localLink: "Use local mode",
  demos: "The examples are published recordings under open licences, credited where they appear. A phone number read out on air was cut from one.",
  termsTitle: "The terms quoted here",
  terms: [
    { name: "Deepgram, model improvement opt-out", href: "https://developers.deepgram.com/docs/the-deepgram-model-improvement-partnership-program" },
    { name: "Groq, your data", href: "https://console.groq.com/docs/your-data" },
  ],
} as const;

export const docs = {
  title: "How it works",
  lead: "Two models listen, plain code compares, and a person decides. The language model that sorts the list never writes or changes a word.",
  steps: [
    { name: "Two models listen separately", text: "OpenAI's Whisper large-v2 and Deepgram's Nova-3 each transcribe the whole recording. They come from different companies, so they tend to make different mistakes. They can still share one." },
    { name: "A third marks the silence", text: "Silero VAD finds where somebody is speaking. It hears sound and never sees a word." },
    { name: "Code lines the words up", text: "Two words match if they read the same, leaving out case, punctuation and number format, and sit within 1.5 seconds of each other. What's left is a disagreement. Two closer than 0.6 seconds are joined." },
    { name: "Words over silence are struck", text: "If less than a fifth of a stretch of words overlaps speech, for half a second or longer, it is struck out for you to check. That holds even when both models wrote it." },
    { name: "A small model orders the list", text: "gpt-oss-20b, run by Groq, tags each disagreement as minor or not, and minor ones go last. It can only answer with a tag. Code accepts “minor” only for spelling, repeats and fillers. The first 120 disagreements get a tag." },
    { name: "You settle each one", text: "Hear the exact seconds. Keep one reading, type your own, or mark that nothing was said. The method note records what you did." },
  ],
  marksTitle: "Read the marks",
  marks: {
    disputed: { sample: "fifty five", text: "The models disagree. The text shows Whisper's words." },
    inserted: { sample: "you know,", text: "Only Nova-3 heard this." },
    struck: { sample: "thank you for watching", text: "Words where nobody was speaking." },
    unheard: { sample: "speech here, no words", text: "Somebody spoke for 1.5 seconds or more, and neither model wrote anything in that stretch." },
    settled: { sample: "sixty five", text: "You settled it." },
  },
  limitsTitle: "What it can't do",
  limits: (missed: number, errors: number) => [
    `It only sees mistakes where the two transcripts part ways. In our test ${missed} of ${errors} errors had no flag on them.`,
    "“Speech, but no words” only fires when a whole stretch of speech has no words at all. A few words missing from a longer stretch won't raise it.",
    "It doesn't say who is speaking, and it works in English only.",
    "A bad line means more flags. The 58-minute example needs 31 minutes heard again.",
    "Nobody has timed people doing the review yet, so we don't claim how much time it saves.",
  ],
  localTitle: "On your own computer",
  localLead: "For recordings that can't leave your laptop. Install uv, get the source, then:",
  localCommands: "git clone https://github.com/TheWeirdDee/earwitness\ncd earwitness/local\nuv run earwitness-local interview.m4a",
  localText: [
    "It runs Whisper small.en and NVIDIA's Parakeet TDT 0.6B v2 on your processor, with the same comparing rules as this site. The first run downloads both models, about 1 GB. After that it works with the network off.",
    "It writes interview.earwitness.json beside the recording. Open the two files together to review and export. That page reads them in your browser and sends nothing.",
  ],
  localLink: "Open local mode",
  ideaTitle: "Where the idea comes from",
  idea: {
    before: "Koenecke, Choi, Mei, Schellmann and Sloane transcribed the same recordings twice and compared the two runs. They found that “roughly 1% of audio transcriptions contained entire hallucinated phrases or sentences”. Earwitness borrows that comparison. ",
    paper: "Careless Whisper: Speech-to-Text Hallucination Harms, FAccT 2024",
    href: "https://arxiv.org/abs/2402.08021",
  },
  creditsTitle: "Credits and licences",
  credits: [
    { name: "Whisper large-v2, OpenAI", use: "The first transcript, run by Deepgram", licence: "MIT", href: "https://github.com/openai/whisper" },
    { name: "Nova-3, Deepgram", use: "The second transcript", licence: "Commercial API", href: "https://deepgram.com" },
    { name: "gpt-oss-20b, OpenAI", use: "Orders the list, run by Groq", licence: "Apache 2.0", href: "https://huggingface.co/openai/gpt-oss-20b" },
    { name: "Silero VAD", use: "Finds silence", licence: "MIT", href: "https://github.com/snakers4/silero-vad" },
    { name: "Whisper small.en, through faster-whisper", use: "First transcript in local mode", licence: "MIT", href: "https://github.com/SYSTRAN/faster-whisper" },
    { name: "Parakeet TDT 0.6B v2, NVIDIA", use: "Second transcript in local mode", licence: "CC BY 4.0", href: "https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2" },
    { name: "sherpa-onnx", use: "Runs Parakeet locally", licence: "Apache 2.0", href: "https://github.com/k2-fsa/sherpa-onnx" },
    { name: "FFmpeg, through ffmpeg-static", use: "Reads and converts audio", licence: "GPL 3.0", href: "https://ffmpeg.org" },
    { name: "Nigerian English speech data set, Google", use: "The evidence", licence: "CC BY-SA 4.0", href: "https://www.openslr.org/70/" },
    { name: "Interview of Blossom Ozurumba, Olaniyan Olushola", use: "Example recording", licence: "CC BY-SA 4.0", href: "https://commons.wikimedia.org/wiki/File:Interview_of_Blossom_Ozurumba.ogg" },
    { name: "Obiora Ani interview, Voice of America", use: "Example recording", licence: "Public domain", href: "https://av.voanews.com/Videoroot/Archive/MediaAssets2/english/2012_01/mpuga-obiora-14jan2012.mp3" },
    { name: "Instrument Sans, Newsreader, IBM Plex Mono", use: "Typefaces", licence: "SIL OFL 1.1", href: "https://fonts.google.com/specimen/Newsreader" },
    { name: "Phosphor", use: "Icons", licence: "MIT", href: "https://phosphoricons.com" },
  ],
  creditsRest: "Every package and its licence is listed in the README.",
  built: "Built for SLAY HACKS 2026 with Claude Code.",
} as const;
