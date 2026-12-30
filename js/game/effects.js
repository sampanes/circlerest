/* Aiming, puffs, ripple rings, moon positions, and fading them out. */
import { TAU } from '../lib/math.js';
import { A } from '../config.js';
import { S } from '../state.js';

function aim(x, y) {
  const d = Math.hypot(x, y), m = A - S.p.r;
  if (d > m) { x *= m / d; y *= m / d; }
  S.p.tx = x; S.p.ty = y;
}
function puff(x, y, r0, r1, dur, tint) { if (S.puffs.length < 60) S.puffs.push({ x, y, r0, r1, dur, tint, t: 0 }); }
function wave(max, dur, hits = 1) {                // hits: how many it counts for against a heavy
  const p = S.p; S.waves.push({ x: p.x, y: p.y, r0: p.r, r: p.r, max, dur, t: 0, hits, met: new Set() });
}
function eachMoon(fn) {                            // calls fn(x, y) for every moon; stops early if fn returns true
  const p = S.p, b = S.build;
  for (let i = 0; i < b.moons; i++) {
    const a = S.orbit + i * TAU / b.moons, d = p.r + b.orbitR;
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (fn(x, y)) return true;
    if (i < b.planets) {
      const small = a - S.orbit * 2.5, r = b.moonR * 1.8;
      if (fn(x + r * Math.cos(small), y + r * Math.sin(small), 0.56)) return true;
    }
  }
  for (let i = 0; i < b.counter; i++) { const a = -S.orbit * 0.7 + i * TAU / b.counter, d = p.r + b.orbitR + 52; if (fn(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d)) return true; }
  return false;
}
function fade(dt) {
  for (let i = S.puffs.length - 1; i >= 0; i--) if ((S.puffs[i].t += dt) >= S.puffs[i].dur) S.puffs.splice(i, 1);
  if (S.rise && (S.rise.t += dt) >= 0.45) S.rise = null;
  S.shake = Math.max(0, S.shake - dt);
}

export { aim, puff, wave, eachMoon, fade };
