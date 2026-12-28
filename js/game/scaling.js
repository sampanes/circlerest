/* How the game grows past circlerest (form 3). The old corners never toughen: they come in swarms and burst,
   and that is the fun of the game: balance with anything else, and check their kills per minute afterwards.
   The danger is the heavies, which start out slow and few. Tune with: node tools/sim.mjs */
const past = form => Math.max(0, form - 3);
const swarm = form => 1 + Math.min(4, 0.25 * past(form) + 0.3 * Math.max(0, past(form) - 4));     // how many times more ordinary corners arrive: gentle to form 7, then a flood
const boost = power => 2 + 0.022 * power ** 2;   // on everything you score: strong builds race, weak ones creep
const heavy = form => past(form) && {
  most: 1 + Math.floor(past(form) / 3),                        // in the arena at once
  every: Math.max(3, 14 - 0.7 * past(form)),                   // seconds between arrivals
  speed: 40 + 7 * past(form),
  hp: 3 + 2 * past(form),
};

export { swarm, boost, heavy };
