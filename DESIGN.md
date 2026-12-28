# Design notes

Where the game stands, and the rules to keep when changing it.

## Rules

- **Mowing down the red corners is the fun.** Ordinary corners always die in one hit and come in huge swarms.
  Never slow that down to fix balance. Use the heavies, the scoring or the roll instead, and compare
  kills per minute before and after (`node tools/sim.mjs`).
- **Only heavies are tough.** They look different, and start out slow and few.
- **Standing still must not win.**
- **No fiddly endgame.** An earlier version weakened your pull and had you pick exact point values near pi. It was
  not fun, so it went. Closeness to pi should come from the build and the play.
- **Strong builds win sooner and overshoot more; weak builds are slower and roll less.**
- **Getting hit must never pay.** That is why scoring follows your strongest build so far, the roll uses your fastest
  pace, and each hit adds 0.03% to the miss.
- **Sharing gives only the link**, with no text around it.
- **Old links and old arenas keep working.** Only add powers to the end of the lists in `js/world/powers.js`, draw any
  new random choices last when making a world, and raise `VERSION` in `js/game/receipt.js` if scoring changes.
- If scoring changes, raise `STORE` in `js/config.js` too, so old bests are shown apart from new ones.

## Where it stands

- Bots that dodge win in about 12 to 14 minutes and usually peak around level 11.
- The big swarms ramp up from level 8. Open question: does that feel like mowing them down, or like being swamped?
  If swamped, let powers clear more corners rather than sending fewer.
- Taking the weakest power every time overshoots by only about 0.4%, but the bot gets hit so often that its total miss
  is worse than a strong build's. Nobody has yet shown that a clean weak run lands closest.
- Not tested: a real phone, its share sheet, and how the sound is balanced by ear.

## Checks

With `node tools/serve.mjs` running: `node tests/browser.mjs` and `node tests/scores.mjs`.
For balance: `node tools/sim.mjs 4` and `node tools/builds.mjs 20`.
