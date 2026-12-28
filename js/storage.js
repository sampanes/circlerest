/* What survives a reload: the best score, the best win, and the sound setting. */
import { STORE, OLD_STORE } from './config.js';
import { S } from './state.js';
import { offBy } from './game/pi.js';

const read = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
const isWin = w => !!w && [w.off, w.t, w.score].every(Number.isFinite);
function closer(a, b) {                            // the better of two wins: nearest to pi, then fastest
  if (!isWin(a) || !isWin(b)) return isWin(a) ? a : isWin(b) ? b : null;
  return b.off < a.off || (b.off === a.off && b.t < a.t) ? b : a;
}
function recall() {                                // scores from before the finish line are kept, but not compared with new ones
  const old = read(OLD_STORE), now = read(STORE);
  return { best: +now.best || 0, win: isWin(now.win) ? { ...now.win, off: offBy(now.win.score) } : null, sound: now.sound ?? old.sound, oldBest: +old.best || 0 };
}
function remember() {                              // counts a run still in progress, and never lowers a best saved by another tab
  const saved = recall(), best = Math.max(S.best, Math.round(S.score), saved.best), win = closer(S.win, saved.win);
  try { localStorage.setItem(STORE, JSON.stringify({ best, win, sound: S.sound })); } catch {}
}

export { recall, remember, closer };
