# Earwitness

**Catch transcription mistakes before you quote them.** Two speech models transcribe the same interview. Earwitness flags disagreements and words over silence, so you can listen and decide.

**[Open the site](https://earwitness-three.vercel.app)** · **[Watch the video, 2:39](https://www.youtube.com/watch?v=ZT9EXwX34dI)** · [Hear a real disagreement](https://earwitness-three.vercel.app/s/demo-phone?at=205) · [Hear an invented sentence](https://earwitness-three.vercel.app/s/demo-pause) · [Evidence](https://earwitness-three.vercel.app/evidence) ([raw data](public/evidence/results.json)) · [How it works](https://earwitness-three.vercel.app/docs)

No sign-up, and no key needed for the examples.

[![The review screen. Whisper heard "shoes have" and Nova-3 heard "fuel".](public/shots/review.png)](https://earwitness-three.vercel.app/s/demo-phone?at=205)

## The problem

Students, researchers and journalists transcribe their interviews with AI. The transcript looks finished, but some words are wrong and nothing shows which ones. Bad phone lines and accents make it worse. Sometimes a model writes a whole sentence nobody said: a [2024 study](https://arxiv.org/abs/2402.08021) found this in about 1% of the transcriptions it checked. So people either listen to the whole hour again, or risk quoting something that was never said.

## The solution

Earwitness gives the recording to two different speech models and compares what they wrote. Where they disagree, or where a model wrote words over silence, it plays you those seconds and you decide. You export a transcript with a note on what was checked and what is still open. Agreement is not proof: when both models make the same mistake, nothing is flagged.

In the example above, one model heard "the prices of **shoes have** skyrocketed" and the other heard "the prices of **fuel** skyrocketed". The interview is about fuel.

## Who it helps, and how

- **Researchers and students** can check a quotation against the sound before it goes into a thesis, and show in the method note how the transcript was checked.
- **Journalists** can find the risky words in an interview quickly, instead of trusting a clean-looking page.
- **People who are interviewed** are less likely to be misquoted, above all when their accent is one that speech models handle badly.
- **Anyone with a sensitive recording** can do the same work on their own computer, with nothing uploaded.

In our test on Nigerian English, 62% of the errors sat inside 18% of the audio. The [evidence](#what-we-measured) shows how that was measured, and what it misses.

## Try it in 30 seconds

1. Open [the phone interview at the word in question](https://earwitness-three.vercel.app/s/demo-phone?at=205). Press `Space`. Whisper wrote "shoes have" and Nova-3 wrote "fuel".
2. Press `2` to keep "fuel", or `E` to type your own. `Z` undoes it.
3. Open [the pause](https://earwitness-three.vercel.app/s/demo-pause). Nobody speaks for five seconds, and Whisper wrote "I'm going to call on the speaker." Click it, listen, press `X`.
4. Choose **Export**. The Word file ends with a note on what you played, corrected and left open.

The three examples are saved results of real runs, so they open at once and always look the same. A recording you add at [/new](https://earwitness-three.vercel.app/new) goes through both models live, up to 90 minutes, and its result can differ from run to run. To try that without a recording of your own, download [this 35-second clip](https://earwitness-three.vercel.app/demo/pause/audio.m4a) (Olaniyan Olushola, CC BY-SA 4.0). It was ready 13 seconds after the upload when we last tried it.

## How it uses AI

Earwitness depends on AI for the listening, and keeps it away from the final word. Four models do four separate jobs:

1. **Two speech recognisers write the transcripts.** OpenAI's Whisper large-v2 and Deepgram's Nova-3 each hear the whole recording and never see each other's words. Comparing two unrelated models is what makes a hidden mistake visible.
2. **A voice detector looks for speech.** Silero VAD hears the sound and never sees a word, so it can show when a recogniser wrote words over silence.
3. **A small language model sorts the list.** gpt-oss-20b reads only the disputed words with a few around them, and answers with a tag: possibly minor, or not. It can't write or change the transcript.
4. **Offline, two more recognisers do the same work.** Whisper small.en and NVIDIA's Parakeet run on your own computer.

The comparing between them is plain code, so the same input always gives the same flags. A person settles every one.

| | What we use |
|---|---|
| AI services | [Deepgram API](https://deepgram.com) for Whisper large-v2 and Nova-3, [Groq API](https://groq.com) for gpt-oss-20b |
| AI on our server | Silero VAD, through ONNX Runtime |
| AI on your computer | faster-whisper for Whisper small.en, sherpa-onnx for Parakeet TDT 0.6B v2, Silero VAD |
| Site | Next.js, React, TypeScript, Tailwind CSS, on Vercel with private Vercel Blob storage |
| Sound and files | FFmpeg, docx |
| Checks | Vitest, Playwright, pytest, GitHub Actions |
| Built with | Claude Code |

[Which model gets what, and what it may change](#which-model-does-what) is set out further down.

## What makes it different

- **Two unrelated models, not one confidence score.** A model can be sure and wrong. Two models from different companies tend to make different mistakes, and a difference is something you can point to and play.
- **A check against silence.** A voice detector that never sees the words marks where nobody is speaking. Words written there are struck out for you to confirm, even when both models wrote them.
- **The language model never writes your transcript.** Speech recognisers produce the draft. A small language model only sorts the disagreements, and code limits what it may call minor.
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
| Best case: the draft if every flag were settled correctly. Worked out by code, not achieved by a person | 2.6 |
| Phrases Whisper invented in real pauses of a 58-minute interview | 5 |
| Words either model invented over 100 s of constructed room tone | 0 |
| Quiet words wrongly struck out, with speech turned down 25 dB | 1 of 829 |
| "Possibly minor" tags that hid a real error | 2 of 5 |
| A 58-minute recording, from upload to ready | 4 min 28 s |

18% is a share of the audio, not time saved. Nobody has been timed doing a review. The 4 min 28 s is one run on 25 December 2026 over one connection.

The raw results, with every miss, the date and the commit, are in [`public/evidence/results.json`](public/evidence/results.json) and on [the evidence page](https://earwitness-three.vercel.app/evidence).

**To run it again:** set `DEEPGRAM_API_KEY` and `GROQ_API_KEY` in `.env.local`, then `pnpm evidence`. It downloads the clips from OpenSLR, takes the first six sentences of five words or more from each of the 31 speakers, joins them with a second of quiet between, and sends about 24 minutes of audio through the same code as the site. The first run costs Deepgram credit. Results can shift when a provider updates a model.

## How it works

```mermaid
flowchart TB
  subgraph site[On the site]
    B[Your browser] -- "recording, straight to storage" --> S[(Private storage)]
    S --> P["Prepare: ffmpeg, 16 kHz mono. The original is deleted"]
    P -- "5-minute parts, 10 s overlap" --> W["Whisper large-v2, at Deepgram"]
    P -- same parts --> N["Nova-3, at Deepgram"]
    P -- same parts --> V["Silero VAD, on our server"]
    W --> A["Join the parts, line words up by time"]
    N --> A
    V --> A
    A -- "disputed words, never sound" --> G["gpt-oss-20b, at Groq: tags only"]
    A --> R[Review screen]
    G --> R
    R -- "decisions, saved as you go" --> S
    R --> E["Word, text and captions, made in the browser"]
    X[Daily clean-up] -- "expired sessions" --> S
  end
  subgraph own[On your own computer]
    F[Recording] --> L["Whisper small.en, Parakeet and Silero VAD"]
    L --> J["The same comparing rules, in Python"]
    J --> K["interview.earwitness.json"]
    K --> O["Review at /local. Nothing is sent"]
    F --> O
  end
```

1. **Prepare.** The upload becomes one plain copy for the models and one small copy for playback. The original is then deleted.
2. **Listen.** Both models and the voice detector take every 5-minute part, with 10 seconds of overlap. Nothing is compared unless both models finished every part.
3. **Align.** Plain code matches words that read the same within 1.5 seconds, ignoring case, punctuation and number format. What is left over is a disagreement.
4. **Check the silence.** If less than a fifth of a stretch of words overlaps speech, it is struck. Speech of 1.5 seconds or more where neither model wrote a word is marked too.
5. **Sort.** gpt-oss-20b gets the disputed words with a few around them, never the sound, and answers with a tag. Code accepts "minor" only when spelling, repeats or fillers explain the whole difference.
6. **Settle.** You decide. Seconds are counted from the audio that really played.

### Which model does what

| Model | Runs at | Gets | Gives | Can it change your transcript? |
|---|---|---|---|---|
| Whisper large-v2, OpenAI | Deepgram | The sound | Words with times. This is the draft | It writes the draft |
| Nova-3 | Deepgram | The sound | Words with times | It writes the second reading |
| Silero VAD | Our server, or your computer | The sound | Where somebody speaks | No. It never sees a word |
| gpt-oss-20b, OpenAI | Groq | Disputed words and a few around them | One tag each: minor or not | No. If it fails, the flags simply have no tag |
| Whisper small.en and Parakeet TDT 0.6B v2 | Your computer | The sound | The same two readings, offline | They write the two readings |

If either speech model fails, the run stops and says which one. You never get a half-checked transcript.

### Where things are

| Where | What |
|---|---|
| [`lib/align`](lib/align) | Comparing two transcripts, joining parts, finding words over silence |
| [`lib/session`](lib/session) | Building flags, settling them, merging saves from two tabs |
| [`lib/server`](lib/server), [`app/api`](app/api) | Storage, daily budget, the steps of a session, deletion |
| [`components/review`](components/review) | The review screen |
| [`local`](local) | The offline command, in Python |
| [`components/landing`](components/landing), [`components/art`](components/art) | The home page and its drawings. The picture behind the opening is a spectrogram of the sentence it plays, made by [`scripts/pictures.py`](scripts/pictures.py) |
| [`tests`](tests), [`local/tests`](local/tests), [`e2e`](e2e) | 250 unit and server tests, 58 for the offline command, 34 in a real browser. [The full report](docs/testing.md) |

| Address | Does | Who may call it |
|---|---|---|
| `POST /api/upload` | Hands out a short-lived pass to upload one file straight to storage | Anyone, within the daily limits |
| `POST /api/sessions/:id/prepare` | Converts the audio, plans the parts, deletes the original | Whoever has the session's link |
| `POST /api/sessions/:id/chunks/:n` | Runs both speech models and the voice detector on one part | The same |
| `POST /api/sessions/:id/finalize` | Joins, compares, tags | The same |
| `GET`, `DELETE /api/sessions/:id` | Opens or erases a session | The same |
| `PATCH /api/sessions/:id/decisions` | Saves decisions, merging two tabs | The same |
| `GET /api/cron/sweep` | Erases expired sessions once a day | Vercel, with a secret |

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
pnpm install --frozen-lockfile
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

There is also a fixed limit of 60 uploads a day. When a limit is reached the site says so, and the examples and local mode keep working.

Checks: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, then `pnpm test:browser` (needs Chrome). For the offline command: `cd local && uv sync && uv run pytest -q`. To deploy your own copy, run `vercel deploy --prod` with the same names set in Vercel. [`vercel.json`](vercel.json) schedules the clean-up.

### On your own computer, with nothing uploaded

You need [uv](https://docs.astral.sh/uv/).

```sh
cd local
uv run earwitness-local interview.m4a
```

It runs Whisper small.en and NVIDIA's Parakeet TDT 0.6B v2 on your processor and writes `interview.earwitness.json`. Open that file and the recording together at [/local](https://earwitness-three.vercel.app/local). The page reads them in your browser and sends nothing. The file holds a fingerprint of the recording, so the page can tell it from another one of the same length. Decisions stay in the tab until you choose **Save a copy**.

The first run downloads about 1 GB of models. After that the command works with the network off. The page itself has to be opened once with a connection.

## What it can't do

- It only finds mistakes where the two transcripts part ways. When both models are wrong in the same way, nothing is flagged. That was 63 of 165 errors in our test.
- "Speech, but no words" only fires when a whole stretch of speech has no words. A few words missing from a longer stretch won't raise it.
- A bad line means more flags. The 58-minute example needs 31 minutes heard again.
- It works in English only and doesn't say who is speaking.
- The 2.6 figure assumes every flag is settled correctly. Nobody has timed people doing the review yet, so we don't claim how much time it saves.
- The first 120 disagreements of a recording get a minor or not-minor tag. The rest have none.
- An expired session closes at the minute it expires. Its files are erased by a job that runs once a day.
- Two servers asked for the same part at the same moment may both pay for it. The result is still one whole session.
- After you delete a session, a copy of the audio already in a browser or a cache can play for a few seconds more.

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
| @vercel/blob, Playwright | Apache 2.0 |
| FFmpeg, through ffmpeg-static | GPL 3.0 |
| faster-whisper, ONNX Runtime (Python) | MIT |
| sherpa-onnx | Apache 2.0 |
| NumPy, PyAV | BSD 3-Clause |
| TypeScript (Apache 2.0), ESLint, Vitest, tsx, pytest | MIT |
| Instrument Sans, Newsreader, IBM Plex Mono | SIL OFL 1.1 |

Spelling pairs used for scoring come from the English normaliser in OpenAI's Whisper, MIT.

## Team

Divine ([@TheWeirdDee](https://github.com/TheWeirdDee)), solo: idea, design direction and testing. Built with [Claude Code](https://claude.com/claude-code) for SLAY HACKS 2026.

Earwitness is [MIT licensed](LICENSE).
