/* The seal of a run: its whole story wound once round a circle, so no two are alike.
   Clockwise from the top is time. The line moves out for every form gained and in for every one lost.
   Dots on the line are powers, red corners are hits, gold octagons are Polygons rounded.
   The dots round the edge are the powers held, always in the same places; the rim fills as Slices multiply the score. */
import { TAU } from '../lib/math.js';
import { formOf } from '../world/forms.js';
import { evolution, idOfCode } from '../world/powers.js';
import { slice } from '../game/scaling.js';
import { DROPPED, ABSORBED, PICKED, BACK, pluck, isReward } from '../game/receipt.js';

const FAMILIES = [['moon', 'moon2', 'counter', 'orbit', 'spin', 'big', 'planets'], ['ripple', 'quick', 'wide', 'echo', 'reflex', 'halo', 'halo2', 'gravity'], ['pull', 'reach', 'worth'], ['grace', 'slim', 'wake']];
const SPOTS = [];                                  // where each power's dot sits: families together, a gap between them
{ let at = 0; const all = FAMILIES.flat().length + FAMILIES.length; for (const f of FAMILIES) { for (const id of f) SPOTS.push([id, (at++ + 0.5) / all * TAU - TAU / 4]); at++; } }

function edgeDots(g, ids, R, unit, C) {            // R is how far out, unit is one pixel in the caller's scale
  const n = {};
  for (const id of ids) n[id] = (n[id] || 0) + 1;
  for (const [id, a] of SPOTS) {
    g.fillStyle = n[id] ? C.circle : C.line;
    g.beginPath(); g.arc(Math.cos(a) * R, Math.sin(a) * R, unit * (n[id] ? 2.4 + 0.65 * Math.min(4, n[id]) : 1.6), 0, TAU); g.fill();
  }
}
function story(rec) {                              // the record as points on the line, with what was held after each
  const held = [], lost = [], out = [{ t: 0, form: 0, kind: 'start', ids: [], mult: 1, score: 0 }];
  let streak = 0, crowns = 0;
  for (const e of rec.log) {
    let kind = 'hit';
    if (isReward(e.what)) { kind = 'crown'; crowns++; }
    else if (e.what >= BACK) {                     // a lost power, back with what it was worth
      const h = pluck(lost, e.what - BACK);
      if (h) held.push(h);
      kind = h?.[0] === 'pi' ? 'slice' : 'power';
    } else if (e.what >= PICKED) {
      const id = idOfCode(e.what - PICKED);
      kind = id === 'pi' ? 'slice' : 'power';
      held.push([id, id === 'pi' ? slice(streak) : 0]); streak = id === 'pi' || evolution(id) ? streak + 1 : 0;
    } else if (e.what === ABSORBED) kind = 'shield';
    else { if (e.what === DROPPED && held.length) lost.push(held.pop()); streak = 0; }
    out.push({ t: e.t, form: held.length, kind, crowns, ids: held.map(h => h[0]), mult: held.reduce((m, h) => m + h[1], 1), score: e.score });
  }
  if (rec.owed) out.push({ ...out.at(-1), t: rec.t, kind: 'crown', crowns: crowns + 1, score: rec.score });   // the last Polygon, when the run stopped at its card
  out.push({ ...out.at(-1), t: rec.t, kind: 'end', score: rec.score });
  return out;
}
const reach = form => 0.23 + 0.55 * Math.sqrt(Math.min(1, form / 60));
function polygon(g, x, y, r, sides, turn) {
  g.beginPath(); for (let i = 0; i < sides; i++) g.lineTo(x + Math.cos(turn + i * TAU / sides) * r, y + Math.sin(turn + i * TAU / sides) * r); g.closePath();
}
function drawSeal(g, R, rec, art, C, u = 1) {      // centred on the origin, radius R; u from 0 to 1 draws the run as far as that
  const all = story(rec), end = Math.max(1, rec.t), now = u * end, pts = all.filter(p => p.t <= now && (p.kind !== 'end' || u >= 1));
  const last = pts.at(-1), next = all[pts.length], w = R / 100;
  const spot = (t, r) => { const a = t / end * TAU - TAU / 4; return [Math.cos(a) * r * R, Math.sin(a) * r * R]; };
  g.save(); g.lineCap = g.lineJoin = 'round';
  g.fillStyle = C.disc; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();

  g.save(); g.beginPath(); g.arc(0, 0, R * 0.84, 0, TAU); g.clip();   // the arena's own paper
  g.rotate(art.tilt); g.scale(R * 0.84 / 500, R * 0.84 / 500); g.strokeStyle = g.fillStyle = C.line; g.lineWidth = 3.4; g.globalAlpha = 0.75; g.beginPath();
  for (const c of art.circles) { g.moveTo(c[0] + c[2], c[1]); g.arc(c[0], c[1], c[2], 0, TAU); }
  for (const l of art.lines) { g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); }
  if (art.path) for (let i = 0; i < art.path.length; i += 2) g.lineTo(art.path[i], art.path[i + 1]);
  g.stroke(); g.beginPath();
  for (const d of art.dots) { g.moveTo(d[0] + 4.5, d[1]); g.arc(d[0], d[1], 4.5, 0, TAU); }
  g.fill(); g.restore();

  const line = [];                                 // straight runs in polar terms are gentle spirals on the page
  const along = (p, q, to) => { const n = Math.max(1, Math.ceil((to - p.t) / end * 180)); for (let i = 0; i <= n; i++) { const t = p.t + (to - p.t) * i / n, k = q.t > p.t ? (t - p.t) / (q.t - p.t) : 1; line.push(spot(t, reach(p.form) + (reach(q.form) - reach(p.form)) * k)); } };
  for (let i = 1; i < pts.length; i++) along(pts[i - 1], pts[i], pts[i].t);
  if (next) along(last, next, now);
  if (line.length) {
    const trace = () => { g.beginPath(); for (const [x, y] of line) g.lineTo(x, y); };
    trace(); g.lineTo(0, 0); g.closePath(); g.globalAlpha = 0.55; g.fillStyle = C.circleFill; g.fill(); g.globalAlpha = 1;
    trace(); g.strokeStyle = C.circle; g.lineWidth = 1.5 * w; g.stroke();
  }
  for (const p of pts) {
    const [x, y] = spot(p.t, reach(p.form));
    if (p.kind === 'power' || p.kind === 'slice') { g.fillStyle = C.circle; g.beginPath(); g.arc(x, y, (p.kind === 'slice' ? 1.1 : 2.1) * w, 0, TAU); g.fill(); }
    if (p.kind === 'shield') { g.fillStyle = C.disc; g.strokeStyle = C.circle; g.lineWidth = w; g.beginPath(); g.arc(x, y, 2.6 * w, 0, TAU); g.fill(); g.stroke(); }
  }
  for (const p of pts) if (p.kind === 'hit') { const [x, y] = spot(p.t, reach(p.form)); polygon(g, x, y, 3.3 * w, 3, Math.atan2(-y, -x)); g.fillStyle = C.pointy; g.fill(); }
  for (const p of pts) if (p.kind === 'crown') { const [x, y] = spot(p.t, reach(p.form)); polygon(g, x, y, 4.6 * w, 8, TAU / 16); g.fillStyle = C.goldFill; g.fill(); g.strokeStyle = C.gold; g.lineWidth = 1.3 * w; g.stroke(); }

  const f = formOf(last.form), r = R * 0.15 * f.r / 54;                // you, as you ended, in the middle
  g.fillStyle = C.circleFill; g.strokeStyle = C.circle; g.lineWidth = 1.4 * w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke();
  g.lineWidth = 0.7 * w; for (let i = 1; i < f.rings; i++) { g.beginPath(); g.arc(0, 0, r * i / f.rings, 0, TAU); g.stroke(); }

  edgeDots(g, last.ids, R * 0.91, w, C);
  g.strokeStyle = C.line; g.lineWidth = 1.2 * w; g.beginPath(); g.arc(0, 0, R * 0.99, 0, TAU); g.stroke();
  if (last.mult > 1) { g.strokeStyle = last.crowns ? C.gold : C.circle; g.lineWidth = 2.2 * w; g.beginPath(); g.arc(0, 0, R * 0.985, -TAU / 4, -TAU / 4 + TAU * (1 - 1 / last.mult)); g.stroke(); }
  g.restore();
  return next ? last.score + (next.score - last.score) * (next.t > last.t ? (now - last.t) / (next.t - last.t) : 1) : last.score;   // the score at that moment
}

export { drawSeal, edgeDots, story, FAMILIES };
