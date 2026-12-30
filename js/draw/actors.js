/* Draws the things that move: foes, warnings, roundness, the player. */
import { TAU, clamp } from '../lib/math.js';
import { A, ROUND_T, calm } from '../config.js';
import { formOf } from '../world/forms.js';
import { S } from '../state.js';
import { ctx } from '../ui/dom.js';
import { C, px } from '../ui/view.js';
import { eachMoon } from '../game/effects.js';
import { polyPath, twoTone, ring } from './shapes.js';
import { P, kept, keep, stamp } from './pictures.js';

const STEPS = 16;                                  // a corner rounds off through this many pictures
const points = sp => sp.spike ? sp.sides * 2 : sp.sides;
const closing = (sp, size, k) => 1 + ((8 + 3 * sp.bit) / (size * Math.cos(Math.PI / points(sp))) - 1) * k * k;   // a rounding corner closes in on the roundness it leaves
function tip(sp) {                                 // how far a mitred point pokes out past its corner, in half line widths
  const m = points(sp), half = sp.spike ? Math.atan2(sp.spike * Math.sin(Math.PI / m), 1 - sp.spike * Math.cos(Math.PI / m)) : Math.PI / 2 - Math.PI / m;
  return Math.min(10, 1 / Math.sin(half));        // the canvas cuts a point off past ten
}
function body(g, sp, size, k, sc, rings) {         // one corner about the origin, at roundness k and scale sc
  polyPath(sp.sides, size, k, sp.spike, g);
  if (sp.gold) twoTone(k, px(3) / sc, C.gold, C.goldFill, g);
  else if (sp.heavy) twoTone(k, px(3) / sc, C.heavy, C.heavyFill, g); else twoTone(k, px(2) / sc, C.pointy, C.pointyFill, g);
  if (sp.heavy && !k) {                            // its inner outlines wear away as it is hit
    g.lineWidth = px(1.5); g.strokeStyle = sp.gold ? C.gold : C.heavy;
    for (let i = 1; i < rings; i++) { polyPath(sp.sides, size * (1 - 0.23 * i), 0, sp.spike, g); g.stroke(); }
  }
}
function dot(g, x, y, r, alpha) {                  // one piece of roundness
  g.globalAlpha = alpha; g.fillStyle = C.circleFill; g.strokeStyle = C.circle; g.lineWidth = px(2);
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = C.circle; g.beginPath(); g.arc(x, y, r * 0.3, 0, TAU); g.fill();
  g.globalAlpha = 1;
}

function drawFoe(e) {
  if (e.state === 'warn') return;
  const sp = e.sp, k = e.state === 'rounding' ? Math.min(1, e.t / ROUND_T) : 0;
  if (sp.gold && !k) {
    if (sp.kind === 'Guardian') ring(e.x, e.y, 145, 0.6, px(2), C.gold);
    if (e.wind > 0) {
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.target);
      ctx.setLineDash([px(6), px(6)]); ctx.lineWidth = px(2); ctx.strokeStyle = C.gold;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo((e.speed + 425) * 0.68, 0); ctx.stroke();
      ctx.restore();
    }
    if (e === S.boss) {
      ctx.save();
      ctx.strokeStyle = C.gold; ctx.lineWidth = px(3);
      ctx.beginPath(); ctx.arc(e.x, e.y, e.size + px(6), -TAU / 4, TAU * (e.hp / e.full - 0.25)); ctx.stroke();
      ctx.restore();
    }
  }
  const rings = sp.heavy ? Math.max(0, Math.ceil(e.hp / e.full * 4)) : 0;
  if (P.on && e !== S.boss && e.state !== 'leaving') {       // nearly every corner: a picture made once and stamped where it stands
    const q = Math.round(k * STEPS), key = `${sp.sides}|${sp.spike || 0}|${e.size}|${sp.gold ? 'g' : sp.heavy ? 'h' : 'p'}|${q ? -q : rings}`;
    let p = kept(key);
    if (!p) {
      const kq = q / STEPS, sc = q ? closing(sp, e.size, kq) : 1, line = px(sp.gold || sp.heavy ? 3 : 2);
      p = keep(key, e.size * sc + line / 2 * tip(sp) + px(1), g => { g.scale(sc, sc); body(g, sp, e.size, kq, sc, rings); });
    }
    if (stamp(p, e.x, e.y, e.rot)) return;
  }
  let sc = e.state === 'leaving' ? Math.max(0.001, 1 - e.t / 0.4) : 1;
  if (k && e !== S.boss) sc *= closing(sp, e.size, k);
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot); ctx.scale(sc, sc);
  body(ctx, sp, e.size, k, sc, rings);
  ctx.restore();
}
function drawWarn(e, time) {
  const c = Math.cos(e.ang), s = Math.sin(e.ang), tip = A - 32, base = A - 7, half = e.sp.heavy ? 22 : 12;
  ctx.globalAlpha = calm ? 0.9 : 0.4 + 0.6 * Math.abs(Math.sin(time * 14));
  ctx.fillStyle = e.sp.gold ? C.gold : e.sp.heavy ? C.heavy : C.pointy; ctx.beginPath();
  ctx.moveTo(c * tip, s * tip); ctx.lineTo(c * base - s * half, s * base + c * half); ctx.lineTo(c * base + s * half, s * base - c * half);
  ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
}
function drawBit(b) {
  const grown = Math.min(1, b.age / 0.18), alpha = b.life < 2 && !calm && Math.floor(b.life * 8) % 2 ? 0.35 : 1;
  const key = `dot|${b.r}|${alpha}`;
  if (P.on && grown === 1 && stamp(kept(key) || keep(key, b.r + px(2), g => dot(g, 0, 0, b.r, alpha)), b.x, b.y, 0)) return;
  dot(ctx, b.x, b.y, b.r * grown, alpha);
}
function drawPlayer(time) {
  const p = S.p, f = formOf(S.form), b = S.build;
  if ((S.mode === 'dying' || S.mode === 'over') && !S.won && !S.quit) {    // cornered: the circle is squared off
    const k = clamp(1 - S.dying / 0.45, 0, 1);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4);
    polyPath(4, p.r * Math.SQRT2, k); twoTone(k, px(2.5));
    ctx.restore(); return;
  }
  if (b.reach >= 200) ring(p.x, p.y, p.r + b.reach + (calm ? 0 : 5 * Math.sin(time * 2.4)), 0.16, px(1.5), C.circle);
  if (b.moons) ring(p.x, p.y, p.r + b.orbitR, 0.3, px(1), C.circle);
  if (b.counter) ring(p.x, p.y, p.r + b.orbitR + 52, 0.22, px(1), C.circle);
  ctx.fillStyle = C.circle;
  if (S.deflect) ctx.globalAlpha = 0.25;
  eachMoon((x, y, scale = 1) => { ctx.beginPath(); ctx.arc(x, y, b.moonR * scale, 0, TAU); ctx.fill(); });
  ctx.globalAlpha = 1;
  if (b.ripple || S.boss) {                                  // ripple charge
    const ready = 1 - p.cd / (b.ripple ? b.rippleCd : 1.5);
    ctx.globalAlpha = ready >= 1 ? 0.9 : 0.45; ctx.strokeStyle = C.circle; ctx.lineWidth = px(2);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 12, -Math.PI / 2, -Math.PI / 2 + TAU * ready); ctx.stroke(); ctx.globalAlpha = 1;
  }
  if (S.shields) {                                           // shields: a bold arc for every hit they will take, up to twelve
    const n = Math.min(S.shields, 12), gap = n > 1 ? 0.2 : 0, turn = calm ? 0 : time * 0.5;
    ctx.strokeStyle = C.circle; ctx.lineWidth = px(3.5);
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 12 + px(5.5), turn + i * TAU / n + gap / 2, turn + (i + 1) * TAU / n - gap / 2); ctx.stroke(); }
  }
  ctx.globalAlpha = p.inv <= 0 ? 1 : calm ? 0.6 : Math.floor(p.inv * 14) % 2 ? 0.35 : 1;
  ctx.fillStyle = C.circleFill; ctx.strokeStyle = C.circle;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); ctx.lineWidth = px(2.5); ctx.stroke();
  ctx.lineWidth = px(1.3);
  for (let i = 1; i < f.rings; i++) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * i / f.rings, 0, TAU); ctx.stroke(); }
  ctx.globalAlpha = 1;
}

export { drawFoe, drawWarn, drawBit, drawPlayer };
