// Seeded late-game regression checks, no browser required.
import assert from 'node:assert/strict';
import { S, DT, resetRun, update, choose, wait, castRipple } from '../tools/bot.mjs';
import { mark, unsafe, danger, goldMark, pairing, refuge, clearance, introduction } from '../js/game/hazards.js';
import { PAIRED, mend } from '../js/game/scaling.js';
import { hurt } from '../js/game/rules.js';
import { A } from '../js/config.js';
import { ABSORBED, PICKED } from '../js/game/receipt.js';
import { codeOf } from '../js/world/powers.js';
import { wave, eachMoon } from '../js/game/effects.js';
import { openDraft } from '../js/game/run.js';
import { takeReceipt, pack, unpack, replay, topForm } from '../js/game/receipt.js';
import { buildOf } from '../js/world/powers.js';

for (let k = 0; k < 6; k++) {
  resetRun(77);
  mark(k, 0.7);
  assert.ok(unsafe(S.hazard, S.p));
  const safe = [];
  for (let x = -400; x <= 400; x += 40) for (let y = -400; y <= 400; y += 40) {
    if (Math.hypot(x, y) < 440 && !unsafe(S.hazard, {x,y})) safe.push([x,y]);
  }
  assert.ok(safe.length);
  S.p.inv = 0;
  wave(1100, 0.7, Infinity);
  assert.equal(danger(S.hazard.delay - DT), false);
  assert.equal(danger(2 * DT), true);
  assert.equal(danger(DT), false);
}
// From the seventh Polygon two marks land together, a different two for each of fifteen Polygons. Wherever the player
// stands both are laid where it matters, there is somewhere to go that is not a run across the arena, and only there is safe.
const met = new Set();
for (let c = PAIRED; c < PAIRED + 15; c++) for (const [px, py] of [[0, 0], [300, -120], [-430, 150], [60, 455]]) {
  resetRun(77); S.crowns = c; S.p.x = px; S.p.y = py;
  const [a, b] = pairing(c);
  met.add(Math.min(a, b) * 6 + Math.max(a, b));
  mark(a, 0.7 + c, true, b);
  const h = S.hazard;
  assert.deepEqual([h.kind, h.also?.kind], [a, b]);
  assert.ok(unsafe(h, S.p));
  const spot = refuge(h, S.p);
  assert.ok(spot && clearance(h, spot) >= 42 && Math.hypot(spot.x, spot.y) <= A - 40);
  assert.ok(a === 4 || spot.d <= 440);
  assert.ok(h.delay >= 1.85 && h.delay <= 2.5);
  S.p.inv = 0;
  assert.equal(danger(h.delay - DT), false);
  if (py > 400) { assert.equal(danger(2 * DT), true); continue; }   // caught standing where they land: one touch, not two
  Object.assign(S.p, { x: spot.x, y: spot.y }); S.relics = ['aegis']; S.shields = 0; S.mends = 0;
  assert.equal(danger(2 * DT), false);
  danger(0.4);
  assert.deepEqual([S.hazard, S.mends], [null, 2]);                  // two marks dodged at once count twice towards a mend
}
assert.equal(met.size, 15);
assert.equal(pairing(PAIRED - 1), null);
assert.deepEqual(pairing(PAIRED + 15), pairing(PAIRED));              // and then round again
resetRun(77); S.crowns = PAIRED;
assert.equal(introduction(), 'Polygon 7\u00a0· Fault line with Aftershock\u00a0· Find the spot both leave clear.');
// In a fight the Polygon's own pair takes turns with single marks; from the thirteenth Polygon every mark is a pair. Between Polygons they stay single.
for (const [c, second] of [[PAIRED, false], [2 * PAIRED, true]]) {
  resetRun(77); Object.assign(S, { crowns: c, boss: { state: 'live' }, t: 50 }); S.next.mark = 0; S.p.inv = 9;
  danger(DT);
  assert.deepEqual([S.hazard.kind, S.hazard.also.kind], pairing(c));
  S.hazard = null; S.next.mark = 0;
  danger(DT);
  assert.equal(!!S.hazard.also, second);
}
resetRun(77); Object.assign(S, { crowns: 9, t: 50 }); S.next.mark = 0;
danger(DT);
assert.equal(S.hazard.also, null);

// Shields wear thin as the Polygons go by. A touch breaks one and one more for every three Polygons; whatever is left still stops it whole.
resetRun(9); S.mode = 'playing'; S.form = 20;
S.powers = Array.from({ length: 20 }, () => ({ id: 'pi', name: 'Slice of pi', text: '', mods: [] }));
for (const [crowns, held, left] of [[0, 3, 2], [2, 3, 2], [3, 3, 1], [6, 7, 4], [9, 5, 1], [9, 2, 0]]) {
  Object.assign(S, { crowns, shields: held }); S.p.inv = 0;
  hurt();
  assert.deepEqual([S.shields, S.form, S.log.at(-1).what], [left, 20, ABSORBED]);
}
// And a mend takes one clean dodge more for every Polygon: seven at the fourth.
resetRun(9); S.relics.push('aegis'); Object.assign(S, { crowns: 4, shields: 1 });
for (let n = 1; n <= mend(4); n++) {
  S.t += 6; S.next.mark = 0; S.p.x = 0;
  goldMark({ sp: { kind: 'Charger' }, x: 0, y: 420 });
  danger(DT);
  S.p.x = 250;
  danger(2);
  assert.equal(S.shields, n < 7 ? 1 : 2);
}
// A link cannot carry more dodges towards a mend than a shield takes.
const few = { seed: 5, shields: 1, t: 9, score: 9, log: [] }, one = { ...few, log: [{ what: PICKED + codeOf('aegis'), t: 1, score: 1 }] };
assert.equal(unpack(pack({ ...few, mends: 2 }), 5).mends, 2);
assert.equal(unpack(pack({ ...few, mends: 3 }), 5), null);
assert.equal(unpack(pack({ ...one, mends: 3 }), 5).mends, 3);

resetRun(9);
S.relics.push('aegis');
S.shields = 4;
S.build.wake = 1;
for (let n = 0; n < 4; n++) {
  S.t += 6;
  S.p.x = 0;
  goldMark({sp:{kind:'Charger'}, x:0, y:420});
  danger(DT);
  assert.equal(S.hazard.kind, 0);
  S.p.x = 250;
  danger(2);
  assert.equal(S.shields, n < 2 ? 4 : 5);
}
assert.equal(S.waves.length, 4);

resetRun(7);
S.mode = 'playing';
// Drain the normal kit pool, then take all three evolutions from actual deals.
const wanted = ['planets','gravity','wake'];
for (let n = 0; n < 160 && wanted.length; n++) {
  S.form++; openDraft();
  if (S.mode !== 'choosing') continue;
  const evolution = S.offers.findIndex(o => o.id === wanted[0]);
  const kit = S.offers.findIndex(o => !['pi','shield','blast','planets','gravity','wake'].includes(o.id));
  if (evolution >= 0) {
    assert.equal(S.streak % 8, 7);
    wanted.shift();
  }
  wait(400); choose(evolution >= 0 ? evolution : Math.max(0, kit));
}
assert.equal(wanted.length, 0);
assert.ok(S.streak >= 24);
let satellites = 0;
eachMoon((x,y,scale) => { if (scale < 1) satellites++; });
assert.equal(satellites, 2);
S.shields = 3; S.mends = 2;
const rec = unpack(pack(takeReceipt()), S.world.seed);
const restored = replay(rec);
assert.equal(topForm(rec), S.form);
assert.deepEqual(buildOf(restored.powers), S.build);
assert.deepEqual([restored.shields, restored.mends, restored.streak], [3,2,S.streak]);
castRipple(true);
assert.ok(!S.waves.at(-1).gravity);
S.p.cd = 0; castRipple();
const w = S.waves.at(-1);
assert.equal(w.gravity, 1);
for (let i = 0; i < 32; i++) update(DT);
assert.ok(w.inward && w.hits === 2 && w.r < w.max);
console.log('Six hazards, fifteen pairs of them, shields that wear thin, shield repairs, three evolutions, implosions and link replay passed.');
