# Eneri · اِنِری

Learn to read and write Persian, one letter at a time. It combines short
Duolingo-style lessons that follow the classic first-grade book with
NYT-style daily puzzles (**Dots** and **Vazhe**).

It's a static site with no build step and no server. Progress is saved in
the browser.

```sh
npm run serve      # http://localhost:8642
npm test           # content checks
```

To deploy, push to `main`, then run `ssh behdad 'cd d/eneri && git pull'`.

See [DESIGN.md](DESIGN.md) for the design and how to continue, and
[CONTENT-REVIEW.md](CONTENT-REVIEW.md) for words and spellings that need a
native speaker to check them.
