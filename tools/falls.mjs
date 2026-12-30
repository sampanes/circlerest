// What happens after a touch gets through: how long the form takes to win back, and how often a second touch lands first.
// This is what REGAIN in js/game/scaling.js moves. Usage: node tools/falls.mjs [runs] [minutes] [sharp|average|sloppy]
// The bot takes a Shield whenever it has none and Slices otherwise, as "guarded" does in pace.mjs.
import { S, DT, wait, steer, aim, resetRun, choose, update, castRipple } from './bot.mjs';
import { mulberry32 } from '../js/lib/random.js';
import { continueRun } from '../js/game/run.js';
import { REGAIN } from '../js/game/scaling.js';

const PLAN = ['moon', 'ripple', 'reflex', 'moon2', 'echo', 'counter', 'halo', 'quick', 'pull', 'worth', 'big', 'wide'];
const SKILLS = { sharp: [6, 0], average: [15, 40], sloppy: [21, 70] };   // frames between decisions, and how far off they land, as in builds.mjs
const skill = process.argv[4] in SKILLS ? process.argv[4] : 'average', [every, miss] = SKILLS[skill];
const runs = +process.argv[2] || 8, limit = 60 * (+process.argv[3] || 25);
const clock = t => Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '-';
const mid = a => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : NaN;
const BANDS = [[0, 5, 'forms 1 to 5'], [6, 19, 'forms 6 to 19'], [20, Infinity, 'forms 20 and up']];

function play(seed) {
  resetRun(seed); S.mode = 'playing';
  const R = mulberry32(seed * 7919 + 13), falls = [];
  let open = null, first = Infinity;                 // a fall stays open until the form it started from is held again
  for (let i = 0; S.t < limit; i++) {
    wait(1000 * DT);
    if (S.mode === 'victory') { first = Math.min(first, S.t); wait(800); continueRun(); continue; }
    if (S.mode === 'choosing') {
      wait(400);
      const id = S.shields ? 'pi' : 'shield', rank = S.offers.map(o => o.id === id ? -1 : o.id === 'pi' ? 100 : PLAN.includes(o.id) ? PLAN.indexOf(o.id) : 99);
      choose(S.reward ? 0 : rank.indexOf(Math.min(...rank))); continue;
    }
    if (S.mode !== 'playing') break;
    if (i % every === 0) { steer(); if (miss) aim(S.p.tx + (R() - 0.5) * 2 * miss, S.p.ty + (R() - 0.5) * 2 * miss); if (S.foes.some(e => e.state === 'live' && Math.hypot(e.x - S.p.x, e.y - S.p.y) < (S.boss ? 420 : 200))) castRipple(); }
    const form = S.form;
    update(DT);
    if (S.form < form || S.mode === 'dying') {
      if (open) open.again++; else falls.push(open = { from: form, t0: S.t, again: 0, back: NaN, died: false });
      if (S.mode === 'dying') { open.died = true; break; }
    } else if (open && S.form >= open.from && S.pending <= 0) { open.back = S.t - open.t0; open = null; }
  }
  return { falls, lived: S.t, dead: S.mode === 'dying', crowns: S.crowns, first };
}
const all = Array.from({ length: runs }, (_, i) => play(1 + i)), dead = all.filter(r => r.dead), pct = (a, b) => `${Math.round(a.length / b.length * 100)}%`;
console.log(`${skill}, ${runs} arenas of ${limit / 60} minutes, a form held before asking for ${Math.round(REGAIN * 100)}% of its rim`);
console.log(`${dead.length} of ${runs} cornered${dead.length ? ` (median ${clock(mid(dead.map(r => r.lived)))})` : ''}; first Polygon at a median ${clock(mid(all.map(r => r.first)))}; ${mid(all.map(r => r.crowns))} Polygons at the median`);
for (const [lo, hi, label] of BANDS) {
  const f = all.flatMap(r => r.falls).filter(x => x.from >= lo && x.from <= hi), clean = f.filter(x => !x.again && !x.died);
  console.log(f.length ? `   ${label}: ${f.length} falls. ${pct(clean, f)} won back before another touch, ${pct(f.filter(x => x.again && !x.died), f)} took another first, ${pct(f.filter(x => x.died), f)} ended the run. Back in a median ${mid(f.filter(x => x.back >= 0).map(x => x.back)).toFixed(1)} s`
    : `   ${label}: no touch got through`);
}
process.exit(0);
