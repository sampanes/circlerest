/* What happens when things touch: collect, level up, round off, get hurt. */
import { A } from '../config.js';
import { formLabel, formOf } from '../world/forms.js';
import { S } from '../state.js';
import { toast, showForm } from '../ui/hud.js';
import { sfx } from '../audio/sfx.js';
import { rebuild, die } from './run.js';
import { earn, inStretch } from './pi.js';
import { note, ABSORBED, UNCHOSEN, DROPPED } from './receipt.js';
import { puff, wave, eachMoon } from './effects.js';

function collect(b) {
  earn(10 * b.val); if (!inStretch()) S.meter += b.val * S.build.worth;
  puff(b.x, b.y, b.r, b.r + 18, 0.25, 'circle'); sfx.bit();
  if (S.pending <= 0 && S.meter >= formOf(S.form).need) levelUp();
}
function levelUp() {                               // the rim is full: a new form, a clearing ripple, then a power to choose
  const p = S.p;
  S.form++; S.topForm = Math.max(S.topForm, S.form); S.meter = 0; S.shown = 0;
  earn(0, 100 * S.form); p.inv = Math.max(p.inv, 1.2); S.rise = { t: 0 }; S.pending = 0.5;
  wave(S.form > 3 ? 420 : 330, 0.5, true);
  sfx.up(); showForm();
}
function castRipple() {
  const p = S.p, b = S.build;
  if (S.mode !== 'playing' || !b.ripple || p.cd > 0) return;
  wave(b.rippleR, 0.5); p.cd = b.rippleCd; sfx.ripple();
  for (let i = 1; i <= b.echo; i++) S.echoes.push(0.3 * i);
}
function roundOff(e) {
  e.state = 'rounding'; e.t = 0; earn(e.sp.pts, e.sp.pts);
  puff(e.x, e.y, e.size * 0.6, e.size + 26, 0.3, 'circle'); sfx.round();
}
function dropBit(e) {
  const val = e.sp.bit, d = Math.hypot(e.x, e.y), m = A - 24;
  let x = e.x, y = e.y; if (d > m) { x *= m / d; y *= m / d; }
  S.bits.push({ x, y, r: 8 + 3 * val, val, life: 8, age: 1 });
}
function hurt() {
  const p = S.p;
  if (S.shields > 0) {
    S.shields--; note(ABSORBED); p.inv = S.build.grace; S.shake = 0.2; wave(340, 0.35, true);
    sfx.hit(); toast('Your shield took that one.'); return;
  }
  if (S.form === 0) { die(); return; }
  note(S.pending > 0 ? UNCHOSEN : DROPPED);
  const lost = S.pending > 0 ? null : S.powers.pop();
  S.pending = 0; S.form--; S.meter = 0; S.shown = 0; rebuild();
  p.inv = S.build.grace; S.shake = 0.35;
  wave(340, 0.35, true);
  for (let i = 0; i < 3; i++) puff(p.x, p.y, p.r, p.r + 50 + i * 30, 0.35 + i * 0.08, 'pointy');
  sfx.hit(); toast(`${lost ? `Lost ${lost.name}. ` : ''}Back to ${formLabel(S.form)}.`); showForm();
}
function struck(e, dt) {                           // moons and ripples each take a hit off; true once none are left
  const reach = e.size * 0.85 + S.build.moonR;
  let hits = 0;
  e.safe -= dt;
  if (e.safe <= 0 && eachMoon((x, y) => Math.hypot(e.x - x, e.y - y) < reach)) { hits++; e.safe = 0.3; }
  for (const w of S.waves) if (!w.met.has(e) && Math.hypot(e.x - w.x, e.y - w.y) < w.r + e.size * 0.5) { w.met.add(e); hits += w.clears ? Infinity : 1; }
  if (!hits) return false;
  if ((e.hp -= hits) <= 0) return true;
  puff(e.x, e.y, e.size * 0.6, e.size + 12, 0.2, 'pointy');
  return false;
}

export { collect, castRipple, roundOff, dropBit, hurt, struck };
