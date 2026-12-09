// Profiles and progress, kept in this browser's localStorage.

const KEY = 'eneri-v1';

const blank = () => ({ version: 1, current: null, profiles: {} });

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const s = JSON.parse(raw);
    if (!s || typeof s !== 'object' || !s.profiles) return blank();
    return s;
  } catch {
    return blank();
  }
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private mode or storage full: keep playing in memory.
  }
}

// Ask the browser not to evict our storage (Safari otherwise clears it
// after seven days without a visit unless the app is installed).
export function requestPersistence() {
  try {
    navigator.storage?.persist?.();
  } catch { /* ignore */ }
}

export function profiles() {
  return Object.values(state.profiles).sort((a, b) => a.created - b.created);
}

export function current() {
  return state.profiles[state.current] ?? null;
}

export function select(id) {
  state.current = id;
  save();
}

export function createProfile({ name, avatar, speaks }) {
  const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  state.profiles[id] = {
    id, name, avatar,
    created: Date.now(),
    settings: {
      speaks,                 // already speaks Persian
      english: !speaks,       // show English meanings
      pinglish: !speaks,      // show Pinglish spellings
      keyboard: 'alpha',      // 'alpha' | 'isiri'
    },
    unitsDone: 0,
    xp: 0,
    words: {},                // fa -> { s: strength 0..5, t: last seen ms }
    streak: { count: 0, last: null, freezes: 0 },
    daily: {},                // 'YYYY-MM-DD' -> { dots, wordle }
  };
  state.current = id;
  save();
  return state.profiles[id];
}

export function deleteProfile(id) {
  delete state.profiles[id];
  if (state.current === id) state.current = profiles()[0]?.id ?? null;
  save();
}

export function update(fn) {
  const p = current();
  if (!p) return;
  fn(p);
  save();
}

// ---- Dates & streaks -------------------------------------------------------

export function today(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function dayNumber(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

// Called whenever the player finishes a lesson or a daily game.
export function markActive(p) {
  const t = today();
  const s = p.streak;
  if (s.last === t) return;
  const gap = s.last ? dayNumber(t) - dayNumber(s.last) : Infinity;
  if (gap === 1) s.count += 1;
  else if (gap === 2 && s.freezes > 0) { s.freezes -= 1; s.count += 1; }
  else s.count = 1;
  if (s.count > 0 && s.count % 7 === 0) s.freezes = Math.min(2, s.freezes + 1);
  s.last = t;
  s.best = Math.max(s.best ?? 0, s.count);
  (p.days ??= {})[t] = true;
}

// A streak is shown as alive if the player was active today or yesterday
// (or the day before, when a freeze will cover it).
export function liveStreak(p) {
  const s = p.streak;
  if (!s.last) return 0;
  const gap = dayNumber(today()) - dayNumber(s.last);
  if (gap <= 1 || (gap === 2 && s.freezes > 0)) return s.count;
  return 0;
}

// ---- XP and the daily goal ----------------------------------------------------

export const DAILY_GOAL = 30;

export function addXP(p, n) {
  p.xp += n;
  const t = today();
  p.xpDays ??= {};
  p.xpDays[t] = (p.xpDays[t] ?? 0) + n;
}

export function xpToday(p) {
  return p.xpDays?.[today()] ?? 0;
}

// ---- Word strength (simple spaced repetition) -----------------------------

export function recordAnswer(p, fa, correct) {
  if (!fa) return;
  const w = p.words[fa] ?? (p.words[fa] = { s: 0, t: 0 });
  w.s = correct ? Math.min(5, w.s + 1) : Math.max(0, w.s - 2);
  w.t = Date.now();
}

export function strength(p, fa) {
  const w = p.words[fa];
  if (!w) return 0;
  // Decay one level per few days without practice.
  const days = (Date.now() - w.t) / 86400000;
  return Math.max(0, w.s - Math.floor(days / (1 + w.s)));
}

// ---- Backup ------------------------------------------------------------------

export function exportJSON() {
  return JSON.stringify(state, null, 1);
}

export function importJSON(text) {
  const s = JSON.parse(text);
  if (!s || typeof s !== 'object' || !s.profiles) throw new Error('Not an Eneri backup');
  // Merge: imported profiles replace ones with the same id.
  Object.assign(state.profiles, s.profiles);
  if (!state.current) state.current = s.current;
  save();
}
