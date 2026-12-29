/* Entry point: restores saved data, starts the loop. */
import { clamp, fmt } from './lib/math.js';
import { newSeed } from './lib/random.js';
import { formName, formOf } from './world/forms.js';
import { makeWorld } from './world/world.js';
import { BASE, rewards } from './world/powers.js';
import { S, input } from './state.js';
import { recall } from './storage.js';
import { game, well, el } from './ui/dom.js';
import { showRun } from './ui/review.js';
import { linkedSeed, hasLinkedRun, linkedRun } from './ui/share.js';
import { V, readColors, measure } from './ui/view.js';
import { toast, showSound, showWorld, showHud, setMode } from './ui/hud.js';
import { intro } from './ui/title.js';
import { musicTick } from './audio/sequencer.js';
import { rebuild, resetRun, begin, wrapUp, choose } from './game/run.js';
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
    lastMode = S.mode;
    lastWorld = S.world;
    lastRevision = V.revision;
  }
  requestAnimationFrame(frame);
}
function start(data) {
  data = data || {};
  const saved = recall(), num = (v, lo, hi) => clamp(Number.isFinite(+v) ? +v : lo, lo, hi);
  S.best = Math.max(num(saved.best, 0, Number.MAX_SAFE_INTEGER), num(data.best, 0, Number.MAX_SAFE_INTEGER));
  S.sound = typeof data.sound === 'boolean' ? data.sound : saved.sound !== false;
  readColors(); measure(); showSound();
  const run = data.run;
  if (run && Number.isFinite(+run.seed)) {         // the page was updated mid-run: bring the run back, paused
    resetRun(+run.seed >>> 0); S.fresh = false;
    S.powers = (Array.isArray(run.powers) ? run.powers : []).filter(pw => pw && Array.isArray(pw.mods)).map(pw => ({
      id: String(pw.id || ''), name: String(pw.name || 'Power').slice(0, 40), text: String(pw.text || '').slice(0, 90),
      mods: pw.mods.filter(m => Array.isArray(m) && m[0] in BASE && ['add', 'mul', 'set'].includes(m[1]) && Number.isFinite(m[2])),
    }));
    S.relics = (run.relics || []).filter(id => rewards.some(r => r.id === id));
    S.crowns = S.relics.length;
    S.reward = !!run.reward;
    S.shields = num(run.shields, 0, Number.MAX_SAFE_INTEGER);
    S.streak = Math.round(num(run.streak, 0, 1e6));
    S.trial = !!run.trial;
    S.log = run.log || [];
    S.form = S.powers.length + (run.draft ? 1 : 0); S.topForm = Math.max(S.form, Math.round(num(run.topForm, 0, 999)));
    S.t = num(run.t, 0, 1e6); S.score = num(run.score, 0, Number.MAX_SAFE_INTEGER); S.hold = num(run.hold, 0, 1e6);
    S.meter = num(run.meter, 0, formOf(S.form).need - 1); S.p.r = formOf(S.form).r; S.p.inv = 2;
    if (run.draft) S.pending = 0.05;               // a power was still waiting to be chosen
    rebuild(); setMode('paused');
  } else {
    const linked = linkedSeed();                   // someone shared an arena: the first run plays it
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
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({
  best: S.best, sound: S.sound,
  run: ['playing', 'paused', 'choosing', 'victory'].includes(S.mode)
    ? { seed: S.world.seed, t: S.t, score: S.score, topForm: S.topForm, meter: S.meter, hold: S.hold, draft: S.form > S.powers.length,
        relics: S.relics, reward: S.reward, shields: S.shields, streak: S.streak, trial: S.trial, log: S.log,
        powers: S.powers.map(({ id, name, text, mods }) => ({ id, name, text, mods })) }
    : null,
}));
window.circlerest = { S, V, input, formName, makeWorld, begin, choose };
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
