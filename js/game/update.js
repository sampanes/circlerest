/* One step of simulation. */
import { clamp } from '../lib/math.js';
import { A, ROUND_T, FOLLOW, VMAX, KEY_SPEED } from '../config.js';
import { formOf } from '../world/forms.js';
import { S, input } from '../state.js';
import { sfx } from '../audio/sfx.js';
import { openDraft, reward, crowned } from './run.js';
import { startBoss, moveGold, breakSide } from './polygon.js';
import { danger, goldMark } from './hazards.js';
import { TARGET, settle } from './pi.js';
import { need } from './scaling.js';
import { wave, fade } from './effects.js';
import { direct } from './director.js';
import { collect, castRipple, roundOff, dropBit, hurt, struck } from './rules.js';

function update(dt) {
  const p = S.p, f = formOf(S.form), b = S.build, K = input.keys;
  S.t += dt; if (S.form >= 3) S.hold += dt;
  p.inv = Math.max(0, p.inv - dt); p.cd = Math.max(0, p.cd - dt);
  p.r += (f.r - p.r) * Math.min(1, dt * 10);
  S.orbit += dt * b.orbitV;
  S.shown += (Math.min(1, S.meter / need(S.form, S.topForm)) - S.shown) * Math.min(1, dt * 12);
  fade(dt); settle(dt);
  S.deflect = Math.max(0, S.deflect - dt);
  if (S.reward) { crowned(); return; }               // a run left open at the Polygon's card comes back to it
  if (S.pending > 0 && (S.pending -= dt) <= 0) { openDraft(); if (S.mode !== 'playing') return; }

  // roll
  if (input.mode === 'keys') {
    const kx = (K.has('r') ? 1 : 0) - (K.has('l') ? 1 : 0), ky = (K.has('d') ? 1 : 0) - (K.has('u') ? 1 : 0);
    const n = Math.hypot(kx, ky) || 1, ease = Math.min(1, dt * 14);
    p.vx += (kx / n * KEY_SPEED - p.vx) * ease; p.vy += (ky / n * KEY_SPEED - p.vy) * ease;
  } else {
    let vx = (p.tx - p.x) * FOLLOW, vy = (p.ty - p.y) * FOLLOW; const sp = Math.hypot(vx, vy);
    if (sp > VMAX) { vx *= VMAX / sp; vy *= VMAX / sp; }
    p.vx = vx; p.vy = vy;
  }
  p.x += p.vx * dt; p.y += p.vy * dt;
  const out = Math.hypot(p.x, p.y), lim = A - p.r;
  if (out > lim) { p.x *= lim / out; p.y *= lim / out; }
  if (input.mode === 'keys') { p.tx = p.x; p.ty = p.y; }

  // ripples, and the powers that send them out unasked
  for (let i = S.echoes.length - 1; i >= 0; i--) if ((S.echoes[i] -= dt) <= 0) { S.echoes.splice(i, 1); wave(b.rippleR * 0.85, 0.5); }
  if (b.halo && (S.haloT += dt) >= b.halo) { S.haloT = 0; wave(Math.max(260, b.rippleR * 0.8), 0.5); sfx.ripple(0.35); }
  for (let i = S.waves.length - 1; i >= 0; i--) {
    const w = S.waves[i]; w.t += dt;
    const u = Math.min(1, w.t / w.dur); w.r = w.r0 + (w.max - w.r0) * (1 - (1 - u) ** 3);
    if (w.inward) w.r = w.max * (1 - u);
    if (u >= 1 && w.gravity) {
      w.inward = true; w.t = 0; w.hits = 1 + w.gravity; w.gravity = 0; w.met.clear();
    } else if (u >= 1) S.waves.splice(i, 1);
  }

  // roundness
  const reach = p.r + b.reach;
  for (let i = S.bits.length - 1; i >= 0; i--) {
    const bit = S.bits[i]; bit.life -= dt; bit.age += dt;
    const dx = p.x - bit.x, dy = p.y - bit.y, dist = Math.hypot(dx, dy) || 1;
    if (dist < reach) { const v = Math.min(dist / dt, 260 + 520 * (1 - dist / reach)); bit.x += dx / dist * v * dt; bit.y += dy / dist * v * dt; }
    if (dist < p.r + bit.r) { S.bits.splice(i, 1); collect(bit); }
    else if (bit.life <= 0) S.bits.splice(i, 1);
  }

  if (!S.boss && S.pending <= 0 && S.t >= S.next.boss && S.score >= TARGET * (S.crowns + 1)) startBoss();
  if (danger(dt)) { hurt(); if (S.mode !== 'playing') return; }
  S.guardians = S.foes.filter(e => e.sp.kind === 'Guardian' && e.state === 'live');
  // things with corners
  let nearest = Infinity;
  for (let i = S.foes.length - 1; i >= 0; i--) {
    const e = S.foes[i], sp = e.sp;
    if (e.state === 'warn') {
      if ((e.t -= dt) <= 0) {
        e.state = 'live';
        if (sp.gold) goldMark(e);
      }
      continue;
    }
    if (e.state === 'rounding') {
      e.t += dt; e.x += e.vx * dt * 0.25; e.y += e.vy * dt * 0.25;
      if (e === S.boss) {
        if (e.t >= 1.1) { reward(); return; }
        continue;
      }
      if (e.t >= ROUND_T) { S.foes.splice(i, 1); dropBit(e); }
      continue;
    }
    if (e.state === 'leaving') { if ((e.t += dt) >= 0.4) S.foes.splice(i, 1); continue; }
    e.age += dt;
    if (sp.gold) moveGold(e, dt);
    else if (sp.gene === 'seek') {                      // turns towards you, then gives up
      if (e.age > sp.life) { e.state = 'leaving'; e.t = 0; continue; }
      let turn = Math.atan2(p.y - e.y, p.x - e.x) - e.dir; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      e.dir += clamp(turn, -sp.turn * dt, sp.turn * dt);
      e.vx = Math.cos(e.dir) * e.speed; e.vy = Math.sin(e.dir) * e.speed;
    } else if (sp.gene === 'weave') {              // snakes from side to side along its heading
      e.phase += sp.freq * dt; const side = sp.amp * sp.freq * Math.cos(e.phase);
      e.vx = Math.cos(e.dir) * e.speed - Math.sin(e.dir) * side; e.vy = Math.sin(e.dir) * e.speed + Math.cos(e.dir) * side;
    } else if (sp.gene === 'spiral' && !e.free) {  // winds in towards the centre, then flies straight out
      const r0 = Math.hypot(e.x, e.y) || 1, nx = e.x / r0, ny = e.y / r0, c = Math.cos(sp.pitch), s = Math.sin(sp.pitch);
      e.vx = (-ny * sp.sgn * c - nx * s) * e.speed; e.vy = (nx * sp.sgn * c - ny * s) * e.speed;
      if (r0 < 70) e.free = true;
    }
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (sp.spin) e.rot += sp.spin * dt; else e.rot = Math.atan2(e.vy, e.vx) + Math.PI / 2;
    const r = Math.hypot(e.x, e.y) || 1, outward = e.x * e.vx + e.y * e.vy > 0;
    if (sp.gene === 'bounce' && outward && e.bounces > 0 && r > A - e.size * 0.8) {
      const nx = e.x / r, ny = e.y / r, dot = e.vx * nx + e.vy * ny;
      e.vx -= 2 * dot * nx; e.vy -= 2 * dot * ny; e.bounces--;
    } else if (outward && r > A + e.size + 10) { S.foes.splice(i, 1); continue; }
    if (struck(e, dt)) {
      if (!breakSide(e)) roundOff(e);
      if (e === S.boss && e.state === 'rounding') {
        e.vx = e.vy = 0;
        S.foes = [e]; S.hazard = null;
        S.p.inv = 2;
        return;
      }
      continue;
    }
    const gap = Math.hypot(e.x - p.x, e.y - p.y);
    if (gap - e.size < nearest) nearest = gap - e.size;
    if (p.inv <= 0 && gap < p.r * 0.9 * b.slim + e.size * sp.hit) { hurt(); if (S.mode !== 'playing') return; }
  }
  if (b.reflex && nearest < p.r + 80) castRipple(true);
  // seekers jostle instead of stacking
  const pack = S.foes.filter(e => e.sp.gene === 'seek' && e.state === 'live');
  for (let i = 0; i < pack.length; i++) for (let j = i + 1; j < pack.length; j++) {
    const a = pack[i], c = pack[j], dx = c.x - a.x, dy = c.y - a.y, dd = Math.hypot(dx, dy) || 1, min = (a.size + c.size) * 0.95;
    if (dd < min) { const push = (min - dd) / 2; a.x -= dx / dd * push; a.y -= dy / dd * push; c.x += dx / dd * push; c.y += dy / dd * push; }
  }
  direct(dt);
}

export { update };
