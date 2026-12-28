/* Plays the arena's generated music. */
import { clamp } from '../lib/math.js';
import { mulberry32 } from '../lib/random.js';
import { MAJOR, MINOR } from '../world/music.js';
import { S } from '../state.js';
import { ac, hz, tone } from './synth.js';
import { keyRoot } from './key.js';

const M = { at: 0, step: 0, bar: 0, walk: 2, rng: Math.random };
function musicReset() { M.at = 0; M.step = 0; M.bar = 0; M.walk = 2; M.rng = mulberry32(S.world.seed ^ 0xC2B2AE35); }
function musicTick() {                             // schedules the next few sixteenth notes a little ahead of time
  if (!ac || !S.sound || S.mode !== 'playing') { M.at = 0; return; }
  const m = S.world.music, now = ac.currentTime, sc = m.minor ? MINOR : MAJOR, stepDur = 15 / (m.bpm + Math.min(36, S.t / 6));
  if (M.at < now) M.at = now + 0.06;
  for (let guard = 0; M.at < now + 0.14 && guard < 8; guard++) {
    const i = M.step, root = keyRoot(), when = M.at - now, play = (midi, dur, type, vol, late = 0) => tone(hz(midi), hz(midi), dur, type, vol, when + late);
    if (m.bass[i]) play(48 + root + (i % 8 === 6 ? 7 : 0), 0.32, 'sine', 0.5);
    if (m.arp[(i + M.bar) % 16]) {                 // the tune wanders one step at a time; its rhythm turns a notch every bar
      M.walk = clamp(M.walk + Math.floor(M.rng() * 3) - 1, 0, 9);
      const midi = 60 + root + sc[M.walk % 5] + 12 * Math.floor(M.walk / 5);
      play(midi, 0.17, 'triangle', 0.2);
      if (S.form >= 3) play(midi + 12, 0.14, 'sine', 0.08, stepDur);
    }
    if (S.form >= 1 && m.bell[i]) play(72 + root + sc[Math.floor(M.rng() * 5)], 0.5, 'sine', 0.16);
    if (S.form >= 2 && m.tick[i]) play(96 + root, 0.03, 'sine', 0.07);
    M.at += stepDur; M.step = (i + 1) % 16; if (!M.step) M.bar++;
  }
}

export { musicReset, musicTick };
