# What was tested

Last run on 25 December 2026. Every number here can be produced again with the command beside it, except where it says otherwise.

## Automatic tests

| What | Command | Result |
|---|---|---|
| Types and lint, strict | `pnpm typecheck`, `pnpm lint` | Clean |
| Comparing, joining parts, silence, saving, limits, exports, the server steps, and the browser's side of an upload | `pnpm test` | 250 passed |
| The same comparing rules in Python, and the offline command | `cd local && uv run pytest -q` | 58 passed |
| Production build | `pnpm build` | Passed |
| A real Chrome against the production build | `pnpm test:browser` | 34 passed, 6 skipped |

The six skipped are tests that need only one of the two screen sizes, such as the phone menu on a laptop. GitHub runs all of this on every push.

The TypeScript and the Python sides read one shared file of cases, so the site and the offline command can't quietly drift apart.

## What the browser tests cover

They run at 1366 × 768 and at 390 × 844 with touch.

- Seven pages at 320, 390, 768, 1366 and 1920 pixels wide: nothing scrolls sideways, and nothing is logged as an error.
- A choice made on the home page is there when the example opens.
- The invented sentence stays until a person removes it.
- With reduced motion, nothing holds the scroll and everything is shown at once.
- The steps on the home page never lie over the section after them, down to a window 500 pixels high.
- The phone menu closes with Escape and gives the focus back.
- Keys settle flags, typing a correction doesn't trigger them, and a reload keeps everything.
- On a phone the readings open from the bottom, and a typed correction is kept.
- Sound that played is counted. Sound that didn't is not. A flag at the very end of a recording plays on repeat like the others.
- A recording that was cut off says how much of it could be read.
- The example with 648 flags opens, and searching for 40:00 lands there, even when the typeface arrives late.
- Word, text and caption files download with the right content.
- Local mode refuses a file it didn't make, asks again for one that changed, and keeps every decision through playing, saving a copy and exporting.
- The export page says whether a session is still being transcribed, couldn't be reached or is gone.
- Nothing is sent before a file is chosen and permission is given.

## Faults found and fixed

Most now have a test.

- A fault in the storage could be taken for a full day, and a full disk for a file that isn't audio. Both deleted the upload. Now only a file that really can't be used is deleted.
- A word over silence, timed to run on past the next one, could drop out of the transcript without a flag. Four hundred random transcripts now check that no word is ever lost.
- "Filled" and "filed", or "poured" and "pored", could be called possibly minor. "ER" was taken for a hesitation.
- If a session was deleted while it was being transcribed, the page could go back to showing progress.
- A dropped download of the offline models counted as finished, and running the command twice wrote over the first result.
- The last captions could run past the end of the recording. They now stop with it.
- Two servers preparing the same upload at once could leave the session unusable. The second one now leaves the first one's work alone.
- On a slow connection, the opening scroll could pull a reader back after a search. It now stops as soon as the reader does anything.
- When the typeface arrived after a search, the lines broke differently and the word found slid out of view. The page now looks again when that happens.
- A damaged recording could be reported as a fault on our side, and one that was cut off gave no warning. One that can't be read is now refused and deleted. One that can be read in part says how much, on the page and in the exports.
- The last flag of a recording could stop repeating, because the recording had ended.
- The "M" in "M-Pesa" was taken for a hesitation, so "Pesa" against "M-Pesa" raised no flag.
- With no connection, the first run of the offline command waited about three minutes without a word. It now gives up after three tries and says why.
- In a short window, the steps on the home page lay over the section after them.

## Checked by hand

| What | Where | Result |
|---|---|---|
| Upload a 35-second clip, transcribe, review, export three files, delete | Live site, laptop size | Passed. Ready 13 seconds after the upload |
| The same session open in two tabs, both saving decisions | Live site | Passed. Both tabs' decisions were kept |
| Connection lost while typing a correction | Live site | Passed. "Not saved" was shown, then it saved by itself |
| Opening the session and its audio after deleting it | Live site | Passed. Both refused |
| A file made by the offline command, opened at `/local`, reviewed and exported with the network off | Production build | Passed. The page asked only for two of its own files, a font and an icon |
| Automatic accessibility check with axe, ten pages at two sizes | Production build | One pale word on the phone home page, since darkened. Nothing else |
| The offline command with every connection blocked, after its models were downloaded | A Windows laptop | Passed. The two models took 65 seconds for a 35-second clip |
| A 58-minute interview, from upload to ready | Live site, an earlier version | Passed once, 4 min 28 s |

## Not tested

- Nobody has been timed reviewing a transcript, with or without Earwitness. We make no claim about time saved.
- Accents other than Nigerian English have not been measured.
- The 58-minute upload was run once, on an earlier version. The code that converts, counts and compares has changed since.
- Safari and Firefox.
- Opening the Word file in Microsoft Word itself. Its structure and text were checked.
- Recording with the microphone on a real phone.
- We did not load test the live site.
