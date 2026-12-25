# Earwitness

**Two models listen. You check what they disagree on.**

**[Open the site](https://earwitness-three.vercel.app)** · [Open a real interview](https://earwitness-three.vercel.app/s/demo-phone?at=205) · [See the evidence](https://earwitness-three.vercel.app/evidence)

No sign-up. Built for SLAY HACKS 2026 with Claude Code.

[![The review screen. Whisper heard "shoes have" and Nova-3 heard "fuel".](public/shots/review.png)](https://earwitness-three.vercel.app/s/demo-phone?at=205)

## The problem

Students and researchers transcribe their interviews with AI. The transcript looks finished, but some words are wrong and nothing shows which ones. Sometimes a model writes a sentence nobody said. So people listen to the whole hour again.

Earwitness gives the recording to two different speech models and compares what they wrote. Where they agree, you read. Where they disagree, or where a model wrote words over silence, it plays you those seconds and you decide.

In the example above, one model heard "the prices of **shoes have** skyrocketed" and the other heard "the prices of **fuel** skyrocketed". The interview is about fuel.

## Try it in a minute

1. Open [the 4-minute phone interview](https://earwitness-three.vercel.app/s/demo-phone).
2. Press `Space` to hear a flagged passage. Press `1` or `2` to keep a reading, `E` to type your own, `X` if nothing was said.
3. Choose **Export**. The Word file ends with a note on what you played, corrected and left open.
4. Open [the pause example](https://earwitness-three.vercel.app/s/demo-pause). Nobody speaks for five seconds, and Whisper wrote "I'm going to call on the speaker."

Or upload or record your own at [/new](https://earwitness-three.vercel.app/new), up to 90 minutes.

## What makes it different

- **Two unrelated models, not one confidence score.** A model can be sure and wrong. Two models from different companies are less likely to make the same mistake in the same place.
- **A check against silence.** A voice detector that never sees the words marks where nobody is speaking. Words written there are struck out for you to confirm, even when both models wrote them.
- **No language model writes your transcript.** A small one only sorts the disagreements, and code limits what it may call minor.
- **We publish what it misses.** The evidence page lists all 63 errors our test let through.
- **It runs offline too.** One command does the same work on your own computer, for recordings that can't be uploaded.

## What we measured

186 clips of Nigerian English from 31 speakers, 24 minutes in all, with transcripts written by people. The clips were not chosen by ear or by result.

| | Result |
|---|---|
| Errors in the draft that fell inside a flag | 102 of 165 (62%) |
| Errors nothing flagged | 63 |
| Audio flagged for listening | 4 min 13 s of 23 min 35 s (18%) |
| Wrong words per 100, Whisper large-v2 (the draft) | 6.7 |
| Wrong words per 100, Nova-3 | 6.3 |
| The draft if every flag were settled correctly, worked out by code | 2.6 |
| Phrases Whisper invented in real pauses of a 58-minute interview | 5 |
| Words either model invented over 100 s of constructed room tone | 0 |
| Quiet words wrongly struck out, with speech turned down 25 dB | 1 of 829 |
| "Likely minor" tags that hid a real error | 2 of 5 |
| A 58-minute recording, from upload to ready | 4 min 28 s |

The raw results are in [`public/evidence/results.json`](public/evidence/results.json) and on [the evidence page](https://earwitness-three.vercel.app/evidence). `pnpm evidence` runs the test again.

## How it works

```mermaid
flowchart LR
  B[Your browser] -- recording --> S[(Private storage)]
  S --> P[Prepare: ffmpeg, 16 kHz mono]
  P -- 5-minute parts --> W[Whisper large-v2]
  P -- 5-minute parts --> N[Nova-3]
  P -- 5-minute parts --> V[Silero VAD]
  W --> A[Align word by word]
  N --> A
  V --> A
  A -- disputed words only --> G[gpt-oss-20b sorts]
  A --> R[Review screen]
  G --> R
  R --> E[.docx, .txt, .srt]
```

1. **Prepare.** The upload becomes one plain copy for the models and one small copy for playback. The original is then deleted.
2. **Listen.** Both models and the voice detector take every 5-minute part, with 10 seconds of overlap. Nothing is compared unless both models finished every part.
3. **Align.** Plain code matches words that read the same within 1.5 seconds, ignoring case, punctuation and number format. What is left over is a disagreement.
4. **Check the silence.** If less than a fifth of a stretch of words overlaps speech, it is struck. Speech of 1.5 seconds or more where neither model wrote a word is marked too.
5. **Sort.** gpt-oss-20b gets the disputed words with a few around them, never the sound, and answers with a tag. Code accepts "minor" only when spelling, repeats or fillers explain the whole difference.
6. **Settle.** You decide. Seconds are counted from the audio that really played.

| Where | What |
|---|---|
| [`lib/align`](lib/align) | Comparing two transcripts, joining parts, finding words over silence |
| [`lib/session`](lib/session) | Building flags, settling them, merging saves from two tabs |
| [`lib/server`](lib/server), [`app/api`](app/api) | Storage, daily budget, the steps of a session, deletion |
| [`components/review`](components/review) | The review screen |
| [`local`](local) | The offline command, in Python |
| [`tests`](tests), [`local/tests`](local/tests) | 190 and 44 tests. Both sides pass one shared set of cases |

## Your audio

| What | Where it goes | How long |
|---|---|---|
| The original file | Private storage on Vercel | Deleted when preparing finishes |
| A plain copy | Deepgram, which runs both speech models. Training is opted out. | Here, until the comparison finishes |
| The disputed words, with a few around them | Groq, as text | Groq's default is not to keep it. It may log for up to 30 days to fix faults or stop abuse |
| Playback copy, words, decisions | Private storage on Vercel | 24 hours or 7 days, or until you delete them |
| The file's name | Nowhere. It stays in your browser | |

There are no accounts, so a session's link is its key. Anyone with the link can open, change or delete that session. [More on the privacy page](https://earwitness-three.vercel.app/privacy).

## Run it

You need [Node 24](https://nodejs.org) and [pnpm](https://pnpm.io).

```sh
git clone https://github.com/TheWeirdDee/earwitness
cd earwitness
pnpm install
pnpm dev
```

The home page, the three example interviews, the evidence and local mode work without any keys. To transcribe your own recordings, copy `.env.example` to `.env.local` and fill in:

| Name | For |
|---|---|
| `DEEPGRAM_API_KEY` | Both speech models. A new account comes with free credit |
| `GROQ_API_KEY` | The sorter, on the free tier. Without it, disagreements simply have no tags |
| `BLOB_READ_WRITE_TOKEN` | A private [Vercel Blob](https://vercel.com/docs/vercel-blob) store |
| `CRON_SECRET` | Any long random text. It protects the daily clean-up |
| `DAILY_MINUTE_BUDGET` | Optional. Minutes of audio a day, 300 by default |

Checks: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`.

### On your own computer, with nothing uploaded

You need [uv](https://docs.astral.sh/uv/).

```sh
cd local
uv run earwitness-local interview.m4a
```

It runs Whisper small.en and NVIDIA's Parakeet TDT 0.6B v2 on your processor and writes `interview.earwitness.json`. Open that file and the recording together at [/local](https://earwitness-three.vercel.app/local). The page reads them in your browser and sends nothing. The first run downloads about 1 GB of models. After that it works with the network off.

## What it can't do

- It only finds mistakes where the two transcripts part ways. When both models are wrong in the same way, nothing is flagged. That was 63 of 165 errors in our test.
- "Speech, but no words" only fires when a whole stretch of speech has no words. A few words missing from a longer stretch won't raise it.
- A bad line means more flags. The 58-minute example needs 31 minutes heard again.
- It works in English only and doesn't say who is speaking.
- The 2.6 figure assumes every flag is settled correctly. Nobody has timed people doing the review yet, so we don't claim how much time it saves.
- The first 120 disagreements of a recording get a minor or not-minor tag. The rest have none.
- An expired session closes at the minute it expires. Its files are erased by a job that runs once a day.

## How it meets the judging criteria

| Criterion | What to look at |
|---|---|
| Innovation | Two unrelated recognisers and a silence check instead of a confidence score: [an open disagreement](https://earwitness-three.vercel.app/s/demo-phone?at=205), [a struck sentence](https://earwitness-three.vercel.app/s/demo-pause) |
| Technical work | [`lib/align`](lib/align), [`app/api/sessions`](app/api/sessions), [`local`](local), [`tests`](tests) |
| Design | The [review screen](https://earwitness-three.vercel.app/s/demo-phone) on a laptop and on a phone |
| Real use | The Word export with its method note, and [local mode](https://earwitness-three.vercel.app/local) for recordings that can't be uploaded |
| Responsible AI | No model writes a word, [published misses](https://earwitness-three.vercel.app/evidence), [where the audio goes](https://earwitness-three.vercel.app/privacy) |

## Credits and licences

The idea of comparing two runs comes from Koenecke, Choi, Mei, Schellmann and Sloane, ["Careless Whisper: Speech-to-Text Hallucination Harms"](https://arxiv.org/abs/2402.08021), FAccT 2024.

**Models and services**

| | Used for | Licence |
|---|---|---|
| [Whisper large-v2](https://github.com/openai/whisper), OpenAI, run by Deepgram | The first transcript | MIT |
| [Nova-3](https://deepgram.com), Deepgram | The second transcript | Commercial API |
| [Silero VAD](https://github.com/snakers4/silero-vad) | Finding silence | MIT |
| [gpt-oss-20b](https://huggingface.co/openai/gpt-oss-20b), OpenAI, run by Groq | Sorting the list | Apache 2.0 |
| [Whisper small.en](https://github.com/SYSTRAN/faster-whisper), through faster-whisper | First transcript in local mode | MIT |
| [Parakeet TDT 0.6B v2](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2), NVIDIA | Second transcript in local mode | CC BY 4.0 |

**Recordings**

| | Used for | Licence |
|---|---|---|
| [Crowdsourced high-quality Nigerian English speech data set](https://www.openslr.org/70/), Google, OpenSLR 70 | The evidence. Words from it are quoted on the evidence page under the same licence | CC BY-SA 4.0 |
| [Interview of Blossom Ozurumba](https://commons.wikimedia.org/wiki/File:Interview_of_Blossom_Ozurumba.ogg), recorded by Olaniyan Olushola | Two examples. 28 seconds with a phone number were cut, and one example is a 35-second excerpt | CC BY-SA 4.0 |
| [Obiora Ani interview](https://av.voanews.com/Videoroot/Archive/MediaAssets2/english/2012_01/mpuga-obiora-14jan2012.mp3), Voice of America, 14 January 2012 | One example | Public domain |

**Libraries**

| | Licence |
|---|---|
| Next.js, React, Tailwind CSS, Zod, docx, onnxruntime-node, Phosphor Icons | MIT |
| @vercel/blob | Apache 2.0 |
| FFmpeg, through ffmpeg-static | GPL 3.0 |
| faster-whisper, ONNX Runtime (Python) | MIT |
| sherpa-onnx | Apache 2.0 |
| NumPy, PyAV | BSD 3-Clause |
| TypeScript (Apache 2.0), ESLint, Vitest, tsx, pytest | MIT |
| Instrument Sans, Newsreader, IBM Plex Mono | SIL OFL 1.1 |

Spelling pairs used for scoring come from the English normaliser in OpenAI's Whisper, MIT.

## Team

Divine ([@TheWeirdDee](https://github.com/TheWeirdDee)), solo: idea, design direction and testing. Built with [Claude Code](https://claude.com/claude-code).

Earwitness is [MIT licensed](LICENSE).
