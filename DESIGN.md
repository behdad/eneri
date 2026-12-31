# Eneri: design

Eneri is a small web app for learning to **read and write Persian**, in the
spirit of the NYT daily games and Duolingo. It runs entirely in the
browser: there is no server and no account, and each player's progress
lives in that browser's localStorage.

## Who it's for

| | Irene (10, the niece; *Eneri* is her name backwards; made for her 10th birthday) | Markéta |
|---|---|---|
| Speaks Persian | yes (and fluent English) | learning |
| Reads the script | no | learning |
| Main job | match letters to words she already knows | letters *and* vocabulary |
| Supports shown | picture + Persian | picture + Persian + English + Pinglish |

These are per-profile settings: `speaks`, `english`, `pinglish` and
`keyboard`. Choosing "already speaks Persian" when creating a profile hides
English and Pinglish by default.

## Decisions so far

- **No ARIA, no screen-reader text.** Eneri is learning to *see* Persian
  letters: their shapes, dots and joins.  It can't work without seeing
  the screen, so `aria-*` attributes, `role`s and labels for screen
  readers would be text to write and translate that nobody reads.  There
  are none (removed 2026-12-11), so don't add them.  Keyboard play stays
  (tabbable letters and buttons, Enter), and so do `title` tooltips and
  `alt` on pictures, which sighted people see.
- **Words are said aloud** (see "Words said aloud"): on a tap, and in an
  exercise once it's answered. Not before, except in spelling, where a tap
  on the picture says the word. All the exercises work without sound, with
  only pictures, Persian text, English and Pinglish. An AI voice, each
  recording checked by ear, until a native speaker's replace them (issue #6,
  Mahdi). No letter sounds: on its own a letter's sound is where an AI voice
  is least reliable.
- **Pinglish** is the casual Latin spelling Iranians type, made consistent
  (Markéta's choice):
  - long vowels: `aa` (آ / ا), `oo` (و), `i` (ی);
  - short vowels: `a e o`;
  - the diphthongs: `ow` (حوله *howle*, نوزاد *nowzaad*) and `ey` (میمون
    *meymoon*), marked ُ and ِ (حُوله، مِیمون);
  - paired consonants: `sh ch kh zh gh`;
  - tashdid is written as a doubled consonant (`bachche`);
  - `'` stands for ع/ء between vowels and is dropped elsewhere.

  It follows the **written** form, not colloquial speech: خانه is
  *khaane*, not *khooneh*.
- **Fonts:**
  - Noto Naskh Arabic for everything being learned, set large;
  - Vazirmatn for Persian text in the interface, headings too (even and
    bold, as Aleo beside it is; Naskh looked thin and small there);
  - PT Sans, Anton/Lalezar and Aleo to match behdad.org.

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
  `icons/cat.svg`. It's also the app icon (`icons/icon.svg` and its PNGs), on
  light pink, so it stands out on a home screen; and it appears in the header, on
  the welcome screen and on the lesson-complete screen. On "Who's playing?"
  it's the live, inline `CAT_SVG` (`js/cat-svg.js`), sitting on the
  windowsill from behdad.org/games (`WINDOW_SVG`: the turquoise window,
  shutters, snowy hills and basil, without that picture's wall); `.sill`
  in `app.css` puts the cat where it sits in that picture.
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
about.html, privacy.html, terms.html   static pages (footer of "Who's playing?", home and Settings)
css/app.css           all styles
js/app.js             router (location.hash) and screens: profiles, home,
                      letters, settings, lesson wrapper, #/fun; most of the
                      small interactions (see "Interactions" below)
js/learn.js           lesson builder and exercise renderers; letterTip,
                      writeIn
js/games/dots.js      daily Dots game
js/games/wordle.js    daily word game ("Word"; the route #/vazhe still works)
js/games/groups.js    daily Groups game
js/order.js           the order of exercises: never the same thing twice in a row
js/cards.js, read.js, words.js, digits.js, stats.js
                      flashcards, stories and sentences, the word list,
                      numbers, Progress
js/keyboard.js        on-screen and physical Persian keyboard
js/trace.js           the tracing pad and its scoring
js/persian.js         normalize, splitLetters, joining-aware wordHTML,
                      contextual forms, dot families, roundHe() (round ه)
js/content.js         derived word and sentence data (unit per word)
js/vowels.js          short-vowel marks derived from the Pinglish
js/store.js           profiles, streaks, word strength, export and import
js/drive.js           Google Drive sync
js/badges.js          the badges, and what's left for each
js/flair.js, sound.js celebrations (cheer, finale) and synthesized sounds
js/speak.js           words said aloud on a tap (audio/, js/data/audio.js)
js/cat-svg.js         the live cat (CAT_SVG) and its window (windowSVG: sky by time and season)
js/costumes.js        the cat's costumes, drawn in its head's frame (the window's dress-up, the wardrobe)
js/wardrobe.js        each player's wardrobe: what each lesson brings, what's worn, #/wardrobe
js/sill.js            the windowsill cat's behaviour: dozing, its dot, stroking, sliding, its eye, the window's toys (windowCat)
js/photobooth.js      take a photo for an avatar (camera, upload or paste)
js/share.js           draw and share a picture of a lesson or a badge
js/util.js            PRNG, shuffle, toast, popAt, avatarHTML / isPhoto
js/data/letters.js    LETTERS (name, Pinglish, sound, joining type), UNITS,
                      SOUND_GROUPS
js/data/words.js      [fa, pinglish, english, emoji]
js/data/sentences.js  [fa, english, blank word]
sw.js, manifest.webmanifest   offline and installable
test/*.mjs            content, sync-merge and puzzle checks (npm test)
scripts/playtest.mjs  plays the whole app in headless Chrome (npm run playtest)
scripts/fontsweep.mjs every screen in both letter styles, for clipped Persian
                      (npm run fontsweep: slow, before and after font or layout changes)
scripts/tts.mjs       record words' audio with gpt-audio, and pick the takes (npm run tts)
scripts/audio.mjs     rebuild js/data/audio.js from the files in audio/
audio/*.mp3           a recording per word, named after its Pinglish
```

There's no build step. ES modules load directly, but they need HTTP, not
`file://`, so run `npm run serve` (python http.server on :8642).

**Cache-busting:** every local include carries `?v=<hash>`, as on
behdad.org, so Cloudflare's 4-hour edge cache can't serve a stale mix. Run
`npm run bust` before committing. Modules import each other by plain path
(`'./persian.js'`); an import map in `index.html`, generated by bust, sends
each to its versioned URL. So a change to one module changes that file and
its line in the map, not every module that imports it (which made every
deploy's diff touch most of `js/`). Assets named in JS (`icons/cat.svg`)
carry their own hash, which changes only with the asset. The service worker
is registered as `sw.js?v=<hash>`, so a new deploy also installs a new
worker. The worker serves a versioned URL it has cached straight from the
cache (it's that very file), and asks the network first only for the page
itself: on a slow connection a picture or a recording seen before shows at
once, and a deploy still shows up on the next load. On a connection that
barely works (an airport's), the page waits 3 seconds for the network, then
opens from the device's copy (the new one, if any, finishes downloading for
next time). Only Eneri's own answers are kept: never a redirect or another
site's page (a Wi-Fi login page answers every request with its own).
Bust also stamps the build's time (UTC) in `index.html`
(`<meta name="eneri-built">`), which bug reports quote with app.js's hash.

**Updating itself:** installed, or in a tab left open, Eneri is rarely
opened afresh, so a child could stay on an old version for days. When it's
opened, come back to, or goes to another page, it reads `index.html` and
compares `eneri-built`; a newer build is loaded by itself, but only on
"Who's playing?", home or progress, with nothing open, being typed or
celebrated, no Google window or sync under way, the speech model not
downloading, and no tap for 3 seconds: never in a lesson, a puzzle or a
story. The player and the scroll place stay. The first time a newer build is
seen on a device, it says *Updated*.

**Deploy:** run `npm run bust`, commit, push to `main`, then pull on the web
host.

**Testing:** `npm test` checks the content, the sync merge and the
puzzles. `npm run playtest` (about 35 s) serves the app, drives headless
Chrome over CDP and plays all 32 lessons, Practice, Numbers and every page,
checking the celebrations, the stats labels, unlocking and the letter card;
it ends with "All good". It sets `globalThis.__eneriTest`, which makes a
lesson expose `root._answer(ok)` and `root._current`. Run it after changes
to the lesson flow, the exercises, routing or the store, not on every
deploy.

## Learn (the Duolingo side)

There's one lesson per unit, and finishing it unlocks the next. A lesson
opens with an **intro card**: the letter big, on a tile of its own, on the
right (read first), its name and sound to its left, its 4 forms underneath
(a faint baseline through the tile and under each form: which letters sit
on it, which dip below; also on letter pages, letter flashcards, "Which
letter is this?" and Spell the word; trace has its own, dashed);
a card too narrow for that (lesson 32's four in a row) stacks them, by the
card's own width (a container query). Then a note from the book and example
words with the new letter in red. After it come about 10 silent exercises
in shuffled order, never the same thing twice in a row (below):

| type | what the player does |
|---|---|
| `form` | sees a contextual form (e.g. ـبـ) and picks the letter |
| `find` | taps every instance of the new letter inside a joined word |
| `pic2word` | sees a picture (+ English/Pinglish if enabled) and picks the Persian word |
| `word2pic` | reads a Persian word and picks the picture |
| `pg2word` | sees Pinglish and picks the Persian word (Pinglish profiles only) |
| `build` | spells the word from letter tiles, with the joined word shown live (physical keys work too). A tap on the picture (🔊) says the word. Each letter is checked as it's put: a wrong tile shakes (the bonk) and stays out, so it's clear where it went wrong; the word is always finished right, but a wrong try on the way makes it a mistake ("Almost!", and it comes back), so tapping tiles at random doesn't pay. The tiles show the letters alone, not as joined in the word: joined forms would give away where each goes (بـ first, ـا last), and the line above shows them joining as they're put |
| `pairs` | matches 3–4 words to their pictures |
| `blank` | fills the gap in a short book-style sentence |
| `read` | reads a whole sentence and picks the picture that matches it |
| `shape` | sees a word with one letter highlighted and picks the form it takes there (from the modern textbook's form-sorting) |
| `sound` | picks how a highlighted و (*v / oo / o*), final ه (*e / h*) or final ی (*i / y*) sounds in this word; the answer comes from the Pinglish |
| `vowel` | a word written with its vowel marks (whatever the setting), one letter colored with its mark: picks the short vowel after it (*a / e / o*, the marks known so far; from lesson 5, when there are two). Core in a lesson bringing a mark in. (The letter is colored, not just the mark: Chrome paints a mark in its letter's color.) |
| `odd` | picks the odd one out of three words, two of which share a category (a mini Groups; from the textbook's "two of three" game) |
| `spell` | picks the right spelling among same-sounding ones (صابون vs سابون), built by swapping letters within a sound group. A tap on the picture (🔊) says the word |
| `order` | rebuilds a 3–6 word sentence from shuffled word tiles, given its English |
| `trace` | traces the new letter, or a short word, over a faint pink guide (finger or mouse); the writing turns green when it passes, red when not. Pixel-based checks: coverage ≥ 60%, precision ≥ 65%, **every piece and dot traced**, and **the first stroke on the first (rightmost) piece**. The first piece is the rightmost letter with whatever's above or below it: آ's madda reaches further right than its stem, and writing the stem first (as one does) used to fail as not starting on the right. A drawing that doesn't fit in place is scored where it fits the guide best, slid up to 2.5 stroke widths any way (a finger hides what it's on), but then it must fit closely (coverage and precision ≥ 80%; slid, a rough V passed for ب). Failing that, its letters' box is fitted to the guide's (up to 1.6 times bigger or smaller each way) and slid again, to the same 80%; or, should a mark have been drawn as big as a letter (a long madda), the whole drawing's box to the whole guide's: the right shape anywhere passes. **The marks** (dots, hamze, madda: pieces at most 4 strokes wide and 3 high, never the biggest) are left out of all that: each needs a mark of the drawing within 4 stroke widths, on the same side of the line (ب's below, ن's above; on the line, as ج's, either), or traced over (a dot joined to its letter). Fitted whole (marks and all), only a madda may be traced over: otherwise ب's bowl, squashed onto the whole box, passed for its dot. Failures say why ("Don't forget the dots!"). Never repeated if failed |

A lesson has at most 12 exercises after the intro, keeping at least one of
each type that applies (`capVariety`).

**Never the same thing twice in a row** (`js/order.js`): no exercise is
about the same word, sentence, number or letter as the one before it, in
lessons, Review, drills, Numbers and Practice these (a plain shuffle does
that in nearly every early lesson, with few words known).  Nor of the same
kind, where that can be helped (in a drill, all are).  `arrange` orders them so, and leaves one
out where there's too much of one thing to keep apart; Practice these mixes
in other words instead.  The lesson's queue (`lessonQueue`) keeps to it
as missed ones come back.  `npm test` plays thousands (`test/order.mjs`).

**Home** has, from top to bottom:
- the daily-goal bar;
- a big **Continue** card for the next lesson;
- the four daily puzzles;
- 🔁 **Review** (#/practice; "Your words": no count of words, which read as unclear), then the Continue
  card (side by side from 800px): practice is the everyday thing, a new
  lesson is for when you're ready.  Review is the red card, the wider,
  and Continue beside it pale (alone, before lesson 1 is done, it's red):
  the red one is what a child taps, and Review is what to do most days;
- the player's **cat**, dressed (see "The wardrobe"), live like the one on
  "Who's playing?": between Review and Continue from 800px (Review a bit
  wider than Continue), on Review's right below that (Continue on a row of its own),
  and above Continue before there's a Review;
- a **toolbox** of 5 tiles, in one row (a list on phones): 🃏 Flashcards, 📚 Stories, 🔤 Letters (the alphabet, then the
  digits and a button to the Numbers drill), 📊 Progress (ending with the
  searchable list of every word you can read) and 🎩 Wardrobe;
- the lesson path: the lessons snake back and forth (each row runs back
  the way the one above came, however many fit across), the number inside
  each bubble, joined by a line, red where walked and thin and pale ahead.
  The player's cat, dressed, has a place of its own on the line, as big as
  a lesson, between the last lesson done and the next, facing on (the way
  its row runs).  With every lesson done it's at the end, in a mortarboard
  (unless it has put on something else since).

**Navigation:**
- the bare address (no `#`) and the title both open "Who's playing?"
  (the title says so on hover);
- tapping your avatar opens a menu to switch player, go back to the
  big cat (where players are added) ("Front page", with the logo cat), open
  Settings (on Settings itself, "Learn" instead, back home), or (with a
  PIN) lock: nobody is playing on this device till
  someone picks a player again;
- with Drive connected, a round ☁️ button in the top bar (next to the
  avatar; on "Who's playing?", after the language and theme buttons)
  shows the sync state (✓ synced, pulsing while syncing, ! if it needs
  attention); a tap syncs now and says how it went, with which Google
  account, and where to disconnect: Settings, or ⚙️ This device without a
  player (not on the ☁️ itself, where a child taps by chance; both show
  the account too);
- on "Who's playing?" (and a new player's page), a ⚙️ sits where a
  player's avatar would, for **This device** (#/device): the players are
  the page itself, so no menu of them; on This device, a plain grey head
  and shoulders in its place, back to "Who's playing?" (with the ‹ too,
  as on every page inside: the duplication is fine). Four round
  buttons at most in either top bar;
- leaving a lesson half-way (✕, or the Android back gesture) asks first.

**Each player's color** (Settings → Player, synced with them): red (the
default), pink, purple, blue or green tints their pages: the accent, the
buttons, the Eneri / اِنِری title and the page behind the card
(`html[data-color]`), so it's clear at a glance whose they are.  Green is a
deep forest green, apart from a right answer's brighter one; blue leans
indigo, apart from the sounds'.  "Who's playing?" and a new player's page
stay red, as do the confetti and the share card; there, each
player's card is in their color (`[data-tint]`; in dark mode a hint of it),
as is the PIN pad asking for theirs, on any page.
The phone's status bar follows the color (`meta theme-color`); Android's
bar of buttons at the bottom of an installed app takes the manifest's
`theme_color` once and for all, so that is a pale neutral, not red.

**Dialogs** (`js/dialog.js`) are Eneri's own, never the browser's
`confirm()`: leaving a lesson, stopping Drive sync,
deleting a player.  The back button closes an open one.  Deleting a
player is GitHub-style: the button wakes only once their name is typed.

**PIN** (optional, per player, 4 digits, set when making the player or
in Settings → Player): asked
when someone picks that player (on "Who's playing?", or from the avatar
menu), before deleting them, and to change or remove it.  It keeps
siblings out of each other's progress; it isn't security (it's kept as a
small hash, `{ h, t }`, and the latest set or removal wins in a sync).
"Forgot the PIN?" asks a grown-up a three-digit multiplication; right, and
the PIN is gone.  One player at most is unlocked: the one whose PIN was
typed in this tab (sessionStorage `eneri-open`), so a reload keeps them
in, but opening the app afresh asks again (any page, not only "Who's
playing?"), and picking another player locks them.  A small padlock by
each player with a PIN (on "Who's playing?" and in the avatar menu): open
and in their color for the one unlocked (closed ones gray).  Locking (the avatar menu) forgets who's
playing on this device, and a Drive sync doesn't pick anyone back.  No separate admin password: the Drive connection
belongs to the device, not to a person, and a second secret would need
its own way back.

**Settings**, from top to bottom: first the player's own (they sync with
them), then **This device** (for everyone who plays here):
- **Player:** name and avatar: any emoji, or a photo (see "Photo avatars");
  their color; and a PIN (below);
- **Learning:** what's shown with each word, vowel marks, letter style,
  keyboard, progress;
- **This device:** Sound (localStorage `eneri-sound`, on everywhere or off
  everywhere, "Who's playing?" and #/fun included, like the phone's mute);
  the theme: **Light** (the default: white, like paper), Dark (`html.dark`,
  a neutral near-black) or Automatic (follows the device), localStorage
  `eneri-theme`, with the sun/moon button also in the top bar of the
  player-less pages ("Who's playing?", a new player); then
  Install, Reminders, Google Drive sync and Backup. The same part, the
  same code (`deviceSettingsHTML`), is a page of its own, **#/device**,
  the ⚙️ on "Who's playing?", with the device's language there too (for
  the player-less pages and new players);
- then Help & feedback; last, under **Danger zone**, Delete (switching
  player is in the avatar menu).

**Installing** is offered on phones and tablets only (a bar on "Who's
playing?" and home, till dismissed; and in Settings): on iPhone and iPad it
keeps the progress (Safari clears a site's data after 7 days unused), on
Android it also lets the reminders work.  On a computer an app window is
little use, so nothing there (desktop Chrome's own install button still
works).

**Phone polish:**
- no double-tap zoom or long-press selection on tappable things;
- safe-area insets;
- a buzz on wrong answers (Android, with Sound on);
- badge pop-ups wait until no question is on screen;
- the Word game fits a 360×800 screen;
- how-to boxes open only until a game has been finished once;
- the Start button sticks to the bottom on long lesson intros; on short,
  wide screens (a laptop, a small tablet on its side) every intro fits
  above it (the playtest checks): no "New letters" heading (the strip's
  red letters say it), the cards a size down, and a lone card's "where"
  table to the left of the letter and its name;
- every exercise fits at 360×800 (checked by script).

**Lesson stars:** a finished lesson earns ⭐⭐⭐ for no mistakes, ⭐⭐ for up
to 2, and ⭐ otherwise. The stars are shown under the lesson on the path,
and replaying keeps the best. A perfect lesson's done screen makes more of
it: the three stars pop in one by one, each with a chime a step higher, the
third in a burst of gold sparkles, then "Perfect!" (`#/fun/perfect`). One done screen in 8 (lessons, Review, numbers), an owl drops in,
perches on the cat's tail, looks round at it and flies off: a nod to Duolingo's
bird, but a plain 🦉, nothing like theirs (`#/fun/owl`).

**Recap:** the done screen lists the lesson's words, with missed ones in
red. **Practice these** builds a focused drill on just those
(`buildFocused`).

**Word explorer:** tap a word on the Words page to see it large, its letters
(linked to their letter pages), and a writing pad.

**Jumping ahead**, for returning players who lost their profile or anyone
who already knows some letters:
- the new-player form has a "Where to start?" lesson picker;
- Settings → Progress sets it directly (back, too).

Not from the lesson path: a locked lesson there only says "Finish lesson N
first!", so a child can't skip letters by tapping yes.

A wrong answer is queued again once, near the end of the lesson, never
right after itself: if it was the last one, another from earlier comes in
between, which isn't scored (no XP, no star lost). Each answer
updates a per-word **strength** (0–5, which decays over days).
**Practice** builds a mixed lesson from the weakest known words.

**Reviews before the next lesson:** a new lesson opens after **5
Reviews** since the last one (`REVIEWS_PER_LESSON`, store.js), from
Irene's and her mom's feedback: she rushed on to new letters and forgot
the old ones.  Five is Bahareh's number.  Only Review counts (a drill or
"Practice these" doesn't: Review mixes in the old words), and all five
can be done in one sitting.  Till then the Review card says so before
the tap ("3 more reviews, then lesson 4", with a dot for each, filled as
they're done), Continue says "Review first" (a tap on it says how many),
the path's next lesson has "Review first" for its tag (to Review) and
its bubble says how many, and the lesson's address goes home.  The
lesson's done screen offers Review in place of Next lesson; a Review's,
another while some are left, and Next lesson ("Lesson 4 is open!") after
the fifth.  The count (`p.reviews`: when the lesson was finished, and
how many Reviews since) starts with a lesson finished for the first
time: a player from before owes none till their next.  A grown-up moving
the lessons in Settings → Progress owes none either; nor does a new
player starting further on.  Synced, the later lesson's count wins, and
for the same lesson the bigger count.  Boring players too: it's about
learning, not fun.

**Flashcards** (`js/cards.js`) are a self-graded deck of 20 cards, the
weakest first:
- decks: words or letters;
- directions: Persian first or picture first (for words), letter first or
  sound first (for letters);
- "Again" puts the card back a few places, and "Got it" retires it; the
  last card left, graded "Again", has a retired one come before it, so no
  card comes twice in a row;
- both update the word's strength;
- keys: Space flips, 1 is Again, 2 is Got it.

**Numbers** (`js/digits.js`, Letters → 🔢 Practice the numbers): a drill on the Persian digits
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
right answer. A few words whose picture would be another word's (mom and
mother 👩‍🍼, brother and boy 👦, salt shaker 🧂, dew 💧, sky) show one beside them
anyway, everywhere but the exercises (`SHOWN_PICS` in words.js). A picture
too hard to guess alone (jelly 🍮, boss 🕴️: `VAGUE_PICS`) is asked about
only next to its word (Which picture is it?, Match the pairs), never as the
clue (Which word is this?, Spell the word, picture-first flashcards).

## Play (the NYT side)

Both games are daily and seeded by `date + game name`. Each picks from the
words that **this profile** can read, so two players at different levels
get different puzzles.

- **Dots (نقطه):** 5 words shown as their dotless skeleton (ٮ ح ر س ص ط ع
  ڡ ٯ ں), each with a picture hint. Tap a letter to choose its dots,
  choosing only among letters the player knows, then press Check. After a
  wrong Check, **Show me** gives the word away; shown words don't count
  (2 XP per word found, no celebration if none were).
- **Word (واژه):** a Wordle-style game. Guess the word in 6 tries; the
  word length varies from 2 to 5 letters. Tiles show isolated letters, and
  each row also shows the joined word. The feedback adds a fourth colour,
  🟦 **"right sound, wrong letter"** (س/ص/ث, ز/ذ/ض/ظ, ت/ط, ه/ح, ق/غ), which
  teaches spelling. "Show picture" reveals the hint; the **Check** button
  sits beside it (the on-screen keyboard has no Enter key, a physical
  Enter still works). Only the newly checked row flips.

- **Groups (دسته):** a Connections-style game. Sort 16 words into 4
  groups. Most groups are by meaning (`js/data/categories.js`; each word
  is in at most one category, which `npm test` checks), and usually one is
  by letters ("starts with ن", "ends with ه"). The words are picked so that
  each belongs to exactly one of the day's groups. You get 4 mistakes, and
  "One away!" when 3 of 4 are right. A group found is green; the ones
  shown when the mistakes run out are grey (not Connections' four
  difficulty colors: a yellow group read as a partial mistake). It
  unlocks after lesson 8. (The
  games' "Share results" texts were removed as not useful; sharing is now
  a picture, see "Share pictures".)

**Words said aloud** (`js/speak.js`, `audio/`): on a tap on a word (its bubble
shows 🔊), turning a flashcard over, tapping a thing on the sill, tapping the
picture of a word to spell. In an exercise the word is otherwise said only once
it's answered (by itself, after the ding); in spelling (`build`, `spell`)
hearing it first is fine, since the sound isn't the answer: which letters write
it is. Without it, someone with English and Pinglish off (who speaks Persian, or
a close language) had to guess the word from its picture. The 🔊 beside the
picture shows only when a tap would say something (sounds on). One MP3 per word
(about 4 KB, 1 MB in all), off with the device's sound effects. The voice is AI
(OpenAI's gpt-audio, voice coral), prompted as a Tehrani teacher with the word's
IPA; Behdad listened to every one, and picked from three to eight takes
where the first was wrong (Persian ق/غ as an uvular *gh*, never Arabic
*q*; a final د voiced). Silent takes (the model sometimes returns
silence) are redone automatically; each is trimmed, cut at its first
long pause (one said a word twice), evened out in loudness and shrunk
(mono, 24 kHz, 32 kbps). Every word has one; a word without one would
just be quiet. A word whose takes keep coming out wrong gets its IPA in
tts.mjs, and if that's not enough, a hint in words (`HINT`: آناناس kept
coming out "aa-na-naas" till told it's three equally long syllables). The files are named after the Pinglish, so a word whose Pinglish
changes fails the content test until it's recorded again;
`scripts/audio.mjs` rebuilds the table. Offline: cached like any file once
fetched, and a lesson fetches its words' recordings as it starts, so
whatever you've met plays offline. About says the voice is AI, as
OpenAI's terms ask. (A native speaker's recordings would replace them
word by word.)

**Recording words** (`scripts/tts.mjs`; needs ffmpeg, and an OpenAI API
key in `~/.openai-key` or `OPENAI_API_KEY`, never in the repo):

1. **A new word** (added to words.js), or **a word whose Pinglish changed**
   (`npm test` names it: its recording is under the old name; delete that
   file): `npm run tts` records every word with no recording, three takes
   each. To redo particular words, name them by Pinglish:
   `node scripts/tts.mjs ghermez zarraafe`; for more takes, `--takes 5`.
2. It prints the path of `pick.html` (in the system's temp folder, outside
   the repo). Open it, play each take (and "before", the current one),
   choose the best, or "none good"; "Copy my picks".
3. `node scripts/tts.mjs --apply "ghermez:2,zarraafe:1"` copies the picked
   takes into `audio/` and rebuilds `js/data/audio.js`.
4. A word whose takes keep coming out wrong: add its pronunciation to the
   `IPA` table in the script (standard Tehrani, stress marked) and redo it
   with more takes; the model follows IPA well. Most failures were ق/غ said
   the Arabic way, very short words (او, سه), and a glottal stop (رئیس).
   A word with no good take just has no recording: it's quiet, nothing
   else changes.
5. `npm test` (every recording must belong to a word, under its current
   Pinglish), `npm run speakcheck` (which words can be read aloud to the
   cat: see "Reading aloud"), then `npm run bust` and deploy.

A native speaker's recordings: name each file after the word's Pinglish
(an apostrophe as "-"), mono MP3; put them in `audio/` (replacing the AI
ones) and run `node scripts/audio.mjs`. The script's trimming and loudness
(`shrink()`) are worth running them through too.

**Sound and celebration** (`js/sound.js`, `js/flair.js`):
- **Sounds:** synthesized with Web Audio, with no audio files:
  - a ding for right answers and a soft bonk for wrong ones;
  - a meow (a sawtooth through a sliding formant filter), in stereo:
    from where the cat is on the screen (where it was just tapped or
    dragged, else the page's cat), and, while its yarn is taken away,
    from where the yarn is, calling after it (`sound.meow({ at })`).
    It passes for a real one: with a real black cat in the room,
    meowing, the app's meow had Irene looking around for a moment, as
    if there were two cats.  Keep it a cat's, not a cartoon's;
  - a fanfare.
- **Celebration:** finishing Practice, Numbers or a daily puzzle shows the
  cat jumping up with an "آفرین!" bubble and a burst of colored dots. A
  numbered lesson ends with the **finale** (`flair.js`): the letters known
  so far (the new ones bigger) burst out, circle the player's avatar and
  gather into آفرین!, with confetti; after the last lesson, longer, with
  the whole alphabet and a 🏆. **5 right in a row** makes the avatar dance
  and get kisses (`cheer`). There's also a purr, a tick and a camera
  shutter.
- **Settings → Sounds** turns all sounds off, the words said aloud too.

**Badges** (`js/badges.js`):
- 16 milestones: lessons, letters, streaks, perfect puzzles, sentences
  read, XP and the daily goal;
- checked after every change, celebrated with a cat pop-up;
- the collection is shown on Progress: tap an earned one and it flips and
  shines, with a Share button for a few seconds; a locked one shakes and
  says what's left (`left()` in `badges.js`: "3 more days to go").

**Daily goal:** 30 XP, shown as a bar at the top of home.

**Family board:** "Who's playing?" lists each player's XP this week, streak
and lessons done.  Each player's card shows today's goal, a thin bar in
their color, green with a ✓ once reached (who has practiced today, at a
glance, for a parent), and under it any streak, so the bars line up.
With two or more players, the one who played last has their avatar's ring
in their color (as a picked avatar's): the window's cat goes by that
player (the words it wants are theirs), and it's likely them picking
again.  Not the whole card outlined: that's what hovering does, and it'd
look like a hover stuck on.

A **day** ends at 4am, not midnight: a lesson after midnight still counts
for the evening before, so a late night doesn't break a streak or start
the day's goal and puzzles early.  (One day for everything: the streak,
XP, the goal, the daily puzzles and the calendar.)

Finishing a lesson or a daily game keeps the **streak** alive. Every 7
days earns a **freeze** (up to 2), and one missed day is then forgiven
automatically.  A new player starts with one, for encouragement: a day
missed early on doesn't break a new habit.  (One, not two: two is the
most, and then the 7th day would earn nothing.) Saved freezes show on Progress only (not in the top bar: it keeps the
bar's stats even), and the done screen says so when one is earned.

## Interactions

Small things to tap and drag; each one is on the **#/fun** page too (open
it from the address, or with three quick taps on either title), and each
has its own address, like `#/fun/cheer` or `#/fun/write/خ`.  The demo
plays at the top, kept in view while the list scrolls under it (as the
wardrobe's window), and every one stays on the page: the path's
(a lesson unlocked, stars flying in, the path cat) play on a few lessons
of the player's path drawn there, the goal bar fills there, and Switch
player flies the emoji without switching anyone.  Once a player has done
every lesson, the page is offered to them (🎁 Every surprise, in one
place: on the last lesson's done screen and on home), in any language;
not to a Boring player.  The page opens
Playful, whoever's playing (a Boring player once past the 👍); a
Playful/Boring switch at the top (kept in the address: `#/fun/boring/…`)
shows it the Boring way too, as a
Boring player has it (for that page only: not the player's setting; what a
Boring player never sees, the celebrations, the path cat and the owl,
faded, and a tap on one says so).  A Boring player
gets a big 👍 there instead, jabbed twice, "No fun for you!", every time, with a small
"Fine, show me anyway" (grown-ups try things there); not on a link to
one demo (`#/fun/dress-up`), which goes straight to it.

**Drill** (🎯 in Practice & explore, `#/drill`; "Drill more" on Review's
done screen leads there too): the kinds of exercise the lessons so far
have, by name (Writing letters, Writing words, Spelling words, Letter
sounds…: writing is two, a letter alone or a word), grouped by skill in
fives (Letters & Numbers, Words & Pictures, Reading & Understanding,
Writing & Speaking: a row each on a wide screen; Saying words wherever
reading aloud can be on, and while it's off a tap on it says to turn it
on and opens Settings; elsewhere the last is just Writing), and each opens
a drill of six of that kind from those lessons, about different words or
letters as far as there are (**`#/practice/<type>`**,
the `type`s in learn.js; `digit-count` and the other digit kinds work by
address). Six is short enough to want another: the done screen offers
Again, and its other button goes back to the picker. A drill has nothing
to finish, so it can be left any time without being asked (the back
chevron, never the ×, back to the picker): each right answer's XP is
saved as it comes, and finishing adds the usual 10.  Its done screen
shares a picture of it (the kind, and how many were right first time) in
place of the daily goal's. Review stays one tap,
mixed; a drill is for when one kind needs work (writing, say).

- **Letters write themselves** (`writeIn`): the body wipes in right to
  left, then the dots; on the new-letter card, the Letters page and the
  letter card.
- **Letter card** (`letterTip`): tap a letter in a lesson's letter strip,
  or **any letter inside an example word**, and its card grows from it to
  the middle (name, sound, all its shapes), writes itself and shrinks back.
- **Example words:** a tap bounces the emoji and shows a bubble with the
  English and Pinglish, even when those are turned off.
- **"Knock knock! 🐾 Who's there?"** (the line under the window): two
  voices, the visitor's in gray (a cat's paw knocking: the players are
  the cats) and the cat's in red. Tap "Knock knock! 🐾" and it knocks
  twice, jolting with each knock; tap "Who's there?" and the card of the
  player who's in flashes in their color (no knock): that's who's there.
- **"Top 🐈‍⬛🐈‍⬛ this week"** (the family board's title; the players are
  the cats): just a title (it used to meow when tapped: one sounding
  heading, "Knock knock!", is enough).
- **The big cat** on "Who's playing?": tap it to make it swat; left alone
  30 s it dozes (z's; a tap wakes it with a stretch); stroke it (drag
  across it) and it purrs, with hearts; drag its **red dot** around and
  its eye follows, then it bats the dot back; pull it off the sill to
  **carry** it, and it springs home. The cat owns all touches on it
  (`touch-action: none`).
- **The little title cat** can be dragged too, and springs home; a drag is
  never a tap on the title.
- **Flashcards:** swipe right for Got it, left for Again (tinted as you
  drag); a swipe before flipping flips.
- **Progress:** tap a day for its XP and puzzles; tap badges (above).
- **The 🔥 in the top bar** flares, with sparks and the streak, on the way
  to Progress.
- **Home:** the daily-goal bar fills up the moment it's reached; a new
  lesson pops open on the path; new stars fly into their lesson's bubble;
  the streak count flips up on the first lesson of the day.
- **Switching player:** your avatar swoops in big (half a spiral), flips into the next
  player's, and lands in the top bar.
- **Lesson done screen:** tap your avatar to spin, hop or wiggle it.
- **Feedback bar:** the cat tilts its head ("hmm?") on a wrong answer.
- **Letters page → Practice writing:** the letter, then its start, middle
  and end shapes, one after another.

## Languages (`js/i18n.js`)

The interface and the meanings switch together: English, German
(Germany has Europe's largest Iranian community) and Dutch (asked for,
and contributed).  More only when someone asks.

- **Light, and only what kids see while playing.**  A translator's file
  should stay small.  Grown-up pages are English only: About, Privacy,
  Terms, and /fun (the toy box, whose `en()` fills placeholders like
  `tr()`; the playtest's untranslated-text sweep skips it).  No
  screen-reader labels either (see "No ARIA" above).  Before wrapping new
  text in `tr()`, ask whether a child playing will read it.

- **Per player**, in Settings → Learning (a dropdown: the list will grow;
  styled like the buttons, and its open list too where the browser allows,
  `appearance: base-select`, Chrome and Edge; elsewhere the system's),
  since it's the language of the meanings, and it travels with the player
  through Google Drive. A new player starts in the language the page was
  in; a player who never chose one follows the device's.
- **The device's** is for the player-less pages ("Who's playing?", a new
  player): the EN / DE / NL button beside the day/night button, or a
  `?lang=` link. It starts from the browser's language. On a new device
  (no players yet) the button is red until someone picks a language, so a
  wrong guess gets noticed. Choosing a player's language sets the
  device's too (the latest choice).
- **Switching reloads the page** (the dictionary loads before anything
  else, with a top-level await): so does picking a player in another
  language (`matchLang`). At load, i18n.js reads the current player's
  language straight from the saved progress, except on the pages without
  a player ("Who's playing?", a new player, This device: `playerless`),
  which are in the device's even with someone picked; `route()` reloads
  whenever a page isn't in the language it should be (going back from
  This device to a player's page, say).
- **gettext-style:** the key is the English itself,
  `tr('Who’s playing?')`, `tr('Hi {name}!', { name })`,
  `trn('{n} lesson', '{n} lessons', n)` (plural forms by
  `Intl.PluralRules`).  Always literal strings.  Dates, lists and numbers come
  from `Intl` (`fmtDate`, `fmtList`, `fmtNum`); language names from
  `Intl.DisplayNames`.  A link with `?lang=fr` chooses the language, as the
  menu would (for sharing Eneri in one).
- **One file per language,** `js/i18n/<code>.js`: `UI` (the interface), and the
  content's meanings: `WORDS`, `SENTENCES` (and story lines), `TITLES`,
  `CATEGORIES` keyed by the Persian or the category key, and `NOTES` (the
  letters' explanations) keyed by the English.  Only the chosen language's
  file is downloaded; i18n.js loads it with a top-level await, so modules may
  call `tr()` at load time.  Anything missing shows in English.
- **Checks:** `test/i18n.mjs` (in `npm test`) fails on a missing or unused
  entry, a translation whose `{placeholders}` or `<tags>` differ from the
  English, a plural without all of the language's forms, or a `tr()` that
  isn't given a literal.  The playtest then walks every screen in a test-only
  pseudo-language `xx` whose every `tr()` comes back wrapped in invisible
  markers, and fails on visible English outside them: text that never went
  through `tr()`.
- **Not translated:** the riddles (English puns: no ? bubble in other
  languages), About / Privacy / Terms (machine-translated legal text is worse
  than none), Pinglish, and the developer's lines in the feedback mail.
- **Pinglish stays as it is** in every language: it's what Iranians
  type, abroad too.  For languages whose letters say other sounds
  (German j, z, v…), a collapsed "How to read Pinglish" key with an
  example word per sound, on the Letters page and under the Pinglish setting
  (`PINGLISH` in the language's file; the test checks each example is a word with
  that sound in it).
- **No browser translation:** `<html translate="no">` and Google's
  `notranslate` meta.  Chrome offers to translate a German or Dutch page, and its
  translator mangles the Persian, Pinglish and digits being learned.
- The evening reminder's texts are left translated in the note the page
  writes for the service worker (`remind.js`), which can't load i18n.js.

## Photo avatars (`js/photobooth.js`)

An avatar is an emoji or a photo. **"Or a photo"** opens a photobooth: the
front camera in a circle, a shutter (3-2-1, a flash and a click), then
Again or Use it; or **Upload** a picture, or **paste** one. A "🐱 Ears"
toggle adds cat ears, drawn into the photo when it's kept. The photo is
the middle square, 320×320 (sharp when it zooms up big on picking a player), as a JPEG data: URL of about 30 KB (camera shots
mirrored, as seen), kept in the player's `avatar`, so it goes to backups
and Drive like the rest. The camera stops when the booth closes.
`avatarHTML()` draws either kind, an `<img>` sized in `em` so it scales
like the emoji; `isPhoto()` accepts only image data: URLs.

## The wardrobe (`js/wardrobe.js`)

Each player's cat has a wardrobe (made for Irene, who loved the cat before
she'd started the lessons).  **Every costume is a word**, and the lesson that
makes the word readable brings it, computed from its letters like every
word's lesson, never tagged by hand: آب water (lesson 1: a splash on the
head, drops flying; not even like the crown), نان bread (lesson 2: a slice round the
face, as in the photos of "breaded" cats), بادبان a sailboat on a wave (3),
مداد a pencil behind the ear (5),
ابر a rain cloud over the head and انار a pomegranate on it (4), آناناس a
pineapple (6), نانوا a baker's hat (8), سیب an
apple on the head and بستنی an ice cream cone fallen on it (9), زنبور a bee on
the nose and موز a banana in its mouth (10), اردک a rubber duck, کبوتر a
pigeon and بادکنک a balloon tied to the collar (11), پاپیون a bow tie and توپ
a beach ball in its mouth (12), ماهی a fish in its mouth, ستاره a star on a
ribbon, پروانه a butterfly on the nose and ماه a crescent moon on a chain
(13), موش a mouse riding on its head (14), کیف a satchel on a strap (15),
خیار cucumber slices on the eyes (16), چتر an umbrella hat (17), قارچ a
toadstool (18), برگ a leaf and زنگ a bell on a collar (19), تاج a crown (20),
کلاه a winter hat, گل a flower, سبیل a moustache, قلب a heart on a chain and
کلید a key on a string (21), ژله a jelly with a cherry (22), صابون a bar of
soap in suds (23), حوله a towel wrapped round the head (24), طوطی a parrot
perched on it (25), عینک sunglasses (27), and a mortarboard for
finishing every lesson.  Every one is in the word list: تاج, پاپیون, سبیل
and زنگ were added for the wardrobe (the bow tie and the moustache with
pictures drawn from their costumes, `pics/paapiyon.svg` and
`pics/sebil.svg`).

- The cat wears **one thing in each spot**: head, face, neck, body
  (`p.outfit = { head, face, neck, body }`, ids from costumes.js).  It's a plain
  profile field, so a sync keeps the newer copy's, like the name and the
  avatar.  Something worn that isn't earned (lessons set back in Settings →
  Progress) just isn't shown.  Drawn head first, then face, then neck (a
  bow tie shows on a cat in bread; sunglasses go over the bread).
- **Body**: what the cat holds or sits in, drawn in the cat's own frame
  (not the head's), costumes.js `ON_BODY` and `ON_PAW`.  The body's (a
  wicker basket it sits in, a guitar, a sweater)
  go over the body and under the head (in the live cat, just before its
  paw's group); the paw's (a human hand, an umbrella held up, a
  wristwatch, the sweater's sleeve) in the raised paw's group (#mc-paw),
  so they wave with it; but the umbrella, held up over the head, is in
  front of it (and of what's on it), in a group of its own after the
  head that copies the paw's transform each frame (wardrobe.js `follow`);
  asleep, the paw comes down and the umbrella's put away (faded out) till
  it wakes: swung down with the paw, it fell out of the picture.
  The balloon's and the kite's strings come from
  the paw resting on the sill: they stay put, and the raised one keeps
  its yarn.  The neck's things (but the bow tie, at the chin) are on the
  body too: their chains rest on the shoulders, under the head, and they
  don't bob with it; over the raised arm, so the chain lies on both
  shoulders (and the bag's strap, in Neck too).
  (wardrobe.js `outfitSVG`, `dressLive`, `onCat`.)
- The wardrobe's window stays at the top while the things scroll under
  it, where the screen is tall enough for both (640px).
- 🎲 Surprise, beside Share (once there are two things to mix): the cat
  in a surprise outfit of what's earned, one thing or two in different
  spots (two at most: the fun's in the mix), never the same twice
  running; their words pop up over its head one after the other.  The
  shutters, shut, dress it the same way (wardrobe.js `surprise`).
- The costumes are drawn in the cat's 200×200 box, in its head's tilted
  frame, so one drawing serves the live cat (inside `#mc-head`: the window,
  the cat by Continue), `icons/cat.svg` with an overlay (the path cat, the
  done screen: `catHTML`) and the share picture (an SVG data URL drawn over
  the cat).
- **#/wardrobe** (the toolbox tile, after lesson 1): the cat in its window,
  then each spot's things.  A tap puts one on (and says its word); a tap on
  what's on takes it off.  What's to come is a shadow, with its lesson; a tap says its word (a taste
  of what's coming) and which lesson brings it.
  The pictures are cropped to fit each thing (`fitItems`: its bounding box).
  **Shading:** each thing's shapes carry their own light and shade, as the
  cat's drawing does: the same shape again over it, filled with a shared
  gradient (`pd-lit`: a shine top left, a shadow bottom right; `pd-ball`:
  round; costumes.js `S()`/`B()`).  The gradients (`PROP_DEFS`) are once in
  the page (wardrobe.js) and in each picture made from the costumes (the
  share pictures).  No filters: the cat's head moves all the time, and a
  filter would be drawn again every frame.
  **Share** (where sharing works) sends a picture of just the window with
  the cat in it, as on screen, and Eneri's address under it: no title, no
  numbers (share.js `scene`, from `sceneSVG`).
- **The done screen**: lesson 1 says the cat has a wardrobe now, and puts
  its first thing on it (a splash of water, آب: the first lesson pays,
  for a player not yet sold on lessons).  A lesson that brings something (the first
  time through) shows it, with its word (a tap says it), and the cat puts
  it on a moment in: it hops, and there it is, with a chime.  What's new
  goes on by itself, one per spot (two for the same spot: the first; the
  line under them says so: "It's wearing some of them now. The rest are
  in the wardrobe.").  Three or more (lesson 13 brings four, 21 five):
  smaller tiles.  A tap on the cat up top opens the wardrobe.
- **What the cat gets next**, on the lesson's page, above Start: the cat,
  dressed as it is, and the thing in a bubble, a silhouette: "Finish this
  lesson and it's mine!" (learn.js `giftHTML`; the first time through a
  lesson that brings something, not a replay).  Still (the picture, not
  the live cat), no surprises: Start is the thing there.  A tap: a meow.
  (Tried and dropped: a wrapped present on the front page's sill, whose
  page is "Who's playing?", so whose present was it?, and the sill's full;
  then a bubble under the home page's cat, but it upset the layout there.)

Lessons 28–31: قورباغه a frog on the head, مثلث a triangle (the
instrument, its beater beside it) at the neck, کاغذ a newspaper hat (its
print showing: paper, not a hat), قاضی a judge's curly wig.  Each picture
is the word itself, as near as it can be: "which word is it wearing?"
asks for it.  Lesson 7: دست, a human hand for the raised paw (a shirt
cuff at its wrist).  Body: سبد a basket (6), بادبادک a kite (11), گیتار a
guitar (19), ژاکت a sweater (22), ساعت a wristwatch (27); the hand, the
balloon and the umbrella moved there (the bag, a satchel on a strap,
stays in Neck).  Lesson 26 brings nothing: its one
word, ظهر noon, can't be worn.

## Share pictures (`js/share.js`)

The lesson done screen (numbered lessons), earned badges on Progress (the
button stays until a tap elsewhere) and Progress itself (under the tiles,
any day) have a **Share** button. So does the end of a practice, Numbers
or a daily puzzle when it's what reached today's goal (the XP before it
was under the goal), with Progress's picture. It draws a 1080×1080 picture on a canvas (the
cat, in what it has on (wardrobe.js catOutfit), and the player's avatar, "Lesson 9 complete!" with its letters, or a
badge's name and icon (with how many words they can read, not the
badge's description: that's written to the player), or the main numbers
in four tiles (stats.js statTiles: letters learned, words they can read,
the streak, XP) under "Daily goal reached!", "Marketa is learning
Persian!" or, after the last lesson, "Every letter learned!"), a line
about what they can read, and at the
foot one line, "Eneri · learn to read Persian · behdad.org/eneri" (as big as fits): big
enough to read in a chat's thumbnail). It opens the system share sheet,
with the picture and a line of text ending with the address (no
hashtag). On a computer (hover, a fine pointer, no
touch) the same button copies the picture instead ("Picture copied:
paste it to share", in a bubble over the button), to paste into a chat (the Mac share sheet's Copy pasted it twice). With
neither, there's no button. The picture is drawn as the screen opens, so
the share sheet or the clipboard gets it straight from the tap.

Letters learned count the alphabet's 32 letters (letters.js
lettersLearned): natives think of Persian as 32 letters, so آ and the
hamze's seats, taught as their own lessons' letters, aren't counted, and
nowhere says 37. The badges count the same way.

## Messages

What a tap did shows in a bubble by what was tapped (util.js popAt; gone
after 3 seconds or a scroll): Share (over it), the ☁️ and Google Drive's
"Connected", the streak, a locked lesson or tool, a Settings change
("Saved", by that box), reminders, the backup, the PIN. The toast at the
bottom is left for what isn't about one button: the puzzles' "One away!"
and the like, tracing, "Backup restored" (it goes to "Who's playing?"),
"Installed!", and /fun.

## Storage

- Everything is stored under one localStorage key, `eneri-v1`: profiles,
  settings, unit progress, XP, word strengths, streak and daily results.
- `navigator.storage.persist()` is requested, because Safari clears
  storage for sites that aren't installed after 7 days without a visit.
- **Settings → Backup** exports and imports a JSON file, with every player
  on the device. It's also how to move players to another device. Restoring
  merges (the further-along progress wins; a player only on the device
  stays), and brings back everyone in the file, even a player deleted since
  (Drive sync would otherwise delete them again): it's the way to undo a
  deletion, which Drive sync can't, as it spreads one everywhere.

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
  - the more recently `updated` copy of each profile wins for its name,
    picture and settings; progress merges up (word histories, stars,
    badges, the furthest lesson);
  - lessons set by hand in Settings → Progress (back, too) carry a time,
    `unitsSet`, and win over a copy that hasn't changed since; otherwise
    the furthest lesson would put a step back right back;
  - deletions are kept as tombstones;
  - restoring a backup file uses the same merge.
- **XP on two devices:** each device keeps its own XP count (`xpBy`,
  per device and per day; the device's id is localStorage `eneri-device`)
  and only ever adds to it; a merge takes each device's larger count, and
  `xp` and `xpDays` are the sums.  So XP earned on two devices between
  syncs adds up, and merging the same copies again changes nothing (an
  interrupted sync or a backup restored twice can't count XP twice).  XP
  from before this counts as one device, `old`.
- **Expiry:** tokens last about an hour (implicit flow, no server, so no
  refresh token). Once one has run out, and only if there's a reason (the
  first sync of a visit, to bring in other devices' progress; after that,
  only progress not yet on Drive), the next tap at a **calm
  moment** (home, "Who's playing?", Settings, Progress, Letters, Words,
  #/fun or a lesson's done screen; never mid-lesson or mid-puzzle) renews
  it quietly (`refreshOnGesture`), with the account's email as
  `login_hint` (read once from Drive's `about` endpoint and kept on the
  device) so Google can skip its account chooser. Until then the state is
  `waiting` (no badge). A refusal (or a blocked or closed window) shows a
  clock on the ☁️ (the next calm tap, 10 minutes on, asks again), a ! once
  there's been no sync for a day, and Reconnect in Settings; no bar on the
  home page (a child can't do anything about it). Reconnect and the ☁️ ask
  Google themselves, so the calm-tap renewal skips them (a second window in
  one tap is blocked). Settings → Sync now renews first if
  needed.
- **Disconnecting** (Settings, or This device) asks whether to **keep** the players on
  the device or **remove** them. Removing is how to switch a device to
  another Google account (say, Markéta's on a shared laptop) without
  merging these players into it: it syncs first, so nothing is lost (if
  that fails, it asks again), then takes them off the device with
  `store.forgetAll`, which leaves **no tombstones**: tombstones sync, so
  the next connection would delete them from Drive too. Everything stays
  in Drive. A fresh connection (the first, or after a disconnect) asks
  Google with `prompt: 'select_account consent'`, so its account chooser
  lets another account be picked than the browser's signed-in one.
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
- **The round ه:** all Persian text shown goes through `roundHe()`
  (`wordHTML()` and `fa()` do it), which writes every ه that joins to
  nothing as U+FEE9, its isolated form. Noto Naskh draws a plain ه round
  only right after a non-joining letter in the same run of text (راه): one
  by itself is knotted, like its initial form, and so is راه's once it's
  coloured, which puts it in a run of its own. It's for display only, so
  text read back from the page goes through `normalize()`. Text in Lalezar
  (titles, cheers, one choice in the `font` exercise) is left as it is:
  Lalezar has no U+FEE9, and draws its plain ه round. The playtest watches
  every text put on the page for both.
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

**The short vowels are taught** like letters (`MARKS` in letters.js), though
children call them just a, e and o: lesson 1's note says they're usually not
written and beginners' books mark them; ـَ (lesson 3), ـِ (5), ـُ (8) and the
tashdid ـّ (17, تَشدید) each get an intro card beside the lesson's letter: the
mark on a tatweel on its tile (the fonts have no dotted circle), how it
sounds, the mark on three known letters (بَ ba, نَ na, دَ da) and what it is,
with a word that has the sound ("cat", "bed", "go": each translation its
own). Lesson 16 says the marks are gone from here on (unless Settings keeps
them).

The marks are shown in lessons, flashcards and letter examples while the
player is below lesson 15, then faded out. Settings → Vowel marks can make
them always or never. They're never shown in Dots, Word, spelling or
tracing, which work on the bare letters.

## Ideas not built yet

- **Per-player Drive sync.** Behdad's instinct is that separate players
  should sync separately, each with their own Google account. Today it's per
  device (see above). Revisit if two people share a device with different
  accounts.

### After the alphabet: a second book

Designed, not built: in [BOOK2.md](BOOK2.md) (what the second-grade
readers add, how it fits, the tales and word sets drafted). Waiting till
someone reaches the end of the 32 lessons, whose feedback should shape it.

### From the brainstorm

- ~~**Hive** (like Spelling Bee) built from the 7 most recently learned
  letters.~~ Built (see "Hive"), but not from the latest letters: seven
  picked at random hardly make any words.
- ~~**Split it:** tap the letter boundaries inside a joined word.~~ Dropped:
  it adds little next to "Tap every ا in this word", and joined letters are
  too narrow on a phone to tap between without stretching the word.
- A **mini crossword** with picture clues.
- Stroke-order hints for tracing (an arrow showing where to start).
- ~~**Stories:** short texts in the style of the book's last pages.~~
  Built (`js/read.js`), with emoji rather than illustrations.
- ~~**Short-vowel marks** (َ ِ ُ) shown early and then faded out.~~ Built
  (see "Vowel marks are derived automatically").
- **Font variety:** recognise the same word in Naskh, Vazirmatn and
  Nastaliq. (Partly built: the `font` exercise uses Naskh, Vazirmatn and
  Lalezar; no Nastaliq yet.)
- Real illustrations for words without an emoji (انار، توت، تاب، داس…).
- A head-to-head share code: the same puzzle for both players.

## Hive (کندو)

The fourth daily puzzle (`js/games/hive.js`), like Spelling Bee: seven
letters in a honeycomb; make words from them, each with the middle one in
it (letters can repeat).

- **The words are Eneri's own,** the ones this player can read: a real
  Persian word that isn't one of them yet isn't wrong, just "Not one of
  Eneri's words yet" (no penalty). So the puzzle is recall of learned words,
  and each found one shows its picture and meaning and is said aloud.
- **The letters:** the middle one by the day (never ا or آ, in almost
  everything), from the letters known that make at least 6 words; then the
  six that, one by one, add the most words (with a little chance between
  the best two, so a middle letter isn't always the same hive).  From lesson
  5 (the first with seven letters).  The day's puzzle is saved when first
  opened: a lesson later that day doesn't change it.
- **No seven-letter bonus:** hardly any of Eneri's words use seven
  different letters.
- **Solved with 8 found** (or all, if fewer): a hive can have 17, too many
  to find every day (Behdad: "17 is hard to find!"). The rest stay there.
- **Hints:** Show pictures of the words still to find (the meaning where
  there's no emoji, with the letter count); each tap on one shows one more
  letter (joined, as in the word), still to be typed in to count.
- Two devices, the same puzzle: the words found on either (store.js).

## Content review

Content to check by hand (spellings, glosses, Pinglish, unit placement) is
listed in `CONTENT-REVIEW.md`.

## The window, the path cat, the Word win

- **Nothing speaks up untouched.**  The front page says no word and makes
  no noise by itself: a word's said only after a tap (the cat's listening
  game says its word when the word's tapped, no 🔊 on it; a word that comes up by itself, the
  quiz's when left alone, is shown, not said), and the mouse that runs by
  on its own does it in silence (with sound only from #/fun's Again
  button).  The one sound left: the shutters' faint creak when a hint
  sways one.  (A page left open, or opened in a quiet room, shouldn't
  talk; the user asked for this.)
- The window behind the big cat (`windowSVG()` in cat-svg.js) follows the
  viewer's clock: day, dusk (sun setting behind the mountain), night (stars,
  a moon; the cat's eyes glow and it dozes after 12s instead of 30s), dawn.
  Rough sunrise/sunset per month. Snow falls November to April. No weather
  lookup: no outside requests. #/fun/window steps through them.
- Feasts on the sill (cat-svg.js FEASTS, `feastNow`): **Yalda** (December
  20 and 21), a pomegranate and a slice of watermelon; **Nowruz** (March
  19 to 31), the haft-sin: sabzeh where the basil was, samanu,
  senjed and sumac beside it, an apple, garlic, vinegar and a goldfish
  bowl (the fish swims).  A tap on a thing (or near it: they're small on
  a phone) hops it, the cat looks, and a bubble says what it is: the
  Persian, its meaning, its Pinglish.  #/fun/yalda, #/fun/nowruz.
  **Sizdah Bedar** (April 1 and 2: the thirteenth day of Nowruz is one
  of them, by the year): the sabzeh
  alone, in the basil's place (SABZEH), and the cat knocks it off the sill
  (the basil's knock, on a tap: it used to come by itself after 9
  seconds, but nothing on the front page acts up untouched), as it's
  thrown out that day, taking the year's bad luck with it; the basil
  pops back up instead.  #/fun/sizdah.
- **A bird outside** (cat-svg.js OWL, PARROT_OUT): a branch reaches into
  the view; on it at night an owl, under the moon, blinking now and then;
  by day (not on a feast day, which has its own things) the wardrobe's
  parrot, red, yellow, green and blue.  A tap says what it is, like the
  feast things: جغد joghd, طوطی tooti.  Picked up (a press that moves), it
  hoots ("hoo, hoo-hoo") or squawks, synthesized, and goes where the finger
  does, anywhere in the window's view and in front of the cat (moved into
  the front layer, under the shutters), the cat watching; let go, it flies
  back to its branch in an arc.  Two quick taps (as the cat's spin): the
  owls are not what they seem (Twin Peaks, its owl flying at the camera
  out of a pink light).  The owl's drawn as that one, a barred owl, in the
  sill's style: a facial disc, streaks down the chest; its wings (fingered
  at the tips, barred) and fanned tail only when it flies at you.  The window turns into the Red Room (red drapes
  in folds, swaying a little, and down the side walls, their folds
  narrowing toward the back; the black-and-white zigzag floor, a shallow
  stage going back, small even zigzags in a little perspective; at the
  back on the left, on its pedestal, the white marble statue, a Venus
  armless and draped from the hips, shaded as marble); what's on the ledge outside the
  view (the cat's paws, the pot, a feast's things) fades away meanwhile.
  The owl, on its branch, fades into a pale one
  and its wings unfold; then it flies straight at you, slowly and then
  faster (its size as one over its distance), wings past the window's
  edges, and through, fading; as it goes, there in the room stands Agent
  Cooper, a faceless silhouette with a steaming cup of coffee: the last shot,
  held a moment before the room goes.  Eerie, not
  frightening.
  The parrot drops off the branch and lies on its back in the grass, eye
  shut (but it peeks now and then, and its feet twitch: it's pretending), then
  (after a while, or a tap) hops up, winks at the cat (fooled you), and
  with a squawk flies off across the
  window, in front of the cat (its eye gliding after it; a swat as it
  passes; after, a stare where it went and a small low meow), bigger as it
  nears, and out: Rumi's merchant's parrot (طوطی و بازرگان), which
  played dead to be let out of its cage, and flew away.  Either bird, flown
  off, is back on its branch 10 seconds later, fading in, so a child can do
  it again (few would think to reload the page).  #/fun/bird (either,
  by a button).
- The big cat doesn't keep the focus after a tap (or the next key, like
  Esc, would ring it); tabbing to it does.
- The cat's eyes glow (and the pupil widens) in the dark theme too.
- After a lesson, the cat on the lesson path hops from the lesson just
  done (where it had sat: they've swapped places) to its new place,
  along the line (round the curve at a row's end), drawing it in as it
  goes (#/fun/unlock).
- Word: the winning row hops right to left after its flip, dings, then the
  celebration (#/fun/word-win).
- The window's toys (`sillToys` in sill.js): tap a snowflake and the cat
  swats at it (it catches about 3 in 5, which melt, with a surprised meow);
  a star chimes its note (left to right up a pentatonic scale, so a row of
  taps is a tune); the moon: the cat looks up at it; a snowy peak: half its
  snow melts up the mountain, two drops run down (a plip each), and a
  few seconds later it has snowed again; a shutter swings shut
  with a creak (both shut, the cat pushes them open, dressed up: see
  below); the basil: see below.  Taps on the cat's ink or
  near its dot stay the cat's.  #/fun/sill-toys.
- The path cat: a tap and it stretches, yawns and points at the next
  lesson, which pulses (#/fun/path-cat).
- The cat by Continue (sill.js playCat): a tap and it swats its yarn with a
  meow (a double tap: it spins; it was three taps, too hard to find), a tap on the head and it tilts it,
  its yarn can be dragged away (it wants it back), it can be stroked, and
  picked up by the body (drag it, or press and hold) and carried anywhere
  on the page; let go, it springs home (flung, it spins on the way).
- Word: a tap on a checked tile opens that letter's card (#/fun/word-tile).
- On the windowsill the cat is picked up by the body (drag it; or press
  and hold anywhere for a moment) and slides along the sill
  (sideways only, within the window's opening); set down, it stays there
  until the page reloads (`sillLeft`).  A drag across the head pets it.  A
  tap on the head wiggles it side to side; on the body, a swat.

- The windowsill cat's eye follows the pointer (the mouse, or a finger
  while it's down) and goes back to its dot ~2s after it stops; not while
  asleep, purring or busy (`eyesFollow`).
- `npm run playtest` ends with the windowsill: it taps every toy, slides the
  cat, moves the pointer, draws every sky, and tries the Word tile and the
  path cat.
- A tap on the basil: it wiggles (sometimes dropping a leaf), the cat stares, turns around, shuffles
  over and pushes the pot off the sill; a crash from below; a new pot pops
  up (#/fun/knock).
- Player cards on "Who's playing?" lean in a little on hover (mouse only).
- Drag the yarn off to the cat's left and it turns round to face it (a
  quick squash through the middle), the raised paw reaching after it,
  what it wears turned too; back across (a little past its middle: no
  flicker), or let go, and it turns back.  The cat, all but the yarn, is
  one group (#mc-cat), mirrored about x = 100; the eye's look mirrored
  with it (sill.js dotToy).
- Drag the cat's ball of yarn far away and it wants it back: a meow every
  second and a reaching paw (`.wanting`), until it's let go (#/fun/yarn).

## Reminders (Android)

`js/remind.js` + `sw.js`: with Eneri installed, Chrome on Android wakes the
service worker about once a day (Periodic Background Sync; no server). The
page leaves a note in the Cache API (`eneri-note`: on, last day played, that
player's name and streak); after 4pm on a day nobody has played, the worker
shows one notification ("Sara, the cat misses you! Play today to keep your 🔥
5-day streak."). Settings → Reminders appears only where it's supported.

## The Boring style (Settings → Learning → Style)

For grown-ups who'd rather not have the cat: *Playful (for children at
heart)* is the default, *Boring (I am a busy person)* the other choice, per
player (`settings.style = 'boring'`, synced with the other settings;
`store.isBoring(p)`; `body.boring` while that player plays).  Boring takes
away, on that player's pages only:

- the cat: by Continue, on the lesson path, in the answer panel (a plain
  ✓ / ✗ / → in its place), on the done screens, the badge pop-up (🏅), the
  lesson intro's gift, and the wardrobe (its tool and the done screen's
  gift);
- the meows (the ding and bonk stay: they say right and wrong), the
  greetings and reminders that mention the cat, and "the cat" in reading
  aloud ("Heard نان. Try again!");
- the celebrations: flair.js's three (the games' "Meow!", the 5-in-a-row
  cheer, the lesson's finale) do nothing; 5 in a row stays as words;
  three stars without the sparks; the streak's number ticks up without
  the flames; no owl.

Kept: "Who's playing?" with its windowsill (the device's front door, not
one player's; a one-line change if it's ever wanted gone), the logo's
cats, streaks, XP, the puzzles and all the learning.

## Reading aloud (`js/listen.js`)

A lesson (and practice) can ask to **read a word aloud**: the word alone,
big (no picture, meaning or Pinglish: they'd give it away), "Tap, then
read", and the cat listens. Heard right: right, as any answer, and the
word is said after (never before). Heard as another word: "The cat heard
نان. Try again!" (what you said, so a misreading shows); nothing heard: a
little louder. After three tries it moves on **without a verdict**
(`answer`'s `pass`: a calm panel, "Let's go on", the word shown and said;
no bonk, no mistake, no score), because the listening may be what's wrong:
it was tested on clean recordings and one adult's voice, not yet on a
child's. "Can't speak now" drops the lesson's read-alouds and asks none for
15 minutes. The microphone is on only while it listens, and the button
looks it (the pulse, the ring that swells with the voice) only once sound
is coming in: what's read before that is lost, so it mustn't invite it.

**When the reader's done** (`ear`): after 1 s of quiet following speech,
1.6 s if there was only a blip (a knock, a first letter sounded out), 8 s
at most (6 s of silence), or at a second tap. What's speech is decided
afresh over the whole recording as it grows, the room's noise being its
quieter moments (and capped): measured only at the start, a child who
read at once was taken for the noise.

**Made easy for a child's voice:** a soft voice is made louder before the
model hears it (by how loud the speech is, up to 20 times), with a little
quiet before and after. A word read twice ("نان… نان") is that word:
told to try again, children say it twice. Two *different* words aren't
taken for either, or a misreading would pass.

**Opt-in, per device, asked of a grown-up:** a microphone and a 32 MB
download aren't a child's call (it used to be a card on every player's
front page after their first lesson: a child tapped Yes into the phone's
permission prompts).  So: on New player, when this device hasn't got it
(a checkbox; ticked, the microphone's asked as the player's made, and the
download starts), and Settings → This device → Reading aloud, both saying
the size and that nothing is recorded or sent.  The front-page card is
offered only to a grown-up (Boring) player, after their first lesson (only
when there's no install card, and once: "Not now" hides it for good); any
player's front page shows a download under way ("Teaching the cat to
listen… 40%"), and if it fails, why, with Try again.  It goes on if you
leave the page, or Eneri (below).  Off deletes the model. Privacy page: the microphone paragraph (keep it true).

**How it hears.** [Vosk](https://alphacephei.com/vosk/) in WebAssembly
(vosk-browser), with its small Persian model, all on the device. It listens
for **a list of words, not open dictation**: Eneri's words that it hears
right (`js/data/speakable.js`), plus "unknown". With a list, a misreading
lands on the nearest real word (باد for داد), which open dictation gets
wrong more often, and a list that's only the word and a few look-alikes
let other words pass as the target (60% of the time, in the tests). On
the recordings, with all the words as the list: 246 of 248 heard right;
توپ (heard as توت) and قلم (as سلام) are left out, since a child reading
them right would be told otherwise. The 5.8 MB script loads only once it's
on; the model is kept unpacked by Vosk in IndexedDB (its `/vosk` database)
and works offline after the first time. Works in Chrome and in WebKit
(Safari's engine).

**The download goes on away from Eneri.** A phone stops a page that isn't
in front: Markéta's first try broke off as she switched apps, and started
again from 0%.  So where the browser can (Background Fetch: Chrome,
Android's too), the browser downloads it, with its own notification, Eneri
open or not; elsewhere the page does, 2 MB at a time (a Range request
each), each piece kept, so a break carries on from where it stopped (and
by itself, once the page is in front again).  Either way into a cache of
its own (`eneri-speech`), which `sw.js` serves Vosk from (Vosk's worker
asks for the same URL, so its IndexedDB copy keeps its name); once
unpacked, the archive's dropped (not a second copy).  Tapped Yes and not
done (`eneri-listen` = `getting`): it carries on when the front page is
next shown.  No service worker yet (the first visit, the playtest): Vosk
downloads it itself, as before.

**Updating:**
- **Words or recordings changed** (a new word, `npm run tts`): `npm run
  speakcheck` plays each recording to the model (headless Chrome, muted)
  and rewrites `js/data/speakable.js`; then `npm test`, `npm run bust`. The
  model itself never needs changing for a word: it keeps its whole
  vocabulary (250,000 words). A word it doesn't know, or mishears, is just
  never asked aloud.
- **The model or vosk-browser** (rarely): `node scripts/speech.mjs`
  rebuilds `speech/vosk.js` (vosk-browser, patched to report download
  progress) and `speech/fa.tgz` from Vosk's own files. The model is
  slimmed from 97 to 32 MB: without `graph/Gr.fst`, the language model for
  open dictation (a list builds its own small grammar), its vocabulary kept
  in `graph/words.txt`. A changed model has a new `?v=` (bust), so it's
  downloaded again; the old copy stays in IndexedDB until reading aloud is
  turned off.

## Small teaching touches

- Lesson complete → "📖 Now you can read": one of the sentences this lesson
  made readable, big (tap for its meaning), a link to the rest, and a button
  for each new story (#/read/stories/<n> opens it).
- A wrong pick one look-alike letter away (same body, other dots) or one
  sound-alike away (ت / ط): the feedback shows both, the letter highlighted,
  and what tells them apart (learn.js confusionHTML).
- The word tip shows the word with its vowel marks when they're hidden.
- Photobooth effects, picked after the shot (or on an uploaded picture):
  Original, Black & white, Inverted (a negative) and Psychedelic (light and
  shade run round the rainbow, swirling out from the middle).  The booth works at 560px (sharp in the big circle) and shrinks
  to 320×320 when kept, which smooths the effects' edges; ears go on last.
- Home greets the player at the top (`helloText`): one of a bunch, picked
  when the page opens and kept while it's open. By the time of day (Good
  morning / afternoon / evening, Up late?), how they're doing (Welcome!
  for a new player, N days in a row 🔥, Back for more? after playing
  today, every letter learned), and a few for fun (What's new, Irene?,
  Let's practice, Irene!, You're back, Irene!, The cat missed you…).
  Also Salaam / Khosh aamadi / Sobh bekheyr / Shab bekheyr (in Latin
  letters: names are typed in English), the day of the week, "Ready for
  <next letter>?", "Long time no see" after 4+ days away, and "Almost
  there" in the last lessons.  What fits now comes up twice as often; on
  Yalda (Dec 20/21), Nowruz (Mar 20/21) and New Year's Day that day's
  greeting wins.
- On "Who's playing?", now and then a tap on the cat gets a riddle
  instead of a swat (one tap in five, at most once a minute; English
  only: they're puns).  It was a ? bubble that popped up by the cat's
  head by itself, which was in the way.  The cat leaves the window and asks a riddle from a popup (the
  whole cat under a speech bubble; it swats at the answer, then goes back) ("What do
  you call a cat with a thousand feet?" → "A caterpillar!"); "Another
  one!" for the next.  `js/riddles.js`: 17 of
  them, in a shuffled order that carries on across visits (#/fun/riddle).
- The shutters' backs are painted: a quarter-circle rainbow on the left
  one leading to a butterfly on the right, seen when you swing them shut
  (cat-svg.js .sh-back, drawn where the shut shutter lands and
  un-flipped), only on the louvres and under the slats' edges, so they
  read as painted on them.  Shut, a shutter is a flat rectangle (sill.js
  shape() eases the perspective out), and the cat is hidden behind them.
- Dress-up: both shutters shut, they rattle (a meow, a thump), and the
  cat bursts out wearing something new, drawn in its head group so it
  moves with it: one thing from the wardrobe, any of them, earned or not
  (all of them in a shuffled order, then shuffled again, never the same
  twice running; it keeps it on till the next time; #/fun/dress-up).
  The drawings are in `js/costumes.js`, shared with the wardrobe.  In the
  wardrobe's own window, the shutters dress the cat in a surprise outfit
  of the player's (something or nothing in each spot, from what they've
  earned), which it keeps.  Either way, as the shutters open, what it
  has on is said and shown over its head, word by word (the bubble a
  thing on the sill gets: Persian, meaning, Pinglish): Persian heard
  while looking at the thing it names, before any lesson too.  (Irene,
  10, loved this surprise most of all.)
- **Dreams** (sill.js sleepyCat): asleep in the window, now and then
  (every 8 to 12s, 3s in) a word floats up from the cat's sleep with its
  picture, in a soft white cloud: what a cat dreams of (ماهی, موش, شیر,
  پرنده, جوجه, کبوتر, توپ, ماه, ستاره, ...), one the player can read if
  they can read two of them.  A tap says it and doesn't wake the cat.
  It comes where the z's go, above and left of where they rise (they float
  up into it), and drifts their way, inside the window.
- **The cat wants something** (`js/wants.js`, "Who's playing?" only;
  #/fun/wants): 15s in, and 30s after each time, a thought bubble by the
  cat's head with a word in Persian, and three things on the sill in
  front of it (pictures, 48px+); give it the right one: tap it, or drag
  it to the cat.  The word is one the player can read (their lessons so
  far, shown as in a lesson), said only after the right pick: reading is
  the game.  Fewer than four readable: a listening game (any word with a
  recording; tapping the word in the bubble says it: no 🔊 on it, and
  never said by itself, as it used to be once the page had been touched).  Right: the thing flies
  into the cat, hearts, a happy meow and paw, and the word big over its
  head, said (a wardrobe thing: it puts it on).  Wrong: a sniff, the cat
  looks away, the thing greys.  Hidden while the cat's asleep or carried,
  the shutters are shut, a riddle's asked or a dress-up word is up; while
  wanting, the cat stays awake (30s) and the shutter hints pause.  Made
  for Irene, who loves the cat but not (yet) the lessons: reading as play,
  not the price of it.  (An experiment: the user was skeptical.)
- **Which word is it wearing?** (wants.js `sill._ask`, after the shutters'
  dress-up on "Who's playing?"): when the player last playing can read
  the word for what the cat came out in, half the time, instead of the
  word coming up by itself, a ؟ in the bubble and three written words on
  the sill (the others are words they can read, other wardrobe words
  first).  The surprise itself is never held back, only its word.  Read
  right: the word flies in, hearts, the word said and shown, and then a
  second surprise: one more thing on, in another spot (any costume, as
  the dress-up's are), with a sparkle and its word.  Wrong: a sniff, as
  for a want.  Left alone 16s: the word comes up as it would have.  A tap
  on the ؟ doesn't say the word (reading is the game).  To make it come up,
  about a third of dress-ups pick a costume whose word the player can
  read.  Shut the shutters again mid-question and the old question goes.
- Hints that the shutters do something (sill.js), till both have been
  shut once in this visit to the app (`found`): after 7 quiet seconds,
  every 9 to 15, in turn: the cat looks at the right one and paws at it,
  and it sways; the next costume peeks out from behind the left one (as
  big as hides behind it, two thirds out past the hinge, a wiggle, back);
  a breeze sways one (a quiet creak).  Asleep (soon, at night), not the
  paw (it had been only the breeze: all anyone saw);
  none with reduced motion.  And one shut, the other open: the open one
  wobbles, the cat looking at it, up to three times (`sill._hint(kind)`
  for tests).
- A mouse: a few seconds into most of the cat's naps, one runs out from
  behind a shutter along the sill; the cat wakes with a start, drops its
  yarn (it bounces on the sill) and watches it; the mouse sniffs and
  squeaks, the cat swats, the mouse dashes back, and the cat scoops its
  yarn back up (sill.js mouse(), #/fun/mouse).  Only on a focused page,
  and once per quiet spell: after a visit, none until someone touches the
  page again, so a page left open doesn't meow every half a minute.
- The cat is Pishi (پیشی, what Persian-speaking kids call a kitty): named
  only on the About page and in the riddle's labels, not all over.
- On "Who's playing?" the shutters' butterfly visits: 20 seconds in (after
  the logo's dance and the riddle ?) it flutters in, keeps
  to the upper third of the screen for 20–30 seconds, flies off an edge,
  and comes back a minute or two later.  Curving paths, upright and
  leaning into its way, resting now and then, startling off when tapped;
  near the window Pishi's eye follows it (unless the pointer just moved),
  and up close the cat swats (js/butterfly.js, #/fun/butterfly).
