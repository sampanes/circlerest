/* Grows a whole arena from one seed. */
import { TAU } from '../lib/math.js';
import { mulberry32, pick, span } from '../lib/random.js';
import { bestiary, makeHeavy } from './bestiary.js';
import { makeArt } from './art.js';
import { makeMusic } from './music.js';

const arenaName = R => 'O' + pick(R, 'lrmnbdvst') + 'o' + pick(R, 'lrmnbdvst') + pick(R, 'oua');
function makeWorld(seed) {
  const R = mulberry32(seed);
  return { seed, name: arenaName(R), art: makeArt(R), music: makeMusic(R), species: bestiary(R), period: span(R, 22, 32), phase: R() * TAU, heavy: makeHeavy(R) };
}

export { makeWorld };
