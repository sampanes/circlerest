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
import { earn, offBy, TARGET } from './pi.js';
import { note, takeReceipt, PICKED } from './receipt.js';
import { aim, puff, wave } from './effects.js';
import { spawnBit } from './director.js';

let overAt = 0, draftAt = 0;
function rebuild() { S.build = buildOf(S.powers); }
function resetRun(seed) {
  S.world = makeWorld(seed); S.rng = mulberry32(seed ^ 0x9E3779B9); S.perkRng = mulberry32(seed ^ 0x85EBCA6B);
  Object.assign(S, { t: 0, score: 0, form: 0, topForm: 0, meter: 0, shown: 0, hold: 0, shake: 0, orbit: 0, rise: null, dying: 0,
    pending: 0, offers: null, haloT: 0, pot: -1.2, wavePot: 0, powers: [], echoes: [],
    shields: 0, stretch: false, won: false, log: [], last: null });
  rebuild();
  S.foes.length = S.bits.length = S.waves.length = S.puffs.length = 0;
  Object.assign(S.p, { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, r: 30, inv: 1.2, cd: 0 });
  S.next = { bit: 0.4, spawn: 0.5, waveCost: 5 };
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
function win() {                                   // reached pi, or chose to stop just short of it
  const p = S.p;
  S.won = true; S.dying = 0; input.keys.clear(); setMode('dying');
  for (let i = 0; i < 6; i++) puff(p.x, p.y, p.r, 160 + i * 150, 0.5 + i * 0.1, 'circle');
  sfx.up();
}
function finish() {
  const top = S.topForm, score = Math.round(S.score), off = offBy(score), mine = S.won ? { off, t: Math.floor(S.t), score } : null;
  const beat = S.won ? closer(S.win, mine) === mine : !S.win && score > S.best;
  S.last = takeReceipt();
  S.best = Math.max(S.best, score); S.win = closer(S.win, mine);
  remember();
  el.verdict.textContent = !S.won ? 'cornered' : off ? 'you win' : 'perfect pi'; el.verdict.classList.toggle('is-lost', !S.won);
  el.epitaph.textContent =
    S.won ? (!off ? 'You landed right on pi. Nothing is rounder.' : score < TARGET ? `You stopped ${fmt(off)} short of pi.` : `You rolled ${fmt(off)} past pi.`) :
    top > 3 ? `You reached ${formLabel(top)}, ${top - 3} past circlerest.` :
    top === 3 ? `You were the circlerest circle for ${S.hold.toFixed(1)} seconds.` :
    top === 2 ? 'You got as far as circlerer. One form short of circlerest.' :
    top === 1 ? 'You got as far as circler. Circlerest is two forms away.' :
    'You stayed a plain circle. Collect roundness to grow rings.';
  el.final.textContent = fmt(score); el.finalBest.textContent = fmt(S.win ? S.win.score : S.best) + (beat ? ' new' : '');
  el.finalTime.textContent = clock(S.t);
  overAt = performance.now(); setMode('over');
  setTimeout(() => { if (S.mode === 'over') el.again.focus({ preventScroll: true }); }, 500);
}
function openDraft() {
  const name = formLabel(S.form);
  S.offers = offer(S.build, S.form, S.perkRng);
  el.draftForm.textContent = name; el.draftForm.style.setProperty('--fit', Math.min(1, 10 / name.length).toFixed(3));
  el.draftSay.textContent = S.form === 3 ? 'You are the circlerest circle. Choose a circler power.' : 'Choose a circler power.';
  el.opts.forEach((btn, i) => { btn.querySelector('b').textContent = S.offers[i].name + '.'; btn.querySelector('span span').textContent = S.offers[i].text; });
  el.toast.classList.remove('is-on'); input.keys.clear(); draftAt = performance.now();
  setMode('choosing');
}
function choose(i) {
  if (S.mode !== 'choosing' || performance.now() - draftAt < 350 || !S.offers[i]) return;
  const pw = S.offers[i];
  S.powers.push(pw); S.offers = null; note(PICKED + codeOf(pw.id));
  if (pw.bonus) earn(0, pw.bonus);
  if (pw.shield) S.shields += pw.shield;
  if (pw.blast) wave(1100, 0.7, true);
  rebuild(); S.p.inv = Math.max(S.p.inv, 1);
  setMode('playing'); game.focus({ preventScroll: true });
  toast(`${formLabel(S.form)}. ${pw.name}.`);
}

export { overAt, rebuild, resetRun, begin, pause, resume, die, win, finish, openDraft, choose };
