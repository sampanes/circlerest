/* What happens when things touch: collect, level up, round off, get hurt. */
import { A } from '../config.js';
import { formName, formOf } from '../world/forms.js';
import { S } from '../state.js';
import { toast, showForm } from '../ui/hud.js';
import { sfx } from '../audio/sfx.js';
import { rebuild, die } from './run.js';
import { puff, wave, eachMoon } from './effects.js';

function collect(b) {
  S.score += 10 * b.val * (S.form + 1); S.meter += b.val * S.build.worth;
  puff(b.x, b.y, b.r, b.r + 18, 0.25, 'circle'); sfx.bit();
  if (S.pending <= 0 && S.meter >= formOf(S.form).need) levelUp();
}
function levelUp() {                               // the rim is full: a new form, a clearing ripple, then a power to choose
  const p = S.p;
  S.form++; S.topForm = Math.max(S.topForm, S.form); S.meter = 0; S.shown = 0;
  S.score += 100 * S.form; p.inv = Math.max(p.inv, 1.2); S.rise = { t: 0 }; S.pending = 0.5;
  if (S.form > 3) wave(1100, 0.9); else wave(330, 0.5);          // past circlerest you come full circle
  sfx.up(); showForm();
}
function castRipple() {
  const p = S.p, b = S.build;
  if (S.mode !== 'playing' || !b.ripple || p.cd > 0) return;
  wave(b.rippleR, 0.5); p.cd = b.rippleCd; sfx.ripple();
  for (let i = 1; i <= b.echo; i++) S.echoes.push(0.3 * i);
}
function roundOff(e) {
  e.state = 'rounding'; e.t = 0; S.score += e.sp.pts;
  puff(e.x, e.y, e.size * 0.6, e.size + 26, 0.3, 'circle'); sfx.round();
}
function dropBit(e) {
  const val = e.sp.bit, d = Math.hypot(e.x, e.y), m = A - 24;
  let x = e.x, y = e.y; if (d > m) { x *= m / d; y *= m / d; }
  S.bits.push({ x, y, r: 8 + 3 * val, val, life: 8, age: 1 });
}
function hurt() {
  const p = S.p;
  if (S.form === 0) { die(); return; }
  const lost = S.pending > 0 ? null : S.powers.pop();
  S.pending = 0; S.form--; S.meter = 0; S.shown = 0; rebuild();
  p.inv = S.build.grace; S.shake = 0.35;
  wave(340, 0.35);
  for (let i = 0; i < 3; i++) puff(p.x, p.y, p.r, p.r + 50 + i * 30, 0.35 + i * 0.08, 'pointy');
  sfx.hit(); toast(`${lost ? `Lost ${lost.name}. ` : ''}Back to ${formName(S.form)}.`); showForm();
}
function touched(e) {                              // has a moon or a ripple reached this corner-haver?
  const reach = e.size * 0.85 + S.build.moonR;
  if (eachMoon((x, y) => Math.hypot(e.x - x, e.y - y) < reach)) return true;
  for (const w of S.waves) if (Math.hypot(e.x - w.x, e.y - w.y) < w.r + e.size * 0.5) return true;
  return false;
}

export { collect, castRipple, roundOff, dropBit, hurt, touched };
