# Circlerest

A small arcade game. No dependencies, no build step.

**Just want to play? https://sampanes.github.io/circlerest/** Nothing to install.

You win by reaching 3,141,592. Landing on it exactly is a perfect pi; otherwise, the nearer the better.
From 3,141,000 only roundness scores (1, 10 or 50 by size), and you can pause to stop short.

Every arena grows from one seed. **Share this run** gives you a link with the arena and the whole run,
level by level (`?arena=SEED&run=...`). A checksum catches damaged or casually edited links. It cannot
stop someone who reads this source from forging one.

## Run it on your own PC

- Play: `play.bat` (needs Node; serves http://127.0.0.1:8137/ and opens it)
- Stop: `stop.bat`
- Is it running? `tasklist /FI "WINDOWTITLE eq circlerest-server*"`

It needs the server because browsers refuse to load ES modules from `file://`.

## Balance

`node tools/sim.mjs` plays the real rules with bots, dodging and standing still, and prints who wins.
The numbers to tune are in `js/game/scaling.js`.

## Layout

    index.html     markup only
    css/           one file per region of the screen
    js/main.js     entry point and frame loop
    js/state.js    the one mutable game state
    js/input.js    keyboard, mouse, touch, buttons
    js/lib/        maths and seeded randomness
    js/world/      generators: arena, enemies, music, powers (no page access)
    js/game/       rules, spawning, the life of a run
    js/draw/       canvas only
    js/ui/         page elements outside the canvas
    js/audio/      synth, sound effects, music player
    tools/         the local server and the balance simulator
