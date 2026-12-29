// Run with node tests/slices.mjs. No browser or server required.
import assert from 'node:assert/strict';
import { S, DT, resetRun, update, wait, choose } from '../tools/bot.mjs';
import { TARGET, earn } from '../js/game/pi.js';
import { slice, boost, ROLL, BREATHER } from '../js/game/scaling.js';
import { continueRun, rebuild } from '../js/game/run.js';
import { wave } from '../js/game/effects.js';
import { hurt } from '../js/game/rules.js';
import { offer, buildOf } from '../js/world/powers.js';
import { mulberry32 } from '../js/lib/random.js';

const ENDLESS = ['pi', 'shield', 'blast'], near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const ids = offers => offers.map(o => o.id);

// Take every kit until none is left. From the moment the kits run short, a Slice is on offer, and it is first.
const R = mulberry32(7), kits = [];
for (let form = 1; form < 200; form++) {
  const offers = offer(buildOf(kits), form, R), kit = offers.find(o => !ENDLESS.includes(o.id));
  if (offers.some(o => ENDLESS.includes(o.id))) assert.equal(offers[0].id, 'pi');
  if (!kit) { assert.deepEqual(ids(offers), ENDLESS); break; }
  kits.push(kit);
}
assert.ok(kits.length > 30 && kits.length < 80);
assert.match(offer(buildOf(kits), 60, R, 0)[0].text, /\+2%/);
assert.match(offer(buildOf(kits), 60, R, 12)[0].text, /\+8%\.$/);
assert.ok(slice(0) < slice(1) && slice(12) < slice(13) && slice(200) < 0.2);

resetRun(7);
S.mode = 'playing';
S.powers = [...kits];
S.form = kits.length;
rebuild();
const level = () => { S.p.inv = 1e9; S.bits.length = 0; S.meter = 0; S.form++; S.pending = DT / 2; update(DT); };
const pick = i => { assert.equal(S.mode, 'choosing'); wait(400); choose(i); assert.equal(S.mode, 'playing'); };

// Each Slice in a row adds more than the last, and the third starts them rolling.
let total = 1;
for (let n = 0; n < ROLL; n++) {
  assert.equal(S.rolling, false);
  level(); pick(0);
  near(S.build.slice, total += slice(n));
  assert.equal(S.streak, n + 1);
}
assert.equal(S.rolling, true);
level();                                            // no draft: the game does not stop
assert.equal(S.mode, 'playing');
assert.equal(S.streak, ROLL + 1);
near(S.build.slice, total += slice(ROLL));

// Slices multiply what is left after the pace has had its say.
S.pace = 0;
let before = S.score;
earn(100);
assert.equal(S.score - before, Math.round(100 * boost(S.peak) * total));
S.pace = 3800;
before = S.score;
earn(100);
assert.equal(S.score - before, Math.round(100 * boost(S.peak) / 2 * total));

// A touch ends the streak. A shield saves the Slices; without one, the last Slice goes with the form.
S.shields = 1; S.p.inv = 0;
hurt();
assert.deepEqual([S.streak, S.rolling, S.shields], [0, false, 0]);
near(S.build.slice, total);
level();
assert.equal(S.mode, 'choosing');                   // the choice is back
assert.match(S.offers[0].text, /\+2%/);
pick(0);
near(S.build.slice, total += slice(0));
hurt();
assert.equal(S.streak, 0);
near(S.build.slice, total -= slice(0));

// Any other power ends the streak too.
level(); pick(0); level(); pick(0);
assert.equal(S.streak, 2);
total += slice(0) + slice(1);
level(); pick(1);
assert.deepEqual([S.streak, S.shields], [0, 1]);
near(S.build.slice, total);

// Stopping the roll by hand (the pause card does this) keeps the streak, and the next Slice sets it rolling again.
for (let n = 0; n < ROLL; n++) { level(); pick(0); }
assert.equal(S.rolling, true);
S.rolling = false;
level(); pick(0);
assert.deepEqual([S.streak, S.rolling], [ROLL + 1, true]);

// A Polygon leaves a rolling streak alone, and the next Polygon waits for the swarm to come back.
S.score = TARGET;
update(DT);
assert.ok(S.boss);
level();
assert.deepEqual([S.mode, S.streak, S.rolling], ['playing', ROLL + 2, true]);
for (let i = 0; i < 200 && S.boss?.state === 'live'; i++) { S.p.inv = 1e9; S.boss.safe = 0; wave(1100, 0.7, Infinity); S.waves.at(-1).r0 = 1100; update(DT); }
for (let i = 0; i < 80 && S.mode === 'playing'; i++) { S.bits.length = 0; update(DT); }
assert.ok(S.reward);
wait(400); choose(0);
assert.equal(S.mode, 'victory');
continueRun();
S.score = 3 * TARGET; S.p.inv = 1e9;
update(DT);
assert.equal(S.boss, null);
S.t += BREATHER;
update(DT);
assert.ok(S.boss);
console.log('Slice offers, streaks, rolling, the multiplier, touches and the breather passed.');
