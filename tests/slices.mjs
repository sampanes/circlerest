// Run with node tests/slices.mjs. No browser or server required.
import assert from 'node:assert/strict';
import { S, DT, resetRun, update, wait, choose } from '../tools/bot.mjs';
import { TARGET, earn } from '../js/game/pi.js';
import { slice, boost, rim, toll, haste, ROLL, BREATHER, SHIELD, AEGIS, rest, crack, mend } from '../js/game/scaling.js';
import { continueRun, endRun, rebuild } from '../js/game/run.js';
import { wave } from '../js/game/effects.js';
import { hurt } from '../js/game/rules.js';
import { hitsTaken, pack, unpack } from '../js/game/receipt.js';
import { offer, found, buildOf } from '../js/world/powers.js';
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
// With no shield up, the touch ends the streak and the newest Slice goes with the form, onto the pile of lost powers.
S.p.inv = 0;
const was = S.form;
hurt();
assert.deepEqual([S.streak, S.rolling, S.fell, S.lost.length, S.form], [0, false, true, 1, was - 1]);
near(S.build.slice, total -= slice(ROLL));
// The rim filled with no other touch gives that Slice back as it was, and still deals the new power: two forms at once.
level();
assert.equal(S.mode, 'choosing');                   // the choice is back
assert.deepEqual([S.form, S.powers.length, S.fell, S.lost.length, S.back], [was + 1, was, false, 0, null]);
near(S.build.slice, total += slice(ROLL));          // worth what it was
assert.equal(S.streak, 0);                          // the streak is not won back
assert.ok(S.offers[0].text.includes(adds(0)));
pick(0);
near(S.build.slice, total += slice(0));
hurt();
assert.equal(S.streak, 0);
near(S.build.slice, total -= slice(0));

// Any other power ends the streak too. A Shield is good for two hits.
level(); pick(0); level(); pick(0);                 // the first rim also wins the newest Slice back
assert.equal(S.streak, 2);
total += 2 * slice(0) + slice(1);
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
// Past the sixth Polygon the stretch shortens, so a taller stack of Slices still brings the next one closer. It never goes under twelve seconds.
assert.deepEqual([0, 6, 7, 9, 12, 40].map(rest), [30, 30, 27, 21, 12, 12]);
// What a touch breaks and what a mend takes both grow with the Polygons.
assert.deepEqual([0, 2, 3, 5, 6, 9].map(crack), [1, 1, 2, 2, 3, 4]);
assert.deepEqual([0, 1, 9].map(mend), [3, 4, 12]);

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
// Two went, and the full rim gives back only one of them: the card asks which, then deals the new power. The other stays lost.
level();
assert.equal(S.mode, 'choosing');
assert.deepEqual([S.offers.length, S.back.length, S.lost.length], [2, 2, 2]);
wait(400); choose(2);                               // there is no third card
assert.equal(S.back.length, 2);
choose(1);
assert.deepEqual([S.mode, S.back, S.lost.length, S.form, S.powers.length], ['choosing', null, 1, forms, forms - 1]);
choose(0);                                          // too soon after the card changed: a second press meant for the first card picks nothing
assert.equal(S.powers.length, forms - 1);
pick(0);
assert.deepEqual([S.form, S.powers.length, S.fell], [forms, forms, false]);
level();                                            // the next rim, with no touch since, is an ordinary one
assert.deepEqual([S.back, S.lost.length], [null, 1]);
pick(0);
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

// Played through the rim itself: a touch at circlerer, the rim filled at its full price, and the power is back with a new one beside it.
resetRun(7);
S.mode = 'playing';
const feed = v => { S.p.inv = 1e9; S.foes.length = 0; S.bits.length = 0; S.bits.push({ x: S.p.x, y: S.p.y, r: 10, val: v / S.build.worth, life: 10, age: 1 }); update(DT); };
const ripen = () => { for (let i = 0; i < 60 && S.mode === 'playing' && S.pending > 0; i++) { S.p.inv = 1e9; S.foes.length = 0; S.bits.length = 0; update(DT); } };
const grown = () => { ripen(); if (S.mode === 'choosing') { wait(400); choose(0); } };
feed(rim(0) + 0.01); grown(); feed(rim(1) + 0.01); grown();
assert.deepEqual([S.form, S.topForm], [2, 2]);
const second = S.powers[1];
S.shields = 0; hurt();
assert.deepEqual([S.form, S.topForm, S.fell], [1, 2, true]);
assert.deepEqual(S.lost, [second]);
feed(rim(1) - 1);
assert.equal(S.form, 1);                            // the rim asks what it always asks
feed(1.01); ripen();
assert.equal(S.mode, 'choosing');
assert.deepEqual([S.form, S.powers.length, S.lost.length, S.fell], [3, 2, 0, false]);
assert.equal(S.powers[1], second);                  // the very power, with the numbers it rolled
wait(400); choose(0);
assert.deepEqual([S.mode, S.form, S.powers.length, S.topForm], ['playing', 3, 3, 3]);
feed(rim(3) - 1);
assert.equal(S.form, 3);
feed(1.01); grown();
assert.deepEqual([S.form, S.powers.length], [4, 4]);   // an ordinary rim again: one form

// What can come back: the newest three the build can carry, no two alike. A Quicker ripple cannot while the Ripple is lost too.
resetRun(7);
S.mode = 'playing';
const kit = id => kits.find(k => k.id === id), on = () => found(S.lost, S.build).map(f => [f.pw.id, f.down]);
S.powers = ['moon', 'ripple', 'quick', 'pull'].map(kit); S.form = 4; rebuild();
hurt(); hurt(); hurt();
assert.deepEqual(ids(S.lost), ['pull', 'quick', 'ripple']);
assert.deepEqual(on(), [['ripple', 0], ['pull', 2]]);
level();
assert.deepEqual([S.mode, ids(S.offers)], ['choosing', ['ripple', 'pull']]);
wait(400); choose(0);
assert.deepEqual([ids(S.powers), ids(S.lost), S.form], [['moon', 'ripple'], ['pull', 'quick'], 3]);
pick(0);
const newest = S.powers.at(-1).id;
hurt();                                             // with the Ripple held again, its Quicker ripple can come back as well
assert.deepEqual(on(), [[newest, 0], ['quick', 1], ['pull', 2]]);
S.lost.push(kit('pull'), kit('pull'));              // three alike on top are one choice, not three
assert.deepEqual(on(), [['pull', 0], [newest, 2], ['quick', 3]]);
S.powers.push(kit('pull')); rebuild();              // and a kit filled another way since has no room for the old one
assert.deepEqual(on(), [[newest, 2], ['quick', 3]]);
console.log('Slice offers, streaks, rolling, the multiplier, shields, the toll, the rim, winning a power back, ending a run and the breather passed.');
