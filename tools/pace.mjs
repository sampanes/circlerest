// How soon the Polygons come, with and without Slices of pi. Usage: node tools/pace.mjs [runs] [minutes]
// slices: takes every Slice it is offered. shields: never takes one, so its pace is the game's pace with no multiplier.
import { S, DT, wait, steer, resetRun, choose, update, castRipple } from './bot.mjs';
import { continueRun } from '../js/game/run.js';

const PLAN = ['moon', 'ripple', 'reflex', 'moon2', 'echo', 'counter', 'halo', 'quick', 'pull', 'worth', 'big', 'wide'];   // the mixed build from builds.mjs
const runs = +process.argv[2] || 6, limit = 60 * (+process.argv[3] || 30), SHOW = [1, 2, 3, 5, 10, 20];
const clock = t => Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '-';
const mid = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : NaN;
function play(seed, want) {
  resetRun(seed); S.mode = 'playing';
  const r = { at: [], drafts: 0, touches: 0, since: null, top: 1 };
  for (let i = 0, seen = 0; S.t < limit; i++) {
    wait(1000 * DT);
    if (S.mode === 'victory') { r.at[S.crowns] = S.t; continueRun(); continue; }
    if (S.mode === 'choosing') {
      wait(400);
      if (!S.reward && S.offers[0].id === 'pi') { r.drafts++; r.since ??= S.t; }
      const rank = S.offers.map(o => o.id === want ? -1 : o.id === 'pi' ? 100 : PLAN.includes(o.id) ? PLAN.indexOf(o.id) : 99);
      choose(S.reward ? 0 : rank.indexOf(Math.min(...rank))); continue;
    }
    if (S.mode !== 'playing') break;
    if (i % 6 === 0) { steer(); if (S.foes.some(e => e.state === 'live' && Math.hypot(e.x - S.p.x, e.y - S.p.y) < (S.boss ? 420 : 200))) castRipple(); }
    update(DT);
    for (; seen < S.log.length; seen++) if (S.log[seen].what < 3 && r.since !== null) r.touches++;
    r.top = Math.max(r.top, S.build.slice);
  }
  const late = (S.t - (r.since ?? S.t)) / 60 || 1;
  return { ...r, lived: S.t, crowns: S.crowns, drafts: r.drafts / late, touches: r.touches / late, mult: S.build.slice };
}
for (const [name, want] of [['slices', 'pi'], ['shields', 'shield']]) {
  const all = Array.from({ length: runs }, (_, i) => play(1 + i, want)), m = f => mid(all.map(f));
  console.log(`${name}: Polygons rounded at a median ` + SHOW.map(n => `${n}: ${clock(m(r => r.at[n] ?? Infinity))}`).join(', ') + `; ${m(r => r.crowns)} in ${clock(m(r => r.lived))}`);
  console.log(`   once the kits run dry (median ${clock(m(r => r.since ?? Infinity))}): ${m(r => r.drafts).toFixed(1)} drafts and ${m(r => r.touches).toFixed(1)} touches a minute; multiplier ×${m(r => r.mult).toFixed(1)} at the end, ×${m(r => r.top).toFixed(1)} at most`);
}
process.exit(0);
