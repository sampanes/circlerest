import { TAU } from '../lib/math.js';
import { pick, span } from '../lib/random.js';
import { A } from '../config.js';

/* paper: the pattern ruled on the arena, always made of circles */
function makeArt(R) {
  const kind = pick(R, ['rosette', 'spirograph', 'sunflower', 'nest', 'grid']);
  const art = { kind, turn: R() < 0.5 ? 1 : -1, tilt: R() * TAU, circles: [], lines: [], dots: [], path: null, label: '' };
  if (kind === 'rosette') {                       // n circles through the centre
    const n = 5 + Math.floor(R() * 8);
    for (let i = 0; i < n; i++) { const a = i * TAU / n; art.circles.push([Math.cos(a) * A / 2, Math.sin(a) * A / 2, A / 2]); }
    art.label = `rosette of ${n}`;
  } else if (kind === 'spirograph') {             // a circle rolling inside the rim, pen held off-centre
    const [p, q] = pick(R, [[5, 2], [7, 2], [7, 3], [8, 3], [9, 2], [9, 4], [10, 3], [11, 3], [11, 4], [12, 5]]);
    const r = q / p, d = r * span(R, 0.55, 1.15), k = A * 0.97 / (1 - r + d), steps = 240 * q;
    art.path = new Float32Array((steps + 1) * 2);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps * TAU * q, u = (1 - r) / r * t;
      art.path[2 * i] = ((1 - r) * Math.cos(t) + d * Math.cos(u)) * k; art.path[2 * i + 1] = ((1 - r) * Math.sin(t) - d * Math.sin(u)) * k;
    }
    art.label = `spirograph ${p}:${q}`;
  } else if (kind === 'sunflower') {              // dots at the golden angle
    const n = pick(R, [144, 233, 377]);
    for (let i = 0; i < n; i++) { const rr = A * 0.97 * Math.sqrt((i + 0.5) / n), a = i * 2.399963; art.dots.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    art.label = `sunflower of ${n}`;
  } else if (kind === 'nest') {                   // circles all touching the rim at one point
    const n = 5 + Math.floor(R() * 5);
    for (let i = 1; i < n; i++) { const rr = A * i / n; art.circles.push([A - rr, 0, rr]); }
    art.label = `nest of ${n}`;
  } else {                                        // polar graph paper
    const rings = 3 + Math.floor(R() * 3), spokes = pick(R, [8, 10, 12, 16]), r0 = A / (rings + 1);
    for (let i = 1; i <= rings; i++) art.circles.push([0, 0, r0 * i]);
    for (let i = 0; i < spokes; i++) { const a = i * TAU / spokes; art.lines.push([Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * A, Math.sin(a) * A]); }
    art.label = `polar grid, ${rings} by ${spokes}`;
  }
  return art;
}

export { makeArt };
