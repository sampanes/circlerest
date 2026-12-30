/* The run card: a run told level by level, yours or one somebody sent. */
import { fmt, clock } from '../lib/math.js';
import { formLabel, formTag } from '../world/forms.js';
import { nameOfCode } from '../world/powers.js';
import { levels, topForm, hitsTaken, crownsOf, isReward, replay, DROPPED, ABSORBED, PICKED, BACK } from '../game/receipt.js';
import { title } from '../game/polygon.js';
import { S } from '../state.js';
import { el } from './dom.js';
import { setMode } from './hud.js';

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
function verdict(rec) {                            // how a run ended, in a few words
  const n = crownsOf(rec);
  if (n) return title(n) + (rec.won ? ' · victorious' : ' · cornered');
  return rec.won ? 'reached pi' : `${rec.quit ? 'at rest' : 'cornered'} as ${formLabel(levels(rec).at(-1)?.form ?? 0)}`;
}
const summary = rec => `${fmt(rec.score)}, ${verdict(rec)}. ${clock(rec.t)}, ${count(topForm(rec), 'level')}, ${count(hitsTaken(rec), 'hit')}.`;
function row(cells, hit) {
  const li = document.createElement('li');
  li.classList.toggle('is-hit', hit);
  li.append(...cells.map(c => { const s = document.createElement('span'); s.textContent = c; return s; }));
  return li;
}
let shown = null;                                  // the run on the card, for the button that plays on with its build
const shownRun = () => shown;
function showRun(rec, mine) {
  shown = rec; el.runBuild.hidden = !replay(rec)?.powers.length;
  el.runName.textContent = `Arena ${S.world.name}`;
  el.runSum.textContent = summary(rec);
  el.runList.replaceChildren(
    ...levels(rec).map(e => row([isReward(e.what) ? 'π bonus' : formTag(e.form), e.what >= PICKED ? (nameOfCode(e.code) ?? 'a power') + (e.what >= BACK ? ', won back' : '') : e.what === DROPPED ? 'hit, lost a form' : e.what === ABSORBED ? 'hit, shield took it' : 'hit before choosing', clock(e.t), fmt(e.score)], e.what < PICKED)),
    row([rec.won ? 'pi' : rec.quit ? 'at rest' : 'cornered', '', clock(rec.t), fmt(rec.score)], !rec.won && !rec.quit));
  el.runBack.hidden = !mine;
  setMode('review'); el.runList.scrollTop = 0;
}

export { showRun, shownRun, verdict };
