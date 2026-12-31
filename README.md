# Circlerest

A small arcade game. No dependencies, no build step.

**Just want to play? https://sampanes.github.io/circlerest/** Nothing to install.

Purple heavies join the red swarms at 1,000,000 points. Gold elites arrive at 2,000,000.
Every 3,141,592 points a Polygon takes over the arena. Dodge its marked charges and use moons
or ripples to turn its octagon into a circle. Tap, click or press Space for a ripple during the fight.

Once the powers run short, every new form offers a Slice of pi. Each one multiplies everything you score,
and each one taken in a row adds more than the last, so a streak of them brings the Polygons closer and
closer. After three consecutive Slices, ordinary Slices roll automatically. Every eighth streak pick
lets you choose between more score and an evolution. Both advance the streak. A normal power
or an unshielded hit breaks it.

- **Planetary system** gives two of your six moons satellites. Take it again to cover another pair.
- **Implosion** brings a manually fired ripple back inward, pulling enemies and damaging them again.
- **Undertow** fires a ring when you dodge a gold mark cleanly. Extra picks increase its damage.

Watch the dashed gold areas. Get your centre clear before the gold timer fills and stay out
until the flash ends. A blue circle marks a safe pocket. A locked attack survives its caster.
The first six Polygons introduce stripes, blasts, crosses, rings, safe pockets and spokes.
From the seventh, each Polygon lays two of them at once, a different two every time, and always leaves a
spot that both miss. Later fights cycle through these attacks faster and mix them with the boss's usual charges.

A Shield is two shields, and a shield takes a hit whole: forms, powers and streak all stay. The arcs around
your circle are the shields you have up, and the count sits under the score. An Aegis is five, and clean
gold dodges mend them: three dodges for a shield at first. Shields wear thin as you go. A touch breaks one
more shield for every three Polygons you have rounded, and a mend takes one more clean dodge for every
Polygon. With no shield up, a touch costs one form, and one more for every Polygon you have rounded.

**A touch is not the end of that power.** Fill the rim again and one power the touch took comes back,
exactly as it was, together with the new power you were due: two forms for the one rim. Take another touch
before the rim fills and you still win back only one, so that is the stretch to get through clean. When there
is more than one it could be, you choose from the newest three your build can use; the rest stay lost until
another fall. The streak does not come back.

Past the sixth Polygon everything with corners also gets
faster each time, without end, and the Polygons come closer together, so every run is cornered eventually. **End run** on the pause card stops
while you are ahead and keeps the score.

After each Polygon you choose first: **Finish victorious** and stop there with the win, or **Keep rolling**
and pick a permanent power to take with you.
Your highest total score counts, even if you eventually get cornered. The new scoring starts a fresh record.

Every arena grows from one seed. **Share this run** gives you a link with the arena and the whole run,
level by level (`?arena=SEED&run=...`). Whoever opens it can press **Try this build** and play on with the
exact build that run ended on, from where it ended; your own finished runs offer the same under Level by
level. A trial never counts towards a best. A checksum catches damaged or casually edited links. It cannot
stop someone who reads this source from forging one.

Every run also leaves a **seal**, a picture of its whole story wound once round a circle. Clockwise is time.
The line moves out for every form and in for every hit. Dots on it are powers, red corners are hits that got
through, rings are hits a shield took, and gold octagons are Polygons. The dots round the edge are the powers
held, always in the same places and bigger for more of the same; the same dots sit round the arena while you
play. The rim fills as Slices multiply the score. Save it as a picture or as a GIF that draws itself, or send
the link. Your seven best runs stay on a shelf, opened from the title.

Close the page mid-run and the run waits for you, paused. Play the arena of a run you were sent and its score
is the one to beat.

The title and pause cards show the date of the build you are playing. A page left open keeps the build it
loaded, so they also say when a newer one is out, with a button to reload; a paused run is kept.

## Run it on your own PC

- Play: `play.bat` (needs Node; serves http://127.0.0.1:8137/ and opens it)
- Stop: `stop.bat`
- Is it running? `tasklist /FI "WINDOWTITLE eq circlerest-server*"`

It needs the server because browsers refuse to load ES modules from `file://`.

## Inside another page

Put `https://sampanes.github.io/circlerest/?embed` in an iframe. Esc pauses as usual, and Esc again posts the message
`circlerest:leave` to the page around it, which can then close the frame. Without `?embed`, Esc resumes as before.

    <iframe id="circlerest" title="Circlerest" src="https://sampanes.github.io/circlerest/?embed"
      allow="autoplay; clipboard-write; web-share" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>
    <script>
      const frame = document.getElementById('circlerest');
      frame.focus();                                 // or the keys, Esc included, stay with your page
      addEventListener('message', e => {
        if (e.source === frame.contentWindow && e.data === 'circlerest:leave') frame.remove();
      });
    </script>

Esc twice always gets you out of a run. Where there is nothing to pause, on a card that waits for a choice or while
you are being cornered, the first press asks and the second leaves. On the title and the end card one press is enough.
A run that is not over is kept: open the frame again and it is there, paused. A phone has no Esc, so give it a button
of your own that removes the frame. That keeps the run too.

Inside another site the browser gives the frame storage of its own, so the best score and the kept run in there are
not the ones you have on the game's own page.

## Balance

`node tools/sim.mjs` plays the real rules with bots, dodging and standing still, and prints who wins.
The numbers to tune are in `js/game/scaling.js` and `js/game/pi.js`, and each power's strength is in `js/world/powers.js`. `node tools/builds.mjs` compares build strategies and skill levels.
`node tools/pace.mjs` plays long runs three ways (every Slice, Slices behind a Shield, no Slices) and shows
when each Polygon falls, how often a form comes, and when the run is cornered. Each takes an Aegis for its
prize when its shields are low.
`node tools/falls.mjs` shows what happens after a touch gets through: how long the rim takes to fill again,
and how often a second touch lands first.
`node tools/frames.mjs` (with the server running) times the drawing of a crowded frame.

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
