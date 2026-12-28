/* The current musical key, shared by the tune and the sound effects. */
import { MAJOR, MINOR } from '../world/music.js';
import { S } from '../state.js';
import { hz } from './synth.js';

const keyRoot = () => (S.world.music.root + 7 * S.form) % 12;          // each form moves the key one step round the circle of fifths
const scaleNote = (base, step) => hz(base + keyRoot() + (S.world.music.minor ? MINOR : MAJOR)[step % 5] + 12 * Math.floor(step / 5));

export { keyRoot, scaleNote };
