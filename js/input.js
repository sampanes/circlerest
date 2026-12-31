/* Keyboard, mouse, touch and buttons, turned into game actions. */
import { VOL, TOUCH_GAIN, KEYS, coarse } from './config.js';
import { S, input } from './state.js';
import { remember } from './storage.js';
import { game, el } from './ui/dom.js';
import { V, toWorld } from './ui/view.js';
import { toast, showSound } from './ui/hud.js';
import { sendLink } from './ui/share.js';
import { shownRun } from './ui/review.js';
import { back } from './ui/seals.js';
import { master, audioOn, tone } from './audio/synth.js';
import { continueRun, finishRun, endRun, overAt, begin, tryBuild, challenge, pause, resume, choose } from './game/run.js';
import { aim } from './game/effects.js';
import { castRipple } from './game/rules.js';

document.getElementById('continue-run').addEventListener('click', continueRun);
document.getElementById('finish-run').addEventListener('click', finishRun);
// Opened with ?embed inside another page: once nothing is moving, Esc hands control back to that page. Twice always gets you out of a run.
const embedded = window.parent !== window && new URLSearchParams(location.search).has('embed');
const canLeave = () => embedded && (['title', 'paused', 'over'].includes(S.mode) || S.mode === 'review' && el.runBack.hidden);   // other cards go back first
const asksFirst = () => embedded && ['choosing', 'victory', 'dying'].includes(S.mode);   // nothing here to pause, and one stray press must not close it
const ASK = 2200;
let askedAt = -ASK;
el.pauseLeave.hidden = !embedded || coarse;

addEventListener('keydown', e => {
  if (e.code === 'Escape' && (canLeave() || asksFirst())) {
    e.preventDefault(); if (e.repeat) return;
    if (canLeave() || performance.now() - askedAt < ASK) { remember(); window.parent.postMessage('circlerest:leave', '*'); }
    else { askedAt = performance.now(); toast('Press Esc again to leave.', ASK); }
    return;
  }
  const onControl = e.target instanceof Element && e.target.closest('button,a');
  if (S.mode === 'playing') {
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) castRipple(); return; }
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); pause(); return; }
    const d = KEYS[e.code];
    if (d) { e.preventDefault(); input.keys.add(d); input.mode = 'keys'; }
  } else if (S.mode === 'paused') {
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); resume(); }
  } else if (S.mode === 'choosing') {
    const i = ['1', '2', '3'].indexOf(e.key);
    if (i >= 0) { e.preventDefault(); choose(i); }
  } else if (e.code === 'Escape' && (S.mode === 'seal' || S.mode === 'shelf' || S.mode === 'review' && !el.runBack.hidden)) {
    e.preventDefault(); back();
  } else if ((S.mode === 'title' || S.mode === 'over') && (e.code === 'Enter' || e.code === 'Space') && !e.repeat && !onControl) {
    if (S.mode === 'over' && performance.now() - overAt < 500) return;
    e.preventDefault(); begin(false);
  }
});
addEventListener('keyup', e => { const d = KEYS[e.code]; if (d) input.keys.delete(d); });
addEventListener('blur', () => { input.keys.clear(); pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); remember(); } });
addEventListener('pagehide', remember);          // closing or refreshing mid-run still keeps the score

game.addEventListener('pointerdown', e => {
  if (e.target.closest('button') || S.mode !== 'playing') return;
  if (e.pointerType === 'mouse') { if (e.button === 0) castRipple(); return; }
  if (input.touchId === null) {
    input.touchId = e.pointerId; input.lx = e.clientX; input.ly = e.clientY; input.downAt = performance.now(); input.moved = 0; input.mode = 'touch';
    try { game.setPointerCapture(e.pointerId); } catch {}
  } else castRipple();                             // a second finger ripples
});
game.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') {
    const w = toWorld(e.clientX, e.clientY); input.mx = w.x; input.my = w.y; input.mode = 'mouse';
    if (S.mode === 'playing') aim(w.x, w.y);
    return;
  }
  if (e.pointerId !== input.touchId || S.mode !== 'playing') return;
  const dx = e.clientX - input.lx, dy = e.clientY - input.ly;
  input.lx = e.clientX; input.ly = e.clientY; input.moved += Math.hypot(dx, dy); input.mode = 'touch';
  aim(S.p.tx + dx / V.s * TOUCH_GAIN, S.p.ty + dy / V.s * TOUCH_GAIN);
});
const lift = e => {
  if (e.pointerId !== input.touchId) return;
  input.touchId = null;
  if (e.type === 'pointerup' && performance.now() - input.downAt < 220 && input.moved < 12) castRipple();   // a tap ripples
};
game.addEventListener('pointerup', lift); game.addEventListener('pointercancel', lift);

el.play.addEventListener('click', () => begin(false));
el.again.addEventListener('click', () => begin(false));
el.replay.addEventListener('click', () => begin(true));
el.share.addEventListener('click', () => sendLink(S.last));
el.runPlay.addEventListener('click', () => { if (el.runBack.hidden) challenge(shownRun()); else begin(true); });   // no way back means somebody sent it
el.runBuild.addEventListener('click', () => tryBuild(shownRun()));
el.resume.addEventListener('click', resume);
el.unroll.addEventListener('click', () => { S.rolling = false; resume(); toast('You choose again at the next form.'); });
el.endRun.addEventListener('click', () => {        // two presses, so a stray tap cannot end a long run
  if (el.endRun.dataset.armed) { endRun(); return; }
  el.endRun.dataset.armed = '1'; el.endRun.textContent = 'Press again to end the run';
});
el.opts.forEach((btn, i) => btn.addEventListener('click', () => choose(i)));
el.pause.addEventListener('click', () => { if (S.mode === 'playing') pause(); else resume(); });
el.sound.addEventListener('click', () => {
  S.sound = !S.sound; audioOn(); if (master) master.gain.value = S.sound ? VOL : 0;
  showSound(); remember(); if (S.sound) tone(660, 880, 0.09);
});
el.ripple.addEventListener('pointerdown', e => { e.preventDefault(); castRipple(); });
el.ripple.addEventListener('click', castRipple);
