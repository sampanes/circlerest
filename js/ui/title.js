/* The title card: its emblem and the opening animation. */
import { calm } from '../config.js';
import { formName, formOf } from '../world/forms.js';
import { S } from '../state.js';
import { el } from './dom.js';

function emblem(n) {                               // the title's rings, drawn the way the player's are
  const f = formOf(n), R = 46 * f.r / 54, cs = el.emblem.children;
  for (let i = 0; i < cs.length; i++) {
    if (i < f.rings) { cs[i].setAttribute('r', (R * (f.rings - i) / f.rings).toFixed(2)); cs[i].style.display = ''; }
    else cs[i].style.display = 'none';
  }
}
function intro() {                                 // once, on load: circle, circler, circlerer, circlerest
  if (calm) return;
  let i = 0;
  const step = () => {
    if (S.mode !== 'title') i = 3;
    emblem(i); el.wordmark.textContent = formName(i);
    if (++i < 4) setTimeout(step, 520);
  };
  step();
}

export { intro };
