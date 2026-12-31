/* Entry point: restores saved data, starts the loop. */
import { newSeed } from './lib/random.js';
import { formName } from './world/forms.js';
import { makeWorld } from './world/world.js';
import { S, input } from './state.js';
import { recall } from './storage.js';
import { game, well, el } from './ui/dom.js';
import { showRun } from './ui/review.js';
import { linkedSeed, hasLinkedRun, linkedRun } from './ui/share.js';
import { V, readColors, measure } from './ui/view.js';
import { toast, showSound, showWorld, showHud, setMode } from './ui/hud.js';
import { intro } from './ui/title.js';
import { checkBuild } from './ui/build.js';
import { musicTick } from './audio/sequencer.js';
import { begin, carryOn, wrapUp, choose } from './game/run.js';
import { update } from './game/update.js';
import { draw } from './draw/scene.js';
import './input.js';

let last = 0, lastMode, lastWorld, lastRevision;
function frame(now) {
  const dt = last ? Math.min(0.034, Math.max(0, (now - last) / 1000)) : 0; last = now;
  if (S.mode === 'playing') update(dt);
  else if (S.mode === 'dying') wrapUp(dt);
  // Menus cover a frozen game. The arena pattern rotates independently.
  if (S.mode === 'playing' || S.mode === 'dying' || S.mode !== lastMode ||
      S.world !== lastWorld || V.revision !== lastRevision) {
    showHud(); draw(now / 1000);
    if (S.mode !== lastMode && (S.mode === 'title' || S.mode === 'paused' || S.mode === 'over')) checkBuild();   // never while playing
    lastMode = S.mode;
    lastWorld = S.world;
    lastRevision = V.revision;
  }
  requestAnimationFrame(frame);
}
function start() {
  const saved = recall();
  S.best = Math.max(0, saved.best); S.sound = saved.sound !== false;
  readColors(); measure(); showSound();
  const linked = linkedSeed();                     // someone shared an arena: the first run plays it
  if (linked !== null || !carryOn()) {
    const run = linked !== null && hasLinkedRun() ? linkedRun() : null;
    S.world = makeWorld(linked ?? newSeed()); showWorld();
    if (run) showRun(run, false); else { setMode('title'); intro(); }
    if (linked !== null && hasLinkedRun() && !run) toast('That run link is damaged or was changed, but the arena still works.', 5000);
    if (linked !== null) el.play.textContent = `Play arena ${S.world.name}`;
  }
  new ResizeObserver(measure).observe(game); new ResizeObserver(measure).observe(well);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', readColors);
  new MutationObserver(readColors).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
  setInterval(musicTick, 30);
  requestAnimationFrame(frame);
}
window.circlerest = { S, V, input, formName, makeWorld, begin, choose };
start();
