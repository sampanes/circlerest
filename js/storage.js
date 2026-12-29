import { STORE, OLD_STORES } from './config.js';
import { S } from './state.js';

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
}
export function recall() {
  const now = read(STORE);
  return { best: Number.isSafeInteger(now.best) ? now.best : 0,
    sound: now.sound ?? OLD_STORES.map(read).find(o => typeof o.sound === 'boolean')?.sound };
}
export function remember() {
  const best = Math.max(S.best, Math.round(S.score), recall().best);
  try { localStorage.setItem(STORE, JSON.stringify({ best, sound: S.sound })); } catch {}
}
