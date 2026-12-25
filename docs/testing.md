# What was tested

Last run on 25 December 2026. Every number here can be produced again with the command beside it, except where it says otherwise.

## Automatic tests

| What | Command | Result |
|---|---|---|
| Types and lint, strict | `pnpm typecheck`, `pnpm lint` | Clean |
| Comparing, joining parts, silence, saving, limits, exports, the server steps | `pnpm test` | 196 passed |
| The same comparing rules in Python, and the offline command | `cd local && uv run pytest -q` | 44 passed |
| Production build | `pnpm build` | Passed |
| A real Chrome against the production build | `pnpm test:browser` | 24 passed, 4 skipped |

The four skipped are tests that only make sense on the other screen size, such as the phone menu on a laptop. GitHub runs all of this on every push.

The TypeScript and the Python sides read one shared file of cases, so the site and the offline command can't quietly drift apart.

## What the browser tests cover

They run at 1366 × 768 and at 390 × 844 with touch.

- Seven pages at 320, 390, 768, 1366 and 1920 pixels wide: nothing scrolls sideways, and nothing is logged as an error.
- A choice made on the home page is there when the example opens.
- The invented sentence stays until a person removes it.
- Nothing holds the scroll. With reduced motion, everything is shown at once.
- The phone menu closes with Escape and gives the focus back.
- Keys settle flags, typing a correction doesn't trigger them, and a reload keeps everything.
- On a phone the readings open from the bottom, and a typed correction is kept.
- Sound that played is counted. Sound that didn't is not.
- The example with 648 flags opens, and searching for 40:00 lands there, even when the typeface arrives late.
- Word, text and caption files download with the right content.
- Local mode refuses a recording that isn't the one its file was made from.
- Nothing is sent before a file is chosen and permission is given.

## Faults these tests found

- The last captions could run past the end of the recording. They now stop with it.
- Two servers preparing the same upload at once could leave the session unusable. The second one now leaves the first one's work alone.
- On a slow connection, the opening scroll could pull a reader back after a search. It now stops as soon as the reader does anything.
- When the typeface arrived after a search, the lines broke differently and the word found slid out of view. The page now looks again when that happens.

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
- The 58-minute upload was run once, before the last redesign. The code behind it has changed since only in how it handles two servers at once.
- Safari and Firefox.
- Opening the Word file in Microsoft Word itself. Its structure and text were checked.
- Recording with the microphone on a real phone.
- We did not load test the live site.
