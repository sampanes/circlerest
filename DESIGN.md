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
  score inflation while roundness keeps filling the rim. It holds scoring under about
  3,800 points a second whatever the build, which is 13 minutes or more for each Polygon.
- **The rim asks for more as you grow.** From form 20 each form needs 2 more roundness, up to 120.
  A full build fills a flat rim every two seconds, and every new form brings a clearing ripple and a
  moment of safety, so nothing could touch the player and the forms piled up as spare lives. Keep a
  form about eight seconds apart late on.
- **Slices of pi are the throttle.** Once the kits run short a Slice is always on offer, and always first.
  Each one multiplies everything scored, after that ceiling, for as long as it is held: 6%, climbing to 30%
  over twelve in a row, then creeping up. Never go back to a lump of points: under the ceiling it bought
  about 40 seconds in 16 minutes.
- **Slices and evolutions advance the streak.** Each eighth pick offers a specialization alongside
  score. Ordinary powers and unshielded hits end the streak.
- **From the third in a row, Slices roll.** Between evolution picks, each new form takes one with no draft, and without the safe
  moment a draft gives, until a touch costs a form or "Stop rolling Slices" on the pause card.
- **A Shield takes two hits, whole.** Forms, powers, Slices and streak all stay. It must be worth a pick
  against a Slice: a Slice is itself a spare form, so a one-hit Shield that also ended the streak was the
  worse choice every time. Shields show as arcs around the circle, one for each hit, and as a count
  under the score. An Aegis gives five and mends one per three clean gold dodges, never past five for each Aegis held.
- **A touch costs one form, and one more for every Polygon rounded.** The newest powers go first.
- **Past the sixth Polygon everything with corners gets 8% faster for each one, without end.** The
  older limits on speeds and numbers stop near the tenth Polygon. This is what ends a run.
- **The player can end a run from the pause card**, in two presses, and keep the score. With a Polygon
  rounded that is a win. Before one it is "at rest", which is neither a win nor cornered.
- Thirty seconds of swarm separate one Polygon from the next, however fast the score runs.
  Polygons that are owed queue up.
- Tune for a first Polygon at about 12 minutes for a player who takes Slices, the tenth by about 22 to 26,
  and bots cornered before 40. Arena seeds and builds can produce shorter or longer runs.
- If scoring changes, raise `STORE` in `js/config.js`, so old bests are not compared with new ones.
- **A run link can rebuild its build.** The record names each power picked, and the drafts are dealt from
  the arena's seed, so dealing them again gives back every power with the numbers it rolled
  (`replay` in `js/game/receipt.js`). "Try this build" plays on from where the run ended, with its score
  and Polygons, so the corners are as they were. A trial never touches the best, cannot be shared, and
  says so. If the way drafts are dealt changes (the kits, their order, how the dice are used), raise
  `VERSION` and `DEALT` in `js/game/receipt.js`: older links still open, and stop offering a build
  that would come out wrong.

- **The seal is drawn from the record alone** (`js/draw/seal.js`), so any link, new or old, has one. Time is
  the angle and forms are the distance out, on one fixed scale, so a longer run looks bigger beside a short one
  and a short one still makes a whole picture. Keep each power's dot in its place: that is what makes two
  seals, and the dots round the live arena, comparable at a glance.
- **The shelf outlives `STORE`.** Its key never changes with the scoring. Seven runs, best first. Trials and
  runs with no power chosen are not kept. A run left open when another begins goes on the shelf.
- **A run left open is rebuilt from its record**, dice included, so the drafts still to come are the same.
  Corners on screen are not kept, and a Polygon fight starts over.
- `card.png` is the picture shown when the bare address is pasted into a chat. It cannot differ by run without
  a server.

## Where it stands

Eight arenas, 40 minutes each (`node tools/pace.mjs 8 40`). The kits run dry at about 8:20, and from
there a form comes every 8 seconds and a corner touches the bot about once a minute.

- Every Slice, never a Shield: Polygons at 12:43, 16:31, 19:05, the 5th at 21:52, the 10th at 25:43.
  Six of eight cornered, at a median 37:42 with 21 Polygons rounded.
- A Shield whenever it has none, Slices otherwise: 12:09, 14:39, 16:00, the 5th at 18:09, the 10th
  at 21:44, the 20th at 28:12. Five of eight cornered, at a median 35:27 with 33 rounded.
- Never a Slice: the first Polygon at 18:17, the second at 32:25. None cornered.
- Open: the bots dodge far better than a person. Where a person is cornered has not been measured.
- Open: a player who only ever takes Shields is never cornered, and gets nowhere.
- The shelf keeps runs scored under older rules beside new ones, unmarked. Sort that out if scoring changes.
- Open: stacked Impact still decides how long a Polygon fight lasts.

## Gold marks

- Purple heavies remain the toughest ordinary enemies. Gold elites queue attacks on entry.
  Keep one visible mark at a time. A mark uses the same geometry for drawing and collision.
- The player centre determines safety. The warning lasts 1.55–2.2 seconds. The strike lasts
  0.32 seconds and can only damage once. Getting hit during a warning forfeits its repair.
- Version 4 run links carry shield counts and partial repairs. Earlier links reconstruct shields
  with the original level-up rule. Evolution codes follow the existing permanent reward codes.

## Future idea — Dodge near misses

Today only gold marks count as dodges. Explore rewarding a player who slips past a red,
purple or gold enemy without contact, especially when dancing around purple heavies.
Count one dodge per close pass once the player moves clear. Lingering beside a heavy
or passing through one while invulnerable should earn nothing.

Track near misses separately first. Test how often they happen in dense swarms before
deciding whether they should recharge Aegis or trigger Undertow.

## Checks

Run `node tests/late.mjs` to check marks, repairs, evolutions and replay.

With `node tools/serve.mjs` running: `node tests/browser.mjs` and `node tests/scores.mjs`.
For balance: `node tools/sim.mjs 4` and `node tools/builds.mjs 20`.

For pace: `node tools/pace.mjs` plays long runs three ways and prints when each Polygon falls,
how often a form comes, how often a corner gets through, and when the run is cornered.

Run `node tests/polygon.mjs` for the tier gates, boss sequence and rewards, `node tests/slices.mjs`
for Slices, streaks, rolling, shields, the cost of a touch, ending a run and the breather between Polygons,
`node tests/trial.mjs` for rebuilding a build from its record and trials that never count, and
`node tests/keep.mjs` for runs left open, the shelf, seals and the GIF writer.
