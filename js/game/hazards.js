/* One locked attack at a time. The canvas and collision check use the same
   geometry. Only the player's centre counts, regardless of form. */
import { S } from '../state.js';
import { AEGIS } from './scaling.js';
import { toast } from '../ui/hud.js';
import { puff, wave } from './effects.js';

const patterns = [
  ['Fault line', 'Step off the stripe.'],
  ['Aftershock', 'Leave the marked circle.'],
  ['Crossfire', 'Slip between the stripes.'],
  ['Eclipse', 'Escape the marked ring.'],
  ['Sanctuary', 'Move into the blue circle.'],
  ['Spokes', 'Find a gap between the spokes.'],
];
const gold = { Charger: 0, Splitter: 1, Reflector: 3, Guardian: 2 };
export const signature = () => S.crowns % patterns.length;
export const introduction = () => 'Polygon ' + (S.crowns + 1) + ' · ' + patterns[signature()].join(' · ');

export function mark(kind, angle, boss = false) {
  if (S.hazard || S.t < S.next.mark) return;
  const { x, y } = S.p;
  const delay = kind === 4 ? 2.2 : kind === 5 ? 1.85 : 1.55;
  const h = { kind, angle, x, y, delay, left: delay, boss, failed: false };
  if (kind === 3) {
    // Offset the ring so it passes through the player's current position.
    h.x -= 195 * Math.cos(angle);
    h.y -= 195 * Math.sin(angle);
  }
  if (kind === 4) {
    const a = Math.atan2(-y, -x);
    h.x = 235 * Math.cos(a);
    h.y = 235 * Math.sin(a);
  }
  if (kind === 5) {
    h.x = x * 0.55;
    h.y = y * 0.55;
    h.angle = Math.atan2(y - h.y, x - h.x);
  }
  S.hazard = h;
}
export function goldMark(e) {
  // Queue at most one attack so a crowded arena never stacks warnings.
  if (e.sp.kind in gold) S.next.goldMark = { kind: gold[e.sp.kind], x: e.x, y: e.y };
}
export const bands = h => h.kind === 5 ? 3 : h.kind === 2 ? 2 : 1;
export const width = h => h.kind === 5 ? 48 : h.kind === 2 ? 66 : 90;
export function clearance(h, p) {
  const x = p.x - h.x, y = p.y - h.y;
  if (h.kind === 1) return Math.hypot(x, y) - 165;
  if (h.kind === 3) return Math.abs(Math.hypot(x, y) - 195) - 72;
  if (h.kind === 4) return 155 - Math.hypot(x, y);
  let nearest = Infinity;
  for (let i = 0; i < bands(h); i++) {
    const a = h.angle + Math.PI * i / bands(h);
    nearest = Math.min(nearest, Math.abs(y * Math.cos(a) - x * Math.sin(a)));
  }
  return nearest - width(h);
}
export const unsafe = (h, p) => clearance(h, p) < 0;
function cleanDodge() {
  if (S.build.wake) wave(650, 0.48, 1 + S.build.wake);
  const max = AEGIS * S.relics.filter(id => id === 'aegis').length;
  if (S.shields >= max || ++S.mends < 3) return;
  S.mends = 0;
  S.shields++;
  puff(S.p.x, S.p.y, S.p.r, S.p.r + 65, 0.42, 'circle');
  toast('Clean dodge · Aegis restored one shield.', 1300);
}
export function danger(dt) {
  if (S.boss?.state === 'rounding') { S.hazard = null; return false; }
  if (!S.hazard && S.t >= S.next.mark && !S.boss && S.next.goldMark) {
    const g = S.next.goldMark;
    S.next.goldMark = null;
    mark(g.kind, Math.atan2(S.p.y - g.y, S.p.x - g.x));
  }
  if (!S.hazard && S.t >= S.next.mark && (S.boss || S.crowns)) {
    // Later Polygons alternate their signature with earlier patterns.
    const n = S.next.pattern++;
    const pool = Math.min(6, S.crowns + 1);
    const offset = n % 2 ? Math.ceil(n / 2) % pool : 0;
    const kind = S.boss ? (signature() + pool - offset) % pool : (S.crowns + n) % pool;
    mark(kind, S.t * 1.7, !!S.boss);
  }
  const h = S.hazard;
  if (!h) return false;
  h.left -= dt;
  if (h.left > 0) return false;
  if (!h.failed && unsafe(h, S.p)) {
    h.failed = true;
    return S.p.inv <= 0;
  }
  if (h.left <= -0.32) {
    if (!h.failed) cleanDodge();
    S.hazard = null;
    S.next.mark = S.t + (h.boss ? Math.max(1.2, 2.8 - S.crowns * 0.15) : 3);
  }
  return false;
}
