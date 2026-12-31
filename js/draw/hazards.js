import { S } from '../state.js';
import { C, px } from '../ui/view.js';
import { ctx } from '../ui/dom.js';
import { TAU } from '../lib/math.js';
import { bands, width } from '../game/hazards.js';

export function drawHazard() {
  const h = S.hazard;
  if (!h) return;
  const live = h.left <= 0, u = Math.min(1, 1 - h.left / h.delay);
  drawMark(h, live, u);
  if (h.also) drawMark(h.also, live, u);            // two marks that land together: where they overlap the gold is deeper
}
function drawMark(h, live, u) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.fillStyle = ctx.strokeStyle = C.gold;
  ctx.lineWidth = px(live ? 3 : 2);
  if (!live) ctx.setLineDash([px(7), px(4)]);
  const paint = () => {
    ctx.globalAlpha = live ? 0.49 : 0.10 + u * 0.13;
    ctx.fill('evenodd');
    ctx.globalAlpha = 0.96; ctx.stroke();
  };
  if (h.kind === 1 || h.kind === 3 || h.kind === 4) {
    ctx.beginPath();
    if (h.kind === 4) ctx.rect(-1200, -1200, 2400, 2400);
    const r = h.kind === 1 ? 165 : h.kind === 3 ? 267 : 155;
    ctx.moveTo(r, 0); ctx.arc(0, 0, r, 0, TAU);
    if (h.kind === 3) { ctx.moveTo(123, 0); ctx.arc(0, 0, 123, 0, TAU); }
    paint();
    if (h.kind === 4) {
      ctx.strokeStyle = C.circle; ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(0, 0, 155, 0, TAU); ctx.stroke();
    }
  } else {
    ctx.save(); ctx.rotate(h.angle);
    for (let i = 0; i < bands(h); i++) {
      ctx.beginPath(); ctx.rect(-1200, -width(h), 2400, 2 * width(h)); paint();
      ctx.rotate(Math.PI / bands(h));
    }
    ctx.restore();
  }
  ctx.restore();
}

// A countdown at the player stays visible even when the marker is near the rim.
export function drawTimer() {
  const h = S.hazard;
  if (!h) return;
  ctx.save();
  ctx.strokeStyle = C.gold; ctx.lineWidth = px(3);
  ctx.beginPath(); ctx.arc(S.p.x, S.p.y, S.p.r + 12 + px(11), -TAU / 4, TAU * (0.75 - Math.max(0, h.left) / h.delay)); ctx.stroke();
  ctx.restore();
}
