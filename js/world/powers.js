import { shuffle, weighted } from '../lib/random.js';
import { slice, SHIELD } from '../game/scaling.js';

/* powers: every form carries one power, rolled from these kits and offered three at a time.
   w is how often a kit turns up; power is how strong it is, and a stronger build scores faster */
const BASE = { moons: 0, moonR: 17, orbitR: 46, orbitV: 3.3, counter: 0, ripple: 0, rippleR: 320, rippleCd: 5, echo: 0, reflex: 0, reach: 50, worth: 1, halo: 0, grace: 1.8, slim: 1, planets: 0, gravity: 0, wake: 0, slice: 1, power: 0 };
const perk = (name, text, ...mods) => ({ name, text, mods });
const pct = (R, name, text, stat, lo, hi) => { const v = Math.round(lo + R() * (hi - lo)); return { name, text: text.replace('#', Math.abs(v)), mods: [[stat, 'mul', 1 + v / 100]] }; };
const KITS = [
  { id: 'moon',    w: 4, power: 1.5, core: true, ok: b => !b.moons, make: () => perk('Moon', 'A moon circles you and rounds off corners.', ['moons', 'add', 1]) },
  { id: 'ripple',  w: 4, power: 2, core: true, ok: b => !b.ripple, make: () => perk('Ripple', 'Space, a click or a tap sends out a ring.', ['ripple', 'set', 1]) },
  { id: 'pull',    w: 4, power: 2, core: true, ok: b => b.reach < 200, make: () => perk('Pull', 'Roundness flies to you from far off.', ['reach', 'set', 240]) },
  { id: 'moon2',   w: 2, power: 1.5,   ok: b => b.moons > 0 && b.moons < 6, make: () => perk('Another moon', 'One more moon on your orbit.', ['moons', 'add', 1]) },
  { id: 'orbit',   w: 1, power: 0.5,   ok: b => b.moons > 0 && b.orbitR < 100, make: R => pct(R, 'Wider orbit', 'Moons circle #% further out.', 'orbitR', 20, 40) },
  { id: 'spin',    w: 1, power: 0.5,   ok: b => b.moons > 0 && b.orbitV < 7, make: R => pct(R, 'Faster moons', 'Moons circle #% faster.', 'orbitV', 20, 40) },
  { id: 'big',     w: 1, power: 0.5,   ok: b => b.moons > 0 && b.moonR < 32, make: R => pct(R, 'Bigger moons', 'Moons are #% bigger.', 'moonR', 25, 45) },
  { id: 'counter', w: 1.5, power: 2, ok: b => b.moons > 1 && b.counter < 4, make: () => perk('Counter-orbit', 'Two outer moons, turning the other way.', ['counter', 'add', 2]) },
  { id: 'quick',   w: 1.5, power: 1.5, ok: b => b.ripple && b.rippleCd > 1.6, make: R => pct(R, 'Quicker ripple', 'Ripple recharges #% sooner.', 'rippleCd', -18, -32) },
  { id: 'wide',    w: 1.5, power: 1.5, ok: b => b.ripple && b.rippleR < 620, make: R => pct(R, 'Wider ripple', 'Ripples reach #% further.', 'rippleR', 18, 35) },
  { id: 'echo',    w: 1, power: 2,   ok: b => b.ripple && b.echo < 2, make: () => perk('Echo', 'Every ripple is followed by another.', ['echo', 'add', 1]) },
  { id: 'reflex',  w: 1, power: 1.5,   ok: b => b.ripple && !b.reflex, make: () => perk('Reflex', 'Ripples by itself when a corner gets close.', ['reflex', 'set', 1]) },
  { id: 'reach',   w: 1.5, power: 1, ok: b => b.reach >= 200 && b.reach < 480, make: R => pct(R, 'Longer pull', 'Pull reaches #% further.', 'reach', 25, 45) },
  { id: 'worth',   w: 1, power: 2,   ok: b => b.worth < 2.5, make: R => pct(R, 'Richer roundness', 'The rim fills #% faster.', 'worth', 20, 35) },
  { id: 'halo',    w: 1, power: 1,   ok: b => !b.halo, make: R => { const s = 7 + Math.floor(R() * 4); return perk('Halo', `A ripple goes out by itself every ${s} seconds.`, ['halo', 'set', s]); } },
  { id: 'halo2',   w: 1, power: 0.5,   ok: b => b.halo > 4, make: R => pct(R, 'Brighter halo', 'Halo ripples come #% sooner.', 'halo', -18, -30) },
  { id: 'grace',   w: 0.8, power: 0, ok: b => b.grace < 3.6, make: R => pct(R, 'Second wind', '#% more safe time after a hit.', 'grace', 25, 40) },
  { id: 'slim',    w: 0.8, power: 0, ok: b => b.slim > 0.7, make: R => pct(R, 'Slippery', 'Corners must get #% closer to hit you.', 'slim', -8, -14) },
];
const sliceOfPi = (form, streak = 0) => {             // multiplies everything you score for as long as you hold it; a streak is Slices taken in a row
  const v = slice(streak);
  return perk('Slice of pi', `All scoring +${+(v * 100).toFixed(1)}%.${streak ? '' : ' Each one in a row adds more.'}`, ['slice', 'add', v]);
};
const ENDLESS = [                                  // fills the gaps once the kits run dry, and never runs out
  { id: 'pi',     make: sliceOfPi },
  { id: 'shield', make: () => ({ ...perk('Shield', 'Takes the next two hits for you.'), shield: SHIELD }) },
  { id: 'blast',  make: () => ({ ...perk('Blast', 'Clear the arena or break one boss side.'), blast: true }) },
];
export const rewards = [
  { id: 'impact', ...perk('Impact', 'Deal an extra hit to tough corners.') },
  { id: 'twin', ...perk('Twin moons', 'Add two outer moons forever.', ['counter', 'add', 2]) },
  { id: 'aegis', ...perk('Aegis', 'Five shields. Dodge three gold marks to mend one.') },
];
// Append only. Older links identify each choice by its position.
const evolutions = [
  { id: 'planets', ...perk('Planetary system', 'Two moons gain orbiting satellites.', ['planets', 'add', 2]) },
  { id: 'gravity', ...perk('Implosion', 'Manual ripples pull back for extra damage.', ['gravity', 'add', 1]) },
  { id: 'wake', ...perk('Undertow', 'Gold dodges fire a ring. Stacks add damage.', ['wake', 'add', 1]) },
];
export const evolution = id => evolutions.find(e => e.id === id);
// Draw the usual hand first so that old seeds and later drafts stay in sync.
const grows = (e, b) => e.id === 'planets' ? b.moons >= 6 && b.planets < b.moons : e.id === 'gravity' ? !!b.ripple : true;   // what an evolution needs of a build
export function specialize(hand, b, streak) {
  if ((streak + 1) % 8 || hand[0].id !== 'pi') return hand;
  const options = evolutions.filter(e => grows(e, b));
  if (options.length === 3) options.push(...options.splice(0, Math.floor(streak / 8) % 3));
  return options.length ? [hand[0], ...options, ...hand.slice(1)].slice(0, 3) : hand;
}
const CODES = [...KITS, ...ENDLESS, ...rewards, ...evolutions];               // run links store a power as its place here, so only ever add to the end of either list
const codeOf = id => CODES.findIndex(k => k.id === id);
const strengthOf = id => CODES[codeOf(id)]?.power ?? 0;
const nameOfCode = c => CODES[c]?.name ?? CODES[c]?.make(() => 0).name;
const idOfCode = c => CODES[c]?.id;
function offer(b, form, R, streak = 0) {
  const open = KITS.filter(k => k.ok(b));
  const out = form <= 3 ? shuffle(R, open.filter(k => k.core)).slice(0, 2) : [];   // early on, at least two of the three basics
  while (out.length < 3) {
    const pool = open.filter(k => !out.includes(k));
    if (!pool.length) break;
    out.push(weighted(R, pool, k => k.w));
  }
  const perks = shuffle(R, out).map(k => ({ id: k.id, ...k.make(R) }));
  const fill = shuffle(R, [...ENDLESS]), pi = ENDLESS[0];
  if (perks.length < 3) perks.unshift({ id: pi.id, ...pi.make(form, streak) });        // once the kits run short there is always a Slice, and it is always first
  for (const k of perks.length > 1 ? fill : ENDLESS) if (k !== pi && perks.length < 3) perks.push({ id: k.id, ...k.make(form) });   // with nothing else left: Slice, Shield, Blast, in that order
  return perks;
}
/* A touch that gets through puts the powers it takes on a pile, newest on top. These are the ones a full rim can
   give back: the newest three the build can carry again, no two alike. A Quicker ripple is no use while the Ripple
   itself is lost, and a kit that has since been filled another way has no room. down is how deep in the pile. */
const fits = (id, b) => { const k = KITS.find(k => k.id === id), e = evolution(id); return k ? !!k.ok(b) : e ? grows(e, b) : true; };
function found(lost, b) {
  const out = [];
  for (let i = lost.length - 1; i >= 0 && out.length < 3; i--) {
    const pw = lost[i];
    if (fits(pw.id, b) && !out.some(o => o.pw.id === pw.id && o.pw.text === pw.text)) out.push({ pw, down: lost.length - 1 - i });
  }
  return out;
}
function buildOf(powers) {
  const b = { ...BASE };
  for (const pw of powers) b.power += strengthOf(pw.id);
  for (const pw of powers) for (const [stat, op, v] of pw.mods) b[stat] = op === 'add' ? b[stat] + v : op === 'mul' ? b[stat] * v : v;
  return b;
}

export { BASE, codeOf, strengthOf, nameOfCode, idOfCode, offer, found, buildOf };
