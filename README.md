# Eneri · اِنِری

**Live: https://behdad.org/eneri/**

A free website for learning to read and write Persian (Farsi), one letter
at a time, for children and grown-ups.

See [About](https://behdad.org/eneri/about.html) for what it is, who made
it and how, and also [Privacy](https://behdad.org/eneri/privacy.html) and
[Terms](https://behdad.org/eneri/terms.html).

## Feedback

Report problems or suggest something in
[GitHub issues](https://github.com/behdad/eneri/issues). For anything
else, write to eneri@behdad.org.

## Development

A static site: plain HTML, CSS and ES modules, with no build step, no
dependencies and no server.

```sh
npm run serve      # http://localhost:8642
npm test           # content and translation checks
npm run playtest   # plays through lessons, games and the windowsill in headless Chrome
BROWSER=webkit npm run playtest  # the same in WebKit, Safari's engine, as on an iPhone (needs Playwright, see below)
npm run fontsweep  # every screen in both letter styles, for clipped Persian (slow; for font or layout changes)
npm run bust       # refresh the ?v= cache-busting hashes after editing files
scripts/ship.sh "…"  # test what's staged, then commit, push and deploy it (see AGENTS.md)
npm run tts        # record the words that have no audio yet (see DESIGN.md, “Recording words”)
npm run speakcheck # which words can be read aloud to the cat (after words or recordings change)
```

iPhones (WebKit) are the largest share of visitors, so run the playtest in WebKit too
after changes to how things are drawn or handled.  Playwright is not a
dependency: install it anywhere (`npm i playwright && npx playwright install
webkit`) and point `PLAYWRIGHT` at its `node_modules/playwright`.  (On
Fedora, its Ubuntu build of WebKit also needs Ubuntu's `libjpeg.so.8`
copied into its `sys/lib` folders.  And on Linux, a WebKit from before
December 25, 2026 draws Noto Naskh's letters too low under their dots
([bug 337452](https://bugs.webkit.org/show_bug.cgi?id=337452)): not
Eneri's doing, and not so on iPhones.)

To deploy: `npm run bust`, commit, push to `main`, then pull on the web host.

- [DESIGN.md](DESIGN.md): the design, its decisions, and how to continue.
- [CONTENT-REVIEW.md](CONTENT-REVIEW.md): words and spellings that need a
  native speaker to check them.
- [THANKS.md](THANKS.md): translators and testers, and how to add a
  language.

MIT licensed; see [LICENSE](LICENSE).
