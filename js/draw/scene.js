/* Draws one whole frame, back to front. */
import { TAU, rand } from '../lib/math.js';
import { A, calm } from '../config.js';
import { S } from '../state.js';
import { ctx } from '../ui/dom.js';
import { V, C, px } from '../ui/view.js';
import { ring } from './shapes.js';
import { drawFoe, drawWarn, drawBit, drawPlayer } from './actors.js';

function drawArt(time) {
  const a = S.world.art;
  ctx.save(); ctx.rotate(a.tilt + (calm ? 0 : a.turn * time * 0.03));
  ctx.strokeStyle = ctx.fillStyle = C.line; ctx.lineWidth = px(1); ctx.beginPath();
  for (const c of a.circles) { ctx.moveTo(c[0] + c[2], c[1]); ctx.arc(c[0], c[1], c[2], 0, TAU); }
  for (const l of a.lines) { ctx.moveTo(l[0], l[1]); ctx.lineTo(l[2], l[3]); }
  if (a.path) { ctx.moveTo(a.path[0], a.path[1]); for (let i = 2; i < a.path.length; i += 2) ctx.lineTo(a.path[i], a.path[i + 1]); }
  ctx.stroke();
  if (a.dots.length) { const r = px(1.8); ctx.beginPath(); for (const d of a.dots) { ctx.moveTo(d[0] + r, d[1]); ctx.arc(d[0], d[1], r, 0, TAU); } ctx.fill(); }
  ctx.restore();
}
function draw(time) {
  const p = S.p;
  ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); ctx.clearRect(0, 0, V.w, V.h);
  let jx = 0, jy = 0;
  if (S.shake > 0 && !calm) { const m = S.shake * S.shake * 60; jx = rand(-m, m); jy = rand(-m, m); }
  ctx.translate(V.cx + jx, V.cy + jy); ctx.scale(V.s, V.s); ctx.lineCap = 'round';

  drawArt(time);
  // the rim doubles as the roundness meter
  ctx.strokeStyle = C.line; ctx.lineWidth = px(2); ctx.beginPath(); ctx.arc(0, 0, A, 0, TAU); ctx.stroke();
  if (S.mode !== 'title' && S.shown > 0.004) {
    ctx.strokeStyle = C.circle; ctx.lineWidth = px(5);
    ctx.beginPath(); ctx.arc(0, 0, A, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, S.shown)); ctx.stroke();
  }
  if (S.mode === 'title') return;

  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, A, 0, TAU); ctx.clip();
  for (const b of S.bits) drawBit(b);
  for (const w of S.waves) { const u = w.t / w.dur; ring(w.x, w.y, w.r, (1 - u) * 0.9, px(4 * (1 - u) + 1.5), C.circle); ring(w.x, w.y, w.r * 0.8, (1 - u) * 0.35, px(1.5), C.circle); }
  for (const e of S.foes) drawFoe(e);
  drawPlayer(time);
  for (const f of S.puffs) { const u = f.t / f.dur; ring(f.x, f.y, f.r0 + (f.r1 - f.r0) * u, 1 - u, px(2), f.tint === 'heavy' ? C.heavy : f.tint === 'pointy' ? C.pointy : C.circle); }
  for (const e of S.foes) if (e.state === 'warn') drawWarn(e, time);
  ctx.restore();
  if (S.rise) {                                    // the filled rim shrinks onto the player and becomes its new rings
    const u = Math.min(1, S.rise.t / 0.45), e = u * u * (3 - 2 * u);
    ring(p.x * e, p.y * e, A + (p.r - A) * e, 1, px(5 - 2.5 * e), C.circle);
  }
  if (S.mode === 'paused' || S.mode === 'over' || S.mode === 'choosing' || S.mode === 'review') {
    ctx.globalAlpha = 0.9; ctx.fillStyle = C.disc; ctx.beginPath(); ctx.arc(0, 0, A - px(4), 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  }
}

export { draw };
