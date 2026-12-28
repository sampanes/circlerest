/* Canvas primitives: rounded polygons, two-tone paint, rings. */
import { TAU } from '../lib/math.js';
import { ctx } from '../ui/dom.js';
import { C } from '../ui/view.js';

function polyPath(sides, R, k, spike) {            // k is roundness: 0 has corners, 1 is a circle
  let m = sides, kk = k, inner = 1;
  if (spike) { m = sides * 2; inner = spike + (1 - spike) * Math.min(1, k * 2); kk = Math.max(0, k * 2 - 1); }
  const pts = [];
  for (let i = 0; i < m; i++) { const a = -Math.PI / 2 + i * TAU / m, rr = spike && i % 2 ? R * inner : R; pts.push(Math.cos(a) * rr, Math.sin(a) * rr); }
  const rc = kk * R * Math.cos(Math.PI / m) * 0.999;
  ctx.beginPath();
  if (rc < 0.01) { ctx.moveTo(pts[0], pts[1]); for (let i = 1; i < m; i++) ctx.lineTo(pts[2 * i], pts[2 * i + 1]); ctx.closePath(); return; }
  ctx.moveTo((pts[2 * m - 2] + pts[0]) / 2, (pts[2 * m - 1] + pts[1]) / 2);
  for (let i = 0; i < m; i++) { const j = (i + 1) % m; ctx.arcTo(pts[2 * i], pts[2 * i + 1], (pts[2 * i] + pts[2 * j]) / 2, (pts[2 * i + 1] + pts[2 * j + 1]) / 2, rc); }
  ctx.closePath();
}
function twoTone(k, width, edge = C.pointy, fill = C.pointyFill) {                       // paints the current path pointy-red at k = 0, round-blue at k = 1
  ctx.lineJoin = 'miter'; ctx.lineWidth = width;
  if (k < 1) { ctx.globalAlpha = 1 - k; ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.stroke(); }
  if (k > 0) { ctx.globalAlpha = k; ctx.fillStyle = C.circleFill; ctx.fill(); ctx.strokeStyle = C.circle; ctx.stroke(); }
  ctx.globalAlpha = 1;
}
function ring(x, y, r, alpha, width, color) {
  if (r <= 0 || alpha <= 0) return;
  ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
}

export { polyPath, twoTone, ring };
