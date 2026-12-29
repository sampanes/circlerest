// Plays the real game rules with bots, no browser. Usage: node tools/sim.mjs [runs] [first seed] [-v]
// dodge: dodges and collects throughout. idle N: the same until form N, then never moves again.
import { S, DT, LIMIT, wait, steer, aim, resetRun, choose, update, castRipple } from './bot.mjs';

const bands = [4, 8, 12, 16, 20, Infinity].map(top => ({ top, t: 0, burst: 0, felled: 0, byHeavy: 0, byOther: 0 })), burst = new WeakSet();
function tally(before) {                           // what died, and what did the hitting, by form
  const b = bands.find(x => S.form < x.top); b.t += DT;
  for (const e of S.foes) if (e.state === 'rounding' && !burst.has(e)) { burst.add(e); if (e.sp.heavy) b.felled++; else b.burst++; }
  if (S.log.filter(e => e.what < 3).length + (S.mode === 'dying' && !S.won) === before) return;
  const near = S.foes.filter(e => e.state === 'live').sort((x, y) => Math.hypot(x.x - S.p.x, x.y - S.p.y) - x.size - Math.hypot(y.x - S.p.x, y.y - S.p.y) + y.size)[0];
  if (near?.sp.heavy) b.byHeavy++; else b.byOther++;
}
function play(seed, idleFrom) {
  resetRun(seed); S.mode = 'playing'; let still = 0, i = 0, heavies = 0, crowd = 0;
  for (; S.t < LIMIT && (S.mode === 'playing' || S.mode === 'choosing'); i++) {
    wait(1000 * DT);
    if (S.mode === 'choosing') {
      wait(400);
      const shield = S.offers.findIndex(o => o.id === 'shield'); choose(shield < 0 ? 0 : shield); continue;
    }
    if (!still && S.form >= idleFrom) still = S.t;
    if (still) { aim(S.p.x, S.p.y); castRipple(); } else if (i % 6 === 0) { steer(); if (S.foes.some(e => e.state === 'live' && Math.hypot(e.x - S.p.x, e.y - S.p.y) < 200)) castRipple(); }
    const hits = S.log.filter(e => e.what < 3).length; update(DT); tally(hits); heavies = Math.max(heavies, S.foes.filter(e => e.sp.heavy).length); crowd = Math.max(crowd, S.foes.length);
  }
  return { t: S.t, score: S.score, top: S.topForm, won: S.crowns > 0, still, heavies, crowd };
}
const runs = +process.argv[2] || 12, first = +process.argv[3] || 1, clockText = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const verbose = process.argv.includes('-v');
for (const [name, from] of [['dodge', Infinity], ['idle 8', 8], ['idle 12', 12], ['idle 16', 16], ['idle 20', 20]]) {
  const all = Array.from({ length: runs }, (_, i) => play(first + i, from)), mid = f => all.map(f).sort((a, b) => a - b)[runs >> 1];
  console.log(`${name}: won ${all.filter(r => r.won).length}/${runs}, median ${clockText(mid(r => r.t))}, form ${mid(r => r.top)}, score ${Math.round(mid(r => r.score))}, most at once: ${mid(r => r.crowd)} corners, ${mid(r => r.heavies)} heavy`);
  for (const b of bands) if (b.t > 60) console.log(`   below form ${b.top}: per minute, ${Math.round(b.burst / b.t * 60)} ordinary and ${(b.felled / b.t * 60).toFixed(1)} heavy rounded off; hits taken from ordinary ${(b.byOther / b.t * 60).toFixed(1)}, heavy ${(b.byHeavy / b.t * 60).toFixed(1)}`);
  for (const b of bands) b.t = b.burst = b.felled = b.byHeavy = b.byOther = 0;
  if (from < 99) console.log(`   stood still for a median ${clockText(mid(r => r.t - (r.still || r.t)))}`);
  if (verbose) for (const r of all) console.log(`  ${r.won ? 'won ' : r.t >= LIMIT ? 'TIMEOUT' : 'died'} ${clockText(r.t)} form ${r.top} score ${Math.round(r.score)}`);
}
process.exit(0);
