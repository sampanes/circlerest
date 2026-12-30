// Run with node tests/slices.mjs. No browser or server required.
import assert from 'node:assert/strict';
import { S, DT, resetRun, update, wait, choose } from '../tools/bot.mjs';
import { TARGET, earn } from '../js/game/pi.js';
import { slice, boost, rim, need, REGAIN, toll, haste, ROLL, BREATHER, SHIELD, AEGIS } from '../js/game/scaling.js';
import { continueRun, endRun, rebuild } from '../js/game/run.js';
import { wave } from '../js/game/effects.js';
import { hurt } from '../js/game/rules.js';
import { hitsTaken, pack, unpack } from '../js/game/receipt.js';
import { offer, buildOf } from '../js/world/powers.js';
import { mulberry32 } from '../js/lib/random.js';

const ENDLESS = ['pi', 'shield', 'blast'], near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const ids = offers => offers.map(o => o.id);
const adds = streak => `+${+(slice(streak) * 100).toFixed(1)}%.`;                 // what a Slice card says it adds

// Take every kit until none is left. From the moment the kits run short, a Slice is on offer, and it is first.
const R = mulberry32(7), kits = [];
for (let form = 1; form < 200; form++) {
  const offers = offer(buildOf(kits), form, R), kit = offers.find(o => !ENDLESS.includes(o.id));
  if (offers.some(o => ENDLESS.includes(o.id))) assert.equal(offers[0].id, 'pi');
  if (!kit) { assert.deepEqual(ids(offers), ENDLESS); break; }
  kits.push(kit);
}
assert.ok(kits.length > 30 && kits.length < 80);
assert.ok(offer(buildOf(kits), 60, R, 0)[0].text.includes(adds(0)));
assert.ok(offer(buildOf(kits), 60, R, 12)[0].text.includes(adds(12)));
assert.ok(slice(0) < slice(1) && slice(12) < slice(13) && slice(200) < 2 * slice(12));

// The rim asks for more as you grow, never less, and only up to a point.
assert.equal(rim(0), 8);
assert.equal(need(40, 40), rim(40));
assert.equal(need(39, 40), rim(39) * REGAIN);       // a form held before comes back for less
assert.ok(REGAIN > 0 && REGAIN <= 1);
for (let n = 1; n < 300; n++) assert.ok(rim(n) >= rim(n - 1));
assert.ok(rim(40) > rim(10) && rim(299) === rim(200));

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

// A shield takes a touch whole: the Slices, the streak and the roll all stay.
S.shields = 1; S.p.inv = 0;
hurt();
assert.deepEqual([S.streak, S.rolling, S.shields], [ROLL + 1, true, 0]);
near(S.build.slice, total);
// With no shield up, the touch ends the streak and the newest Slice goes with the form.
S.p.inv = 0;
hurt();
assert.deepEqual([S.streak, S.rolling], [0, false]);
near(S.build.slice, total -= slice(ROLL));
level();
assert.equal(S.mode, 'choosing');                   // the choice is back
assert.ok(S.offers[0].text.includes(adds(0)));
pick(0);
near(S.build.slice, total += slice(0));
hurt();
assert.equal(S.streak, 0);
near(S.build.slice, total -= slice(0));

// Any other power ends the streak too. A Shield is good for two hits.
level(); pick(0); level(); pick(0);
assert.equal(S.streak, 2);
total += slice(0) + slice(1);
level(); pick(1);
assert.deepEqual([S.streak, S.shields], [0, SHIELD]);
assert.equal(SHIELD, 2);
near(S.build.slice, total);
S.shields = 0;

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
assert.equal(S.mode, 'victory');                    // stop or roll on is asked first
wait(800); continueRun();
wait(400); choose(2);                               // Aegis, the prize for rolling on
assert.equal(S.mode, 'playing');
assert.equal(S.shields, AEGIS);
S.score = 3 * TARGET; S.p.inv = 1e9;
update(DT);
assert.equal(S.boss, null);
S.t += BREATHER;
update(DT);
assert.ok(S.boss);

// Leveling alone no longer restores Aegis.
const grow = () => { S.p.inv = 1e9; S.pending = 0; S.meter = 1e9; S.bits.push({ x: S.p.x, y: S.p.y, r: 10, val: 1, life: 10, age: 1 }); update(DT); S.pending = 0; S.form--; };
S.shields = AEGIS - 1;
grow();
assert.equal(S.shields, AEGIS - 1);
grow();
assert.equal(S.shields, AEGIS - 1);

// With a Polygon rounded, a touch that gets through costs a form more. The record keeps a line for each form and counts one hit.
assert.equal(toll(0), 1);
assert.equal(toll(S.crowns), 2);
const forms = S.form, lines = S.log.length;
S.shields = 0; S.p.inv = 0;
hurt();
assert.equal(forms - S.form, 2);
assert.equal(S.powers.length, S.form);
assert.equal(S.log.length - lines, 2);
assert.equal(hitsTaken({ log: S.log.slice(lines), won: true }), 1);
assert.ok(haste(0) === 1 && haste(1) === 1 && haste(40) > haste(20) && haste(20) > haste(10) && haste(10) > 1);

// A run can be ended from the pause card. After a Polygon that is a win; before one it is neither a win nor cornered.
S.mode = 'paused';
endRun();
assert.deepEqual([S.mode, S.won, S.quit], ['over', true, false]);
resetRun(7);
S.mode = 'playing';
endRun();                                           // only from the pause card
assert.equal(S.mode, 'playing');
S.score = 4321; S.mode = 'paused';
endRun();
assert.deepEqual([S.mode, S.won, S.quit, S.best >= 4321], ['over', false, true, true]);
const back = unpack(pack(S.last), S.last.seed);
assert.deepEqual([back.quit, back.won, back.score], [true, false, 4321]);
assert.equal(hitsTaken(back), 0);

// A form held before comes back for part of the roundness. On new ground the rim asks its full price again.
resetRun(7);
S.mode = 'playing';
const feed = v => { S.p.inv = 1e9; S.foes.length = 0; S.bits.length = 0; S.bits.push({ x: S.p.x, y: S.p.y, r: 10, val: v / S.build.worth, life: 10, age: 1 }); update(DT); };
const grown = () => {
  for (let i = 0; i < 60 && S.mode === 'playing' && S.pending > 0; i++) { S.p.inv = 1e9; S.foes.length = 0; S.bits.length = 0; update(DT); }
  if (S.mode === 'choosing') { wait(400); choose(0); }
};
feed(rim(0) + 0.01); grown(); feed(rim(1) + 0.01); grown();
assert.deepEqual([S.form, S.topForm], [2, 2]);
S.shields = 0; hurt();
assert.deepEqual([S.form, S.topForm], [1, 2]);
feed(rim(1) * REGAIN - 1);
assert.equal(S.form, 1);                            // not yet
feed(1.01); grown();
assert.equal(S.form, 2);                            // back, for less than it first took
feed(rim(2) - 1);
assert.equal(S.form, 2);                            // nothing off a form never held
feed(1.01); grown();
assert.equal(S.form, 3);
console.log('Slice offers, streaks, rolling, the multiplier, shields, the toll, the rim, winning a form back, ending a run and the breather passed.');
