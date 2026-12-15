// Regenerate the tables at the end of CONTENT-REVIEW.md from the data.
// Everything from "## Vowel marks" onwards is rewritten.  npm run review
import { readFileSync, writeFileSync } from 'node:fs';
import { WORD_LIST, SENTENCE_LIST, STORY_LIST } from '../js/content.js';
import { CATEGORIES } from '../js/data/categories.js';

const file = new URL('../CONTENT-REVIEW.md', import.meta.url);
const text = readFileSync(file, 'utf8');
const head = text.split('## Vowel marks')[0];
const cat = {};
CATEGORIES.forEach(c => c.words.forEach(f => { cat[f] = c.key; }));

const out = `${head}## Vowel marks (derived from the Pinglish by \`js/vowels.js\`)

These are shown in lessons 1–15 (Settings: Automatic / Always / Never). A word
whose Pinglish aligns in more than one way gets no marks. Fix a wrong one by
correcting the word's Pinglish.

| word | Pinglish | with marks |
|---|---|---|
${WORD_LIST.map(w => `| ${w.fa} | ${w.pg} | ${w.voc ?? '— (not derived)'} |`).join('\n')}

## All words

| lesson | Persian | Pinglish | English | emoji | Groups category |
|---|---|---|---|---|---|
${WORD_LIST.map(w => `| ${w.unit + 1} | ${w.fa} | ${w.pg} | ${w.en} | ${w.emoji ?? (w.pic ? `(${w.pic}, shown only)` : '—')} | ${cat[w.fa] ?? ''} |`).join('\n')}

## All sentences

| lesson | Persian | English | key word |
|---|---|---|---|
${SENTENCE_LIST.map(s => `| ${s.unit + 1} | ${s.fa} | ${s.en} | ${s.blank} |`).join('\n')}

## Stories

${STORY_LIST.map(st => `### ${st.title} (${st.en}), after lesson ${st.unit + 1}\n\n${st.lines.map(l => `- ${l.fa} (${l.en})`).join('\n')}`).join('\n\n')}
`;
writeFileSync(file, out);
console.log(`CONTENT-REVIEW.md: ${WORD_LIST.length} words, ${SENTENCE_LIST.length} sentences`);
