/* Score, ladder, toast, labels, and which card is showing. */
import { fmt } from '../lib/math.js';
import { coarse } from '../config.js';
import { formName, formTag } from '../world/forms.js';
import { S } from '../state.js';
import { REGAIN } from '../game/scaling.js';
import { game, el } from './dom.js';
import { shelf } from '../storage.js';

const shown = { score: -1, best: -1, cd: -1, mult: '' };
let toastTimer = 0;
function toast(msg, ms = 2200) {
  el.toast.textContent = msg; el.toast.classList.add('is-on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.toast.classList.remove('is-on'), ms);
}
const TIPS = ['Fill the rim to get here, then choose a power.', 'Touch a corner and you drop a form, and lose its power.', 'The forms never run out.'];
function showForm() {                              // the ladder is a window of four forms that slides as you climb
  const first = Math.max(0, S.form - 2);
  el.ladder.forEach((li, j) => {
    const n = first + j, name = formName(n), pw = S.powers[n - 1], [b, tag, more] = li.children;
    li.classList.toggle('is-done', n < S.form); li.classList.toggle('is-now', n === S.form);
    if (n === S.form) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    b.textContent = formTag(n); b.title = name;
    const back = REGAIN < 1 && n > S.form && n <= S.topForm;   // held before and lost: the rim fills sooner on the way back
    tag.textContent = n === 0 ? 'no power' : pw ? pw.name : n === S.form ? 'choosing' : back ? 'a new power, sooner' : 'a new power';
    more.textContent = n === 0 ? 'Collect roundness to fill the rim.' : pw ? pw.text : n === S.form ? 'Choosing a power.'
      : back ? 'You have been this round before, so the rim fills faster.' : TIPS[Math.min(2, n - S.form - 1)];
  });
  el.ripple.disabled = !((S.build.ripple || S.boss) && S.mode === 'playing');
  el.rippleKey.textContent = S.build.ripple || S.boss ? (coarse ? 'tap' : 'space') : 'locked';
}
function showSound() { el.sound.textContent = S.sound ? 'Sound on' : 'Sound off'; el.sound.setAttribute('aria-pressed', String(S.sound)); }
function showWorld() {
  const w = S.world, name = document.createElement('b');
  name.textContent = `Arena ${w.name}.`;
  el.sheet.replaceChildren(name, ` ${w.art.label[0].toUpperCase()}${w.art.label.slice(1)}, ${w.music.label}, ${w.species.length} kinds of corners.`);
  el.replay.textContent = `Replay arena ${w.name}`;
}
function showHud() {
  if (S.rival && S.score > S.rival) { S.rival = 0; toast('You passed the run you were sent.', 3200); }
  const sc = Math.round(S.score), best = fmt(Math.max(S.best, S.trial ? 0 : sc)), b = S.build;
  if (sc !== shown.score) {                        // past nine characters the digits shrink, so the score never reaches the buttons
    const text = fmt(sc); shown.score = sc; el.score.textContent = text; el.score.style.setProperty('--fit', Math.min(1, 9 / text.length).toFixed(3));
  }
  if (best !== shown.best) { shown.best = best; el.best.textContent = best; }
  const mult = [b.slice > 1 && `×${b.slice.toFixed(2)}`, S.streak && `streak ${S.streak}`, S.mends ? `${S.shields} ◆ +${S.mends}/3` : S.shields && `${S.shields} shield${S.shields === 1 ? '' : 's'}`]
    .filter(Boolean).join(' · ');                    // what Slices of pi are doing to the score, and the hits you can take for nothing
  if (mult !== shown.mult) { shown.mult = mult; el.mult.textContent = mult; }
  const q = b.ripple || S.boss ? Math.round((1 - S.p.cd / (b.ripple ? b.rippleCd : 1.5)) * 36) / 36 : 0;
  if (q !== shown.cd) { shown.cd = q; el.ripple.style.setProperty('--cd', q); el.ripple.classList.toggle('is-ready', q >= 1); }
}
function setMode(m) {
  S.mode = m;
  el.victory.hidden = m !== "victory";
  game.classList.toggle('is-playing', m === 'playing' || m === 'dying');
  game.classList.toggle('in-run', m !== 'title' && m !== 'over');
  el.title.hidden = m !== 'title'; el.over.hidden = m !== 'over'; el.paused.hidden = m !== 'paused'; el.draft.hidden = m !== 'choosing'; el.review.hidden = m !== 'review';
  el.sealCard.hidden = m !== 'seal'; el.shelfCard.hidden = m !== 'shelf';
  if (m === 'title') el.shelfOpen.hidden = !shelf().length;
  el.pause.disabled = !(m === 'playing' || m === 'paused');
  el.pause.textContent = m === 'paused' ? 'Resume' : 'Pause';
  el.unroll.hidden = !S.rolling;
  el.endRun.dataset.armed = ''; el.endRun.textContent = 'End run, keep the score';
  showForm();
}

export { toast, showForm, showSound, showWorld, showHud, setMode };
