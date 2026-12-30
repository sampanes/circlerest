/* Screen geometry and theme colours, read from the page. */
import { A } from '../config.js';
import { game, canvas, well } from './dom.js';

const pattern = document.getElementById("pattern");
const V = { revision: 0, w: 0, h: 0, left: 0, top: 0, cx: 0, cy: 0, s: 1, dpr: 1 };
const C = {};
const px = n => n / V.s;                          // n CSS pixels, in world units

function readColors() {
  V.revision++;
  const cs = getComputedStyle(document.documentElement), g = n => cs.getPropertyValue(n).trim();
  C.paper = g('--paper'); C.ink = g('--ink'); C.soft = g('--soft');
  C.disc = g('--disc'); C.line = g('--line'); C.circle = g('--circle'); C.circleFill = g('--circle-fill');
  C.gold = g('--gold'); C.goldFill = g('--gold-fill');
  C.heavy = g('--heavy'); C.heavyFill = g('--heavy-fill');
  C.pointy = g('--pointy'); C.pointyFill = g('--pointy-fill');
}
function measure() {
  const g = game.getBoundingClientRect(), w = well.getBoundingClientRect();
  V.left = g.left; V.top = g.top; V.w = g.width; V.h = g.height; V.dpr = Math.min(2, window.devicePixelRatio || 1);
  V.cx = w.left - g.left + w.width / 2; V.cy = w.top - g.top + w.height / 2;
  V.s = Math.max(20, w.width / 2 - 8) / A;
  // Allow 15 CSS pixels of shake plus the rim stroke on each side.
  V.side = Math.ceil((2 * A * V.s + 40) * V.dpr) / V.dpr;
  const size = Math.round(V.side * V.dpr);
  for (const layer of [pattern, canvas]) {
    layer.style.width = layer.style.height = V.side + 'px';
    layer.style.left = (V.cx - V.side / 2) + 'px';
    layer.style.top = (V.cy - V.side / 2) + 'px';
    if (layer.width !== size || layer.height !== size) layer.width = layer.height = size;
  }
  V.revision++;
}
const toWorld = (x, y) => ({ x: (x - V.left - V.cx) / V.s, y: (y - V.top - V.cy) / V.s });

export { pattern, V, C, px, readColors, measure, toWorld };
