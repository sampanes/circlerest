/* Score, ladder, toast, labels, and which card is showing. */
import { fmt } from '../lib/math.js';
import { coarse } from '../config.js';
import { formName, formTag } from '../world/forms.js';
import { S } from '../state.js';
import { found } from '../world/powers.js';
import { mend } from '../game/scaling.js';
import { game, el } from './dom.js';
import { shelf } from '../storage.js';

const shown = { score: -1, best: -1, cd: -1, mult: '' };
// The message on screen and the ones waiting behind it. A report (rank 1: what a gold corner does, a Polygon, a prize) always gets its time to be read.
const T = { now: null, next: [], held: false };
let toastTimer = 0;
function put(m, ms = m.ms) {
  T.now = m; m.until = performance.now() + ms;
  el.toast.textContent = m.msg; el.toast.classList.add('is-on');
  clearTimeout(toastTimer); toastTimer = setTimeout(turn, ms);
}
function turn() { const m = T.next.shift(); T.now = null; if (m) put(m); else el.toast.classList.remove('is-on'); }
function toast(msg, ms = 2200, rank = 0) {         // rank 2 is a touch: said at once, whatever is up
  const m = { msg, ms, rank }, cur = T.now, left = !cur ? 0 : T.held ? cur.left : cur.until - performance.now();
  if (cur && cur.rank === 1 && left > 0 && rank < 2) {       // a report is being read: this one waits its turn
    if (!rank) T.next = T.next.filter(x => x.rank);           // of plain messages only the latest waits
    T.next.push(m); return;
  }
  if (cur && cur.rank === 1 && left > 300) T.next.unshift({ msg: cur.msg, rank: 1, ms: Math.max(1500, left) });   // the report comes back after the touch
  T.held = false; put(m);
}
function holdToast() {                             // a card or a pause: a report stays up with its clock stopped; anything else goes
  if (T.held) return;
  clearTimeout(toastTimer);
  const now = performance.now();
  let m = T.now && T.now.rank === 1 && T.now.until > now ? T.now : null;
  if (m) m.left = m.until - now; else { m = T.next.find(x => x.rank === 1) || null; if (m) m.left = m.ms; }
  T.next = T.next.filter(x => x.rank === 1 && x !== m);
  T.now = m; T.held = !!m;
  if (m) { el.toast.textContent = m.msg; el.toast.classList.add('is-on'); } else el.toast.classList.remove('is-on');
}
function clearToast() { clearTimeout(toastTimer); T.now = null; T.next = []; T.held = false; el.toast.classList.remove('is-on'); }
const TIPS = ['Fill the rim to get here, then choose a power.', 'Touch a corner and you drop a form, and lose its power.', 'The forms never run out.'];
function showForm() {                              // the ladder is a window of four forms that slides as you climb
  const first = Math.max(0, S.form - 2), back = S.fell && S.pending <= 0 ? found(S.lost, S.build) : [];   // what the next full rim can give back
  el.ladder.forEach((li, j) => {
    const n = first + j, name = formName(n), pw = S.powers[n - 1], [b, tag, more] = li.children, up = back.length ? n - S.form : 0;
    li.classList.toggle('is-done', n < S.form); li.classList.toggle('is-now', n === S.form);
    if (n === S.form) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    b.textContent = formTag(n); b.title = name;
    tag.textContent = n === 0 ? 'no power' : pw ? pw.name : n === S.form ? 'choosing' : up === 1 ? `back: ${back.length > 1 ? `1 of ${back.length}` : back[0].pw.name}` : 'a new power';   // the word that matters first: a phone cuts the end off
    more.textContent = n === 0 ? 'Collect roundness to fill the rim.' : pw ? pw.text : n === S.form ? 'Choosing a power.'
      : up === 1 ? (back.length > 1 ? `Fill the rim to win back one of ${back.length}.` : 'Fill the rim to win it back.')
      : up === 2 ? 'It comes with the one you win back.' : TIPS[Math.min(2, n - S.form - 1)];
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
  const mult = [b.slice > 1 && `×${b.slice.toFixed(2)}`, S.streak && `streak ${S.streak}`, S.mends ? `${S.shields} ◆ +${S.mends}/${mend(S.crowns)}` : S.shields && `${S.shields} shield${S.shields === 1 ? '' : 's'}`]
    .filter(Boolean).join(' · ');                    // what Slices of pi are doing to the score, and the hits you can take for nothing
  if (mult !== shown.mult) { shown.mult = mult; el.mult.textContent = mult; }
  const q = b.ripple || S.boss ? Math.round((1 - S.p.cd / (b.ripple ? b.rippleCd : 1.5)) * 36) / 36 : 0;
  if (q !== shown.cd) { shown.cd = q; el.ripple.style.setProperty('--cd', q); el.ripple.classList.toggle('is-ready', q >= 1); }
}
function setMode(m) {
  S.mode = m;
  if (m === 'playing' && T.held) { T.held = false; put(T.now, Math.max(1500, T.now.left)); }   // play again: the report's clock runs on, with time to find it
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

export { toast, holdToast, clearToast, showForm, showSound, showWorld, showHud, setMode };
