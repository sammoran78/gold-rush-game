// Remembers your place in this browser. Private windows may refuse, and then the game simply starts afresh.
const KEY = 'gold-rush-1';
export function save(state, store = globalThis.localStorage) {
  try { store.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
export function load(chapters, store) {
  try {
    const s = JSON.parse((store ?? globalThis.localStorage).getItem(KEY));
    return s && Number.isInteger(s.chapter) && s.chapter >= 0 && s.chapter < chapters && s.progress && Array.isArray(s.seen) ? s : null;
  } catch { return null; }
}
