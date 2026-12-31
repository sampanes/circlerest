import { S } from '../state.js';
import { A } from '../config.js';
import { TAU } from '../lib/math.js';
import { toast, showForm } from '../ui/hud.js';
import { puff } from './effects.js';
import { introduction, pairing } from './hazards.js';
import { haste } from './scaling.js';

export const titles = ['Circler Than Pi', 'Twice as Round', 'Mathematically Unreasonable'];
export const title = n => titles[n - 1] || n + 'π and counting';
const edge = (e, angle, speed) => {
  e.vx = Math.cos(angle) * speed;
  e.vy = Math.sin(angle) * speed;
};
function gold(kind, x, y, size, sides, hp) {
  const sp = { gene: 'gold', kind, gold: true, heavy: true, sides, bit: 2, pts: 320, hit: 0.83, spin: 1 };
  const e = { sp, x, y, size, hp, full: hp, state: 'live', age: 0, safe: 0, t: 0,
    rot: 0, vx: 0, vy: 0, cooldown: 1.4, wind: 0, dash: 0 };
  S.foes.push(e);
  return e;
}
export function startBoss() {
  S.foes.length = 0;
  S.hazard = null;
  S.next.mark = S.t + 1.25;
  S.next.pattern = 0; S.next.goldMark = null;
  const a = Math.atan2(-S.p.y, -S.p.x);
  const hp = 5 + 2 * S.crowns;
  S.boss = gold('Polygon', 300 * Math.cos(a), 300 * Math.sin(a), 105, 8, hp);
  S.boss.sp.hit = 0.77;
  S.p.inv = Math.max(S.p.inv, 2);
  S.p.cd = 0;
  showForm();
  toast(introduction() + (S.crowns ? '' : ' Tap or Space to ripple.'), pairing() ? 3400 : 2400, 1);   // two names and a longer line to read
}
export function sendGold(dt) {
  if (S.score < 2000000 || (S.next.gold -= dt) > 0) return;
  if (S.foes.filter(e => e.sp.gold).length >= Math.min(5, 2 + S.crowns)) return;
  const types = ['Charger', 'Splitter', 'Reflector', 'Guardian'];
  const i = S.next.elites++ % types.length, a = S.rng() * TAU;
  const e = gold(types[i], 440 * Math.cos(a), 440 * Math.sin(a), 42, [3, 4, 5, 6][i], 10 + Math.ceil(1.5 * S.crowns));
  e.cooldown = 0.35;
  Object.assign(e, { state: 'warn', ang: a, t: 1.2 });
  S.next.gold = Math.max(4, 11 - S.crowns);
  if (S.next.elites <= 4) toast(['Dodge the gold stripe even if the charger falls.', 'Splitters mark a blast zone and burst into shards.',
    'Reflectors mark a ring and deflect moons.', 'Guardians shield reds and mark a cross.'][i], 4000, 1);
}
function volley(e, count, spread = TAU) {
  const dir = Math.atan2(S.p.y - e.y, S.p.x - e.x);
  for (let i = 0; i < count; i++) {
    const shard = gold('Shard', e.x, e.y, 17, 3, 1);
    Object.assign(shard.sp, { gold: false, heavy: false, gene: 'dart', bit: 1, pts: 12 });
    edge(shard, dir + spread * (i / count - 0.5), (205 + Math.min(135, S.crowns * 15)) * haste(S.crowns));
  }
}
export function breakSide(e) {
  if (e.sp.kind === 'Splitter') volley(e, 7);
  if (e !== S.boss || e.sp.sides === 3) return false;
  e.sp.sides--;
  e.size -= 6;
  e.sp.hit = Math.cos(Math.PI / e.sp.sides);
  e.hp = e.full;
  e.safe = 0.55;
  e.wind = e.dash = 0;
  e.cooldown = 0.85;
  puff(e.x, e.y, e.size, e.size + 95, 0.5, 'circle');
  return true;
}
export function moveGold(e, dt) {
  const boss = e === S.boss, phase = boss ? 8 - e.sp.sides : 0;
  const aim = Math.atan2(S.p.y - e.y, S.p.x - e.x);
  const speed = ((boss ? 72 + phase * 16 : 95) + Math.min(95, S.crowns * 10)) * haste(S.crowns);
  e.speed = speed;
  if (e.sp.kind === 'Reflector' || e.sp.kind === 'Guardian') edge(e, aim + 0.45, speed);
  else if (e.wind > 0) {
    if ((e.wind -= dt) <= 0) {
      if (boss && phase > 0) volley(e, 4 + phase, phase % 2 ? TAU : 1.8);
      edge(e, e.target, speed + 425);
      e.dash = 0.68;
    }
  } else if (e.dash > 0) e.dash -= dt;
  else if ((e.cooldown -= dt) <= 0 && (boss || e.sp.kind === 'Charger')) {
    e.wind = 0.9 - 0.06 * phase;
    e.target = aim;
    e.vx = e.vy = 0;
    e.cooldown = Math.max(0.65, 2.4 - phase * 0.26 - S.crowns * 0.1);
  } else edge(e, aim, speed);
  // Keep every elite inside the rim, even on a dash.
  const x = e.x + e.vx * dt, y = e.y + e.vy * dt, r = Math.hypot(x, y);
  if (r > A - e.size) {
    e.x = x * (A - e.size) / r;
    e.y = y * (A - e.size) / r;
    e.dash = e.vx = e.vy = 0;
  }
}
