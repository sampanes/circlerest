/* The finish line: crossing 3,141,592 wins, and landing on it exactly is perfect. */
import { S } from '../state.js';
import { boost } from './scaling.js';

const TARGET = 3141592;
const offBy = score => Math.abs(score - TARGET);
function earn(points) { S.score += Math.round(points * boost(S.form)); }

export { TARGET, offBy, earn };
