# Eneri · اِنِری

**Live: https://behdad.org/eneri/**

Learn to read and write Persian, one letter at a time. It combines short
Duolingo-style lessons that follow the classic first-grade book with
NYT-style daily puzzles (**Dots**, **Word** and **Groups**).

It's a static site with no build step and no server. Progress is saved in
the browser.

```sh
npm run serve      # http://localhost:8642
npm test           # content checks
npm run playtest   # plays through lessons, games and the windowsill in headless Chrome
npm run bust       # refresh the ?v= cache-busting hashes after editing files
```

To deploy: `npm run bust`, commit, push to `main`, then pull on the web host.

See [DESIGN.md](DESIGN.md) for the design and how to continue, and
[CONTENT-REVIEW.md](CONTENT-REVIEW.md) for words and spellings that need a
native speaker to check them.

MIT licensed; see [LICENSE](LICENSE).
