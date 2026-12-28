/* The run card: a run told level by level, yours or one somebody sent. */
import { fmt, clock } from '../lib/math.js';
import { formLabel, formTag } from '../world/forms.js';
import { nameOfCode } from '../world/powers.js';
import { levels, topForm, hitsTaken, DROPPED, ABSORBED, PICKED } from '../game/receipt.js';
import { offBy, TARGET } from '../game/pi.js';
import { S } from '../state.js';
import { el } from './dom.js';
import { setMode } from './hud.js';

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
function verdict(rec) {                            // how a run ended, in a few words
  const off = offBy(rec.score);
  return !rec.won ? `cornered as ${formLabel(levels(rec).at(-1)?.form ?? 0)}` : !off ? 'a perfect pi' : `${fmt(off)} ${rec.score < TARGET ? 'short of' : 'past'} pi`;
}
const summary = rec => `${fmt(rec.score)}, ${verdict(rec)}. ${clock(rec.t)}, ${count(topForm(rec), 'level')}, ${count(hitsTaken(rec), 'hit')}.`;
function row(cells, hit) {
  const li = document.createElement('li');
  li.classList.toggle('is-hit', hit);
  li.append(...cells.map(c => { const s = document.createElement('span'); s.textContent = c; return s; }));
  return li;
}
function showRun(rec, mine) {
  el.runName.textContent = `Arena ${S.world.name}`;
  el.runSum.textContent = summary(rec);
  el.runList.replaceChildren(
    ...levels(rec).map(e => row([formTag(e.form), e.what >= PICKED ? nameOfCode(e.what - PICKED) ?? 'a power' : e.what === DROPPED ? 'hit, lost a form' : e.what === ABSORBED ? 'hit, shield took it' : 'hit before choosing', clock(e.t), fmt(e.score)], e.what < PICKED)),
    row([rec.won ? 'pi' : 'cornered', '', clock(rec.t), fmt(rec.score)], !rec.won));
  el.runBack.hidden = !mine;
  setMode('review'); el.runList.scrollTop = 0;
}

export { showRun, summary };
