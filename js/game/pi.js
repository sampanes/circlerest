/* The finish line: a run is won at pi. Land on 3,141,592 exactly and it is perfect. */
import { S } from '../state.js';
import { boost } from './scaling.js';

const TARGET = 3141592, GATE = 3141000;            // past the gate only roundness scores, by size, so any total can be reached
const WORTH = [0, 1, 10, 50];                      // what a small, middling and large piece is worth there
const inStretch = () => S.score >= GATE;
const offBy = score => Math.abs(score - TARGET);
function earn(points, size = 0) {                   // size: 1 to 3 for roundness, 0 for everything else
  if (inStretch()) S.score += WORTH[size];
  else S.score = Math.min(GATE, S.score + Math.round(points * boost(S.form)));
}

export { TARGET, GATE, WORTH, inStretch, offBy, earn };
