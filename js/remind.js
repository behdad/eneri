// Reminders (Android): with Eneri installed, Chrome can wake its service
// worker about once a day without any server (Periodic Background Sync).
// The worker can't read localStorage, so the page leaves it a note in the
// Cache API ("eneri-note"): whether reminders are on, the last day anyone
// played, that player's name and streak, and the notification's texts in
// the interface's language (i18n.js).  In the evening of a day nobody
// has played, sw.js shows one notification.  Nothing leaves the device.
import * as store from './store.js';
import { tr } from './i18n.js';

const KEY = 'eneri-remind', TAG = 'eneri-remind', NOTE = 'eneri-note';

// Android only: desktop Chrome has periodicSync too, but only for an
// installed app, and Eneri doesn't offer installing on a computer.
export function supported() {
  return /Android/i.test(navigator.userAgent) && 'serviceWorker' in navigator && 'Notification' in window
    && typeof ServiceWorkerRegistration !== 'undefined' && 'periodicSync' in ServiceWorkerRegistration.prototype;
}
export const isOn = () => localStorage.getItem(KEY) === '1';

// The note for the worker: the most recent player.
export async function writeNote() {
  if (!('caches' in self)) return;
  const on = isOn();
  const ps = store.profiles().filter(p => p.streak?.last).sort((a, b) => (b.streak.last > a.streak.last ? 1 : -1));
  const p = ps[0];
  const note = { on, last: p?.streak.last ?? null, name: p?.name ?? '', streak: p?.streak.count ?? 0,
    // {name} and {n} are filled in by sw.js.
    text: store.isBoring(p) ? {
      namedStreak: tr('{name}, play today to keep your 🔥 {n}-day streak.'),
      named: tr('{name}, five minutes of Persian today?'),
      streak: tr('Play today to keep your 🔥 {n}-day streak.'),
      plain: tr('Five minutes of Persian today?'),
    } : {
      namedStreak: tr('{name}, the cat misses you! Play today to keep your 🔥 {n}-day streak.'),
      named: tr('{name}, the cat misses you! Five minutes of Persian today?'),
      streak: tr('The cat misses you! Play today to keep your 🔥 {n}-day streak.'),
      plain: tr('The cat misses you! Five minutes of Persian today?'),
    } };
  try {
    const c = await caches.open(NOTE);
    const old = await (await c.match('note'))?.json().catch(() => null);
    if (old?.notified) note.notified = old.notified;
    await c.put('note', new Response(JSON.stringify(note), { headers: { 'content-type': 'application/json' } }));
  } catch { /* no cache: no reminders */ }
}

// Turn on: notification permission, then the daily wake-up (which Chrome
// grants only to an installed app).  Resolves to '' or what went wrong.
export async function turnOn() {
  if (!supported()) return tr('Reminders need Chrome on Android.');
  if (await Notification.requestPermission() !== 'granted') return tr('Notifications are blocked for Eneri: allow them in the browser’s site settings.');
  try {
    const reg = await navigator.serviceWorker.ready;
    const st = await navigator.permissions.query({ name: 'periodic-background-sync' }).catch(() => null);
    if (st && st.state !== 'granted') return tr('Install Eneri first (see Install, above): Chrome only wakes installed apps.');
    await reg.periodicSync.register(TAG, { minInterval: 6 * 3600 * 1000 });
  } catch {
    return tr('This browser didn’t allow it. Install Eneri, then try again.');
  }
  localStorage.setItem(KEY, '1');
  await writeNote();
  return '';
}
export async function turnOff() {
  localStorage.removeItem(KEY);
  try { (await navigator.serviceWorker.ready).periodicSync?.unregister(TAG); } catch { /* ignore */ }
  await writeNote();
}

// Keep the note up to date while reminders are on.
let watching = false;
export function watch() {
  if (watching || !supported() || !isOn()) return;
  watching = true;
  let t;
  writeNote();
  store.onChange(() => { clearTimeout(t); t = setTimeout(writeNote, 1000); });
}
