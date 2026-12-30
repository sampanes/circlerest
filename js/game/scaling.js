/* How the game grows past circlerest (form 3). The old corners never toughen: they come in swarms and burst,
   and that is the fun of the game: balance with anything else, and check their kills per minute afterwards.
   The danger is the heavies, which start out slow and few. Tune with: node tools/sim.mjs */
const past = form => Math.max(0, form - 3);
const swarm = form => 1 + Math.min(4, 0.25 * past(form) + 0.3 * Math.max(0, past(form) - 4));     // how many times more ordinary corners arrive: gentle to form 7, then a flood
const boost = power => 2 + 0.15 * Math.min(power, 42);
const heavy = form => past(form) && {
  most: 1 + Math.floor(past(form) / 3),                        // in the arena at once
  every: Math.max(3, 14 - 0.7 * past(form)),                   // seconds between arrivals
  speed: 40 + 7 * past(form),
  hp: 3 + 2 * past(form),
};

/* Slices of pi are the throttle. Scoring is held under about 3,800 points a second (see pi.js), which is 13 minutes
   or more for each 3,141,592; every Slice multiplies what comes out, so a stack of them is what brings the Polygons
   closer. What the next Slice adds depends on the streak, which is how many Slices came straight before it: 6%,
   climbing to 30% over the first twelve, then creeping up for as long as the streak lasts. */
const slice = streak => 0.06 + 0.02 * Math.min(streak, 12) + 0.001 * Math.max(0, streak - 12);
const ROLL = 3;                                                // a streak this long takes its Slices without stopping the game
const BREATHER = 30;                                           // seconds of ordinary corners between one Polygon and the next

/* A strong build fills the rim many times faster than a new circle does, so the rim asks for more as you grow.
   With a flat rim a form came every two seconds late on, each with a clearing ripple and a moment of safety:
   nothing could touch you, and the forms piled up as spare lives. */
const RIM_FROM = 20, RIM_STEP = 2, RIM_SPAN = 44;
const rim = form => Math.min(8 + 6 * form, 32) + RIM_STEP * Math.min(RIM_SPAN, Math.max(0, form - RIM_FROM));

/* A touch takes a form, its power and whatever the rim held, so the build that has to earn the form back is the
   weaker one, and one fall invites the next. REGAIN is the share of the rim that a form held before asks for on
   the way back; past your best the rim always asks its full price. It is a steep knob, because every form brings
   a clearing ripple and a safe moment: see DESIGN.md, "Winning a form back", before moving it off 1, which is off. */
const REGAIN = 1;
const need = (form, top) => rim(form) * (form < top ? REGAIN : 1);   // roundness that fills the rim now; top is the highest form held this run

/* What ends a run. A touch with no shield up costs a form more for every Polygon rounded, and from the sixth
   Polygon everything with corners speeds up for each one, without end: the older limits stop near the tenth. */
const toll = crowns => 1 + crowns;
const HASTE = 0.08, CALM = 6;
const haste = crowns => 1 + HASTE * Math.max(0, crowns - CALM);
const SHIELD = 2;                                              // hits one Shield takes
const AEGIS = 5;                                               // shields an Aegis gives, and its capacity for repairs from clean dodges

// Tune all of these with: node tools/pace.mjs
export { swarm, boost, heavy, slice, ROLL, BREATHER, rim, need, REGAIN, toll, haste, SHIELD, AEGIS };
