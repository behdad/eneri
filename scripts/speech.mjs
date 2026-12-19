// Builds the two files reading aloud needs (js/listen.js), into speech/:
//
//   speech/vosk.js   vosk-browser (Vosk speech recognition in WebAssembly,
//                    Apache-2.0), patched so its worker reports the model's
//                    download progress (a 'progress' event: bytes, total).
//   speech/fa.tgz    Vosk's small Persian model (vosk-model-small-fa-0.42,
//                    Apache-2.0), slimmed: without graph/Gr.fst (41 MB, the
//                    language model for open dictation; Eneri always listens
//                    for a list of words, and Vosk builds that list's own
//                    small grammar), its vocabulary kept in graph/words.txt
//                    (all 250,000 words, so a new lesson word needs no new
//                    model) and without test/.  97 MB → 32 MB.
//
// Only needed to change either of them (they're committed); words added
// to the lessons need npm run speakcheck, not this.
//
//   node scripts/speech.mjs        (needs curl, unzip, tar and npm)

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, mkdirSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'speech');
const MODEL = 'vosk-model-small-fa-0.42', VOSK = 'vosk-browser@0.0.8';
const tmp = mkdtempSync(join(tmpdir(), 'eneri-speech-'));
const run = (cmd, args, cwd = tmp) => execFileSync(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'inherit'] });
mkdirSync(OUT, { recursive: true });

// vosk-browser: its worker is a base64 string inside dist/vosk.js.
run('npm', ['pack', '--silent', VOSK]);
run('tar', ['xzf', readdirSync(tmp).find(f => f.endsWith('.tgz'))]);
let vosk = readFileSync(join(tmp, 'package/dist/vosk.js'), 'utf8');
vosk = vosk.replace(/createBase64WorkerFactory\('([^']+)'/, (m, b64) => {
  const worker = Buffer.from(b64, 'base64').toString('utf8');
  const at = 'bytesWritten=bytesWritten+value.length';
  if (!worker.includes(at)) throw new Error('vosk-browser changed: the progress patch no longer applies');
  const patched = worker.replace(at, `${at};postMessage({event:"progress",bytes:bytesWritten,total:length||0})`);
  return `createBase64WorkerFactory('${Buffer.from(patched).toString('base64')}'`;
});
writeFileSync(join(OUT, 'vosk.js'), `/* ${VOSK} (https://github.com/ccoreilly/vosk-browser, Apache-2.0), patched by scripts/speech.mjs to report download progress. */\n${vosk}`);

// The model.
run('curl', ['-sfLO', `https://alphacephei.com/vosk/models/${MODEL}.zip`]);
run('unzip', ['-q', `${MODEL}.zip`]);
const dir = join(tmp, MODEL);
writeFileSync(join(dir, 'graph/words.txt'), fstSymbols(readFileSync(join(dir, 'graph/Gr.fst'))));
rmSync(join(dir, 'graph/Gr.fst'));
rmSync(join(dir, 'test'), { recursive: true, force: true });
// (Without the files' times and owners, so the same model packs the same.)
run('tar', ['--sort=name', '--mtime=@0', '--owner=0', '--group=0', '--numeric-owner', '-czf', join(OUT, 'fa.tgz'), MODEL]);
rmSync(tmp, { recursive: true, force: true });
console.log('speech/vosk.js and speech/fa.tgz written');

// The output symbols (the vocabulary) of an OpenFst binary file, as a
// Kaldi words.txt ("word id" per line).
function fstSymbols(b) {
  let o = 0;
  const i32 = () => { const v = b.readInt32LE(o); o += 4; return v; };
  const i64 = () => { const v = Number(b.readBigInt64LE(o)); o += 8; return v; };
  const str = () => { const n = i32(); const s = b.toString('utf8', o, o + n); o += n; return s; };
  if (i32() !== 2125659606) throw new Error('not an OpenFst file');
  str(); str(); i32(); const flags = i32(); o += 8; i64(); i64(); i64();
  const table = () => {
    if (i32() !== 2125658996) throw new Error('bad symbol table');
    str(); i64();
    const n = i64(), out = [];
    for (let k = 0; k < n; k++) { const s = str(); out.push(`${s} ${i64()}`); }
    return out;
  };
  const tables = [];
  if (flags & 1) tables.push(table());
  if (flags & 2) tables.push(table());
  return tables.at(-1).join('\n') + '\n';
}
