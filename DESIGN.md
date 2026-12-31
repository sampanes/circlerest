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
- **A report is always given its time to be read.** What a gold corner does, a Polygon's rule and a prize
  are reports. A card or a pause stops a report's clock and leaves it on screen; other messages wait behind
  it; a touch is said at once and the report comes back after it. Plain messages still replace each other.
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
- **A Shield is two shields, and a shield takes a hit whole.** Forms, powers, Slices and streak all stay. It
  must be worth a pick against a Slice: a Slice is itself a spare form, so a one-hit Shield that also ended
  the streak was the worse choice every time. Shields show as arcs around the circle and as a count under the
  score. An Aegis gives five and mends them with clean gold dodges, never past five for each Aegis held.
- **Shields wear thin as the Polygons go by.** A touch breaks one shield, and one more for every three
  Polygons rounded (`crack` in `js/game/scaling.js`). Whatever is up still stops that touch whole, so the last
  shield is always worth having. A mend takes three clean gold dodges, and one more for every Polygon (`mend`).
  Before this, shields came back as fast as they were spent and a late run had nothing at stake ("What one
  long run showed"). The Polygon's card, the prize toast and the Aegis card say what a touch and a mend take
  from there on.
- **A touch costs one form, and one more for every Polygon rounded.** The newest powers go first.
- **The rim that fills after a touch wins one lost power back, and still deals the new one.** Powers a touch
  takes go on a pile. The next full rim gives one back with the numbers it rolled, and a form with it, so a
  single touch before any Polygon costs what the rim held and the streak, and no more. Another touch before
  the rim fills still wins back only one: that is the level to get through clean. When only one could come
  back it comes unasked and the draft says so. With more, a card asks which of the newest three the build can
  carry (`found` in `js/world/powers.js`), and the rest stay on the pile for another fall. A power won back
  does what it did on arriving, so a Shield is two shields again, and it never brings the streak back.
- **Past the sixth Polygon everything with corners gets 8% faster for each one, without end.** The
  older limits on speeds and numbers stop near the tenth Polygon. This is what ends a run.
- **The player can end a run from the pause card**, in two presses, and keep the score. With a Polygon
  rounded that is a win. Before one it is "at rest", which is neither a win nor cornered.
- Thirty seconds of swarm separate one Polygon from the next, however fast the score runs, and three seconds
  fewer for each Polygon past the sixth, down to twelve (`rest`). Polygons that are owed queue up. At a flat
  thirty a tall stack of Slices added points and nothing else; now it still brings the next Polygon closer.
- Tune for a first Polygon at about 12 minutes for a player who takes Slices, the tenth by about 22 to 26,
  and bots cornered at about 30, all before 40. Arena seeds and builds can produce shorter or longer runs.
- If scoring changes, raise `STORE` in `js/config.js`, so old bests are not compared with new ones.
- **A run link can rebuild its build.** The record names each power picked, and the drafts are dealt from
  the arena's seed, so dealing them again gives back every power with the numbers it rolled
  (`replay` in `js/game/receipt.js`). "Try this build" plays on from where the run ended, with its score
  and Polygons, so the corners are as they were. A trial never touches the best, cannot be shared, and
  says so. If the way drafts are dealt changes (the kits, their order, how the dice are used), raise
  `VERSION` and `DEALT` in `js/game/receipt.js`: older links still open, and stop offering a build
  that would come out wrong.
- A power won back is recorded as `BACK` plus how deep in the pile it lay, never as its numbers, so `replay`,
  the run card and the seal each keep the pile as they read the record. Links carry these from version 5.

- **The seal is drawn from the record alone** (`js/draw/seal.js`), so any link, new or old, has one. Time is
  the angle and forms are the distance out, on one fixed scale, so a longer run looks bigger beside a short one
  and a short one still makes a whole picture. Keep each power's dot in its place: that is what makes two
  seals, and the dots round the live arena, comparable at a glance.
- **The shelf outlives `STORE`.** Its key never changes with the scoring. Seven runs, best first. Trials and
  runs with no power chosen are not kept. A run left open when another begins goes on the shelf.
- **A run left open is rebuilt from its record**, dice included, so the drafts still to come are the same.
  Corners on screen are not kept, and a Polygon fight starts over.
- **Inside another page (`?embed`), Esc twice always gets you out of a run.** The first press pauses. Where there is
  nothing to pause (a card that waits for a choice, or the second it takes to be cornered) it asks instead, because
  one stray press must not close the game. Any new screen inside a run needs one or the other. The seal, the shelf
  and the level list go back a card at a time first. Leaving is the same as closing the page, so the run is kept.
- `card.png` is the picture shown when the bare address is pasted into a chat. It cannot differ by run without
  a server.
- **The title and pause cards say which build is running**, as the date it was put up, and say so when a newer
  one has come out since the page loaded, with a button that reloads (a paused run is kept). The end card has
  no room, so there the toast says it. Nothing is bumped by hand: GitHub Pages stamps every file with the time
  of its deploy, and `tools/serve.mjs` gives the page the time of its newest file, so the date of the page is
  the date of the build (`js/ui/build.js`). It asks on the title, on a pause and when a run ends, at most once
  a minute. A page left open keeps the code it loaded, which is how a long run got played on an old build
  without anyone knowing.

## Where it stands

Six arenas, 40 minutes each, at three levels of skill (`node tools/pace.mjs 6 40 sharp`, `average`, `sloppy`).
Each line is the bot that takes a Shield whenever it has none and Slices otherwise, and an Aegis for its prize
when it is down to three shields or fewer. Polygon times are medians of all six, counting a run that never
got there as never.

- Sharp decides ten times a second from the exact position and speed of every corner and never misses a
  ripple. It also looks only half a second ahead, in straight lines, and ignores the warnings at the rim.
  When a gold mark covers it, it heads for the nearest clear spot, in a hurry only once time is short.
  The kits run dry at about 7:15. Polygons at 11:55, 14:31, 15:57, the 5th at 18:06, the 10th at 22:28.
  All six cornered, between 27:08 and 33:41, with 13 to 21 Polygons rounded.
- Average decides four times a second and lands up to 40 off. The kits run dry at about 7:35.
  Polygons at 11:48, 14:42, 16:21, the 5th at 18:40, the 10th at 23:14. All six cornered, between 24:44
  and 32:07, with 10 to 18 Polygons rounded.
- Sloppy decides three times a second and lands up to 70 off. Two of six cornered at 7:18 and 8:47 with no
  Polygon rounded. Polygons at 17:29, 21:24, 24:03, the 5th at 28:09; the other four cornered between 27:04
  and 37:58 with 8 or 9 rounded.
- Every Slice and never a Shield ends sooner: sharp between 24:26 and 28:24 with 8 to 15 Polygons, average
  between 22:00 and 26:55 with 6 to 11. Never a Slice: the first Polygon at about 17:30, the second at about
  32:00, and sharp and average are not cornered by 40:00.
- Late on a form comes every 9 seconds. A corner touches the sharp bot three times a minute, the average one
  four and the sloppy one five, and about one touch in four gets past the shields.
- **Before shields wore thin and marks came in pairs** (the rules up to 2026-12-31, same bots, same prizes):
  sharp and average were never cornered and had 40 and 39 Polygons at 40:00, the tenth at about 21:45. The
  first five Polygons come when they did. The tenth is about a minute later now.
- **From the build of the long shared run** (form 125, nine Polygons; "What one long run showed"), played on
  for twelve minutes, eight times each. Under the old rules the sharp bot lost no form and rounded 17 more
  Polygons. Now it loses its first form after about two minutes and is cornered after four to seven and a
  half, three to eight Polygons on. The average bot lasted about eleven minutes before and about three now.
- Open: a person is somewhere between average and sloppy. Those are six minutes apart at the first
  Polygon, where the sloppy bot used never to reach one.
- Open: the end is steep. With no shield up a touch after fourteen Polygons drops 15 forms, and in one sharp
  run the bot went from form 130 to cornered in six minutes, climbing back twice on the way. Whether that
  plays as a fair end or as a cliff is for a person to say. The levers, all in `js/game/scaling.js`, from
  gentle to blunt: `crack` (a shield more every three Polygons), `mend` (a dodge more every Polygon),
  `REST_STEP` and `REST_LEAST` (how fast the stretch shortens and where it stops), `PAIRED` (the seventh
  Polygon), `HASTE`, and `toll` (a form more every Polygon: the oldest of these, and the one that decides
  how fast the end comes).
- Open: the bots dodge a pair cleanly 60 to 70% of the time, against about 77% for all marks. Nobody has
  played a pair yet.
- Open: a player who only ever takes Shields is never cornered, and gets nowhere.
- The shelf keeps runs scored under older rules beside new ones, unmarked. Sort that out if scoring changes.
- Open: stacked Impact still decides how long a Polygon fight lasts.

## Winning a power back

A touch used to cost the form, its power and whatever the rim held, and then the weaker build had to earn
the form back, so one fall invited the next and a run was decided in its middle. Now the rim that fills after
a touch gives one lost power back and deals the new one as well (the rule is above).

The guarded bot, six arenas of 40 minutes, before and after:

| | before | with a power won back |
|---|---|---|
| sloppy, cornered | 6 of 6, at about 9:30, no Polygon rounded | 2 of 6, at about 8:50 |
| sloppy, first Polygon | never | 17:42 |
| average, first and tenth Polygon | 14:54 and 31:01 | 11:43 and 23:29 |
| average, cornered by 40:00 | 2 of 6 | 4 of 6, at about 39:00 |
| sharp, first and tenth Polygon | 12:23 and 25:07 | 11:50 and 23:02 |
| sharp, cornered by 40:00 | 1 of 6 | 1 of 6 |

Measured 2026-12-30, before shields wore thin and with the earlier bot. Today's numbers are under "Where it stands".

- It helps most where the game was hardest on a player. Sharp hardly moves, average keeps the pace sharp
  used to keep, and sloppy reaches the Polygons at all.
- The level after a touch is still the one to get through. Between forms 6 and 19 the sloppy bot takes
  another touch before the rim fills in 54% of its falls, and 6% of them end the run; for the average bot
  it is 27%, and none end the run (`node tools/falls.mjs 8 25 sloppy`, and `average`).
- What ends a run is still the cost of a touch after Polygons and the speed-up past the sixth. A touch that
  takes three forms wins back one power.
- Tried first and dropped: a rim that asks for less on the way back to a form already held. Ten percent off
  nearly tripled how long the sloppy bot lasted and twenty made it hard to corner at all, and neither gave
  back the power that was lost.
- Open: whether a person finds this too forgiving. Bots cannot say. If so, the levers from gentle to blunt:
  a second touch before the rim fills forfeits the power; the rim that wins one back deals no new power;
  nothing comes back once a Polygon is rounded.
- Open: nothing on the arena itself says a power is waiting. The toast says it once and the ladder keeps saying it.

## Gold marks

- Purple heavies remain the toughest ordinary enemies. Gold elites queue attacks on entry.
  A mark uses the same geometry for drawing and collision.
- **One mark at a time, until the seventh Polygon. From then a Polygon's own mark is two at once.** Each of
  fifteen Polygons has its own two (`PAIRS` in `js/game/hazards.js`), then they come round again. The line
  that announces the Polygon names them. In the fight the pair takes turns with single marks; from the
  thirteenth Polygon every mark in a fight is a pair, the new one and earlier ones in turn. Marks from gold
  corners between Polygons stay single.
- **A pair is only laid where it leaves somewhere to go.** The second mark tries twelve slants and keeps the
  first that leaves a clear spot within 440 of the player (`layer`, `refuge`). Over a Sanctuary it is the blue
  circle that has to keep a clear part, and the second mark is laid across it. If no slant does, the mark
  comes alone. Measured from 33 places in the arena: every pair was laid every time, the clear spot 140 to
  230 away on average and never more than 350, further only for a Sanctuary, as it always was.
- A pair warns 0.3 seconds longer than the slower of its two. It is one strike: caught by both is one touch.
  Dodged cleanly it counts twice towards a mend. Where the two overlap the gold is deeper; nothing else about
  the look is new.
- The player centre determines safety. The warning lasts 1.55–2.2 seconds, and up to 2.5 for a pair. The
  strike lasts 0.32 seconds and can only damage once. Getting hit during a warning forfeits its repair.
- Version 4 run links carry shield counts and partial repairs. Earlier links reconstruct shields
  with the original level-up rule. Evolution codes follow the existing permanent reward codes.
  Version 5 adds powers won back. A link may carry dodges towards a mend up to one short of what a mend takes
  at its Polygon count.

## Future idea — Dodge near misses

Today only gold marks count as dodges. Explore rewarding a player who slips past a red,
purple or gold enemy without contact, especially when dancing around purple heavies.
Count one dodge per close pass once the player moves clear. Lingering beside a heavy
or passing through one while invulnerable should earn nothing.

Track near misses separately first. Test how often they happen in dense swarms before
deciding whether they should recharge Aegis or trigger Undertow.

## Open: the middle game's offers are dull

From play, 2026-12-30, at about form 45. Not solved; nothing was changed for it.

- Every offer was a top-up of something already held: Quicker ripple 19%, Slippery 8%,
  Second wind 25%. The forms just before it were the same kind.
- The percentages shrink as they stack, so each one is felt less than the last.
- The form was hard to reach and gave nothing that changes how the run plays.
- After a few hits in one go, Lost and found held only these top-ups, so there was
  nothing in it worth missing. Winning a power back means little when the powers lost
  were dull.
- The cards do not say which ripple a top-up touches. Today: Wider ripple also widens
  the halo's ripple (to 80% of the reach) and the echoes; Quicker ripple shortens only
  the ripple the player casts; Brighter halo shortens only the halo's; an echo follows
  only a ripple the player casts.
- Slice of pi turned up a few forms later, at about form 49, and the run sped up again.
  The dull stretch was the wait for it.
- The gold marks, with their lines and bomb spots, are what kept that stretch
  interesting. They are liked as they are.

One idea from the same session, not tried:

- Offer Slice of pi sooner to a run that is already hard to touch, so a strong build
  early does not have to sit through the top-ups first.

## Open: past several Polygons it repeats

From play, 2026-12-30, seven Polygons rounded and still going. Answered 2026-12-31 and not yet judged in
play: marks in pairs from the seventh Polygon, shields that wear thin, and a shorter stretch between Polygons
(Rules, Gold marks, Where it stands).

- It had become repetitive: each Polygon is the last one again with more of everything.
- Slice of pi looked stuck in the thirties, and it is: a Slice adds 6%, two points more for each one in
  a row up to twelve (30%), and after that a tenth of a point each (`slice` in `js/game/scaling.js`).
- The stretches with gold corners were the best part and felt like a boss fight: marked lines and blast
  spots to read and step round, several at once.

The idea to try: make later Polygons harder the way the gold corners are hard, with new marked patterns
and patterns layered on each other, not with more corners and more hits to take.

Built as layering: the six marks, two at a time. No new shape was added. Not built, for later if pairs go
stale too: a mark that sweeps or moves, marks that land one after another in an order the warning shows, and
a shape of its own for a late Polygon.

### What one long run showed

A run shared on 2026-12-31: 20:42, 29,118,507 points, form 125, stopped at the ninth Polygon's card. Its
link is at the end of this section, and "Try this build" on it starts from that build, so it is the late
build to try changes on. Read from the link with `unpack`, `levels` and `replay` in `js/game/receipt.js`.

- **Nothing was at stake after 9:39.** Nine touches got through, all before form 62. Then came two Shields
  and the first Aegis, and shields took every one of the 17 later touches. The run ended with 10 of 10 up:
  the Shields and the two Aegis gave 14, so clean dodges mended 13 more, as fast as they were spent. By the
  end a touch that got through would have dropped nine forms, and none did.
- **The Polygons were as close together as they can be.** The last four came 45 to 54 seconds apart, and 30
  of those seconds are the fixed stretch of ordinary corners between them (`BREATHER`). A further Slice
  added points and nothing else. 75 of the 125 powers were Slices, the last 59 in a row, each adding just
  under 35%.
- **The dull stretch, measured.** From form 17 to the first Slice at form 47 (3:21 to 7:53), 28 of the 33
  choices made a power already held stronger. A Slice is offered only once fewer than three kinds of power
  have room left (`offer` in `js/world/powers.js`), which is why it came so late.
- **A form came about every ten seconds from start to finish.** The Slices did not change that.

The run was played on the rules before 2026-12-31. Its link still opens and "Try this build" still starts
from it, now under the rules above: ten shields up, a touch breaks four of them, and a mend takes twelve
clean dodges.

```
https://sampanes.github.io/circlerest/?arena=2144896596&run=BQOoAQME6AIGELoMAAexCmQJrhMFAAAED6YzBhHMSggNrWQAAtQKZAv7XwoAAAgN04YBCQn2fgAGgDpkDqCJAQYAAAYJiaUBCgeDmwEHDeLfAQcJgb0BBwr-wgEOCMHGAQsJoasBCAmYvQEGCcnQAQkH2bUBDwj1twEMBou1AQ0JieABDwnt3gEQC_z1AQwGic8BCwrf6AEHB8HeAQ0KtfMBDwbi5AEJCY_7ARALnfoBEQeN4wEMC5zuAQsJh5sCEgjf3QEQB_DyARQGqbcBEAy33gESBpDMARIGrL8BCwjouQELBr3BAQAGuYEBAAK-IAAB7xtkBtvEARQAAAABpxEAA-RxZAftqwEUAAAUB52-ARMGproBCwiatQEUBu3HARUGk68BFQWGswEVBsTEARUJ0YkCFQbd9wEVBsCEAhUGpbwCFQb7vwIVCJqmAxUGm5ADFQWFuAMVB47kAxUJn4oFFQi5rwUVB5WgBhUKnrQGAAK5f2QJ7NQHCwAAFwfT1QcWB-jNBxYJ5Z8HFQuemQgBAqLuARUEj6oGFQeTuAYVB57yBhUJ35oIGguOogIBCPfvBRUC1aUDFQnumw0BBKHlAxUEmosGFQbFggoVCJOeCRUIi9gKFQji8goBBt_TBBUCjKQGFQmeqwsVBq_-CxUJvpkMFQiE9QwVCO6sDQEAnt0BFQfGmgwVCIv1DRUI-r4OGRHwlQcVBYTWDhUJnccYFQe_2RQVBqLGEBUL3-EUAQSs0gcVA66fCxUI1MsTFQiu_hMVCoy7FxoV37YPFQTD8BAVC6fRIhUH25MfFQe2yBgVDMmiHRUI2-YbFQm3ghoZE5S9CwEFz4EOFQKVuxMBBqmXEhUD3LMWFQn89CMVBpSfHgEBwugCFQj4qB0BFN3DDhgK6rULFQGFyBQVC8CZPBUGqd8mAQHuswQVB9H8HRUNz78hGQaqgwcBCtO8GxUBgpURFQiSsywVB_LdJRUGkqMiAQHXYhkVhr4TFQWl9iMVCN-TNQEDnPINFQbUniAVCMuVKwEGvagEGA_18A0VB8evMwECz6gHAQKpuQ8VA9OyIhUHqowwFQnY-SsQv9MSCgCghqa5CQ
```

## Pictures

- A corner and a piece of roundness are each drawn once into a picture of their own and stamped every frame
  after that (`js/draw/pictures.js`). A stamp is far less work for the graphics chip than filling and stroking
  an outline. A corner rounding off goes through sixteen pictures. The Polygon, a seeker shrinking away,
  roundness still growing in, moons, ripples and puffs are drawn the long way.
- It has to look the same. `P.on = false` draws everything the long way, and the browser check compares the
  two. At four times magnification a stamped edge is a hair softer on a sharp screen. Nothing else differs.
- Pictures are thrown away when the size, the colours or the arena change, and when six hundred are held.
  A browser that cannot make one draws the long way from then on.
- Measured with `node tools/frames.mjs` in headless Chrome on a laptop's built-in graphics, 40 corners on
  screen: a frame's drawing went from about 5.4 ms to 1.8 ms at phone size, and from 7.6 ms to 3.0 ms in a
  large sharp window. With 80 corners, from 7.9 ms to 3.4 ms. There are 16.7 ms in a frame at sixty a second.
  In play on that laptop both ways kept up with the screen, so the room is for slower phones and a richer look.
- A richer look belongs in the picture: glow, shading and texture cost nothing a frame once they are drawn
  there. Whatever is in a picture turns with its corner, so a shadow has to be a second stamp, turned the same
  and set to one side.
- Open: a browser that draws its canvas on the processor stamps a little slower than it strokes (about 0.3 ms
  a frame at phone size). The page cannot tell which kind of browser it is in.

### The arena's edge has no clip

A round clip round the arena was the dearest thing left in a frame. So the moving things are drawn
unclipped, what fell outside the circle is wiped away with one fill, and the rim, its meter and the power
dots are slipped in underneath (`js/draw/scene.js`). The picture is the one a clip gave: the browser check
compares the two with corners, a ripple and roundness lying across the rim. `P.wipe = false` clips again.

Measured in real play from minute 21, the ways taking turns on the same laptop, as the share of frames that
missed the screen's own rate (165 a second there):

| Canvas | Before pictures | Pictures, clipped | Pictures, no clip |
|---|---|---|---|
| 808 px, a phone | 17.5% | 14.1% | 0.5% |
| 1179 px | 8.1% | 6.1% | 0.3% |
| 1992 px, a large sharp window | 18.7% | 26.7% | 5.9% |

On the largest, two other runs had the clipped frame at 11.4 ms on average and the unclipped at 7.0 ms.
Runs differ a good deal at that size; the order never changed.

Where the rest of a late frame goes, from the same sessions: the game's own script takes about 0.4 ms
(rules 0.14, drawing calls 0.2, score and page 0.1), garbage collection 0.02 ms, the page's layout and
paint 0.26 ms. What is left is the graphics chip filling large see-through shapes: ripples, hazard
stripes, the reach ring, big moons. Their costs do not add up piece by piece (taking one away can halve a
frame or change nothing), so measure a change in real play, both ways in turn, not one piece alone.

Not done, and why: a new picture takes about 0.4 ms to make, so ten kinds of corner first seen in one
frame is a 4 ms bump, once. Capping how many are made per frame would flatten it. Moons and the player
could be stamped too; in play they did not show as a limit.

## Checks

Run `node tests/late.mjs` to check marks, every pair of marks, shields that wear thin, repairs, evolutions and replay.

With `node tools/serve.mjs` running: `node tests/browser.mjs`, `node tests/scores.mjs` and `node tests/embed.mjs`.
The last one puts the README's own example in a page on another site and plays it with real key presses.
`node tools/frames.mjs` prints how much drawing a crowded frame takes, with pictures off and on.
For balance: `node tools/sim.mjs 4` and `node tools/builds.mjs 20`.

For pace: `node tools/pace.mjs` plays long runs three ways and prints when each Polygon falls,
how often a form comes, how often a corner gets through, and when the run is cornered.
`node tools/falls.mjs` follows each touch that gets through: how long the form takes to win back, and how
often another touch lands first.

Run `node tests/polygon.mjs` for the tier gates, boss sequence, the choice before each prize and a win at
the card, `node tests/slices.mjs` for Slices, streaks, rolling, shields, the cost of a touch, winning a power
back, ending a run and the breather between Polygons and how it shortens, `node tests/trial.mjs` for rebuilding a build from its
record, powers won back included, and trials that never count, and `node tests/keep.mjs` for runs left open
(also at a Polygon's card, and with a power still to win back), the shelf, seals and the GIF writer.
