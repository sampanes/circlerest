# Circlerest

A small arcade game. No dependencies, no build step.

**Just want to play? https://sampanes.github.io/circlerest/** Nothing to install.

Every arena grows from one seed. **Share arena** on the game-over screen gives you a link to the one
you just played (`?arena=SEED`).

## Run it on your own PC

- Play: `play.bat` (needs Node; serves http://127.0.0.1:8137/ and opens it)
- Stop: `stop.bat`
- Is it running? `tasklist /FI "WINDOWTITLE eq circlerest-server*"`

It needs the server because browsers refuse to load ES modules from `file://`.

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
    tools/         the local server
