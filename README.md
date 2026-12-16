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
npm run fontsweep  # every screen in both letter styles, for clipped Persian (slow; for font or layout changes)
npm run bust       # refresh the ?v= cache-busting hashes after editing files
npm run tts        # record the words that have no audio yet (see DESIGN.md, “Recording words”)
```

To deploy: `npm run bust`, commit, push to `main`, then pull on the web host.

- [DESIGN.md](DESIGN.md): the design, its decisions, and how to continue.
- [CONTENT-REVIEW.md](CONTENT-REVIEW.md): words and spellings that need a
  native speaker to check them.
- [THANKS.md](THANKS.md): translators and testers, and how to add a
  language.

MIT licensed; see [LICENSE](LICENSE).
