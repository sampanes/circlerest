/* What survives a reload: best score and the sound setting. */
import { STORE } from './config.js';
import { S } from './state.js';

function recall() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } }
function remember() { try { localStorage.setItem(STORE, JSON.stringify({ best: S.best, sound: S.sound })); } catch {} }

export { recall, remember };
