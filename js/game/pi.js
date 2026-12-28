/* The finish line: a run is won at pi. Land on 3,141,59_ and it is perfect. */
import { S } from '../state.js';
import { boost } from './scaling.js';

const TARGET = 3141590, GATE = 3141000;            // the last stretch starts at the gate, where every multiplier is switched off
const inStretch = () => S.score >= GATE;
const offBy = score => score < TARGET ? TARGET - score : Math.max(0, score - TARGET - 9);
function earn(plain, multiplied = plain * (S.form + 1)) {
  if (inStretch()) S.score += plain;
  else S.score = Math.min(GATE, S.score + Math.round(multiplied * boost(S.form)));
}

export { TARGET, GATE, inStretch, offBy, earn };
