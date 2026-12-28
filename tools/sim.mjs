// Plays the real game rules with bots, no browser. Usage: node tools/sim.mjs [runs] [first seed] [-v]
// dodge: dodges and collects throughout. idle N: the same until form N, then never moves again.
const fake = () => new Proxy(function () {}, { get: (t, k) => k === 'children' ? [] : k === Symbol.toPrimitive ? () => '' : k in t ? t[k] : fake(), set: () => true, apply: () => fake() });
let clock = 0;
Object.assign(globalThis, { document: { getElementById: fake, querySelector: fake, createElement: fake }, matchMedia: () => ({ matches: false }),
  location: { search: '', origin: '', pathname: '' }, history: { replaceState() {} }, setTimeout: () => 0, clearTimeout() {} });
performance.now = () => clock;
const { S } = await import('../js/state.js');
const { A } = await import('../js/config.js');
const { resetRun, choose } = await import('../js/game/run.js');
const { update } = await import('../js/game/update.js');
const { castRipple } = await import('../js/game/rules.js');
const { aim } = await import('../js/game/effects.js');

const DT = 1 / 60, LIMIT = 3600;
function steer() {                                 // look a little ahead in 16 directions, and take the best of them
  const p = S.p, live = S.foes.filter(e => e.state === 'live' && Math.hypot(e.x - p.x, e.y - p.y) < 420);
  let best = -Infinity, bx = 0, by = 0;
  for (let i = 0; i <= 16; i++) {
    const a = i * Math.PI / 8, d = i ? 110 : 0, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (Math.hypot(x, y) > A - p.r) continue;
    let v = -Math.hypot(x, y) / 900;
    for (const e of live) for (const u of [0.12, 0.3, 0.5]) {
      const gap = Math.hypot(e.x + e.vx * u - (p.x + (x - p.x) * Math.min(1, u * 5)), e.y + e.vy * u - (p.y + (y - p.y) * Math.min(1, u * 5))) - p.r - e.size;
      v -= gap < 8 ? 20 : gap < 90 ? (90 - gap) / 40 : 0;
    }
    for (const b of S.bits) v += 60 / (60 + Math.hypot(b.x - x, b.y - y));
    if (v > best) { best = v; bx = x; by = y; }
  }
  aim(bx, by);
}
const bands = [4, 8, 12, 16, 20, 99].map(top => ({ top, t: 0, burst: 0, felled: 0, byHeavy: 0, byOther: 0 })), burst = new WeakSet();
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
    clock += 1000 * DT;
    if (S.mode === 'choosing') {
      clock += 400;
      const shield = S.offers.findIndex(o => o.id === 'shield'); choose(shield < 0 ? 0 : shield); continue;
    }
    if (!still && S.form >= idleFrom) still = S.t;
    if (still) { aim(S.p.x, S.p.y); castRipple(); } else if (i % 6 === 0) { steer(); if (S.foes.some(e => e.state === 'live' && Math.hypot(e.x - S.p.x, e.y - S.p.y) < 200)) castRipple(); }
    const hits = S.log.filter(e => e.what < 3).length; update(DT); tally(hits); heavies = Math.max(heavies, S.foes.filter(e => e.sp.heavy).length); crowd = Math.max(crowd, S.foes.length);
  }
  return { t: S.t, score: S.score, top: S.topForm, won: S.won, still, heavies, crowd };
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
