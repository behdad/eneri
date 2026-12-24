// Google Drive sync.  Progress is stored as one JSON file in the app's
// hidden per-app folder (appDataFolder): invisible in the user's Drive, and
// the app can see nothing else.  No server: the browser talks to Google
// directly with a short-lived access token from Google Identity Services.
//
// The client ID is public by design; it only works from the authorized
// origins configured in Google Cloud (https://behdad.org, localhost).

import * as store from './store.js';
import { tr } from './i18n.js';

const CLIENT_ID = '700094798069-u7f7mbnt91ikjv5ibg9qmgof7s64vqbn.apps.googleusercontent.com';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const FILE = 'eneri-state.json';
const LS = 'eneri-drive';

let token = null, expires = 0, fileId = null;
// off | ready | syncing | ok | error | waiting (the hour's token ran out; a
// new one comes quietly on the next calm tap) | expired (Google said no)
let status = { state: 'off', at: null, error: null };
const listeners = new Set();

function setStatus(s) {
  status = { ...status, ...s };
  for (const fn of listeners) fn(status);
}
export function onStatus(fn) { listeners.add(fn); return () => listeners.delete(fn); }
// After a sync that changed this device's data (a player added, deleted or
// further along elsewhere), whichever started it: the app shows it.
const mergedListeners = new Set();
export function onMerged(fn) { mergedListeners.add(fn); }
export function getStatus() { return status; }
// When this device last synced, kept across reloads: a sync paused for a
// while (a refused or closed Google window) retries by itself; one stuck
// for a day needs a grown-up.
export function lastSynced() { return loadSaved()?.okAt ?? 0; }

function loadSaved() {
  try { return JSON.parse(localStorage.getItem(LS) ?? 'null'); } catch { return null; }
}
function saveSaved(v) {
  try { v ? localStorage.setItem(LS, JSON.stringify(v)) : localStorage.removeItem(LS); } catch { /* ignore */ }
}

// The Google account it syncs with (once it's been asked: rememberEmail).
export const account = () => (connected() && loadSaved()?.email) || null;

export function connected() {
  return !!loadSaved()?.connected;
}

let gisPromise = null;
function loadGIS() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  gisPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = resolve;
    s.onerror = () => { gisPromise = null; reject(new Error(tr('Could not reach Google'))); };
    document.head.append(s);
  });
  return gisPromise;
}

// Google's window open, or a sync under way: not the moment to load the
// page again (app.js, Updating itself).
let connecting = false;
export const busy = () => connecting || refreshing || status.state === 'syncing';

// Must be called from a click (it may open Google's popup).
export async function connect() {
  connecting = true;
  try { return await signIn(); } finally { connecting = false; }
}
async function signIn() {
  await loadGIS();
  const saved = loadSaved();
  await new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      // (A first connection, or after a disconnect: Google's account chooser,
      // so another account can be picked than the browser's signed-in one.)
      prompt: saved?.connected ? '' : 'select_account consent',
      ...(saved?.email ? { login_hint: saved.email } : {}),
      callback: r => {
        if (r.error) return reject(new Error(r.error_description || r.error));
        token = r.access_token;
        expires = Date.now() + (Number(r.expires_in) || 3600) * 1000 - 60000;
        saveSaved({ ...loadSaved(), connected: true, token, expires });
        resolve();
      },
      error_callback: e => reject(new Error(e?.message || e?.type || tr('Sign-in was cancelled'))),
    });
    client.requestAccessToken();
  });
  return sync();
}

// Google's access tokens last about an hour, and with no server there's no
// way to renew one in the background: getting a new one may open Google's
// popup, which browsers only allow during a click.  So: on a tap at a calm
// moment (the app decides: not mid-lesson or mid-puzzle) once it has run
// out, and only if there's a reason (below), quietly ask for a new one.
// Consent was given already, and the account's email is passed as a hint,
// so Google can answer without asking anything (no account chooser).
let tokenClient = null;
let refreshing = false, lastAsk = 0;
const offline = () => navigator.onLine === false;
export function preload() {
  if (!connected()) return;
  loadGIS().then(() => {
    tokenClient ??= google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      prompt: '',
      callback: r => {
        refreshing = false;
        if (r.error) { setStatus({ state: 'expired' }); return; }
        token = r.access_token;
        expires = Date.now() + (Number(r.expires_in) || 3600) * 1000 - 60000;
        saveSaved({ ...loadSaved(), connected: true, token, expires });
        sync();
      },
      // The window closed, or couldn't load (offline): no new token this time.
      error_callback: () => { refreshing = false; setStatus({ state: offline() ? 'waiting' : 'expired' }); },
    });
  }).catch(() => {});
}

// What this device last agreed with Drive on, to tell if there's anything
// new to save.
let syncedOnce = false, lastAgreed = null;
const snapshot = st => JSON.stringify([st.profiles, st.deleted ?? {}]);
const unsaved = () => snapshot(store.getState()) !== lastAgreed;

// Returns true if it asked Google for a new token (sync follows by itself).
export function refreshOnGesture({ force = false } = {}) {
  if (!connected() || refreshing || !tokenClient || offline()) return false; // (offline, Google's window can't load)
  if (!force && Date.now() - lastAsk < 10 * 60000) return false; // asked lately: not on every tap
  const saved = loadSaved();
  const exp = token ? expires : saved?.expires ?? 0;
  if (Date.now() < exp) return false; // still good
  // Only when there's a reason: once a visit (to bring in what other
  // devices did), then only for progress not yet saved to Drive.
  if (!force && syncedOnce && !unsaved()) return false;
  refreshing = true;
  lastAsk = Date.now();
  tokenClient.requestAccessToken({ prompt: '', ...(saved?.email ? { login_hint: saved.email } : {}) });
  return true;
}

// The account's email, for the hint above: once, after the first sync.
async function rememberEmail() {
  if (loadSaved()?.email) return;
  try {
    const r = await api('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)');
    const email = (await r.json())?.user?.emailAddress;
    if (email && loadSaved()?.connected) saveSaved({ ...loadSaved(), email });
  } catch { /* no hint then */ }
}

// Forget the sign-in on this device only.  (Revoking would cut off every
// device using this Google account; that is done from the Google account's
// permissions page if wanted.)
export function disconnect() {
  token = null; expires = 0; fileId = null; tokenClient = null;
  saveSaved(null);
  setStatus({ state: 'off', at: null, error: null });
}

function haveToken() {
  if (token && Date.now() < expires) return true;
  const saved = loadSaved();
  if (saved?.token && Date.now() < saved.expires) { token = saved.token; expires = saved.expires; return true; }
  return false;
}

async function api(url, opts = {}) {
  const res = await fetch(url, { ...opts, headers: { Authorization: `Bearer ${token}`, ...(opts.headers ?? {}) } });
  if (res.status === 401) { token = null; expires = 0; throw Object.assign(new Error('expired'), { expired: true }); }
  if (!res.ok) throw new Error(tr('Drive error {n}', { n: res.status }));
  return res;
}

async function findFile() {
  if (fileId) return fileId;
  const q = encodeURIComponent(`name='${FILE}'`);
  const r = await api(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime)&orderBy=modifiedTime desc`);
  const { files } = await r.json();
  fileId = files?.[0]?.id ?? null;
  return fileId;
}

async function download(id) {
  const r = await api(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`);
  try { return await r.json(); } catch { return null; }
}

async function upload(data) {
  const body = JSON.stringify(data);
  if (fileId) {
    await api(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body,
    });
    return;
  }
  const boundary = 'eneri' + Math.random().toString(36).slice(2);
  const meta = JSON.stringify({ name: FILE, parents: ['appDataFolder'], mimeType: 'application/json' });
  const multipart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
  const r = await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body: multipart,
  });
  fileId = (await r.json()).id;
}

let running = null;
// Pull, merge, push.  Returns true if local data changed.
export function sync() {
  if (offline()) return Promise.resolve(false); // when the network's back (app.js)
  if (!connected()) return Promise.resolve(false);
  if (!haveToken()) { if (status.state !== 'expired') setStatus({ state: 'waiting' }); return Promise.resolve(false); }
  running ??= (async () => {
    setStatus({ state: 'syncing', error: null });
    try {
      const id = await findFile();
      const remote = id ? await download(id) : null;
      const local = store.getState(), before = snapshot(local); // (local changes in place)
      const merged = store.mergeStates(local, remote);
      merged.current = local.current && merged.profiles[local.current] ? local.current : null; // (locked, or gone: "Who's playing?")
      const changedLocal = JSON.stringify(merged.profiles) !== JSON.stringify(local.profiles);
      if (changedLocal) store.replaceState(merged);
      if (JSON.stringify(merged.profiles) !== JSON.stringify(remote?.profiles ?? null) ||
          JSON.stringify(merged.deleted ?? {}) !== JSON.stringify(remote?.deleted ?? {})) {
        await upload({ ...merged, current: null });
      }
      if (loadSaved()?.connected) saveSaved({ ...loadSaved(), okAt: Date.now() });
      syncedOnce = true;
      lastAgreed = changedLocal ? snapshot(merged) : before; // (a change made meanwhile is still unsaved)
      setStatus({ state: 'ok', at: Date.now() });
      if (changedLocal) for (const fn of mergedListeners) fn();
      rememberEmail();
      return changedLocal;
    } catch (e) {
      setStatus(e.expired ? { state: 'waiting' } : { state: 'error', error: e.message });
      return false;
    } finally {
      running = null;
    }
  })();
  return running;
}

// Sync a few seconds after local changes, while connected.
let timer = null;
store.onChange(() => {
  if (!connected()) return;
  clearTimeout(timer);
  timer = setTimeout(() => sync(), 4000);
});
