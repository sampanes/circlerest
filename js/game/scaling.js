/* How the game stiffens past circlerest (form 3). Up to there every value is 1. Tune with: node tools/sim.mjs */
const past = form => Math.max(0, form - 3);
const hitsFor = form => 1 + Math.floor(past(form) / 3);        // hits a corner takes before it rounds off
const speedUp = form => 1 + 0.03 * past(form);                 // on top of the usual speed limit
const boost = form => 1 + 0.25 * past(form) ** 1.5;            // on everything you score

export { hitsFor, speedUp, boost };
