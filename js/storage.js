/* What survives a reload: the best score, the best win, and the sound setting. */
import { STORE, OLD_STORES } from './config.js';
import { S } from './state.js';
import { missOf } from './game/pi.js';

const read = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
const isWin = w => !!w && [w.hits, w.t, w.score].every(Number.isFinite);
function closer(a, b) {                            // the better of two wins: smallest miss, then fastest
  if (!isWin(a) || !isWin(b)) return isWin(a) ? a : isWin(b) ? b : null;
  return b.miss < a.miss || (b.miss === a.miss && b.t < a.t) ? b : a;
}
function recall() {                                // scores made under older scoring are kept, but not compared with new ones
  const old = OLD_STORES.map(read), now = read(STORE);
  return { best: +now.best || 0, win: isWin(now.win) ? { ...now.win, miss: missOf(now.win.score, now.win.hits) } : null, sound: now.sound ?? old.find(o => 'sound' in o)?.sound, oldBest: Math.max(...old.map(o => +o.best || 0)) };
}
function remember() {                              // counts a run still in progress, and never lowers a best saved by another tab
  const saved = recall(), best = Math.max(S.best, Math.round(S.score), saved.best), win = closer(S.win, saved.win);
  try { localStorage.setItem(STORE, JSON.stringify({ best, win, sound: S.sound })); } catch {}
}

export { recall, remember, closer };
