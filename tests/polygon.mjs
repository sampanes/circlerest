// Run with node tests/polygon.mjs. No browser or server required.
import assert from 'node:assert/strict';
import { S, DT, resetRun, update, wait, choose, castRipple } from '../tools/bot.mjs';
import { TARGET } from '../js/game/pi.js';
import { continueRun, finishRun, rebuild } from '../js/game/run.js';
import { wave } from '../js/game/effects.js';
import { hurt } from '../js/game/rules.js';
import { levels, crownsOf, pack, unpack } from '../js/game/receipt.js';

resetRun(45);
S.mode = 'playing';
S.p.inv = 100;
S.next.heavy = 0;
S.score = 999999;
update(DT);
assert.equal(S.foes.some(e => e.sp.heavy), false);
S.score++;
update(DT);
assert.ok(S.foes.some(e => e.sp.heavy));
S.score = 2000000;
for (const kind of ['Charger', 'Splitter', 'Reflector', 'Guardian']) {
  S.foes.length = 0;
  S.next.gold = 0;
  update(DT);
  const elite = S.foes.find(e => e.sp.gold);
  assert.equal(elite.sp.kind, kind);
  elite.state = 'live';
  if (kind === 'Charger') {
    elite.cooldown = 0;
    update(DT);
    assert.ok(elite.wind > 0);
  }
  if (kind === 'Splitter') {
    wave(1100, 0.7, Infinity);
    S.waves.at(-1).r0 = 1100;
    update(DT);
    assert.equal(S.foes.filter(e => e.sp.kind === 'Shard').length, 7);
  }
}
S.waves.length = 0;
S.score = TARGET;
update(DT);
assert.equal(S.foes.length, 1);
castRipple();
assert.equal(S.waves.length, 1);
const first = S.boss.full;
for (let lap = 1; lap <= 4; lap++) {
  if (lap > 1) {
    S.score = lap * TARGET;
    update(DT);
    assert.ok(S.boss.full > first);
  }
  for (let sides = 8; sides >= 3; sides--) {
    assert.equal(S.boss.sp.sides, sides);
    for (let i = 0; i < 20 && S.boss.sp.sides === sides && S.boss.state === 'live'; i++) {
      S.boss.safe = 0;
      wave(1100, 0.7);
      S.waves.at(-1).r0 = 1100;
      update(DT);
    }
  }
  assert.equal(S.boss.state, 'rounding');
  for (let i = 0; i < 80 && S.mode === 'playing'; i++) update(DT);
  assert.equal(S.mode, 'victory');                               // the choice to stop comes first, before any prize is dealt
  assert.ok(S.reward && !S.offers);
  assert.deepEqual([S.crowns, S.relics.length], [lap, lap - 1]);
  continueRun(); finishRun();
  assert.equal(S.mode, 'victory');                               // a press meant for the Polygon decides nothing
  wait(800);
  if (lap === 4) break;
  continueRun();                                                 // rolling on is what earns the prize
  assert.equal(S.mode, 'choosing');
  wait(400);
  choose(lap - 1);
  assert.deepEqual([S.mode, S.reward, S.relics.length], ['playing', false, lap]);
  S.next.boss = 0; S.p.inv = 100;                                // skip the breather between Polygons
}
assert.equal(S.shields, 5);
rebuild();
assert.equal(S.build.counter, 2);
finishRun();                                                     // stopping at the fourth Polygon's card: a win, with no fourth prize
assert.deepEqual([S.mode, S.won, S.crowns, S.relics.length], ['over', true, 4, 3]);
assert.equal(S.best, S.score);
const sent = unpack(pack(S.last), S.world.seed);
assert.ok(levels(sent).every(e => e.form === 0));
assert.deepEqual([sent.won, sent.owed, crownsOf(sent)], [true, true, 4]);
resetRun(45);
S.mode = 'playing';
assert.equal(S.crowns, 0);
assert.equal(S.build.counter, 0);
hurt();
assert.equal(S.mode, 'dying');
console.log('Tier gates, four elites, four Polygons, the choice before each prize, scoring, links and reset passed.');
