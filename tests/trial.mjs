// Run with node tests/trial.mjs. No browser or server required.
// A run link names the powers that were picked, not how strong each rolled. This plays real runs, with hits of every
// kind and two Polygons, and checks that the record alone gives back the exact build, and that a trial of it never counts.
import assert from 'node:assert/strict';
import { S, DT, wait, steer, resetRun, choose, update, castRipple } from '../tools/bot.mjs';
import { continueRun, finishRun, endRun, tryBuild } from '../js/game/run.js';
import { hurt } from '../js/game/rules.js';
import { wave } from '../js/game/effects.js';
import { TARGET } from '../js/game/pi.js';
import { DROPPED, ABSORBED, UNCHOSEN, PICKED, isReward, crownsOf, replay, pack, unpack } from '../js/game/receipt.js';
import { codeOf } from '../js/world/powers.js';

const shape = powers => powers.map(pw => [pw.id, pw.name, pw.mods]);
function play(seed, minutes, rewards) {
  resetRun(seed); S.mode = 'playing';
  let knock = 45, early = 2, owed = 0;
  for (let i = 0; S.t < 60 * minutes || S.pending > 0 || S.mode !== 'playing'; i++) {   // stop between forms, not in the half second before a draft
    wait(1000 * DT);
    if (S.mode === 'victory') { wait(800); continueRun(); continue; }
    if (S.mode === 'choosing') {
      wait(400);
      const want = S.offers.findIndex(o => o.id === (S.shields ? 'pi' : 'shield'));
      choose(S.reward ? rewards[S.crowns - 1] : Math.max(0, want)); continue;
    }
    assert.equal(S.mode, 'playing');
    if (!S.boss && S.crowns < rewards.length && S.t > 200 * (S.crowns + 1)) { S.score = Math.max(S.score, TARGET * (S.crowns + 1)); S.next.boss = 0; }
    if (S.boss?.state === 'live') { S.boss.safe = 0; wave(1100, 0.7, Infinity); S.waves.at(-1).r0 = 1100; }   // the fight itself is tested elsewhere
    if (i % 6 === 0) { steer(); if (S.foes.some(e => e.state === 'live' && Math.hypot(e.x - S.p.x, e.y - S.p.y) < 200)) castRipple(); }
    if (S.pending > 0 && early && S.form > 4 && !S.shields) { early--; hurt(); }   // a touch before the power is chosen
    else if (S.t > knock && !S.boss && S.pending <= 0 && S.form > 8) { knock = S.t + 37; owed = 2; }
    if (owed && !S.boss && S.pending <= 0) { owed--; hurt(); }                    // two in a row: the first may meet a shield, the second gets through
    S.p.inv = 5;                                                                  // only the staged touches land, so the run is the same every time
    update(DT);
  }
  const held = { powers: shape(S.powers), relics: [...S.relics], shields: S.shields, form: S.form };
  S.mode = 'paused'; endRun();
  assert.equal(S.mode, 'over');
  return held;
}

const kinds = new Set();
for (const [seed, minutes, rewards] of [[3, 9, [2, 1]], [11, 8, [0, 2]], [2024, 6, [1]]]) {
  const held = play(seed, minutes, rewards), rec = S.last;
  for (const e of rec.log) kinds.add(Math.min(e.what, PICKED));
  assert.equal(rec.log.filter(e => isReward(e.what)).length, rewards.length);
  assert.ok(held.form > 12, `seed ${seed} built something: ${held.form}`);

  // The record alone gives the build back: each power with its numbers, the permanent ones, the shields still up.
  for (const r of [rec, unpack(pack(rec), rec.seed)]) {
    const b = replay(r);
    assert.deepEqual(shape(b.powers), held.powers);
    assert.deepEqual(b.relics, held.relics);
    assert.equal(b.shields, held.shields);
  }

  // A trial picks that build up where the run ended, and never becomes a best.
  const sent = unpack(pack(rec), rec.seed), best = S.best;
  S.mode = 'review';
  tryBuild(sent);
  assert.deepEqual([S.mode, S.trial, S.form, S.crowns, S.shields, Math.round(S.score), S.t], ['playing', true, held.form, rewards.length, held.shields, sent.score, sent.t]);
  assert.deepEqual(shape(S.powers), held.powers);
  for (let i = 0; i < 400 && S.mode === 'playing'; i++) { S.p.inv = 1e9; S.bits.length = 0; update(DT); }
  assert.equal(S.mode, 'playing');
  S.score += 1e9;
  S.mode = 'paused'; endRun();
  assert.deepEqual([S.mode, S.best], ['over', best]);
}

assert.deepEqual([...kinds].sort(), [DROPPED, ABSORBED, UNCHOSEN, PICKED]);       // between them the runs met every kind of line

// A record that could not have happened gives nothing, and so does one from before the powers were recorded.
assert.equal(replay({ seed: 3, log: [{ what: PICKED + codeOf('echo'), t: 1, score: 1 }] }), null);
assert.equal(replay({ seed: 3, old: true, log: [] }), null);

// A run stopped at a Polygon's card is a win with one Polygon more than it has prizes. The link says so, and a trial knows it.
resetRun(3); S.mode = 'playing'; S.score = TARGET; S.next.boss = 0;
for (let i = 0; i < 900 && S.mode !== 'victory'; i++) {
  if (S.mode === 'choosing') { wait(400); choose(0); continue; }
  S.p.inv = 5; S.bits.length = 0;
  if (S.boss?.state === 'live') { S.boss.safe = 0; wave(1100, 0.7, Infinity); S.waves.at(-1).r0 = 1100; }
  update(DT);
}
assert.equal(S.mode, 'victory');
wait(800); finishRun();
const win = unpack(pack(S.last), S.last.seed);
assert.deepEqual([S.mode, win.won, win.owed, crownsOf(win), replay(win).relics.length], ['over', true, true, 1, 0]);
S.mode = 'review'; tryBuild(win);
assert.deepEqual([S.mode, S.trial, S.crowns, S.reward, S.relics.length], ['playing', true, 1, false, 0]);
resetRun(3);
assert.equal(S.trial, false);
console.log('Rebuilding a build from its record, and trials that never count, passed.');
