/* The finish line: crossing 3,141,592 wins, then you roll on for 3.14 seconds at the fastest pace
   you reached, so neither a hit nor a pause before the line can shorten the roll.
   What counts is the miss: how far past pi you stop, as a share of pi, plus a little for every hit you took. */
import { S } from '../state.js';
import { boost } from './scaling.js';

const TARGET = 3141592, ROLL = 3.14;
const HIT = 0.03;                                  // percent added to the miss by each hit a shield did not take; much less, and getting hit pays
const PACE = 30;                                   // seconds of scoring that the pace looks back over
const PERFECT = 1;                                 // a miss under this many percent is a perfect pi
const past = score => Math.abs(score - TARGET) / TARGET * 100;
const missOf = (score, hits) => past(score) + HIT * hits;
const pct = n => n.toFixed(2) + '%';
function earn(points) { const n = Math.round(points * boost(S.peak)); S.score += n; S.pace += n / PACE; S.topPace = Math.max(S.topPace, S.pace); }
const settle = dt => { S.pace *= Math.exp(-dt / PACE); };
const landing = () => S.score + Math.round(S.topPace * ROLL);

export { TARGET, ROLL, HIT, PERFECT, past, missOf, pct, earn, settle, landing };
