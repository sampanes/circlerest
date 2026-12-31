/* One locked attack at a time: a gold mark, or from the seventh Polygon two marks that land together.
   The canvas and collision check use the same geometry. Only the player's centre counts, regardless of form. */
import { S } from '../state.js';
import { A } from '../config.js';
import { TAU } from '../lib/math.js';
import { AEGIS, PAIRED, mend } from './scaling.js';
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
/* Six Polygons teach one mark each. After that a Polygon's own mark is two of them at once, a different two every
   time: the fifteen ways to pair six, in the order they are met, and then round again. Append only if a seventh
   mark is ever added, so the Polygons a player has met keep their pairs. */
const PAIRS = [[0, 1], [4, 0], [1, 3], [2, 1], [4, 3], [0, 3], [5, 1], [4, 2], [2, 3], [0, 5], [4, 1], [3, 5], [0, 2], [4, 5], [2, 5]];
const gold = { Charger: 0, Splitter: 1, Reflector: 3, Guardian: 2 };
export const signature = () => S.crowns % patterns.length;
export const pairing = (crowns = S.crowns) => crowns >= PAIRED ? PAIRS[(crowns - PAIRED) % PAIRS.length] : null;
export function introduction() {
  const two = pairing();
  return ('Polygon ' + (S.crowns + 1) + ' · ' + (!two ? patterns[signature()].join(' · ')
    : `${patterns[two[0]][0]} with ${patterns[two[1]][0]} · ${two[0] === 4 ? 'Find the clear part of the blue circle.' : 'Find the spot both leave clear.'}`))
    .replaceAll(' · ', '\u00a0· ');                 // a line that wraps ends on the dot, and never starts with it
}

const warning = kind => kind === 4 ? 2.2 : kind === 5 ? 1.85 : 1.55;
function shape(kind, angle, { x, y }) {             // one mark, laid where the player stands (or, as the second of two, where it is told)
  const g = { kind, angle, x, y };
  if (kind === 3) {
    // Offset the ring so it passes through that spot.
    g.x -= 195 * Math.cos(angle);
    g.y -= 195 * Math.sin(angle);
  }
  if (kind === 4) {
    const a = Math.atan2(-y, -x);
    g.x = 235 * Math.cos(a);
    g.y = 235 * Math.sin(a);
  }
  if (kind === 5) {
    g.x = x * 0.55;
    g.y = y * 0.55;
    g.angle = Math.atan2(y - g.y, x - g.x);
  }
  return g;
}
export const bands = h => h.kind === 5 ? 3 : h.kind === 2 ? 2 : 1;
export const width = h => h.kind === 5 ? 48 : h.kind === 2 ? 66 : 90;
function gap(g, p) {                                // how far clear of one mark a spot is; below zero is inside it
  const x = p.x - g.x, y = p.y - g.y;
  if (g.kind === 1) return Math.hypot(x, y) - 165;
  if (g.kind === 3) return Math.abs(Math.hypot(x, y) - 195) - 72;
  if (g.kind === 4) return 155 - Math.hypot(x, y);
  let nearest = Infinity;
  for (let i = 0; i < bands(g); i++) {
    const a = g.angle + Math.PI * i / bands(g);
    nearest = Math.min(nearest, Math.abs(y * Math.cos(a) - x * Math.sin(a)));
  }
  return nearest - width(g);
}
export const clearance = (h, p) => h.also ? Math.min(gap(h, p), gap(h.also, p)) : gap(h, p);
export const unsafe = (h, p) => clearance(h, p) < 0;
/* The nearest spot to p that a mark leaves clear by room all round, or null. Two marks are only laid together where
   there is one, and the bots use it to know where they are going. */
export function refuge(h, p, room = 42, reach = Infinity) {
  let best = reach, spot = null;
  for (let r = 0; r <= A - 40; r += 28) for (let k = 0, n = Math.max(1, Math.round(r * TAU / 30)); k < n; k++) {
    const a = k * TAU / n, x = r * Math.cos(a), y = r * Math.sin(a), d = Math.hypot(x - p.x, y - p.y);
    if (d < best && clearance(h, { x, y }) >= room) { best = d; spot = { x, y, d }; }
  }
  return spot;
}
function layer(h, kind, angle) {                    // lay a second mark over the first, at a slant that leaves somewhere to stand
  const p = S.p, lone = h.delay;
  for (let i = 0; i < 12; i++) {
    const a = angle + 1.3 + i * 2.4, off = [70, 105, 140][i % 3];
    // Over a Sanctuary the second mark falls on the blue circle, off its middle. Anywhere else it would decide nothing.
    const at = h.kind === 4 ? { x: h.x + off * Math.cos(a * 1.7), y: h.y + off * Math.sin(a * 1.7) } : p;
    h.also = shape(kind, a, at);
    if (refuge(h, p, 42, h.kind === 4 ? Infinity : 440)) { h.delay = Math.max(lone, warning(kind)) + 0.3; return; }
  }
  h.also = null;                                    // no fair way to lay it: the first mark lands alone
}
export function mark(kind, angle, boss = false, also = null) {
  if (S.hazard || S.t < S.next.mark) return;
  const h = { ...shape(kind, angle, S.p), delay: warning(kind), boss, failed: false, also: null };
  if (also !== null) layer(h, also, angle);
  h.left = h.delay;
  S.hazard = h;
}
export function goldMark(e) {
  // Queue at most one attack so a crowded arena never stacks warnings.
  if (e.sp.kind in gold) S.next.goldMark = { kind: gold[e.sp.kind], x: e.x, y: e.y };
}
function cleanDodge(h) {
  if (S.build.wake) wave(650, 0.48, 1 + S.build.wake);
  const max = AEGIS * S.relics.filter(id => id === 'aegis').length;
  if (S.shields >= max || (S.mends += h.also ? 2 : 1) < mend(S.crowns)) return;   // two marks dodged at once count twice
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
    // Later Polygons alternate their signature with earlier patterns. Past the sixth the signature is a pair,
    // and from twice that many every mark of the fight is one, the Polygon's own taking turns with earlier pairs.
    const n = S.next.pattern++;
    const pool = Math.min(6, S.crowns + 1);
    const offset = n % 2 ? Math.ceil(n / 2) % pool : 0;
    const two = !S.boss ? null : n % 2 ? (S.crowns >= 2 * PAIRED ? pairing(S.crowns - Math.ceil(n / 2) % (S.crowns - PAIRED + 1)) : null) : pairing();
    const kind = two ? two[0] : S.boss ? (signature() + pool - offset) % pool : (S.crowns + n) % pool;
    mark(kind, S.t * 1.7, !!S.boss, two ? two[1] : null);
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
    if (!h.failed) cleanDodge(h);
    S.hazard = null;
    S.next.mark = S.t + (h.boss ? Math.max(1.2, 2.8 - S.crowns * 0.15) : 3);
  }
  return false;
}
