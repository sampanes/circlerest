import { TAU, clamp } from '../lib/math.js';
import { pick, span, weighted } from '../lib/random.js';
import { A } from '../config.js';
import { GENES } from '../world/bestiary.js';
import { S } from '../state.js';
import { toast } from '../ui/hud.js';
import { sendGold } from './polygon.js';
import { swarm, heavy, haste } from './scaling.js';

/* ---------- the director: spends a threat budget that rises and falls like breathing ---------- */
function spawnBit() {
  const p = S.p, R = S.rng; let x, y, n = 0;
  do { const a = R() * TAU, r = 430 * Math.sqrt(R()); x = Math.cos(a) * r; y = Math.sin(a) * r; }
  while (Math.hypot(x - p.x, y - p.y) < 130 && ++n < 8);
  S.bits.push({ x, y, r: 10, val: 1, life: 10, age: 0 });
}
const toward = (ang, x, y) => Math.atan2(y - Math.sin(ang) * A, x - Math.cos(ang) * A);
const speedOf = (sp, d) => Math.min(GENES[sp.gene].cap * sp.elite, sp.v0 + GENES[sp.gene].gain * d) * haste(S.crowns);
const arrived = () => S.world.species.filter(sp => S.t >= sp.since[0] || S.form >= sp.since[1]);
function foe(sp, ang, dir, speed, warn, hp = 1) {          // enters from the rim at angle ang, heading dir, after a warning
  if (!sp.seen) { sp.seen = true; if (sp.index) toast(`New corners: ${sp.name}.`); }
  S.foes.push({
    sp, size: sp.size, ang, dir, speed, state: 'warn', t: warn, age: 0, hp, full: hp, safe: 0, phase: 0, bounces: sp.bounces, free: false,
    x: Math.cos(ang) * (A + sp.size), y: Math.sin(ang) * (A + sp.size), vx: Math.cos(dir) * speed, vy: Math.sin(dir) * speed,
    rot: sp.spin ? S.rng() * TAU : dir + Math.PI / 2,
  });
}
function single(sp, d) {
  const R = S.rng, p = S.p, a = R() * TAU, near = (x, y, j) => toward(a, x + span(R, -j, j), y + span(R, -j, j));
  const dir = sp.gene === 'bounce' ? near(0, 0, 200) : sp.gene === 'dart' && R() < 0.25 ? near(0, 0, 250) : near(p.x, p.y, sp.gene === 'weave' ? 80 : 50);
  foe(sp, a, dir, speedOf(sp, d), GENES[sp.gene].warn);
}
function formation(budget, d) {                    // a layout, an aim and a rhythm, drawn at random and filled with one kind of corner
  const R = S.rng, p = S.p, sp = pick(R, arrived()), many = sp.gene === 'dart' || sp.gene === 'weave';
  const n = clamp(Math.round(budget / sp.cost), 2, many ? 10 : sp.gene === 'seek' ? 5 : 3);
  const layout = many ? pick(R, ['arc', 'ring', 'pair', 'rain']) : 'ring';
  const aimAt = !many ? 'you' : layout === 'rain' ? 'across' : pick(R, ['centre', 'you', 'chord']);
  const sweep = R() < 0.5 ? span(R, 0.1, 0.2) : 0, a0 = R() * TAU, fan = span(R, 0.5, 1.6), side = R() < 0.5 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1) - 0.5;
    const ang = layout === 'arc' ? a0 + u * fan : layout === 'ring' ? a0 + i * TAU / n
      : layout === 'pair' ? a0 + (i % 2) * Math.PI + (Math.floor(i / 2) - (n - 2) / 4) * 0.14 : a0 + u * 1.9;
    const dir = aimAt === 'you' ? toward(ang, p.x, p.y) : aimAt === 'across' ? a0 + Math.PI : toward(ang, 0, 0) + (aimAt === 'chord' ? 0.4 * side : 0);
    foe(sp, ang, dir, speedOf(sp, d) * 0.9, 0.8 + i * sweep);
  }
}
function sendHeavy(dt) {
  const h = heavy(Math.min(19, Math.max(5, S.form)) + Math.min(10, S.crowns)), sp = S.world.heavy;
  if (!h || (S.next.heavy -= dt) > 0) return;
  S.next.heavy = h.every;
  if (S.foes.reduce((n, e) => n + (e.sp === sp), 0) >= h.most) return;
  const a = S.rng() * TAU;
  foe(sp, a, toward(a, S.p.x, S.p.y), h.speed * haste(S.crowns), 1.2, h.hp);
}
function direct(dt) {
  const n = S.next, R = S.rng, w = S.world, d = Math.min(24, S.t / 70 + S.form * 0.3) + Math.min(12, S.crowns);
  if ((n.bit -= dt) <= 0) { n.bit = span(R, 0.9, 1.5); if (S.bits.length < 8) spawnBit(); }
  const crowd = swarm(S.form);
  if (S.boss) return;
  if (S.score >= 1000000) {
    if (!n.purple) { n.purple = true; toast('Purple corners take multiple hits.'); }
    sendHeavy(dt);
  }
  sendGold(dt);
  const rate = crowd * (0.55 + 0.5 * d) * (1 + 0.4 * Math.sin(S.t * TAU / w.period + w.phase));
  S.pot = Math.min(6 * crowd, S.pot + rate * dt);
  if (S.t > 18) S.wavePot += rate / crowd * 0.5 * dt;
  if ((n.spawn -= dt) <= 0) {
    n.spawn = span(R, 0.25, 0.75) / crowd;
    const seekers = S.foes.reduce((c, e) => c + (e.sp.gene === 'seek' && !e.sp.heavy), 0);
    const pool = arrived().filter(sp => sp.cost <= S.pot && (sp.gene !== 'seek' || seekers < 8));
    if (pool.length && S.foes.length < 32 + 16 * crowd) { const sp = weighted(R, pool, k => 1 / k.cost); S.pot -= sp.cost; single(sp, d); }
  }
  if (S.wavePot >= n.waveCost && S.foes.length < 108) { S.wavePot -= n.waveCost; formation(n.waveCost, d); n.waveCost = span(R, 4, 8) + Math.min(6, d * 1.5); }
}

export { spawnBit, direct };
