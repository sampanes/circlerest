/* What happens when things touch: collect, level up, round off, get hurt. */
import { A } from '../config.js';
import { formLabel } from '../world/forms.js';
import { found } from '../world/powers.js';
import { S } from '../state.js';
import { toast, showForm } from '../ui/hud.js';
import { sfx } from '../audio/sfx.js';
import { rebuild, die } from './run.js';
import { swarm, ROLL, toll, rim, crack } from './scaling.js';
import { earn } from './pi.js';
import { note, ABSORBED, UNCHOSEN, DROPPED } from './receipt.js';
import { puff, wave, eachMoon } from './effects.js';

function collect(b) {
  earn(10 * b.val * (1 + S.peak)); S.meter += b.val * S.build.worth;
  puff(b.x, b.y, b.r, b.r + 18, 0.25, 'circle'); sfx.bit();
  if (S.pending <= 0 && S.meter >= rim(S.form)) levelUp();
}
function levelUp() {                               // the rim is full: a new form, a clearing ripple, then a power to choose
  const p = S.p;
  S.form++; S.topForm = Math.max(S.topForm, S.form); S.meter = 0; S.shown = 0;
  earn(100 * S.form); p.inv = Math.max(p.inv, 1.2); S.rise = { t: 0 }; S.pending = 0.5;
  wave(S.form > 3 ? 420 : 330, 0.5, 3);
  sfx.up(); showForm();
}
function castRipple(automatic = false) {
  const p = S.p, b = S.build;
  if (S.mode !== 'playing' || (!b.ripple && !S.boss) || p.cd > 0) return;
  wave(b.ripple ? b.rippleR : 500, 0.5); p.cd = b.ripple ? b.rippleCd : 1.5; sfx.ripple();
  if (automatic !== true && b.gravity) S.waves.at(-1).gravity = b.gravity;
  for (let i = 1; i <= b.echo; i++) S.echoes.push(0.3 * i);
}
function roundOff(e) {
  e.state = 'rounding'; e.t = 0; earn(e.sp.pts);
  puff(e.x, e.y, e.size * 0.6, e.size + 26, 0.3, 'circle'); sfx.round();
}
function dropBit(e) {                              // a swarm drops no more in all than the few it replaced
  if (!e.sp.heavy && S.rng() * swarm(S.form) > 1) return;
  const val = e.sp.bit, d = Math.hypot(e.x, e.y), m = A - 24;
  let x = e.x, y = e.y; if (d > m) { x *= m / d; y *= m / d; }
  S.bits.push({ x, y, r: 8 + 3 * val, val, life: 8, age: 1 });
}
function hurt() {
  if (S.hazard) S.hazard.failed = true;
  const p = S.p;
  if (S.shields > 0) {                             // shields take the whole hit: forms, powers and streak all stay. Later corners break more than one
    const broke = Math.min(S.shields, crack(S.crowns));
    S.shields -= broke; note(ABSORBED); p.inv = S.build.grace; S.shake = 0.2; wave(340, 0.35, 3);
    puff(p.x, p.y, p.r + 8, p.r + 46, 0.3, 'circle');
    sfx.hit(); toast(broke > 1 ? (S.shields ? `${broke} shields took that. ${S.shields} left.` : `Your last ${broke} shields took that.`)
      : S.shields ? `A shield took that. ${S.shields} left.` : 'Your last shield took that.', 2200, 2); return;
  }
  const streak = S.streak >= ROLL ? ` Streak of ${S.streak} over.` : '';
  S.streak = 0; S.rolling = false;                 // a touch that gets through ends the streak
  if (S.form === 0) { die(); return; }
  const cost = Math.min(S.form, toll(S.crowns));   // the further you have come, the more a touch takes
  let lost = null;
  for (let i = 0; i < cost; i++) {                 // one line in the record for every form that goes
    note(S.pending > 0 ? UNCHOSEN : DROPPED);
    lost = S.pending > 0 ? null : S.powers.pop();
    if (lost) S.lost.push(lost);                   // on the pile, newest on top
    S.pending = 0; S.form--;
  }
  S.fell = true;                                   // fill this rim and one power off the pile comes back, with the new one. Another touch first, and it is still only one
  S.meter = 0; S.shown = 0; rebuild();
  p.inv = S.build.grace; S.shake = 0.35;
  wave(340, 0.35, 3);
  for (let i = 0; i < 3; i++) puff(p.x, p.y, p.r, p.r + 50 + i * 30, 0.35 + i * 0.08, 'pointy');
  const f = found(S.lost, S.build);
  const hope = !f.length ? '' : f.length > 1 ? ` Fill the rim to win one of ${f.length} back.` : ` Fill the rim to win ${cost === 1 && f[0].pw === lost ? 'it' : f[0].pw.name} back.`;
  sfx.hit(); toast(`${cost > 1 ? `Lost ${cost} forms.` : lost ? `Lost ${lost.name}.` : `Back to ${formLabel(S.form)}.`}${hope}${streak}`, 3200, 2); showForm();
}
function struck(e, dt) {                           // has a moon or a ripple finished this corner-haver off?
  const reach = e.size * 0.85;
  let hits = 0;
  if ((e.safe -= dt) > 0) return false;            // a heavy shrugs for a moment after each hit
  if (!e.sp.heavy && S.guardians.some(g => g.state === 'live' && Math.hypot(g.x - e.x, g.y - e.y) < 145)) return false;
  if (!S.deflect && eachMoon((x, y, scale = 1) => Math.hypot(e.x - x, e.y - y) < reach + S.build.moonR * scale)) {
    hits = 1;
    if (e.sp.kind === 'Reflector') { S.deflect = 0.45; S.orbit += Math.PI / 2; }
  }
  for (const w of S.waves) {
    if (w.met.has(e)) continue;
    const d = Math.hypot(e.x - w.x, e.y - w.y);
    if (w.inward ? Math.abs(d - w.r) > e.size + 35 : d >= w.r + e.size * 0.5) continue;
    w.met.add(e);
    hits = Math.max(hits, w.hits);
    if (w.inward && e !== S.boss) {
      e.x += (w.x - e.x) * 0.18;
      e.y += (w.y - e.y) * 0.18;
    }
  }
  if (!hits) return false;
  if (e.sp.heavy) hits += S.relics.filter(id => id === 'impact').length;
  if ((e.hp -= hits) <= 0) return true;
  e.safe = 0.25; puff(e.x, e.y, e.size * 0.7, e.size + 14, 0.2, 'heavy');
  return false;
}

export { collect, castRipple, roundOff, dropBit, hurt, struck };
