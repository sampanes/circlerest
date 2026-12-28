/* What survives a reload: best score and the sound setting. */
import { STORE } from './config.js';
import { S } from './state.js';

function recall() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } }
function remember() {                              // counts a run still in progress, and never lowers a best saved by another tab
  const best = Math.max(S.best, Math.round(S.score), +recall().best || 0);
  try { localStorage.setItem(STORE, JSON.stringify({ best, sound: S.sound })); } catch {}
}

export { recall, remember };
