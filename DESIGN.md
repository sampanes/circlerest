# Design notes

Where the game stands, and the rules to keep when changing it.

## Rules

- **Mowing down the red corners is the fun.** Ordinary corners always die in one hit and come in huge swarms.
  A gold Guardian can protect nearby reds until its shield moves away or the Guardian falls.
- Purple heavies enter at one million points. Gold elites join at two million.
- Every multiple of 3,141,592 clears the swarm and starts a Polygon encounter.
  Damage removes one side at a time, even when a Blast would clear the entire arena.
  The triangle turns into a harmless circle. A basic ripple is available throughout the fight.
- Each victory grants a permanent power for the rest of the run. Hits can still remove normal forms.
  The player can finish victorious or continue with the same build. Total score determines the record.
- Keep points and power drafts separate. A rolling estimate of raw points per second softens
  score inflation while roundness keeps filling the rim at the usual rate. It holds scoring near
  3,800 points a second whatever the build, which is about 13 minutes for each Polygon.
- **Slices of pi are the throttle.** Once the kits run short a Slice is always on offer, and always first.
  Each one multiplies everything scored, after that ceiling, for as long as it is held: 2%, climbing to 8%
  over twelve in a row, then creeping up. Never go back to a lump of points: under the ceiling it bought
  about 40 seconds in 16 minutes.
- **A streak is Slices in a row.** Any other power ends it, and so does any touch. A shield saves the
  Slices already held. Without one the newest Slice goes with the form.
- **From the third in a row, Slices roll.** Each new form takes one with no draft, and without the safe
  moment a draft gives, until a touch or "Stop rolling Slices" on the pause card. Before this the endless
  phase opened a draft about every two seconds.
- Thirty seconds of swarm separate one Polygon from the next, however fast the score runs.
  Polygons that are owed queue up.
- Tune for a first Polygon at about 10 minutes when every Slice is taken, the next ones closing from
  two minutes apart to under one by the tenth. Arena seeds and builds can produce shorter or longer runs.
- If scoring changes, raise `STORE` in `js/config.js`, so old bests are not compared with new ones.

## Where it stands

- Bots taking every Slice round off Polygons at about 10:30, 12:20, 13:40, then the 5th at 15:50,
  the 10th at 19:20 and the 20th at 25:40. Bots that never take one reach the first at about 17:10
  and the second 13 minutes later (`node tools/pace.mjs`).
- Open: nothing ends a late run but the player. In the endless phase a new form arrives every two
  seconds with a clearing ripple and over a second of safety, so bots are touched about once in five
  minutes and streaks rarely break outside a Polygon fight.
- Open: battles stop getting harder near the tenth Polygon. Speeds and counts are capped by then,
  and stacked Impact outruns the hits a Polygon side takes.

## Checks

With `node tools/serve.mjs` running: `node tests/browser.mjs` and `node tests/scores.mjs`.
For balance: `node tools/sim.mjs 4` and `node tools/builds.mjs 20`.

For pace: `node tools/pace.mjs` plays with and without Slices and prints when each Polygon falls.

Run `node tests/polygon.mjs` for the tier gates, boss sequence and rewards, and `node tests/slices.mjs`
for Slices, streaks, rolling and the breather between Polygons.
