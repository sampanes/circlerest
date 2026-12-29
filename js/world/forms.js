import { rim } from '../game/scaling.js';

/* names: the forms never run out. circle, circler, circlerer, circlerest, circlerester, circleresterer ... */
const formNames = ['circle'], forms = [];
function formName(n) {
  for (let i = formNames.length; i <= n; i++) {
    const cycle = Math.floor((i - 1) / 3);
    let base = 'circle';
    for (let c = 0; c < cycle; c++) base += (c ? 'er' : 'r') + 'est';
    formNames[i] = base + (cycle ? 'er' : 'r') + ['', 'er', 'est'][(i - 1) % 3];
  }
  return formNames[n];
}
const formTag = n => n < 4 ? formName(n) : `circler^${n}`;        // for tight spots
const formLabel = n => n < 7 ? formName(n) : `circler^${n}`;      // past there the full name stops fitting anywhere
function formOf(n) {
  return forms[n] || (forms[n] = { name: formName(n), rings: Math.min(1 + 2 * n, 9), r: 30 + 8 * Math.min(n, 3), need: rim(n) });
}

export { formName, formTag, formLabel, formOf };
