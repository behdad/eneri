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

const listeners = new Set();

// Called after every local change (used by Drive sync).
export function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private mode or storage full: keep playing in memory.
  }
}

export function save() {
  persist();
  for (const fn of listeners) {
    try { fn(); } catch { /* ignore */ }
  }
}

// Ask the browser not to evict our storage (Safari otherwise clears it
// after seven days without a visit unless the app is installed).
export function requestPersistence() {
  try {
    navigator.storage?.persist?.();
  } catch { /* ignore */ }
}

// The players in the order they were dragged into on the front page
// (state.order: { ids, t }), then any not in it yet, oldest first.
export function profiles() {
  const at = new Map((state.order?.ids ?? []).map((id, i) => [id, i]));
  const pos = p => at.get(p.id) ?? Infinity;
  return Object.values(state.profiles).sort((a, b) => (pos(a) - pos(b)) || a.created - b.created);
}

export function setOrder(ids) {
  state.order = { ids, t: Date.now() };
  save();
}

export function current() {
  return state.profiles[state.current] ?? null;
}

// The Boring style (Settings → Learning → Style): no cat in this player's
// pages, no meows, celebrations kept short.  (Playful, the default: all.)
// The /fun page's Playful/Boring switch: the style it's shown in, for that
// page only (not the player's setting; route() drops it elsewhere).
let styleShown = null;
export const showStyle = s => { styleShown = s; };
export const isBoring = (p = current()) => (styleShown ?? p?.settings?.style) === 'boring';

export function select(id) {
  state.current = id;
  save();
}

export function createProfile({ name, avatar, speaks, lang }) {
  const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  state.profiles[id] = {
    id, name, avatar,
    created: Date.now(),
    updated: Date.now(),
    settings: {
      speaks,                 // already speaks Persian
      english: !speaks,       // show English meanings
      pinglish: !speaks,      // show Pinglish spellings
      keyboard: 'alpha',      // 'alpha' | 'isiri'
      ...(lang ? { lang } : {}), // the interface's and meanings' (i18n.js)
    },
    unitsDone: 0,
    xp: 0,
    words: {},                // fa -> { s: strength 0..5, t: last seen ms }
    streak: { count: 0, last: null, freezes: 1 }, // (one to start with: a missed day early on doesn't undo a new habit; one short of the most, so day 7 still earns one)
    daily: {},                // 'YYYY-MM-DD' -> { dots, wordle }
  };
  state.current = id;
  save();
  return state.profiles[id];
}

export function deleteProfile(id) {
  delete state.profiles[id];
  (state.deleted ??= {})[id] = Date.now();
  if (state.current === id) state.current = profiles()[0]?.id ?? null;
  save();
}

// Take every player off this device, as if it had never had any: no
// "deleted" marks (those sync: Google Drive would lose them too, the next
// time this device connected).  For a disconnect from Google Drive that
// leaves the players there (app.js driveDisconnect).
export function forgetAll() {
  state.profiles = {};
  state.current = null;
  save();
}

export function update(fn) {
  const p = current();
  if (!p) return;
  fn(p);
  p.updated = Date.now();
  save();
}

// A player's PIN (optional, 4 digits): kept as a hash with the time it was
// set or removed, so the latest change wins when devices sync.  It keeps
// siblings out of each other's progress; it isn't security.
export function pinHash(id, pin) {
  let h = 2166136261;
  for (const c of `${id}:${pin}`) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
export function setPin(id, pin) {
  const p = state.profiles[id];
  if (!p) return;
  p.pin = { h: pin ? pinHash(id, pin) : null, t: Date.now() };
  p.updated = Date.now();
  save();
}
export const hasPin = p => !!p?.pin?.h;
export const pinOK = (p, pin) => p.pin?.h === pinHash(p.id, pin);

// ---- Merging (for sync) -------------------------------------------------------

// Merge two copies of a profile field by field, so progress made on either
// device is never lost (a whole-profile "newest wins" would let a stale
// device overwrite real progress just by saving something).
function mergeDaily(x, y) {
  const score = g => (g?.done ? 1000 : 0) + (g?.tries?.length ?? g?.guesses?.length ?? g?.solved?.length ?? g?.found?.length ?? 0);
  const out = {};
  for (const date of new Set([...Object.keys(x ?? {}), ...Object.keys(y ?? {})])) {
    const a = x?.[date] ?? {}, b = y?.[date] ?? {};
    out[date] = {};
    for (const game of new Set([...Object.keys(a), ...Object.keys(b)])) {
      out[date][game] = score(b[game]) > score(a[game]) ? b[game] : a[game];
      // Hive, the same puzzle on both: the words found on either.
      const ha = a[game], hb = b[game];
      if (game === 'hive' && ha?.found && hb?.found && ha.center === hb.center && ha.words.join() === hb.words.join()) {
        const found = [...new Set([...ha.found, ...hb.found])];
        out[date][game] = { ...out[date][game], found, done: found.length >= Math.min(8, ha.words.length) }; // (hive.js's goalOf)
      }
    }
  }
  return out;
}

// Lessons done: the furthest, so progress on two devices is never lost;
// but one set by hand (Settings → Progress, back too) wins over a copy that
// hasn't changed since (unitsSet: when).
function mergeUnits(a, b) {
  const sa = a.unitsSet ?? 0, sb = b.unitsSet ?? 0;
  if (sa > sb && sa >= (b.updated ?? 0)) return a.unitsDone ?? 0;
  if (sb > sa && sb >= (a.updated ?? 0)) return b.unitsDone ?? 0;
  return Math.max(a.unitsDone ?? 0, b.unitsDone ?? 0);
}

// Reviews before the next lesson: a new lesson starts a count
// (p.reviews = { t: when, n: reviews done since }), and the lesson after it
// opens at REVIEWS_PER_LESSON.  No count (a player from before, or one a
// grown-up moved in Settings) owes none.
export const REVIEWS_PER_LESSON = 5;
export function reviewsOwed(p) {
  return p?.reviews ? Math.max(0, REVIEWS_PER_LESSON - p.reviews.n) : 0;
}
// (The later lesson's count wins; for the same one, the most reviews.)
function mergeReviews(a, b) {
  if (!a || !b) return a ?? b;
  return a.t !== b.t ? (a.t > b.t ? a : b) : (a.n >= b.n ? a : b);
}

export function mergeProfile(a, b) {
  if (!a) return b;
  if (!b) return a;
  const newer = (a.updated ?? 0) >= (b.updated ?? 0) ? a : b;
  const words = { ...a.words };
  for (const [f, w] of Object.entries(b.words ?? {})) {
    if (!words[f] || (w.t ?? 0) > (words[f].t ?? 0)) words[f] = w;
  }
  const sa = a.streak ?? {}, sb = b.streak ?? {};
  const streak = (sb.last ?? '') > (sa.last ?? '') ? { ...sb } : { ...sa };
  streak.best = Math.max(sa.best ?? 0, sb.best ?? 0, streak.count ?? 0);
  const union = k => [...new Set([...(a[k] ?? []), ...(b[k] ?? [])])];
  return sumXP({
    ...newer,                                   // name, avatar, settings
    created: Math.min(a.created ?? Infinity, b.created ?? Infinity),
    unitsSet: Math.max(a.unitsSet ?? 0, b.unitsSet ?? 0) || undefined,
    updated: Math.max(a.updated ?? 0, b.updated ?? 0),
    unitsDone: mergeUnits(a, b),
    reviews: mergeReviews(a.reviews, b.reviews),
    xpBy: mergeXP(a, b),                        // (xp and xpDays: their sums)
    words,
    streak,
    daily: mergeDaily(a.daily, b.daily),
    days: { ...a.days, ...b.days },
    read: union('read'),
    storiesRead: union('storiesRead'),
    badges: { ...b.badges, ...a.badges },
    pin: (a.pin?.t ?? 0) >= (b.pin?.t ?? 0) ? a.pin : b.pin,
    stars: Object.fromEntries([...new Set([...Object.keys(a.stars ?? {}), ...Object.keys(b.stars ?? {})])]
      .map(k => [k, Math.max(a.stars?.[k] ?? 0, b.stars?.[k] ?? 0)])),
  });
}

// Merge two saved states: profiles are merged field by field; a deletion
// wins over copies last changed before it.
export function mergeStates(a, b) {
  const out = { version: 1, current: a?.current ?? b?.current ?? null, profiles: {}, deleted: {} };
  for (const src of [a, b]) {
    for (const [id, t] of Object.entries(src?.deleted ?? {})) out.deleted[id] = Math.max(out.deleted[id] ?? 0, t);
  }
  const ids = new Set([...Object.keys(a?.profiles ?? {}), ...Object.keys(b?.profiles ?? {})]);
  for (const id of ids) {
    const merged = mergeProfile(a?.profiles?.[id], b?.profiles?.[id]);
    if ((out.deleted[id] ?? 0) > (merged.updated ?? merged.created ?? 0)) continue;
    out.profiles[id] = merged;
  }
  if (!out.profiles[out.current]) out.current = null; // (nobody playing: "Who's playing?")
  // The players' order: the one set last (a reorder touches no progress).
  const order = (b?.order?.t ?? 0) > (a?.order?.t ?? 0) ? b.order : a?.order;
  if (order) out.order = order;
  return out;
}

export function getState() {
  return state;
}

// Replace local state with a merged one (no change notifications, so a
// sync doesn't trigger another sync).
export function replaceState(next) {
  state = next;
  persist();
}

// ---- Dates & streaks -------------------------------------------------------

// A day ends at 4am, not midnight: playing after midnight still counts
// for the evening before (the streak, the goal, the daily puzzles).
export const DAY_STARTS = 4; // (o'clock)
export function dayDate(d = new Date()) {
  const s = new Date(d);
  s.setHours(s.getHours() - DAY_STARTS);
  return s;
}
export function isoDate(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
export function today(d = new Date()) {
  return isoDate(dayDate(d));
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

// XP is counted per device: xpBy = { device: { total, days: { date: n } } },
// each device only ever adding to its own count.  A merge takes each
// device's larger count, and p.xp and p.xpDays (what everything reads)
// are the sums.  So XP earned on two devices between syncs adds up, and
// merging the same copies twice changes nothing.  XP from before this
// counts as one device, "old".
let device = null;
function deviceId() {
  if (device) return device;
  try { device = localStorage.getItem('eneri-device'); } catch {}
  if (!device) {
    device = Math.random().toString(36).slice(2, 10);
    try { localStorage.setItem('eneri-device', device); } catch {}
  }
  return device;
}
const tallies = p => p.xpBy ?? (p.xp ? { old: { total: p.xp, days: { ...p.xpDays } } } : {});
function sumXP(p) {
  p.xp = 0;
  p.xpDays = {};
  for (const t of Object.values(p.xpBy)) {
    p.xp += t.total;
    for (const [d, n] of Object.entries(t.days)) p.xpDays[d] = (p.xpDays[d] ?? 0) + n;
  }
  return p;
}
function mergeXP(a, b) {
  const by = {};
  for (const tl of [tallies(a), tallies(b)]) {
    for (const [dev, t] of Object.entries(tl)) {
      const o = by[dev] ??= { total: 0, days: {} };
      o.total = Math.max(o.total, t.total ?? 0);
      for (const [d, n] of Object.entries(t.days ?? {})) o.days[d] = Math.max(o.days[d] ?? 0, n);
    }
  }
  return by;
}

export function addXP(p, n) {
  p.xpBy = tallies(p);
  const mine = p.xpBy[deviceId()] ??= { total: 0, days: {} };
  const t = today();
  mine.total += n;
  mine.days[t] = (mine.days[t] ?? 0) + n;
  sumXP(p);
}

// XP over the last 7 days (today included).
export function xpWeek(p) {
  let sum = 0;
  for (let i = 0; i < 7; i++) {
    const d = dayDate(); d.setDate(d.getDate() - i);
    sum += p.xpDays?.[isoDate(d)] ?? 0;
  }
  return sum;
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
  // Merge: the newer copy of each profile wins.  Restoring is deliberate,
  // so everyone in the file comes back, even a player deleted since: the
  // deletion's marker goes, and one not on this device counts as just
  // changed, so a Drive sync keeps them too.  (One that is here keeps its
  // newer name, picture and settings: only progress merges up.)
  const now = Date.now();
  for (const [id, prof] of Object.entries(s.profiles)) {
    if (state.deleted) delete state.deleted[id];
    if (s.deleted) delete s.deleted[id];
    if (!state.profiles[id]) prof.updated = Math.max(prof.updated ?? 0, now);
  }
  const cur = state.current;
  state = mergeStates(state, s);
  if (cur && state.profiles[cur]) state.current = cur;
  save();
}
