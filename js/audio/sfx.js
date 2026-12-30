/* Sound effects: sine waves for round things, a square wave for corners. */
import { need } from '../game/scaling.js';
import { S } from '../state.js';
import { hz, tone } from './synth.js';
import { keyRoot, scaleNote } from './key.js';

let lastRound = 0;
const sfx = {
  bit() { const f = scaleNote(64, Math.floor(Math.min(1, S.meter / need(S.form, S.topForm)) * 9)); tone(f, f, 0.1, 'sine', 0.45); },   // climbs the scale as the rim fills
  round() { const n = performance.now(); if (n - lastRound < 45) return; lastRound = n; tone(330, 660, 0.12, 'sine', 0.5); },
  ripple(vol = 0.65) { tone(180, 720, 0.32, 'sine', vol); },
  up() { const r = 60 + keyRoot(); (S.world.music.minor ? [0, 3, 7, 12] : [0, 4, 7, 12]).forEach((s, i) => tone(hz(r + s), hz(r + s), 0.2, 'sine', 0.65, i * 0.07)); },
  hit() { tone(220, 70, 0.28, 'square', 0.3); },
  over() { [392, 330, 262, 196].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.6, 0.15 + i * 0.12)); },
};

export { sfx };
