// Seeded late-game regression checks, no browser required.
import assert from 'node:assert/strict';
import { S, DT, resetRun, update, choose, wait, castRipple } from '../tools/bot.mjs';
import { mark, unsafe, danger, goldMark } from '../js/game/hazards.js';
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
console.log('Six hazards, shield repairs, three evolutions, implosions and link replay passed.');
