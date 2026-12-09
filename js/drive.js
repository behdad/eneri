// Google Drive sync.  Progress is stored as one JSON file in the app's
// hidden per-app folder (appDataFolder): invisible in the user's Drive, and
// the app can see nothing else.  No server: the browser talks to Google
// directly with a short-lived access token from Google Identity Services.
//
// The client ID is public by design; it only works from the authorized
// origins configured in Google Cloud (https://behdad.org, localhost).

import * as store from './store.js?v=54ce783302';

const CLIENT_ID = '700094798069-u7f7mbnt91ikjv5ibg9qmgof7s64vqbn.apps.googleusercontent.com';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const FILE = 'eneri-state.json';
const LS = 'eneri-drive';

let token = null, expires = 0, fileId = null;
let status = { state: 'off', at: null, error: null }; // off | ready | syncing | ok | error | expired
const listeners = new Set();

function setStatus(s) {
  status = { ...status, ...s };
  for (const fn of listeners) fn(status);
}
export function onStatus(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function getStatus() { return status; }

function loadSaved() {
  try { return JSON.parse(localStorage.getItem(LS) ?? 'null'); } catch { return null; }
}
function saveSaved(v) {
  try { v ? localStorage.setItem(LS, JSON.stringify(v)) : localStorage.removeItem(LS); } catch { /* ignore */ }
}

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
    s.onerror = () => { gisPromise = null; reject(new Error('Could not reach Google')); };
    document.head.append(s);
  });
  return gisPromise;
}

// Must be called from a click (it may open Google's popup).
export async function connect() {
  await loadGIS();
  const saved = loadSaved();
  await new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      prompt: saved?.connected ? '' : 'consent',
      callback: r => {
        if (r.error) return reject(new Error(r.error_description || r.error));
        token = r.access_token;
        expires = Date.now() + (Number(r.expires_in) || 3600) * 1000 - 60000;
        saveSaved({ connected: true, token, expires });
        resolve();
      },
      error_callback: e => reject(new Error(e?.message || e?.type || 'Sign-in was cancelled')),
    });
    client.requestAccessToken();
  });
  return sync();
}

// Google's access tokens last about an hour.  Getting a new one may open
// a popup, which browsers only allow during a click, so: on the first tap
// after the token has expired (or is about to), quietly ask for a new one.
// Consent was already given, so Google returns it without asking anything.
let tokenClient = null;
let refreshing = false;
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
        saveSaved({ connected: true, token, expires });
        sync();
      },
      error_callback: () => { refreshing = false; setStatus({ state: 'expired' }); },
    });
  }).catch(() => {});
}

export function refreshOnGesture() {
  if (!connected() || refreshing || !tokenClient) return;
  const saved = loadSaved();
  const exp = token ? expires : saved?.expires ?? 0;
  if (Date.now() < exp - 5 * 60000) return; // still good for a while
  refreshing = true;
  tokenClient.requestAccessToken({ prompt: '' });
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
  if (!res.ok) throw new Error(`Drive error ${res.status}`);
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
  if (!connected()) return Promise.resolve(false);
  if (!haveToken()) { setStatus({ state: 'expired' }); return Promise.resolve(false); }
  running ??= (async () => {
    setStatus({ state: 'syncing', error: null });
    try {
      const id = await findFile();
      const remote = id ? await download(id) : null;
      const local = store.getState();
      const merged = store.mergeStates(local, remote);
      merged.current = local.current && merged.profiles[local.current] ? local.current : merged.current;
      const changedLocal = JSON.stringify(merged.profiles) !== JSON.stringify(local.profiles);
      if (changedLocal) store.replaceState(merged);
      if (JSON.stringify(merged.profiles) !== JSON.stringify(remote?.profiles ?? null) ||
          JSON.stringify(merged.deleted ?? {}) !== JSON.stringify(remote?.deleted ?? {})) {
        await upload({ ...merged, current: null });
      }
      setStatus({ state: 'ok', at: Date.now() });
      return changedLocal;
    } catch (e) {
      setStatus(e.expired ? { state: 'expired' } : { state: 'error', error: e.message });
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
