# Design notes

Where the game stands, and the rules to keep when changing it.

## Rules

- **Mowing down the red corners is the fun.** Ordinary corners always die in one hit and come in huge swarms.
  A gold Guardian can protect nearby reds until its shield moves away or the Guardian falls.
- Purple heavies enter at one million points. Gold elites join at two million.
- Every multiple of 3,141,592 clears the swarm and starts a Polygon encounter.
  Damage removes one side at a time, even when a Blast would clear the entire arena.
  The triangle turns into a harmless circle. A basic ripple is available throughout the fight.
- **A rounded Polygon asks first whether to stop.** "Finish victorious" ends the run there as a win.
  "Keep rolling" is what earns the permanent power, chosen on the next card and kept for the rest of the
  run; hits can still remove normal forms. Never deal the prize before the choice: nobody should pick a
  power for a run they are about to end. Both buttons ignore presses for the first 0.7 seconds, because
  the player was hammering ripple at the Polygon a moment ago. Total score determines the record.
- A run stopped at the card has one Polygon more than it has prizes. The link's ending code 3 says so,
  and `crownsOf` in `js/game/receipt.js` is the only place that counts Polygons from a record.
- **The toast never covers the arena.** On a tall screen it sits just above the circle, over the ladder
  when there is no gap. On a wide one it sits beside the circle in the right-hand column.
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

Six arenas, 40 minutes each, at three levels of skill (`node tools/pace.mjs 6 40 sharp`, `average`, `sloppy`),
measured with gold marks, Polygon patterns and evolutions in. Each line is the bot that takes a Shield whenever
it has none and Slices otherwise.

- Sharp decides ten times a second from the exact position and speed of every corner and never misses a
  ripple. It also looks only half a second ahead, in straight lines, and ignores the warnings at the rim.
  The kits run dry at about 8:20. Polygons at 12:23, 15:43, 17:53, the 5th at 20:19, the 10th at 25:07.
  One of six cornered before 40:00.
- Average decides four times a second and lands up to 40 off. The kits run dry at about 10:20.
  Polygons at 14:54, 18:46, 21:35, the 5th at 25:17, the 10th at 31:01. Two of six cornered before 40:00.
- Sloppy decides three times a second and lands up to 70 off. All six cornered at about 9:30 with no Polygon
  rounded, and at about 6:20 before the rim grew: the middle of a run is what stops it, not the end.
- Every Slice and never a Shield is slower at each skill: the 10th Polygon at 30:57 for sharp, and the 5th at
  34:06 for average. Never a Slice: the first Polygon at about 18:20, the second at about 32:20.
- Late on a form comes every 8 to 9 seconds, and a corner touches the bot once or twice a minute.
- Open: a person is somewhere between average and sloppy, and those are 30 minutes apart. Nothing here says where.
- Open: for the average bot the rim change moved the first Polygon from about 12:00 to about 15:00.
- Open: few runs are cornered late any more. Before gold marks and evolutions, five or six of eight sharp runs
  were cornered between 35 and 38 minutes. The cost of a touch and the speed-up past the sixth Polygon have
  not been tuned since.
- Open: a player who only ever takes Shields is never cornered, and gets nowhere.
- The shelf keeps runs scored under older rules beside new ones, unmarked. Sort that out if scoring changes.
- Open: stacked Impact still decides how long a Polygon fight lasts.

## Winning a form back

A touch takes a form, its power and whatever the rim held, so the build that has to earn the form back is
the weaker one. `REGAIN` in `js/game/scaling.js` is the share of the rim that a form held before asks for on
the way back. Past the best form of the run the rim always asks its full price. **It is set to 1, which is off.**

It is a steep knob, because every form brings a clearing ripple and a safe moment. Eight arenas of 25 minutes
(`node tools/falls.mjs 8 25 sloppy`, and `average`):

| REGAIN | sloppy bot cornered | sloppy, first Polygon | average, first Polygon | average, forms 6 to 19: another touch before the form is back |
|---|---|---|---|---|
| 1 (off) | 7 of 8, median 7:37 | under half reach one | 14:54 | 43% of falls |
| 0.9 | 5 of 8, median 20:47 | under half reach one | 14:08 | 26% |
| 0.8 | 1 of 8 | 15:27 | 13:34 | 35% |
| 0.65 | none | 15:33 | 12:16 | 27% |
| 0.5 | none | 14:23 | 12:28 | 12% |

- Off, one fall invites the next: between forms 6 and 19 the average bot takes a second touch before the
  form is back in 43% of its falls, and winning a form back takes a median 16 seconds.
- Ten percent off nearly triples how long the sloppy bot lasts and leaves the average bot's pace where it
  was. Twenty percent off and the sloppy bot is hardly ever cornered in 25 minutes.
- The percentages move by about ten points between one set of eight arenas and the next. The cornered
  counts are steadier.
- Open: whether to turn it on. 0.9 is the place to start. With it on, the ladder says "a new power, sooner"
  under a form that was held before.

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
`node tools/falls.mjs` follows each touch that gets through: how long the form takes to win back, and how
often another touch lands first.

Run `node tests/polygon.mjs` for the tier gates, boss sequence, the choice before each prize and a win at
the card, `node tests/slices.mjs` for Slices, streaks, rolling, shields, the cost of a touch, winning a form
back, ending a run and the breather between Polygons, `node tests/trial.mjs` for rebuilding a build from its
record and trials that never count, and `node tests/keep.mjs` for runs left open (also at a Polygon's card),
the shelf, seals and the GIF writer.
