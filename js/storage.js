/* What outlives the page: the best score, the run in progress, and the shelf of best runs. */
import { STORE, OLD_STORES } from './config.js';
import { S } from './state.js';
import { pack, unpack, takeReceipt } from './game/receipt.js';

const RUN = 'circlerest.run', SHELF = 'circlerest.shelf', ROOM = 7;    // the shelf is never cleared by a new STORE: a kept run stays kept
function read(key) {
  try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
}
function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
export function recall() {
  const now = read(STORE);
  return { best: Number.isSafeInteger(now.best) ? now.best : 0,
    sound: now.sound ?? OLD_STORES.map(read).find(o => typeof o.sound === 'boolean')?.sound };
}
export function remember() {
  const best = Math.max(S.best, S.trial ? 0 : Math.round(S.score), recall().best);   // a trial starts from somebody's score, so it is never a best
  write(STORE, { best, sound: S.sound });
  if (!S.trial && ['playing', 'paused', 'choosing', 'victory'].includes(S.mode))      // enough to carry on after the tab is closed
    write(RUN, { seed: S.world.seed, run: pack(takeReceipt()), draft: S.form > S.powers.length, reward: S.reward,
      meter: S.meter, hold: S.hold, peak: S.peak, pace: S.pace });
}
export function keptRun() {                        // the run in progress when the page was last left, or null
  const k = read(RUN), rec = typeof k.run === 'string' ? unpack(k.run, k.seed) : null;
  return rec && { ...k, rec };
}
export function dropRun() { try { localStorage.removeItem(RUN); } catch {} }

export function shelf() {                          // best first
  const kept = read(SHELF).runs;
  return (Array.isArray(kept) ? kept : []).map(k => k && typeof k.run === 'string' ? unpack(k.run, k.seed) : null).filter(Boolean);
}
const sameRun = (a, b) => a.seed === b.seed && a.log[0]?.t === b.log[0]?.t && a.log[0]?.score === b.log[0]?.score;   // one run, put away twice
export function shelve(rec) {
  if (!rec.log.length) return;                     // nothing was ever chosen: nothing to look back on
  const others = shelf(), twin = others.find(r => sameRun(r, rec));
  if (twin && twin.score > rec.score) return;
  const runs = [...others.filter(r => r !== twin), rec].sort((a, b) => b.score - a.score).slice(0, ROOM);
  write(SHELF, { runs: runs.map(r => ({ seed: r.seed, run: pack(r) })) });
}
