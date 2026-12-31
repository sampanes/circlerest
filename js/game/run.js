/* The life of a run: begin, pause, draft a power, die, finish. */
import { fmt, clock } from '../lib/math.js';
import { mulberry32, newSeed } from '../lib/random.js';
import { formLabel, formOf } from '../world/forms.js';
import { makeWorld } from '../world/world.js';
import { rewards, codeOf, evolution, specialize, offer, found, buildOf } from '../world/powers.js';
import { S, input } from '../state.js';
import { remember, keptRun, dropRun, shelve } from '../storage.js';
import { game, el } from '../ui/dom.js';
import { toast, holdToast, clearToast, showWorld, showForm, setMode } from '../ui/hud.js';
import { forgetLink } from '../ui/share.js';
import { audioOn } from '../audio/synth.js';
import { sfx } from '../audio/sfx.js';
import { musicReset } from '../audio/sequencer.js';
import { TARGET } from './pi.js';
import { ROLL, rest, toll, rim, AEGIS, crack, mend } from './scaling.js';
import { title } from './polygon.js';
import { note, takeReceipt, crownsOf, perkDice, replay, topForm, PICKED, BACK } from './receipt.js';
import { aim, puff, wave, fade } from './effects.js';
import { spawnBit } from './director.js';

let overAt = 0, draftAt = 0, crownedAt = 0, came = '';   // came: the power a full rim just gave back, for the next card to say
const touch = () => `touching a corner drops ${toll(S.crowns)} forms at once${crack(S.crowns) > 1 ? `, or breaks ${crack(S.crowns)} shields` : ''}`;   // what a touch does from here on
const prizes = () => rewards.map(r => r.id === 'aegis' ? { ...r, text: `Five shields. Every ${mend(S.crowns)} clean gold dodges mend one.` } : r);   // the Aegis says what mending takes now
function rebuild() {
  S.build = buildOf([...S.powers, ...S.relics.map(id => rewards.find(r => r.id === id))]);
  S.peak = Math.max(S.peak, S.build.power);
}
function resetRun(seed) {
  S.world = makeWorld(seed); S.rng = mulberry32(seed ^ 0x9E3779B9); S.perkRng = perkDice(seed);
  Object.assign(S, { t: 0, score: 0, form: 0, topForm: 0, meter: 0, shown: 0, hold: 0, shake: 0, orbit: 0, rise: null, dying: 0,
    pending: 0, offers: null, haloT: 0, pot: -1.2, wavePot: 0, powers: [], echoes: [],
    shields: 0, won: false, peak: 0, pace: 0, boss: null, crowns: 0, relics: [], reward: false, deflect: 0, guardians: [], log: [], last: null,
    hazard: null, mends: 0, streak: 0, rolling: false, lost: [], fell: false, back: null, quit: false, trial: false, rival: 0 });
  came = '';
  rebuild();
  S.foes.length = S.bits.length = S.waves.length = S.puffs.length = 0;
  Object.assign(S.p, { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, r: 30, inv: 1.2, cd: 0 });
  S.next = { bit: 0.4, spawn: 0.5, waveCost: 5, heavy: 1, gold: 0, elites: 0, boss: 0, mark: 0, pattern: 0 };
  input.keys.clear(); input.touchId = null;
  musicReset(); showWorld(); forgetLink(seed);
  for (let i = 0; i < 4; i++) spawnBit();
}
function begin(sameArena) {
  const left = keptRun();                          // a run left open somewhere else is put away, not lost
  if (left) { shelve(left.reward ? { ...left.rec, won: true, owed: true } : { ...left.rec, quit: !left.rec.won }); dropRun(); }   // left at a Polygon's card, it was a win
  audioOn(); resetRun(sameArena || S.fresh ? S.world.seed : newSeed()); S.fresh = false;
  if (input.mode === 'mouse') aim(input.mx, input.my);
  clearToast();
  setMode('playing'); game.focus({ preventScroll: true });
}
function tryBuild(rec) {                           // carry on with the build a recorded run ended on, from where it ended. A trial never touches the record
  const b = replay(rec);
  if (!b) return;
  begin(true); pickUp(rec, b); S.trial = true;
  toast('A trial of this build. It does not count towards your best.', 3600);
}
function pickUp(rec, b) {                          // the run just begun becomes the recorded one, at the moment it stopped
  Object.assign(S, { powers: b.powers, relics: b.relics, crowns: crownsOf(rec), shields: b.shields, mends: b.mends || 0, lost: b.lost, fell: b.fell,
    form: b.powers.length, topForm: Math.max(b.powers.length, topForm(rec)), t: rec.t, score: rec.score });
  rebuild();
  S.world.species.forEach(sp => { sp.seen = S.t >= sp.since[0] || S.form >= sp.since[1]; });   // no need to announce what this build has long since met
  S.world.heavy.seen = S.next.purple = S.score >= 1000000;
  if (S.score >= 2000000) S.next.elites = 4;
  S.next.mark = S.t + 3; S.next.boss = S.t + 10; S.p.inv = 3; S.p.r = formOf(S.form).r;
  showForm();
}
function carryOn() {                               // the page was closed or refreshed mid-run: bring the run back, paused
  const k = keptRun(), b = k && replay(k.rec), num = (v, hi) => Math.min(hi, Math.max(0, Number.isFinite(+v) ? +v : 0));
  if (!b) return false;
  resetRun(k.rec.seed); S.fresh = false;
  pickUp(k.rec, b);
  Object.assign(S, { log: k.rec.log, perkRng: b.dice, streak: b.streak, rolling: b.streak >= ROLL, reward: !!k.reward,
    hold: num(k.hold, 1e6), peak: Math.max(S.peak, num(k.peak, 1e3)), pace: num(k.pace, 1e12) });
  if (k.draft) { S.form++; S.pending = 0.05; }     // a power was still waiting to be chosen
  if (k.reward) S.crowns++;                        // a Polygon was rounded and the choice at its card never made
  S.topForm = Math.max(S.form, S.topForm); S.meter = num(k.meter, rim(S.form) - 1);
  el.pauseSay.textContent = 'Your run was kept. Carry on when you are ready.'; setMode('paused');
  return true;
}
function challenge(rec) { begin(true); S.rival = rec.score; toast(`${fmt(rec.score)} to beat in this arena.`, 3200); }   // play the arena of a run you were sent
function pause() {
  if (S.mode !== 'playing') return;
  input.keys.clear(); holdToast(); el.pauseSay.textContent = 'Everything with corners is holding still.'; setMode('paused'); remember(); el.resume.focus({ preventScroll: true });
}
function resume() {
  if (S.mode !== 'paused') return;
  audioOn(); setMode('playing'); game.focus({ preventScroll: true });
}
function die() {
  const p = S.p;
  setMode('dying'); if (!S.trial) { dropRun(); shelve(takeReceipt()); }      // from here the run is over, even if the tab closes first
  S.dying = 0; S.shake = 0.5; input.keys.clear();
  for (let i = 0; i < 5; i++) puff(p.x, p.y, p.r * 0.6, p.r + 40 + i * 30, 0.45 + i * 0.07, 'pointy');
  sfx.hit(); sfx.over();
}
function reward() {                                // the Polygon is rounded. Stopping here is offered first: the prize is for rolling on
  S.boss = S.hazard = null;
  S.foes.length = S.waves.length = S.echoes.length = 0;
  S.crowns++; S.reward = true;
  sfx.up();
  crowned();
}
function crowned() {                               // the card that asks: stop with the win, or roll on
  const next = (S.crowns + 1) * TARGET;
  el.milestone.textContent = title(S.crowns);
  el.nextPi.textContent = `Stop here with the win, or keep rolling and choose a permanent power. ${S.score < next ? `Next Polygon at ${fmt(next)}.` : 'The next Polygon is already on its way.'} From here on, ${touch()}.`;
  clearToast(); input.keys.clear(); crownedAt = performance.now();
  setMode('victory'); remember();
  el.continueRun.focus({ preventScroll: true });
}
const settled = () => S.mode === 'victory' && performance.now() - crownedAt >= 700;   // a ripple press meant for the Polygon decides nothing
export function continueRun() { if (settled()) openDraft(); }             // the prize is dealt only now
export function finishRun() {
  if (!settled()) return;
  S.won = true;
  finish();
}
export function endRun() {                           // from the pause card: stop here and keep the score. A Polygon rounded on the way makes it a win
  if (S.mode !== 'paused') return;
  S.won = S.crowns > 0; S.quit = !S.won;
  finish();
}
function wrapUp(dt) {
  S.dying += dt; fade(dt);
  if (S.dying >= 1) finish();
}
function finish() {
  const top = S.topForm, score = Math.round(S.score), beat = !S.trial && score > S.best;
  S.last = takeReceipt();
  if (!S.trial) { S.best = Math.max(S.best, score); dropRun(); shelve(S.last); }
  S.mode = 'over'; remember();
  el.verdict.textContent = S.trial ? 'trial over' : S.won ? 'you win' : S.quit ? 'at rest' : 'cornered';
  el.verdict.classList.toggle('is-lost', !S.trial && !S.won && !S.quit);
  el.share.hidden = el.levels.hidden = el.sealOpen.hidden = S.trial;    // a trial starts from someone else's score, so it is not a run to pass on
  el.epitaph.textContent =
    S.trial ? 'A build picked up where its run ended. Trials do not count towards your best.' :
    S.crowns ? title(S.crowns) + ' · ' + S.crowns + 'π cleared' :
    top > 3 ? `You reached ${formLabel(top)}, ${top - 3} past circlerest.` :
    top === 3 ? `You were the circlerest circle for ${S.hold.toFixed(1)} seconds.` :
    top === 2 ? 'You got as far as circlerer. One form short of circlerest.' :
    top === 1 ? 'You got as far as circler. Circlerest is two forms away.' :
    'You stayed a plain circle. Collect roundness to grow rings.';
  el.final.textContent = fmt(score); el.finalBest.textContent = fmt(S.best) + (beat ? ' new' : '');
  el.finalTime.textContent = clock(S.t);
  clearToast(); overAt = performance.now(); setMode('over');
  setTimeout(() => { if (S.mode === 'over') el.again.focus({ preventScroll: true }); }, 500);
}
function gain(pw) {                                // what any power does on arriving, new or won back
  S.powers.push(pw);
  if (pw.shield) S.shields += pw.shield;
  if (pw.blast) wave(1100, 0.7, Infinity);
  rebuild();
}
function take(pw) {                                // a power joins the form you just reached
  S.offers = null; note(PICKED + codeOf(pw.id));
  S.streak = pw.id === 'pi' || evolution(pw.id) ? S.streak + 1 : 0;
  S.rolling = S.streak >= ROLL;
  gain(pw);
}
function regain({ pw, down }) {                    // a lost power comes off the pile as it was, with a form of its own. The streak stays as the touch left it
  S.lost.splice(S.lost.length - 1 - down, 1); note(BACK + down);
  gain(pw); S.form++; S.topForm = Math.max(S.topForm, S.form); came = pw.name;
}
function showDraft(name, say) {                    // the card, dealt from S.offers
  el.draftForm.textContent = name; el.draftForm.style.setProperty('--fit', Math.min(1, 10 / name.length).toFixed(3));
  el.draftSay.textContent = say;
  el.opts.forEach((btn, i) => {
    const o = S.offers[i]; btn.hidden = !o;
    if (o) { btn.querySelector('b').textContent = o.name + '.'; btn.querySelector('span span').textContent = o.text; }
  });
  holdToast(); input.keys.clear(); draftAt = performance.now();
  setMode('choosing');
}
function openDraft() {
  if (S.fell && !S.reward) {                       // the rim filled on a form a touch got through on: one lost power comes back, and then the new one
    const f = found(S.lost, S.build);
    S.fell = false;
    if (f.length > 1) {                            // more than one it could be: ask. The rest stay on the pile for another fall
      S.back = f; S.offers = f.map(x => x.pw);
      showDraft('Lost and found', 'Win one power back. Then choose a new one.');
      return;
    }
    if (f.length) regain(f[0]);
  }
  const back = came && `${came} is back. Now choose a new power.`; came = '';
  const name = S.reward ? 'Polygon rounded' : formLabel(S.form);
  S.offers = S.reward ? prizes() : offer(S.build, S.form, S.perkRng, S.streak);
  if (!S.reward) S.offers = specialize(S.offers, S.build, S.streak);
  const evolving = S.offers.some(o => evolution(o.id));
  const slice = !evolving && !S.reward && S.rolling && S.offers.find(o => o.id === 'pi');
  if (slice) { take(slice); showForm(); return; }  // a rolling streak takes its Slice and the game does not stop, so no safe moment to find your feet
  showDraft(name, S.reward ? 'Choose a permanent power.' : back || (S.form === 3 ? 'You are the circlerest circle. Choose a circler power.'
    : evolving ? 'Evolve or score. Both keep your streak.'
    : S.streak ? `Slice streak ${S.streak}. Keep rolling or switch powers.` : 'Choose a power for this form.'));
}
function choose(i) {
  if (S.mode !== 'choosing' || performance.now() - draftAt < 350 || !S.offers?.[i]) return;
  if (S.back) {                                    // one comes back; the new power is dealt straight after, on the same card
    const f = S.back[i]; S.back = S.offers = null;
    regain(f); setMode('playing'); openDraft();
    if (S.mode === 'playing') game.focus({ preventScroll: true });
    return;
  }
  const pw = S.offers[i];
  if (S.reward) {                                  // the prize for rolling on past a Polygon
    S.reward = false;
    S.offers = null;
    S.relics.push(pw.id);
    if (pw.id === 'aegis') S.shields += AEGIS;
    note(PICKED + codeOf(pw.id));
    rebuild();
    S.p.inv = 2;
    S.next.gold = 2;
    S.next.mark = S.t + 2; S.next.boss = S.t + rest(S.crowns);            // however fast the score runs, the swarm comes back between Polygons
    setMode('playing'); remember(); game.focus({ preventScroll: true });
    toast(`${pw.name} earned. From here on, ${touch()}.`, 3600, 1);
    return;
  }
  const rolled = S.rolling;
  take(pw); S.p.inv = Math.max(S.p.inv, 1);
  setMode('playing'); game.focus({ preventScroll: true });
  if (S.rolling && !rolled) toast(`Streak ${S.streak}. Auto-Slices on. Watch for evolutions every eighth pick.`, 3600);
  else toast(`${formLabel(S.form)}. ${pw.name}.`);
}

export { overAt, rebuild, resetRun, begin, tryBuild, carryOn, challenge, pause, resume, die, reward, crowned, wrapUp, openDraft, choose };
