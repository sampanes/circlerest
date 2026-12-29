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
  score inflation while roundness keeps filling the rim at the usual rate.
- Tune for a skilled player reaching the first Polygon in about 20–30 minutes of active play.
  Arena seeds and builds can produce shorter or longer runs.

## Checks

With `node tools/serve.mjs` running: `node tests/browser.mjs` and `node tests/scores.mjs`.
For balance: `node tools/sim.mjs 4` and `node tools/builds.mjs 20`.

Run `node tests/polygon.mjs` for the tier gates, boss sequence and rewards.
