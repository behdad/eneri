# Eneri: design

Eneri is a small web app for learning to **read and write Persian**, in the
spirit of the NYT daily games and Duolingo. It runs entirely in the
browser: there is no server and no account, and each player's progress
lives in that browser's localStorage.

## Who it's for

| | Irene (10, the niece; *Eneri* is her name backwards) | Marketa |
|---|---|---|
| Speaks Persian | yes (and fluent English) | learning |
| Reads the script | no | learning |
| Main job | match letters to words she already knows | letters *and* vocabulary |
| Supports shown | picture + Persian | picture + Persian + English + Pinglish |

These are per-profile settings: `speaks`, `english`, `pinglish` and
`keyboard`. Choosing "already speaks Persian" when creating a profile hides
English and Pinglish by default.

## Decisions so far

- **No audio**, not even for a later version, because there's no good
  Persian voice synthesis. Every exercise works with only pictures, Persian
  text, English and Pinglish.
- **Pinglish** is the casual Latin spelling Iranians type, made consistent
  (Marketa's choice):
  - long vowels: `aa` (آ / ا), `oo` (و), `i` (ی);
  - short vowels: `a e o`;
  - paired consonants: `sh ch kh zh gh`;
  - tashdid is written as a doubled consonant (`bachche`);
  - `'` stands for ع/ء between vowels and is dropped elsewhere.

  It follows the **written** form, not colloquial speech: خانه is
  *khaane*, not *khooneh*.
- **Fonts:**
  - Noto Naskh Arabic for everything being learned, set large;
  - Vazirmatn for Persian text in the interface;
  - PT Sans, Anton/Lalezar and Playfair to match behdad.org.

  Both Persian fonts cover the dotless code points the Dots game uses
  (U+066E ٮ, U+066F ٯ, U+06A1 ڡ, U+06BA ں).
- **Look:** the same tokens as behdad.org's `style.css` (accent `#c84e4e`, page
  `#fef7f7`, white card, soft shadow). They're copied into `css/app.css`,
  not linked, so the app stays self-contained.
- **Curriculum:** the order of the 1362 first-grade book *فارسی اول
  دبستان* (the آب، بابا، نان، داد edition), starting آ ب ا, ن, د, ر, م, س, ت,
  و, ی, ز, ک, پ, ه, ش, ف, خ, چ, ق, گ, ج, ل, ژ, ص, ح, ط, ظ, ع, then the rare
  letters. See `UNITS` in `js/data/letters.js`.
- **The key rule:** every word, sentence and puzzle uses only letters the
  player has unlocked. A word's lesson is **computed** from its letters
  (`js/content.js`), never tagged by hand, and `npm test` checks this.
- **Keyboard:** the `PERSIAN_KEYS` table is ported from
  [behdad.org/editor](https://behdad.org/editor/) (ISIRI 2901), so a physical keyboard types
  Persian without installing anything. The on-screen keys default to
  **alphabet order with locked letters hidden**, so the keyboard grows as
  the player learns. A setting switches to the ISIRI layout, with locked
  keys dimmed.

- **Mascot:** a mischievous black cat batting a red dot (a نقطه), in
  `icons/cat.svg`. It's also the app icon, and it appears in the header, on
  the welcome screen and on the lesson-complete screen.
- **Alphabet model:** each letter has a joining type (`D` dual, `R`
  right-only, `U` none), which determines which contextual forms exist.
  آ is `isolatedOnly`: it only starts a word or follows a non-joiner, so
  only its isolated form is shown. Letters whose sound depends on position
  carry a `where` table (start / middle / end):
  - ا: a short-vowel carrier at the start, always *aa* in the middle or at
    the end;
  - و: *v* at the start; *v / oo / o* elsewhere; silent in خوا;
  - ی: *y* at the start, *i* or *y* elsewhere;
  - ه: *h*, except a final ه after a letter, which is usually just *e*;
  - ع: a vowel carrier at the start, a catch elsewhere.

## Structure

```
index.html            app shell, fonts, manifest
css/app.css           all styles
js/app.js             router (location.hash) and screens: profiles, home,
                      letters, settings, lesson wrapper
js/learn.js           lesson builder and exercise renderers
js/games/dots.js      daily Dots game
js/games/wordle.js    daily word game ("Word"; the route #/vazhe still works)
js/keyboard.js        on-screen and physical Persian keyboard
js/persian.js         normalize, splitLetters, joining-aware wordHTML,
                      contextual forms, dot families
js/content.js         derived word and sentence data (unit per word)
js/store.js           profiles, streaks, word strength, export and import
js/util.js            PRNG, shuffle, share, toast
js/data/letters.js    LETTERS (name, Pinglish, sound, joining type), UNITS,
                      SOUND_GROUPS
js/data/words.js      [fa, pinglish, english, emoji]
js/data/sentences.js  [fa, english, blank word]
sw.js, manifest.webmanifest   offline and installable
test/content.mjs      content checks (npm test)
```

There's no build step. ES modules load directly, but they need HTTP, not
`file://`, so run `npm run serve` (python http.server on :8642).

**Cache-busting:** every local include and every relative module import
carries `?v=<hash>`, as on behdad.org. Run `npm run bust` before committing.
Hashes cascade through imports, so the URL of every changed module (and of
everything that imports it) changes, and Cloudflare's 4-hour edge cache
can't serve a stale mix. The service worker is registered as
`sw.js?v=<hash>`, so a new deploy also installs a new worker.

**Deploy:** run `npm run bust`, commit, push to `main`, then pull on the web
host.

**Testing:** `npm test` checks the content. For the UI, a Playwright
click-through of the profile, lesson, Dots, Word, letters and settings
screens at phone and desktop widths has been enough so far.

## Learn (the Duolingo side)

There's one lesson per unit, and finishing it unlocks the next. A lesson
opens with an **intro card** (the letter's 4 forms, name, sound, a note from
the book, example words with the new letter in red), followed by about 10
silent exercises in shuffled order:

| type | what the player does |
|---|---|
| `form` | sees a contextual form (e.g. ـبـ) and picks the letter |
| `find` | taps every instance of the new letter inside a joined word |
| `pic2word` | sees a picture (+ English/Pinglish if enabled) and picks the Persian word |
| `word2pic` | reads a Persian word and picks the picture |
| `pg2word` | sees Pinglish and picks the Persian word (Pinglish profiles only) |
| `build` | spells the word from letter tiles, with the joined word shown live (physical keys work too) |
| `pairs` | matches 3–4 words to their pictures |
| `blank` | fills the gap in a short book-style sentence |
| `read` | reads a whole sentence and picks the picture that matches it |
| `shape` | sees a word with one letter highlighted and picks the form it takes there (from the modern textbook's form-sorting) |
| `sound` | picks how a highlighted و (*v / oo / o*), final ه (*e / h*) or final ی (*i / y*) sounds in this word; the answer comes from the Pinglish |
| `odd` | picks the odd one out of three words, two of which share a category (a mini Groups; from the textbook's "two of three" game) |
| `spell` | picks the right spelling among same-sounding ones (صابون vs سابون), built by swapping letters within a sound group |
| `order` | rebuilds a 3–6 word sentence from shuffled word tiles, given its English |
| `trace` | traces the new letter, or a short word, over a faint guide (finger or mouse), starting at a green dot. Pixel-based checks: coverage ≥ 60%, precision ≥ 65%, **every piece and dot traced**, and **the first stroke on the first (rightmost) piece**. Failures say why ("Don't forget the dots!"). Never repeated if failed |

A lesson has at most 12 exercises after the intro, keeping at least one of
each type that applies (`capVariety`).

**Home** has, from top to bottom:
- the daily-goal bar;
- a big **Continue** card for the next lesson;
- the three daily puzzles;
- a **toolbox** of 7 tiles: 🔁 Practice (with a count of words to
  review), 🃏 Flashcards, 📚 Stories, 📖 Words, 🔤 Letters, 🔢 Numbers and
  📊 Progress;
- the lesson path.

**Navigation:**
- the bare address (no `#`) and the title both open "Who's playing?";
- tapping your avatar opens a menu to switch player, add a player, see the
  Google Drive status, or open Settings;
- a ☁️ next to the avatar shows the sync state (✓ synced, pulsing while
  syncing, ! if it needs attention);
- leaving a lesson half-way (✕, or the Android back gesture) asks first.

**Settings**, from top to bottom:
- **Player:** name and avatar, which can be any emoji;
- **Learning:** what's shown with each word, vowel marks, letter style,
  keyboard, progress;
- **App:** sound, and the theme (Automatic follows the device; Light or
  Dark override it via `html.dark`);
- then Backup (Google Drive and files), Install and Players.

**Phone polish:**
- no double-tap zoom or long-press selection on tappable things;
- safe-area insets;
- a buzz on wrong answers (Android, with Sound on);
- badge pop-ups wait until no question is on screen;
- the Word game fits a 360×800 screen;
- how-to boxes open only until a game has been finished once;
- the Start button sticks to the bottom on long lesson intros;
- every exercise fits at 360×800 (checked by script).

**Lesson stars:** a finished lesson earns ⭐⭐⭐ for no mistakes, ⭐⭐ for up
to 2, and ⭐ otherwise. The stars are shown under the lesson on the path,
and replaying keeps the best.

**Recap:** the done screen lists the lesson's words, with missed ones in
red. **Practice these** builds a focused drill on just those
(`buildFocused`).

**Word explorer:** tap a word on the Words page to see it large, its letters
(linked to their letter pages), and a writing pad.

**Jumping ahead**, for returning players who lost their profile or anyone
who already knows some letters:
- the new-player form has a "Where to start?" lesson picker;
- tapping a locked lesson on the path offers to jump there, unlocking
  everything before it;
- Settings → Progress can also set it directly.

A wrong answer is queued again once, at the end of the lesson. Each answer
updates a per-word **strength** (0–5, which decays over days).
**Practice** builds a mixed lesson from the weakest known words.

**Flashcards** (`js/cards.js`) are a self-graded deck of 20 cards, the
weakest first:
- decks: words or letters;
- directions: Persian first or picture first (for words), letter first or
  sound first (for letters);
- "Again" puts the card back a few places, and "Got it" retires it;
- both update the word's strength;
- keys: Space flips, 1 is Again, 2 is Got it.

**Numbers** (`js/digits.js`, toolbox → 🔢): a drill on the Persian digits
۰–۹: count things, digit ↔ 0–9, and number word ↔ digit once its letters are
known.

**Read** (`js/read.js`) has a **Stories** tab (16 short graded stories in
`js/data/stories.js`, each unlocking when its letters are known) and a
**Sentences** tab. The Sentences tab lists every sentence the player can already read,
easiest first, with vowel marks where each word's marks are known. Tap a
sentence to reveal its picture and English, then mark it read (the list is
saved per profile).

Picture exercises only use words that have an emoji. Each emoji belongs
to exactly one word (`npm test` checks this), so a picture always has one
right answer.

## Play (the NYT side)

Both games are daily and seeded by `date + game name`. Each picks from the
words that **this profile** can read, so two players at different levels
get different puzzles.

- **Dots (نقطه):** 5 words shown as their dotless skeleton (ٮ ح ر س ص ط ع
  ڡ ٯ ں), each with a picture hint. Tap a letter to choose its dots,
  choosing only among letters the player knows, then press Check. The
  share grid is one circle per word: 🟢 first try, 🟡 second, 🟠 more.
- **Word (واژه):** a Wordle-style game. Guess the word in 6 tries; the
  word length varies from 2 to 5 letters. Tiles show isolated letters, and
  each row also shows the joined word. The feedback adds a fourth colour,
  🟦 **"right sound, wrong letter"** (س/ص/ث, ز/ذ/ض/ظ, ت/ط, ه/ح, ق/غ), which
  teaches spelling. "Show picture" reveals the hint, and the share text
  marks hinted games with 💡.

- **Groups (دسته):** a Connections-style game. Sort 16 words into 4
  groups. Most groups are by meaning (`js/data/categories.js`; each word
  is in at most one category, which `npm test` checks), and usually one is
  by letters ("starts with ن", "ends with ه"). The words are picked so that
  each belongs to exactly one of the day's groups. You get 4 mistakes, and
  "One away!" when 3 of 4 are right. It unlocks after lesson 8.

**Sound and celebration** (`js/sound.js`, `js/flair.js`):
- **Sounds:** synthesized with Web Audio, with no audio files:
  - a ding for right answers and a soft bonk for wrong ones;
  - a meow (a sawtooth through a sliding formant filter);
  - a fanfare.
- **Celebration:** finishing a lesson, Practice or a daily puzzle shows the
  cat jumping up with an "آفرین!" bubble and a burst of colored dots.
- **Settings → Sounds** turns all sounds off. (No *speech* audio still
  holds; these are only effects.)

**Badges** (`js/badges.js`):
- 16 milestones: lessons, letters, streaks, perfect puzzles, sentences
  read, XP and the daily goal;
- checked after every change, celebrated with a cat pop-up;
- the collection is shown on Progress.

**Daily goal:** 30 XP, shown as a bar at the top of home.

**Family board:** "Who's playing?" lists each player's XP this week, streak
and letters learned.

Finishing a lesson or a daily game keeps the **streak** alive. Every 7
days earns a **freeze** (up to 2), and one missed day is then forgiven
automatically.

## Storage

- Everything is stored under one localStorage key, `eneri-v1`: profiles,
  settings, unit progress, XP, word strengths, streak and daily results.
- `navigator.storage.persist()` is requested, because Safari clears
  storage for sites that aren't installed after 7 days without a visit.
- **Settings → Backup** exports and imports a JSON file. It's also how to
  move a profile to another device.

## Google Drive sync (`js/drive.js`)

**Sync is per device.** Connecting Google Drive on a device syncs *all
players on that device* into that Google account's hidden Eneri file.
Another device connected to the same account gets all of them. (Linking
each player to a different Google account on one device was considered
and left out, because it means several sign-ins and token renewals on one
device.)

Optional, and it runs entirely in the browser:
- **Sign-in:** Google Identity Services issues a token for the
  `drive.appdata` scope only.
- **Storage:** progress is saved as one JSON file, `eneri-state.json`, in the
  app's hidden folder in your Drive. The app can't see any other files.
- **When it syncs:** on start, about 4 seconds after any local change, and
  from Settings → Sync now.
- **Merging** (`store.mergeStates`):
  - the more recently `updated` copy of each profile wins;
  - deletions are kept as tombstones;
  - restoring a backup file uses the same merge.
- **XP on two devices:** XP and daily XP merge with `max`, so XP earned on
  two devices in the same period keeps only the larger total. Lessons,
  words, puzzles and badges all come through intact.
- **Expiry:** tokens last about an hour, after which home shows a Reconnect
  banner.
- **Client ID:** it lives in `drive.js` and is public by design. The OAuth
  client only allows the origins https://behdad.org and
  http://localhost:8642.
- `privacy.html` is the policy page Google asks for.
- **Tests:** `test/sync.mjs` tests the merge. A Playwright test with a fake
  Google drives two "devices" through connect, restore and sync.

## Rendering notes

- `wordHTML()` wraps each letter in a span (for colouring and tapping).
  Where two letters actually join, it puts a ZWJ on **both** sides of the
  boundary, so the contextual forms survive engines that break shaping at
  element boundaries. Where they don't join (after ا د ذ ر ز ژ و), it adds
  no ZWJ.
- Contextual forms are shown as `letter+ZWJ`, `ZWJ+letter+ZWJ` and
  `ZWJ+letter`.

## The modern textbook (C103, فارسی اول, 1389–90)

A second source, studied for ideas:
- it teaches by whole words rather than decoding, and freely uses letters not
  yet taught; the app keeps its strict "known letters only" rule;
- vowel signs are taught as lessons of their own (اَ، او، ای، اِ، اُ), as are
  exceptions (و read as *o*, خوا, tashdid);
- **vowel marks fade in three stages:** full marks, then only ezafe marks
  and ambiguous words, then none;
- it shows a cumulative **letter strip** on every lesson (learned / current /
  next), now on each lesson intro;
- it uses three typefaces: print, a handwriting model and a poetry face.

**Vowel marks are derived automatically** (`js/vowels.js`):
- each word's letters are aligned with its Pinglish, and short vowels that no
  letter accounts for become fatha, kasra or damma;
- a doubled consonant becomes a shadda;
- if the alignment isn't unique, the word gets no marks;
- this covers 208 of 213 words (سَبَد, مُثَلَّث, تَأَسُّف…).

The marks are shown in lessons, flashcards and letter examples while the
player is below lesson 15, then faded out. Settings → Vowel marks can make
them always or never. They're never shown in Dots, Word, spelling or
tracing, which work on the bare letters.

## Ideas not built yet

- **Per-player Drive sync.** Behdad's instinct is that separate players
  should sync separately, each with their own Google account. Today it's per
  device (see above). Revisit if two people share a device with different
  accounts.

### From the brainstorm

- **Hive** (like Spelling Bee) built from the 7 most recently learned
  letters.
- ~~**Split it:** tap the letter boundaries inside a joined word.~~ Dropped:
  it adds little next to "Tap every ا in this word", and joined letters are
  too narrow on a phone to tap between without stretching the word.
- A **mini crossword** with picture clues.
- Stroke-order hints for tracing (an arrow showing where to start).
- **Stories:** short illustrated texts in the style of the book's last
  pages.
- **Short-vowel marks** (َ ِ ُ) shown early and then faded out, as a
  milestone.
- **Font variety:** recognise the same word in Naskh, Vazirmatn and
  Nastaliq.
- Real illustrations for words without an emoji (انار، توت، تاب، داس…).
- A head-to-head share code: the same puzzle for both players.

## Content review

Content to check by hand (spellings, glosses, Pinglish, unit placement) is
listed in `CONTENT-REVIEW.md`.
