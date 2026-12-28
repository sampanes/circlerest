/* Screen geometry and theme colours, read from the page. */
import { A } from '../config.js';
import { game, canvas, well } from './dom.js';

const V = { w: 0, h: 0, left: 0, top: 0, cx: 0, cy: 0, s: 1, dpr: 1 };
const C = {};
const px = n => n / V.s;                          // n CSS pixels, in world units

function readColors() {
  const cs = getComputedStyle(document.documentElement), g = n => cs.getPropertyValue(n).trim();
  C.disc = g('--disc'); C.line = g('--line'); C.circle = g('--circle'); C.circleFill = g('--circle-fill');
  C.heavy = g('--heavy'); C.heavyFill = g('--heavy-fill'); C.ink = g('--ink');
  C.pointy = g('--pointy'); C.pointyFill = g('--pointy-fill');
}
function measure() {
  const g = game.getBoundingClientRect(), w = well.getBoundingClientRect();
  V.left = g.left; V.top = g.top; V.w = g.width; V.h = g.height; V.dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.max(1, Math.round(V.w * V.dpr)), ch = Math.max(1, Math.round(V.h * V.dpr));
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  V.cx = w.left - g.left + w.width / 2; V.cy = w.top - g.top + w.height / 2;
  V.s = Math.max(20, w.width / 2 - 8) / A;
}
const toWorld = (x, y) => ({ x: (x - V.left - V.cx) / V.s, y: (y - V.top - V.cy) / V.s });

export { V, C, px, readColors, measure, toWorld };
