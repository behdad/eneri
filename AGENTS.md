# Working on Eneri

For agents (and people) changing this repo. What Eneri is and why it's
built the way it is: README.md, then DESIGN.md (read the section for
whatever you're changing; record new decisions there, with the why).

## Shape

- A static site: plain HTML, CSS and ES modules. No build step, no
  dependencies, no server (decided, more than once: don't add one).
- Everything a player has lives in their browser (`js/store.js`), synced
  through their own Google Drive if they choose.
- `npm run serve` serves it at http://localhost:8642.

## Checks

- `npm test` (seconds): syntax, translations, content, sync, puzzles.
- `npm run playtest` (a few minutes): plays lessons, games and the
  windowsill in headless Chrome (`CHROME=/path/to/chrome`). Any browser
  you start for Eneri runs muted (`--mute-audio`): someone may be using
  the same machine.
- `npm run bust` after editing files: refreshes the `?v=` cache hashes.
- Rendering or input changes: also the WebKit playtest (README).

## Shipping

Push often: the live site is tested on phones right after.

```sh
git add <the files of this change>
scripts/ship.sh "Commit message"
```

It tests exactly what's staged in a scratch worktree, and only on "All
good" commits, pushes and deploys; work in progress stays out, and the
folder can be edited meanwhile. No pull requests: the commit messages are
the record, so say what changed and why, in prose.

## Content and text

- **Persian as spoken in Iran**, not Dari: words and meanings are what
  Iranians say (تخم is "egg" only in Dari; in Iran it's تخم‌مرغ). When
  unsure, ask.
- Pinglish is casual, as Iranians type it: aa for آ, oo and i for long
  و and ی, ow and ey for the diphthongs; it follows the spelling.
- Every string in the interface goes through `tr()`/`trn()`, with its
  translations added; `npm test` checks they're all there.
- Words' recordings: `scripts/tts.mjs` (see its header), picked by ear by
  a Persian speaker; never shipped unheard.
- Children use this: no outside requests with their data, no voices sent
  anywhere (speech is recognised on the device).

## Taste

- The cat and surprises are what draw children in; the Boring style is
  for grown-ups who want none of it (`store.isBoring`).
- The windowsill (front page) is full: don't add things to it.
- Prefer plain, specific words in the interface; explain a choice before
  it, not after.
