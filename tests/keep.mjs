// Run with node tests/keep.mjs. No browser or server required.
// What outlives the page: a run left open comes back exactly, the shelf keeps the best seven, and seals and GIFs are well formed.
import assert from 'node:assert/strict';
const box = new Map();
globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k) };
const { S, DT, wait, steer, resetRun, choose, update } = await import('../tools/bot.mjs');
const { begin, carryOn, endRun, die, tryBuild, challenge, openDraft } = await import('../js/game/run.js');
const { remember, keptRun, shelf, shelve } = await import('../js/storage.js');
const { story } = await import('../js/draw/seal.js');
const { gif } = await import('../js/lib/gif.js');
const { TARGET } = await import('../js/game/pi.js');
const { wave } = await import('../js/game/effects.js');
const { hurt } = await import('../js/game/rules.js');
const { found } = await import('../js/world/powers.js');

function play(seconds, stopAtDraft) {
  for (let i = 0; S.t < seconds || (stopAtDraft ? S.mode !== 'choosing' : S.mode !== 'playing' || S.pending > 0); i++) {
    wait(1000 * DT);
    if (S.mode === 'choosing') { wait(400); choose(i % 3); continue; }
    S.p.inv = 5; if (i % 6 === 0) steer();
    update(DT);
  }
}
const state = () => JSON.stringify([S.world.seed, Math.floor(S.t), Math.round(S.score), S.form, S.shields, S.streak, S.rolling, S.crowns, S.log, S.powers.map(p => [p.id, p.mods])]);

// Left between forms, a run comes back paused, with the same build and the same drafts still to come.
S.world = { seed: 5 }; begin(true); play(240);
remember();
const before = state();
S.form++; openDraft(); const promised = JSON.stringify(S.offers);
resetRun(1); S.mode = 'title';
assert.ok(carryOn());
assert.equal(S.mode, 'paused'); assert.equal(state(), before);
S.form++; openDraft(); assert.equal(JSON.stringify(S.offers), promised);

// Left with a draft open, the same draft opens again.
S.mode = 'title'; begin(false); play(150, true);
const cards = JSON.stringify(S.offers); remember();
resetRun(1); S.mode = 'title'; assert.ok(carryOn());
S.mode = 'playing'; for (let i = 0; i < 9 && S.mode === 'playing'; i++) { S.p.inv = 5; update(DT); }
assert.equal(S.mode, 'choosing'); assert.equal(JSON.stringify(S.offers), cards);

// Starting something else puts the run that was left open on the shelf.
wait(400); choose(0); remember();
const left = keptRun().rec, had = shelf().length;
begin(false);
assert.equal(keptRun(), null); assert.equal(shelf().length, had + 1);
assert.ok(shelf().some(r => r.seed === left.seed && r.score === left.score && r.quit));

// Left after a touch got through, a run comes back still owed its lost power, and the next full rim gives it back.
play(100); assert.ok(S.form > 2);
S.shields = 0; hurt();
assert.deepEqual([S.fell, S.lost.length], [true, 1]);
remember();
const owing = state(), pile = JSON.stringify(S.lost);
const fill = () => { S.mode = 'playing'; S.form++; S.pending = DT / 2; S.p.inv = 5; update(DT); assert.equal(S.mode, 'choosing'); };
const reopen = () => { resetRun(1); S.mode = 'title'; assert.ok(carryOn()); S.mode = 'playing'; for (let i = 0; i < 9 && S.mode === 'playing'; i++) { S.p.inv = 5; update(DT); } assert.equal(S.mode, 'choosing'); };
resetRun(1); S.mode = 'title'; assert.ok(carryOn());
assert.equal(state(), owing); assert.deepEqual([S.fell, JSON.stringify(S.lost)], [true, pile]);
fill();
assert.deepEqual([S.lost.length, S.fell, S.back], [0, false, null]); assert.equal(JSON.stringify([S.powers.at(-1)]), pile);
// Left on the card that follows, the power stays won and the same new ones are dealt.
const dealt = JSON.stringify(S.offers), regained = state(); remember();
reopen();
assert.equal(state(), regained); assert.deepEqual([JSON.stringify(S.offers), S.back, S.lost.length], [dealt, null, 0]);
wait(400); choose(0);
// Left on the card that asks which of two to take, the same card opens again, and the one not taken is still lost afterwards.
while (found(S.lost, S.build).length < 2) { assert.ok(S.form > 1); S.shields = 0; hurt(); }
fill();
const asked = JSON.stringify(S.offers), piled = S.lost.length; assert.equal(S.back.length, S.offers.length); remember();
reopen();
assert.deepEqual([JSON.stringify(S.offers), S.back.length, S.lost.length], [asked, JSON.parse(asked).length, piled]);
wait(400); choose(1);
assert.deepEqual([S.mode, S.back, S.lost.length], ['choosing', null, piled - 1]);
wait(400); choose(0);
assert.equal(S.mode, 'playing');

// Left at a Polygon's card, a run comes back to that card with the Polygon counted. Put away, it is a win.
play(60); S.score = TARGET; S.next.boss = 0;
for (let i = 0; i < 2000 && S.mode !== 'victory'; i++) {
  if (S.mode === 'choosing') { wait(400); choose(0); continue; }
  S.p.inv = 5; S.bits.length = 0;
  if (S.boss?.state === 'live') { S.boss.safe = 0; wave(1100, 0.7, Infinity); S.waves.at(-1).r0 = 1100; }
  update(DT);
}
assert.deepEqual([S.mode, S.crowns, S.relics.length], ['victory', 1, 0]);
const crowned = state();
resetRun(1); S.mode = 'title'; assert.ok(carryOn());
assert.deepEqual([S.mode, S.reward], ['paused', true]); assert.equal(state(), crowned);
S.mode = 'playing'; update(DT);
assert.equal(S.mode, 'victory');                    // the same choice, asked again
const round = keptRun().rec, rows0 = shelf().length;
begin(false);
assert.equal(shelf().length, rows0 + 1);
assert.ok(shelf().some(r => r.seed === round.seed && r.score === round.score && r.won && r.owed && !r.quit));

// A cornered run does not come back, but it is on the shelf, once.
play(60); S.score += 5e6; remember(); die();
assert.equal(keptRun(), null); assert.equal(shelf()[0].score, Math.round(S.score));
const n = shelf().length; S.mode = 'paused'; endRun(); assert.equal(shelf().length, n);

// A trial is neither kept nor shelved. A run you were sent sets a score to pass.
const sent = S.last, rows = JSON.stringify(shelf());
tryBuild(sent); S.score += 1e9; remember();
assert.equal(keptRun(), null); S.mode = 'paused'; endRun(); assert.equal(JSON.stringify(shelf()), rows);
challenge(sent); assert.deepEqual([S.rival, S.trial, S.score], [sent.score, false, 0]);

// The shelf holds seven, best first, and nothing that never got going.
for (let i = 1; i <= 12; i++) shelve({ seed: i, won: false, quit: false, t: 50, score: 1e7 + i, log: [{ what: 3, t: i, score: i }] });
assert.deepEqual(shelf().map(r => r.score - 1e7), [12, 11, 10, 9, 8, 7, 6]);
shelve({ seed: 99, won: false, quit: false, t: 5, score: 9e9, log: [] }); assert.equal(shelf().length, 7);
box.set('circlerest.shelf', '{"runs":[null,{"seed":1,"run":"junk"}]}'); assert.deepEqual(shelf(), []);
box.set('circlerest.run', '{"seed":1,"run":7}'); assert.equal(carryOn(), false);

// The seal tells the run in order and ends where the run did.
const told = story(sent);
assert.equal(told.at(-1).kind, 'end'); assert.equal(told.at(-1).score, sent.score);
assert.ok(told.every((p, i) => p.form >= 0 && p.mult >= 1 && (!i || p.t >= told[i - 1].t)));

// The GIF decodes back to what went in, through full dictionaries and unchanged pixels.
const w = 200, h = 150, ink = [[8, 16, 24], [240, 120, 40], [64, 200, 96], [248, 248, 248]], frames = [0, 1].map(f => {
  const d = new Uint8ClampedArray(w * h * 4); let x = 7;
  for (let i = 0; i < w * h; i++) { x = Math.imul(x, 1103515245) + 12345 >>> 0; const c = ink[f && i % 3 ? i % 4 : x >>> 16 & 3]; d.set([...c, 255], 4 * i); } return d; });
const out = gif(w, h, frames, [6, 300]);
assert.equal(String.fromCharCode(...out.slice(0, 6)), 'GIF89a'); assert.equal(out.at(-1), 0x3B);
let at = 13 + 768, count = 0; const seen = new Uint8Array(w * h);
while (out[at] !== 0x3B) {
  if (out[at] === 0x21) { at += 2; while (out[at]) at += out[at] + 1; at++; continue; }
  assert.equal(out[at], 0x2C); at += 10; assert.equal(out[at++], 8);
  const data = []; while (out[at]) { data.push(...out.slice(at + 1, at + 1 + out[at])); at += out[at] + 1; } at++;
  let bit = 0, size = 9, dict, prev; const px = [], read = () => { let v = 0; for (let i = 0; i < size; i++, bit++) v |= (data[bit >> 3] >> (bit & 7) & 1) << i; return v; };
  const clear = () => { dict = Array.from({ length: 258 }, (_, i) => [i]); size = 9; prev = null; };
  for (;;) { const c = read(); if (c === 256) { clear(); continue; } if (c === 257) break;
    const s = dict[c] ?? [...prev, prev[0]]; px.push(...s); if (prev && dict.length < 4096) dict.push([...prev, s[0]]); prev = s; if (dict.length === 1 << size && size < 12) size++; }
  assert.equal(px.length, w * h);
  px.forEach((p, i) => { if (p) seen[i] = p; assert.deepEqual([...out.slice(13 + 3 * seen[i], 16 + 3 * seen[i])], [...frames[count].slice(4 * i, 4 * i + 3)]); });
  count++;
}
assert.equal(count, 2);
console.log('Kept runs, powers still to win back, the shelf, seals and the GIF writer passed.');
