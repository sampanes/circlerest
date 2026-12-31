// How a long run goes: when the Polygons fall, how often a form comes, how often a corner gets through, and what ends it.
// Usage: node tools/pace.mjs [runs] [minutes] [sharp|average|sloppy]
// slices: takes every Slice it is offered and never a Shield. guarded: a Shield whenever it has none left, Slices otherwise.
// shields: never takes a Slice, so its pace is the game's pace with no multiplier.
// Every one of them takes an Aegis for its prize when it is down to three shields or fewer, and otherwise Impact and Twin moons in turn.
import { S, DT, wait, steer, aim, resetRun, choose, update, castRipple } from './bot.mjs';
import { mulberry32 } from '../js/lib/random.js';
import { continueRun } from '../js/game/run.js';

const PLAN = ['moon', 'ripple', 'reflex', 'moon2', 'echo', 'counter', 'halo', 'quick', 'pull', 'worth', 'big', 'wide'];   // the mixed build from builds.mjs
const POLICY = { slices: () => 'pi', guarded: () => S.shields ? 'pi' : 'shield', shields: () => 'shield' };
const SKILLS = { sharp: [6, 0], average: [15, 40], sloppy: [21, 70] };   // frames between decisions, and how far off they land, as in builds.mjs
const skill = process.argv[4] in SKILLS ? process.argv[4] : 'sharp', [every, miss] = SKILLS[skill];
const runs = +process.argv[2] || 6, limit = 60 * (+process.argv[3] || 30), SHOW = [1, 2, 3, 5, 10, 20];
const clock = t => Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '-';
const mid = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : NaN;
function play(seed, want) {
  resetRun(seed); S.mode = 'playing';
  const R = mulberry32(seed * 7919 + 13);
  const r = { at: [], drafts: 0, touches: 0, through: 0, ups: 0, since: null, top: 1 };
  let turn = 0;
  const prize = () => S.offers.findIndex(o => o.id === (S.shields <= 3 ? 'aegis' : ['impact', 'twin'][turn++ % 2]));
  for (let i = 0, seen = 0, hit = -9; S.t < limit; i++) {
    wait(1000 * DT);
    if (S.mode === 'victory') { r.at[S.crowns] = S.t; wait(800); continueRun(); continue; }   // always rolls on
    if (S.mode === 'choosing') {
      wait(400);
      if (!S.reward && S.offers[0].id === 'pi') { r.drafts++; r.since ??= S.t; }
      const id = want(), rank = S.offers.map(o => o.id === id ? -1 : o.id === 'pi' ? 100 : PLAN.includes(o.id) ? PLAN.indexOf(o.id) : 99);
      choose(S.reward ? prize() : rank.indexOf(Math.min(...rank))); continue;
    }
    if (S.mode !== 'playing') break;
    if (i % every === 0) { steer(); if (miss) aim(S.p.tx + (R() - 0.5) * 2 * miss, S.p.ty + (R() - 0.5) * 2 * miss); if (S.foes.some(e => e.state === 'live' && Math.hypot(e.x - S.p.x, e.y - S.p.y) < (S.boss ? 420 : 200))) castRipple(); }
    const form = S.form;
    update(DT);
    if (r.since !== null && S.form > form) r.ups++;
    for (; seen < S.log.length; seen++) {
      const e = S.log[seen];
      if (e.what < 3 && r.since !== null && e.t !== hit) { hit = e.t; r.touches++; if (e.what !== 1) r.through++; }   // one touch can cost several forms
    }
    r.top = Math.max(r.top, S.build.slice);
  }
  const late = (S.t - (r.since ?? S.t)) / 60 || 1;
  return { ...r, lived: S.t, dead: S.mode !== 'playing', crowns: S.crowns, form: S.form, drafts: r.drafts / late, touches: r.touches / late, through: r.through / late, pace: late * 60 / (r.ups || 1), mult: S.build.slice };
}
console.log(`skill: ${skill} (a decision every ${every} frames, landing up to ${miss} off)`);
for (const [name, want] of Object.entries(POLICY)) {
  const all = Array.from({ length: runs }, (_, i) => play(1 + i, want)), m = f => mid(all.map(f)), dead = all.filter(r => r.dead);
  console.log(`${name}: Polygons rounded at a median ` + SHOW.map(n => `${n}: ${clock(m(r => r.at[n] ?? Infinity))}`).join(', '));
  const live = all.filter(r => !r.dead);
  console.log(`   ${dead.length} of ${runs} cornered` + (dead.length ? `: ${dead.sort((a, b) => a.lived - b.lived).map(r => `${clock(r.lived)} after ${r.crowns}`).join(', ')} Polygons` : '')   // each one: a median hides runs that end before any Polygon
    + (live.length ? `; the rest had ${mid(live.map(r => r.crowns))} Polygons and ${mid(live.map(r => r.form))} forms at ${clock(limit)}` : ''));
  console.log(`   once the kits run dry (median ${clock(m(r => r.since ?? Infinity))}): a form every ${m(r => r.pace).toFixed(1)} s, ${m(r => r.drafts).toFixed(1)} drafts and ${m(r => r.touches).toFixed(1)} touches a minute (${m(r => r.through).toFixed(1)} got through); multiplier ×${m(r => r.mult).toFixed(1)} at the end, ×${m(r => r.top).toFixed(1)} at most`);
}
process.exit(0);
