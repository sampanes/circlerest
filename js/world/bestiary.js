import { clamp } from '../lib/math.js';
import { pick, span, shuffle } from '../lib/random.js';

/* shapes: each arena breeds its own six kinds of corner-haver from a shape and a way of moving */
const GENES = {
  dart:   { speed: [250, 300], gain: 55, cap: 430, size: [22, 28], cost: 1,   warn: 0.6, noun: 'darts' },
  seek:   { speed: [80, 110],  gain: 25, cap: 170, size: [28, 34], cost: 1.6, warn: 0.4, noun: 'seekers' },
  weave:  { speed: [190, 240], gain: 40, cap: 330, size: [22, 30], cost: 1.4, warn: 0.6, noun: 'weavers' },
  bounce: { speed: [170, 210], gain: 30, cap: 260, size: [32, 40], cost: 2.2, warn: 0.5, noun: 'bouncers' },
  spiral: { speed: [200, 240], gain: 30, cap: 300, size: [26, 34], cost: 2,   warn: 0.5, noun: 'spirallers' },
};
const SHAPES = ['triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon'];
const GATES = [[0, 0], [10, 1], [40, 2], [75, 3], [110, 4], [150, 5]];   // each kind arrives after this many seconds, or at this form
function makeHeavy(R) {                            // the one that takes many hits: big, slow, and it follows you
  const sides = 5 + Math.floor(R() * 4), spike = R() < 0.5 ? 0.7 : 0;
  return { index: 9, heavy: true, gene: 'seek', sides, spike, elite: 1, cost: Infinity, seen: false, size: 50, hit: 0.8, spin: 0.5, turn: 1.6, life: 45,
    bounces: 0, pts: 100, bit: 3, name: `heavy ${spike ? sides + '-point star' : SHAPES[sides - 3]}, takes many hits` };
}
function bestiary(R) {
  const genes = ['dart', 'seek', ...shuffle(R, ['weave', 'bounce', 'spiral']), pick(R, ['dart', 'weave', 'bounce', 'spiral'])];
  const taken = new Set();
  return genes.map((gene, i) => {
    const G = GENES[gene], elite = i >= 4 ? 1.2 : 1;
    let sides, spike, key;
    do { sides = 3 + Math.floor(R() * (i ? 6 : 2)); spike = i && R() < 0.4 ? 0.4 + R() * 0.2 : 0; key = sides + (spike ? '*' : ''); } while (taken.has(key));
    taken.add(key);
    const cost = G.cost * elite;
    return {
      index: i, gene, sides, spike, elite, cost, seen: false, since: GATES[i],
      size: span(R, G.size[0], G.size[1]) * elite, v0: span(R, G.speed[0], G.speed[1]) * elite,
      hit: spike ? 0.55 + spike * 0.3 : [0.6, 0.78, 0.84, 0.87, 0.9, 0.92][sides - 3],
      spin: gene === 'dart' || gene === 'weave' ? (sides > 4 ? span(R, 2, 4) : 0) : gene === 'seek' ? span(R, -1, 1) : span(R, 2, 3) * (R() < 0.5 ? -1 : 1),
      turn: span(R, 1.2, 2.2), life: span(R, 13, 17), amp: span(R, 40, 90), freq: span(R, 3, 5),
      bounces: 2 + Math.floor(R() * 3), pitch: span(R, 0.24, 0.4), sgn: R() < 0.5 ? 1 : -1,
      pts: 5 * Math.round(5 * cost), bit: clamp(Math.round(cost), 1, 3),
      name: `${spike ? sides + '-point star' : SHAPES[sides - 3]} ${G.noun}`,
    };
  });
}

export { GENES, bestiary, makeHeavy };
