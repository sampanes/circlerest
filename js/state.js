/* The one mutable game state, and the raw input state beside it. */
import { BASE } from './world/powers.js';

const S = {
  mode: 'title',                                  // title | playing | choosing | victory | paused | dying | over | review
  world: null, rng: Math.random, perkRng: Math.random, fresh: true,
  t: 0, score: 0, best: 0, sound: true,
  form: 0, topForm: 0, meter: 0, shown: 0, hold: 0,
  powers: [], build: { ...BASE }, offers: null, pending: 0, echoes: [], haloT: 0,
  p: { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, r: 30, inv: 0, cd: 0 },
  foes: [], bits: [], waves: [], puffs: [],
  next: { bit: 0, spawn: 0, waveCost: 5, heavy: 1, boss: 0 }, pot: 0, wavePot: 0,
  shields: 0, won: false, quit: false, trial: false, rival: 0, peak: 0, pace: 0, boss: null, crowns: 0, relics: [], reward: false, deflect: 0, log: [], last: null,
  streak: 0, rolling: false,                      // Slices of pi taken in a row, and whether they now take themselves
  lost: [], fell: false, back: null,              // powers that touches took, newest last; a touch got through on this form; the card that gives one back
  shake: 0, orbit: 0, rise: null, dying: 0,
};
const input = { mode: 'mouse', keys: new Set(), mx: 0, my: 0, touchId: null, lx: 0, ly: 0, downAt: 0, moved: 0 };

export { S, input };
