// Record words' audio (audio/<pinglish>.mp3) with OpenAI's gpt-audio, then
// pick the takes by ear.  See DESIGN.md, "Words said aloud".
//
//   node scripts/tts.mjs                   the words with no recording yet
//   node scripts/tts.mjs ghermez zarraafe  just these (by Pinglish), e.g. to redo
//   node scripts/tts.mjs --takes 5 ghermez more takes (default 3)
//   node scripts/tts.mjs --apply "ghermez:2,zarraafe:1"
//                                          copy the picked takes into audio/
//                                          and rebuild js/data/audio.js
//
// Recording writes the takes and pick.html to the work folder (outside the
// repo; printed at the end).  Open pick.html, listen (“before” is the
// current recording, if any), choose a take per word, “Copy my picks”, and
// pass that to --apply.  Then npm test, npm run bust.
//
// Needs ffmpeg, and an OpenAI API key in ~/.openai-key (or OPENAI_API_KEY);
// never in the repo.  About 245 words cost well under a dollar.

import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { WORD_LIST } from '../js/content.js';

const ROOT = new URL('../', import.meta.url).pathname;
const AUDIO = join(ROOT, 'audio');
const WORK = join(tmpdir(), 'eneri-tts'), RAW = join(WORK, 'raw'), TAKES = join(WORK, 'takes');
const file = pg => `${pg.replace(/'/g, '-')}.mp3`; // (an apostrophe as "-")
const byPg = pg => WORD_LIST.find(w => w.pg === pg) ?? (console.error(`no word with the Pinglish ${pg}`), process.exit(1));

// The pronunciation (standard Tehrani, stress marked), given to the model
// with the word: the ones it got wrong at first.  Add a word here when its
// takes keep coming out wrong.
const IPA = {
  aamad: 'ɒːˈmæd', daarad: 'ˈdɒːɾæd', nadaarad: 'ˈnæ.dɒː.ɾæd', maadar: 'mɒːˈdæɾ', oo: 'uː', se: 'se', boshghaab: 'boʃˈɢɒːb', zorrat: 'zoˈɾːæt',
  ghoorbaaghe: 'ɢuːɾbɒːˈɢe', naarengi: 'nɒːɾenˈɡiː', kolaah: 'koˈlɒːh', ghahve: 'ɢæhˈve',
  ghermez: 'ɢeɾˈmez', ghaazi: 'ɢɒːˈziː', "ra'is": 'ɾæˈʔiːs', aanaanaas: 'ɒː.nɒː.ˈnɒːs',
  howle: 'hoʊˈle', nowzaad: 'noʊˈzɒːd', baadbaadak: 'bɒːdbɒːˈdæk', okhtaapoos: 'oxtɒːˈpuːs', "pangoo'an": 'pænɡuˈʔæn', naargil: 'nɒːɾˈɡiːl',
};

// A hint in words, for the ones IPA alone didn't fix.
const HINT = {
  aanaanaas: 'three syllables, “aa · naa · naas”, each with the same long [ɒː]: the middle one as long as the others, never shortened to “aa-na-naas”',
};

const SYSTEM = `You are a native speaker of Persian from Tehran, recording single words for a children's app that teaches reading Persian.
When given a word, say ONLY that word, once, clearly and carefully, at a natural pace, the way a Persian teacher would say it to a child. Do not say anything else: no greeting, no English, no repetition, no explanation.
Speak Persian as Iranians do, not Arabic:
- ق and غ are the same sound in Persian: a voiced, deep "gh" [ɢ], like a g made at the very back of the throat. Never an Arabic [q].
- خ is [x], as in German "Bach".
- "aa" (ا / آ) is a back, rounded [ɒː], as in British "hot" but long; "a" is [æ]; "o" is [o]; "e" is [e]; "oo" is [uː]; "i" is [iː].
- Final consonants are fully pronounced: a final د is a clear voiced [d], never a [t].
- Stress the last syllable of a noun or an adjective, as Persian does.
- But a verb is stressed at its START: on its prefix نـ (na-, "not"), می (mi-) or بـ (be-) when it has one, otherwise on the verb's stem; the person ending (-ad, -am…) is never stressed. ندارد is NÁ-dâ-rad (never na-dâ-RÁD), دارد is DÂ-rad, نمی‌رود is NÉ-mi-ra-vad. است is short and unstressed, [æst].
When the pronunciation is given in IPA, follow it exactly.`;

// --apply "pg:k,…": the picked take of each into audio/ (0: none, skipped).
const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).slice(0, 17).map(l => l.slice(3)).join('\n'));
  process.exit(0);
}
const ai = args.indexOf('--apply');
if (ai >= 0) {
  let n = 0;
  for (const pick of (args[ai + 1] ?? '').split(',').filter(Boolean)) {
    const [pg, k] = [pick.slice(0, pick.lastIndexOf(':')), pick.slice(pick.lastIndexOf(':') + 1)];
    byPg(pg);
    if (k === '0') { console.log(`${pg}: none picked, left as it was`); continue; }
    copyFileSync(join(TAKES, file(pg).replace('.mp3', `-${k}.mp3`)), join(AUDIO, file(pg)));
    n++;
  }
  console.log(`${n} recording(s) into audio/`);
  execFileSync('node', [join(ROOT, 'scripts/audio.mjs')], { stdio: 'inherit' });
  process.exit(0);
}

const ti = args.indexOf('--takes');
const NTAKES = ti >= 0 ? +args.splice(ti, 2)[1] : 3;
const words = args.length ? args.map(byPg) : WORD_LIST.filter(w => !existsSync(join(AUDIO, file(w.pg))));
if (!words.length) { console.log('Every word has a recording. (Name some, by Pinglish, to redo them.)'); process.exit(0); }
const KEY = process.env.OPENAI_API_KEY ?? readFileSync(join(homedir(), '.openai-key'), 'utf8').trim();
mkdirSync(RAW, { recursive: true }); mkdirSync(TAKES, { recursive: true });

async function say(w, out) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({
      model: 'gpt-audio', modalities: ['text', 'audio'], audio: { voice: 'coral', format: 'mp3' },
      messages: [{ role: 'system', content: SYSTEM },
        { role: 'user', content: `${w.voc || w.fa}${IPA[w.pg] ? `   IPA: /${IPA[w.pg]}/` : ''}   (Pinglish “${w.pg}”, meaning “${w.en}”)${HINT[w.pg] ? `; ${HINT[w.pg]}` : ''}` }],
    }),
  });
  const j = await res.json();
  if (!res.ok) throw new Error(`${res.status} ${j.error?.message}`);
  writeFileSync(out, Buffer.from(j.choices[0].message.audio.data, 'base64'));
}
const ff = (...a) => execFileSync('ffmpeg', ['-hide_banner', '-y', '-loglevel', 'error', ...a]);
const probe = (f, filter) => execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${f}" -af ${filter} -f null - 2>&1`]).toString();
const maxDb = f => parseFloat(probe(f, 'volumedetect').split('max_volume:')[1]);

// Trim the silence at both ends (keeping 60 ms); cut at the first long
// pause (a word has none: what follows is the word again, or a breath);
// even out the loudness; mono 24 kHz 32 kbps: a word is a few KB.
function shrink(src, out) {
  const trim = 'silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.06', tmp = `${src}.wav`;
  ff('-i', src, '-af', trim, tmp);
  const gap = probe(tmp, 'silencedetect=noise=-40dB:d=0.35').match(/silence_start: ([0-9.]+)/)?.[1];
  const cut = gap ? `atrim=end=${(+gap + 0.06).toFixed(3)},` : '';
  ff('-i', tmp, '-af', `${cut}areverse,${trim},areverse,loudnorm=I=-16:TP=-1.5:LRA=11`, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '32k', out);
  rmSync(tmp);
}

// A take: the model now and then sends silence (claiming it spoke): again.
async function take(w, k) {
  const raw = join(RAW, file(w.pg).replace('.mp3', `-${k}.mp3`));
  for (let t = 0; t < 4; t++) {
    await say(w, raw);
    if (maxDb(raw) > -30) return shrink(raw, join(TAKES, file(w.pg).replace('.mp3', `-${k}.mp3`)));
  }
  throw new Error('silent four times');
}

const jobs = words.flatMap(w => Array.from({ length: NTAKES }, (_, k) => [w, k + 1]));
console.log(`${words.length} word(s), ${NTAKES} take(s) each`);
for (let i = 0; i < jobs.length; i += 6) {
  await Promise.all(jobs.slice(i, i + 6).map(([w, k]) => take(w, k).then(() => process.stdout.write('.'), e => console.log(`\n${w.pg} take ${k}: ${e.message}`))));
}

// pick.html: each word, its current recording, its takes; picks are kept in
// the browser; “Copy my picks” gives the --apply list.
const url = p => 'file://' + encodeURI(p);
const rows = words.map(w => `<div class=w data-pg="${w.pg}"><span class=fa dir=rtl>${w.voc || w.fa}</span><span>${w.pic || ''}</span><i>${w.pg}</i><small>${w.en}</small>
  ${existsSync(join(AUDIO, file(w.pg))) ? `<button data-f="${url(join(AUDIO, file(w.pg)))}">▶ before</button>` : ''}
  ${Array.from({ length: NTAKES }, (_, k) => existsSync(join(TAKES, file(w.pg).replace('.mp3', `-${k + 1}.mp3`))) ? `<span class=t><button data-f="${url(join(TAKES, file(w.pg).replace('.mp3', `-${k + 1}.mp3`)))}">▶ ${k + 1}</button><input type=radio name="${w.pg}" value=${k + 1}></span>` : '').join('')}
  <label><input type=radio name="${w.pg}" value=0> none good</label></div>`).join('');
writeFileSync(join(WORK, 'pick.html'), `<!doctype html><meta charset=utf-8><title>Eneri: pick the takes</title>
<style>body{font:16px system-ui;margin:1.5rem;max-width:72rem}.w{display:flex;gap:.7rem;align-items:center;padding:.35rem 0;border-bottom:1px solid #eee;flex-wrap:wrap}.fa{font-size:1.6rem;min-width:7rem;text-align:right}i{min-width:7rem}small{color:#999;min-width:6rem}button{font-size:1rem;padding:.25rem .6rem;cursor:pointer}.t{display:inline-flex;gap:.2rem;align-items:center}#bar{position:sticky;top:0;background:#fff;padding:.5rem 0;border-bottom:2px solid #ddd}.w.done{background:#f1f9ef}</style>
<div id=bar><b>Pick the best take of each.</b> <button id=copy>Copy my picks</button> <span id=n></span><br><small>Then: node scripts/tts.mjs --apply "…"</small></div>${rows}
<script>
const a=new Audio(), KEY='eneri-tts-picks', picks=JSON.parse(localStorage[KEY]||'{}');
const here=new Set([...document.querySelectorAll('.w')].map(r=>r.dataset.pg));
const sync=()=>{document.querySelectorAll('.w').forEach(r=>{const v=picks[r.dataset.pg];r.classList.toggle('done',v!=null);if(v!=null){const i=r.querySelector('input[value="'+v+'"]');if(i)i.checked=true;}});localStorage[KEY]=JSON.stringify(picks);document.getElementById('n').textContent=Object.keys(picks).filter(k=>here.has(k)).length+' of '+here.size+' picked';};
document.onclick=e=>{const b=e.target.closest('button[data-f]');if(b){a.src=b.dataset.f;a.play();}};
document.onchange=e=>{const r=e.target.closest('.w');if(r){picks[r.dataset.pg]=+e.target.value;sync();}};
document.getElementById('copy').onclick=()=>{navigator.clipboard.writeText(Object.entries(picks).filter(([k])=>here.has(k)).map(([k,v])=>k+':'+v).join(','));document.getElementById('copy').textContent='Copied';};
sync();
</script>`);
console.log(`\nNow listen and pick: ${join(WORK, 'pick.html')}`);
