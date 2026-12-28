/* The life of a run: begin, pause, draft a power, die, finish. */
import { fmt } from '../lib/math.js';
import { mulberry32, newSeed } from '../lib/random.js';
import { formName } from '../world/forms.js';
import { makeWorld } from '../world/world.js';
import { offer, buildOf } from '../world/powers.js';
import { S, input } from '../state.js';
import { remember } from '../storage.js';
import { game, el } from '../ui/dom.js';
import { toast, showWorld, setMode } from '../ui/hud.js';
import { forgetLink } from '../ui/share.js';
import { audioOn } from '../audio/synth.js';
import { sfx } from '../audio/sfx.js';
import { musicReset } from '../audio/sequencer.js';
import { aim, puff } from './effects.js';
import { spawnBit } from './director.js';

let overAt = 0, draftAt = 0;
function rebuild() { S.build = buildOf(S.powers); }
function resetRun(seed) {
  S.world = makeWorld(seed); S.rng = mulberry32(seed ^ 0x9E3779B9); S.perkRng = mulberry32(seed ^ 0x85EBCA6B);
  Object.assign(S, { t: 0, score: 0, form: 0, topForm: 0, meter: 0, shown: 0, hold: 0, shake: 0, orbit: 0, rise: null, dying: 0,
    pending: 0, offers: null, haloT: 0, pot: -1.2, wavePot: 0, powers: [], echoes: [] });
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
function finish() {
  const beat = Math.round(S.score) > S.best, top = S.topForm;
  if (beat) S.best = Math.round(S.score);
  remember();
  el.epitaph.textContent =
    top > 3 ? `You reached ${formName(top)}, ${top - 3} past circlerest.` :
    top === 3 ? `You were the circlerest circle for ${S.hold.toFixed(1)} seconds.` :
    top === 2 ? 'You got as far as circlerer. One form short of circlerest.' :
    top === 1 ? 'You got as far as circler. Circlerest is two forms away.' :
    'You stayed a plain circle. Collect roundness to grow rings.';
  el.final.textContent = fmt(S.score); el.finalBest.textContent = fmt(S.best) + (beat ? ' new' : '');
  el.finalTime.textContent = `${Math.round(S.t)} s`;
  overAt = performance.now(); setMode('over');
  setTimeout(() => { if (S.mode === 'over') el.again.focus({ preventScroll: true }); }, 500);
}
function openDraft() {
  const name = formName(S.form);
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
  S.powers.push(pw); S.offers = null; if (pw.bonus) S.score += pw.bonus;
  rebuild(); S.p.inv = Math.max(S.p.inv, 1);
  setMode('playing'); game.focus({ preventScroll: true });
  toast(`${formName(S.form)}. ${pw.name}.`);
}

export { overAt, rebuild, resetRun, begin, pause, resume, die, finish, openDraft, choose };
