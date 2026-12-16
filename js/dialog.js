// Our own dialogs, in place of the browser's confirm(): styled like the
// rest of Eneri, and with room for more than yes or no (type the name to
// delete a player; a PIN pad).  Each returns a promise.
import { esc, $, $$ } from './util.js';
import { tr } from './i18n.js';
import * as store from './store.js';

let closeOpen = null; // the open dialog's "cancel", for the back button

export const dialogOpen = () => !!closeOpen;
export const closeDialog = () => closeOpen?.();

// A text with blank lines in it is shown as paragraphs.
const paras = text => text.split('\n\n').map(t => `<p>${t}</p>`).join('');

function show(html, wire, tint) {
  closeDialog();
  return new Promise(resolve => {
    const d = document.createElement('dialog');
    d.className = 'box';
    if (tint) d.dataset.tint = tint; // (a player's: in their color)
    d.innerHTML = `<div class="box-in">${html}</div>`;
    document.body.append(d);
    const done = v => {
      if (!d.isConnected) return;
      closeOpen = null;
      d.close();
      d.remove();
      resolve(v);
    };
    closeOpen = () => done(false);
    d.addEventListener('cancel', e => { e.preventDefault(); done(false); }); // Esc
    d.addEventListener('click', e => { if (e.target === d) done(false); }); // outside the box
    $$('[data-close]', d).forEach(b => b.onclick = () => done(false));
    d.showModal();
    wire(d, done);
  });
}

// Yes or no.  With danger, the yes is red and the no has the focus.
export function confirmBox({ text, ok, cancel = tr('Cancel'), danger = false }) {
  return show(`${paras(text)}
    <div class="box-btns"><button class="btn" data-close>${cancel}</button><button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${ok}</button></div>`,
  (d, done) => {
    const ok = $('[data-ok]', d);
    ok.onclick = () => done(true);
    (danger ? $('[data-close]', d) : ok).focus();
  });
}

// One of several: choices [{ label, value, danger, primary }], stacked
// full width (three buttons don't fit in a row), the first one focused,
// Cancel last; resolves to the chosen value, or false (Cancel, Esc).
export function choiceBox({ text, choices, cancel = tr('Cancel') }) {
  return show(`${paras(text)}
    <div class="box-btns stack">${choices.map((c, i) => `<button class="btn ${c.danger ? 'danger' : c.primary ? 'primary' : ''}" data-i="${i}">${c.label}</button>`).join('')}<button class="btn" data-close>${cancel}</button></div>`,
  (d, done) => {
    $$('[data-i]', d).forEach(b => b.onclick = () => done(choices[+b.dataset.i].value));
    $('[data-i]', d).focus();
  });
}

// Leaving a lesson half-way (its ✕, or the back button).
export const leaveLesson = () => confirmBox({ text: tr('Leave this lesson? Your answers so far won’t count.'), ok: tr('Leave'), cancel: tr('Keep going'), danger: true });

// Deleting a player: the Delete button wakes only once their name is
// typed (capitals and spaces at the ends don't matter).
export function deleteBox(p, text) {
  const same = v => v.trim().normalize().toLowerCase() === p.name.trim().normalize().toLowerCase();
  return show(`${paras(text)}
    <label class="box-label">${tr('Type <b>{name}</b> to confirm', { name: esc(p.name) })}
      <input class="box-input" dir="auto" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
    <div class="box-btns"><button class="btn" data-close>${tr('Cancel')}</button><button class="btn danger" data-ok disabled>${tr('Delete {name}', { name: esc(p.name) })}</button></div>`,
  (d, done) => {
    const inp = $('input', d), ok = $('[data-ok]', d);
    inp.oninput = () => { ok.disabled = !same(inp.value); };
    inp.onkeydown = e => { if (e.key === 'Enter' && same(inp.value)) done(true); };
    ok.onclick = () => done(true);
    inp.focus();
  });
}

// ---- PIN -----------------------------------------------------------------------------------

// The pad: what's typed so far (four dots that fill, or the digits), then
// 1–9, 0 and ⌫.  The keyboard's digits, Backspace and Enter work too.
const PAD = `<div class="pin-show"></div>
  <div class="pin-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button class="pin-k" data-k="${n}">${n}</button>`).join('')}<span></span><button class="pin-k" data-k="0">0</button><button class="pin-k pin-del" data-k="del">⌫</button></div>`;

function pad(d, { dots = true, max = 4, onFull, onEnter }) {
  const box = $('.pin-show', d);
  let v = '';
  const draw = () => {
    box.innerHTML = dots ? Array.from({ length: max }, (_, i) => `<span class="${i < v.length ? 'on' : ''}"></span>`).join('') : esc(v) || '&nbsp;';
  };
  const key = k => {
    if (k === 'del') v = v.slice(0, -1);
    else if (k === 'enter') return onEnter?.(v);
    else if (v.length < max) v += k;
    draw();
    if (dots && v.length === max) setTimeout(() => onFull(v), 120); // let the last dot show
  };
  $$('.pin-k', d).forEach(b => b.onclick = () => key(b.dataset.k));
  d.addEventListener('keydown', e => {
    if (e.target.closest('input')) return;
    if (/^[0-9]$/.test(e.key)) key(e.key);
    else if (e.key === 'Backspace') key('del');
    else if (e.key === 'Enter') { e.preventDefault(); key('enter'); }
  });
  draw();
  return {
    get value() { return v; },
    clear() { v = ''; draw(); },
    wrong() { v = ''; draw(); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); },
  };
}

// Ask for p's PIN (resolves true once it's right, false if cancelled).
// "Forgot the PIN?" asks a grown-up a big multiplication instead, and if
// they get it right the PIN is gone.  who: the player's avatar.
export function askPin(p, who = '') {
  if (!store.hasPin(p)) return Promise.resolve(true);
  const head = `<p class="box-who">${who}<b>${esc(p.name)}</b></p>`;
  return show(`${head}<p class="pin-say">${tr('Enter your PIN')}</p>${PAD}
    <div class="box-btns"><button class="btn" data-close>${tr('Cancel')}</button></div>
    <p class="box-foot"><a href="#" class="pin-forgot">${tr('Forgot the PIN?')}</a></p>`,
  (d, done) => {
    const say = $('.pin-say', d);
    const pin = pad(d, {
      onFull: v => {
        if (store.pinOK(p, v)) return done(true);
        say.textContent = tr('Wrong PIN. Try again.');
        pin.wrong();
      },
    });
    $('.pin-forgot', d).onclick = e => { e.preventDefault(); grownUp(d, head, p, done); };
  }, p.settings?.color || 'red');
}

function grownUp(d, head, p, done) {
  const n = () => 101 + Math.floor(Math.random() * 899); // three digits each
  let a = n(), b = n();
  $('.box-in', d).innerHTML = `${head}<p class="pin-say">${tr('A grown-up can clear the PIN:')}</p>
    <p class="gate-q" dir="ltr"><span class="gate-sum">${a} × ${b}</span> = ?</p>${PAD}
    <div class="box-btns"><button class="btn" data-close>${tr('Cancel')}</button><button class="btn primary" data-ok>${tr('OK')}</button></div>`;
  $('[data-close]', d).onclick = () => done(false);
  const say = $('.pin-say', d);
  const check = v => {
    if (Number(v) === a * b) {
      store.setPin(p.id, null);
      return done(true);
    }
    a = n(); b = n();
    $('.gate-sum', d).textContent = `${a} × ${b}`;
    say.textContent = tr('Not quite. Try this one:');
    ans.wrong();
  };
  const ans = pad(d, { dots: false, max: 6, onEnter: check });
  $('[data-ok]', d).onclick = () => check(ans.value);
}

// Choose a new PIN: four digits, then the same again.  Resolves to the
// PIN, or null if cancelled.
export function newPin(p, who = '') {
  return show(`<p class="box-who">${who}<b>${esc(p.name)}</b></p><p class="pin-say">${tr('Choose a 4-digit PIN')}</p>${PAD}
    <div class="box-btns"><button class="btn" data-close>${tr('Cancel')}</button></div>`,
  (d, done) => {
    const say = $('.pin-say', d);
    let first = null;
    const pin = pad(d, {
      onFull: v => {
        if (first == null) { first = v; say.textContent = tr('Enter it again'); return pin.clear(); }
        if (v === first) return done(v);
        first = null;
        say.textContent = tr('They didn’t match. Choose a PIN again.');
        pin.wrong();
      },
    });
  }, p.settings?.color || 'red');
}
