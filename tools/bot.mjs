// A bot that plays the real game rules without a browser. Used by sim.mjs and builds.mjs.
const fake = () => new Proxy(function () {}, { get: (t, k) => k === 'children' ? [] : k === Symbol.toPrimitive ? () => '' : k in t ? t[k] : fake(), set: () => true, apply: () => fake() });
let clock = 0;
Object.assign(globalThis, { document: { getElementById: fake, querySelector: fake, createElement: fake }, matchMedia: () => ({ matches: false }),
  location: { search: '', origin: '', pathname: '' }, history: { replaceState() {} }, setTimeout: () => 0, clearTimeout() {} });
performance.now = () => clock;
const { S } = await import('../js/state.js');
const { A } = await import('../js/config.js');
const { resetRun, choose } = await import('../js/game/run.js');
const { update } = await import('../js/game/update.js');
const { castRipple } = await import('../js/game/rules.js');
const { clearance, refuge } = await import('../js/game/hazards.js');
const { aim } = await import('../js/game/effects.js');

const DT = 1 / 60, LIMIT = 3600, wait = ms => { clock += ms; };
function steer() {                                 // look a little ahead in 16 directions, and take the best of them
  const p = S.p, live = S.foes.filter(e => e.state === 'live' && Math.hypot(e.x - p.x, e.y - p.y) < 420), h = S.hazard;
  const goal = h && clearance(h, p) < 34 ? refuge(h, p, 34) : null;   // where it means to stand when the mark lands, and whether it is time to go
  const hurry = goal ? (h.left < goal.d / 330 + 0.4 ? 1 : 0.2) : 0;
  let best = -Infinity, bx = 0, by = 0;
  for (let i = 0; i <= 16; i++) {
    const a = i * Math.PI / 8, d = i ? 110 : 0, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (Math.hypot(x, y) > A - p.r) continue;
    let v = -Math.hypot(x, y) / 900;
    for (const e of live) for (const u of [0.12, 0.3, 0.5]) {
      const gap = Math.hypot(e.x + e.vx * u - (p.x + (x - p.x) * Math.min(1, u * 5)), e.y + e.vy * u - (p.y + (y - p.y) * Math.min(1, u * 5))) - p.r - e.size;
      v -= gap < 8 ? 20 : gap < 90 ? (90 - gap) / 40 : 0;
    }
    for (const b of S.bits) v += 60 / (60 + Math.hypot(b.x - x, b.y - y));
    if (h) {
      const margin = clearance(h, { x, y });
      v += Math.min(40, margin) * (h.left < 0.55 ? 0.45 : 0.08);
      if (goal) v -= Math.hypot(x - goal.x, y - goal.y) / 12 * hurry;
    }
    if (v > best) { best = v; bx = x; by = y; }
  }
  aim(bx, by);
}

export { S, DT, LIMIT, wait, steer, aim, resetRun, choose, update, castRipple };
