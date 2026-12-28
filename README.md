# Circlerest

A small arcade game. No dependencies, no build step.

**Just want to play? https://sampanes.github.io/circlerest/** Nothing to install.

You win by reaching 3,141,592. Then you roll on for 3.14 seconds at the fastest pace you scored, so a strong
build gets there sooner but overshoots by more. Each hit a shield does not take adds 0.03% to your miss.
The smallest miss is the best win, and under 1% is a perfect pi.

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
The numbers to tune are in `js/game/scaling.js` and `js/game/pi.js`, and each power's strength is in `js/world/powers.js`. `node tools/builds.mjs` compares build strategies and skill levels.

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
    tests/         browser checks
    DESIGN.md      the rules to keep, and where things stand
