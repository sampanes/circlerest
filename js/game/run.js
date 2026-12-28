/* The life of a run: begin, pause, draft a power, die, finish. */
import { fmt, clock } from '../lib/math.js';
import { mulberry32, newSeed } from '../lib/random.js';
import { formLabel } from '../world/forms.js';
import { makeWorld } from '../world/world.js';
import { codeOf, offer, buildOf } from '../world/powers.js';
import { S, input } from '../state.js';
import { remember, closer } from '../storage.js';
import { game, el } from '../ui/dom.js';
import { toast, showWorld, setMode } from '../ui/hud.js';
import { forgetLink } from '../ui/share.js';
import { audioOn } from '../audio/synth.js';
import { sfx } from '../audio/sfx.js';
import { musicReset } from '../audio/sequencer.js';
import { earn, landing, past, missOf, pct, HIT, ROLL, PERFECT } from './pi.js';
import { note, takeReceipt, costly, PICKED } from './receipt.js';
import { aim, puff, wave, fade } from './effects.js';
import { spawnBit } from './director.js';

let overAt = 0, draftAt = 0;
function rebuild() { S.build = buildOf(S.powers); S.peak = Math.max(S.peak, S.build.power); }     // scoring follows the peak, so a hit never slows you into a closer landing
function resetRun(seed) {
  S.world = makeWorld(seed); S.rng = mulberry32(seed ^ 0x9E3779B9); S.perkRng = mulberry32(seed ^ 0x85EBCA6B);
  Object.assign(S, { t: 0, score: 0, form: 0, topForm: 0, meter: 0, shown: 0, hold: 0, shake: 0, orbit: 0, rise: null, dying: 0,
    pending: 0, offers: null, haloT: 0, pot: -1.2, wavePot: 0, powers: [], echoes: [],
    shields: 0, won: false, peak: 0, pace: 0, topPace: 0, roll: null, log: [], last: null });
  rebuild();
  S.foes.length = S.bits.length = S.waves.length = S.puffs.length = 0;
  Object.assign(S.p, { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, r: 30, inv: 1.2, cd: 0 });
  S.next = { bit: 0.4, spawn: 0.5, waveCost: 5, heavy: 1 };
  input.keys.clear(); input.touchId = null;
  musicReset(); showWorld(); forgetLink(seed);
  for (let i = 0; i < 4; i++) spawnBit();
}
function begin(sameArena) {
  audioOn(); resetRun(sameArena || S.fresh ? S.world.seed : newSeed()); S.fresh = false;
  if (input.mode === 'mouse') aim(input.mx, input.my);
  el.toast.classList.remove('is-on');
  setMode('playing'); game.focus({ preventScroll: true });
}
function pause() {
  if (S.mode !== 'playing') return;
  input.keys.clear(); setMode('paused'); el.resume.focus({ preventScroll: true });
}
function resume() {
  if (S.mode !== 'paused') return;
  audioOn(); setMode('playing'); game.focus({ preventScroll: true });
}
function die() {
  const p = S.p;
  setMode('dying'); S.dying = 0; S.shake = 0.5; input.keys.clear();
  for (let i = 0; i < 5; i++) puff(p.x, p.y, p.r * 0.6, p.r + 40 + i * 30, 0.45 + i * 0.07, 'pointy');
  sfx.hit(); sfx.over();
}
function win() {                                   // crossed pi
  const p = S.p;
  S.won = true; S.dying = 0; S.roll = { from: S.score, to: landing(), ring: 0 }; input.keys.clear(); setMode('dying');
  for (let i = 0; i < 6; i++) puff(p.x, p.y, p.r, 160 + i * 150, 0.5 + i * 0.1, 'circle');
  sfx.up(); toast('Pi! Now you roll to a stop.', 3000);
}
function wrapUp(dt) {                              // the moment after a run ends; a winner keeps rolling through it
  const p = S.p, w = S.roll;
  S.dying += dt; fade(dt);
  if (w) {
    S.score = Math.round(w.from + (w.to - w.from) * Math.min(1, S.dying / ROLL));
    if ((w.ring += dt) >= 0.314 && S.dying < ROLL) { w.ring = 0; puff(p.x, p.y, p.r, 420, 0.7, 'circle'); sfx.bit(); }
  }
  if (S.dying >= (w ? ROLL : 1)) finish();
}
function finish() {
  const top = S.topForm, score = Math.round(S.score), hits = costly(S.log), miss = missOf(score, hits), mine = S.won ? { hits, miss, t: Math.floor(S.t), score } : null;
  const beat = S.won ? closer(S.win, mine) === mine : !S.win && score > S.best;
  S.last = takeReceipt();
  S.best = Math.max(S.best, score); S.win = closer(S.win, mine);
  remember();
  el.verdict.textContent = !S.won ? 'cornered' : miss < PERFECT ? 'perfect pi' : 'you win'; el.verdict.classList.toggle('is-lost', !S.won);
  el.epitaph.textContent =
    S.won ? `You overshot pi by ${pct(past(score))}.${hits ? ` ${hits} ${hits === 1 ? 'hit adds' : 'hits add'} ${pct(HIT * hits)}, so you missed by ${pct(miss)}.` : ' Not a scratch on you.'}` :
    top > 3 ? `You reached ${formLabel(top)}, ${top - 3} past circlerest.` :
    top === 3 ? `You were the circlerest circle for ${S.hold.toFixed(1)} seconds.` :
    top === 2 ? 'You got as far as circlerer. One form short of circlerest.' :
    top === 1 ? 'You got as far as circler. Circlerest is two forms away.' :
    'You stayed a plain circle. Collect roundness to grow rings.';
  el.final.textContent = fmt(score); el.finalBest.textContent = (S.win ? pct(S.win.miss) : fmt(S.best)) + (beat ? ' new' : '');
  el.finalTime.textContent = clock(S.t);
  overAt = performance.now(); setMode('over');
  setTimeout(() => { if (S.mode === 'over') el.again.focus({ preventScroll: true }); }, 500);
}
function openDraft() {
  const name = formLabel(S.form);
  S.offers = offer(S.build, S.form, S.perkRng);
  el.draftForm.textContent = name; el.draftForm.style.setProperty('--fit', Math.min(1, 10 / name.length).toFixed(3));
  el.draftSay.textContent = S.form === 3 ? 'You are the circlerest circle. Choose a circler power.' : 'Strong powers overshoot pi more.';
  el.opts.forEach((btn, i) => { btn.querySelector('b').textContent = S.offers[i].name + '.'; btn.querySelector('span span').textContent = S.offers[i].text; });
  el.toast.classList.remove('is-on'); input.keys.clear(); draftAt = performance.now();
  setMode('choosing');
}
function choose(i) {
  if (S.mode !== 'choosing' || performance.now() - draftAt < 350 || !S.offers[i]) return;
  const pw = S.offers[i];
  S.powers.push(pw); S.offers = null; note(PICKED + codeOf(pw.id));
  if (pw.bonus) earn(pw.bonus);
  if (pw.shield) S.shields += pw.shield;
  if (pw.blast) wave(1100, 0.7, Infinity);
  rebuild(); S.p.inv = Math.max(S.p.inv, 1);
  setMode('playing'); game.focus({ preventScroll: true });
  toast(`${formLabel(S.form)}. ${pw.name}.`);
}

export { overAt, rebuild, resetRun, begin, pause, resume, die, win, wrapUp, openDraft, choose };
