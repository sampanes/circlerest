/* The record of a run, level by level, and how it packs into a link. */
import { mulberry32 } from '../lib/random.js';
import { codeOf, idOfCode, evolution, specialize, offer, buildOf, rewards } from '../world/powers.js';
import { S } from '../state.js';
import { AEGIS, mend } from './scaling.js';

const DROPPED = 0, ABSORBED = 1, UNCHOSEN = 2, PICKED = 3;     // a hit that cost a form, one a shield took, one before a power was chosen; then powers
const BACK = 100;                                  // BACK + n: a lost power came back, the one n down the pile of them. Version 5 on. Powers must stop short of 97
const VERSION = 5, DEALT = 3;                      // DEALT: the oldest version whose drafts were dealt the way they are dealt now
const pluck = (pile, down) => down < pile.length ? pile.splice(pile.length - 1 - down, 1)[0] : undefined;   // take the one that far from the top
export const isReward = what => what >= PICKED + codeOf('impact') && what <= PICKED + codeOf('aegis');
function note(what) { S.log.push({ what, t: Math.floor(S.t), score: Math.round(S.score) }); }
const takeReceipt = () => ({ seed: S.world.seed, shields: S.shields, mends: S.mends, won: S.won, quit: S.quit, owed: S.reward, t: Math.floor(S.t), score: Math.round(S.score), log: S.log.slice() });
const crownsOf = rec => rec.log.filter(e => isReward(e.what)).length + (rec.owed ? 1 : 0);   // Polygons rounded. The last one has no prize in the log if the run stopped at its card

function levels(rec) {                             // the log as rows, with the form each step left you on and the power it brought
  const held = [], lost = [];
  let form = 0;
  return rec.log.map(e => {
    let code;
    if (e.what >= BACK) { held.push(code = pluck(lost, e.what - BACK)); form++; }
    else if (isReward(e.what)) code = e.what - PICKED;
    else if (e.what >= PICKED) { held.push(code = e.what - PICKED); form++; }
    else if (e.what === DROPPED) { lost.push(held.pop()); form--; }
    return { ...e, form, code };
  });
}
const topForm = rec => levels(rec).reduce((m, e) => Math.max(m, e.form), 0);
const sameHit = (e, last) => e.what === DROPPED && last && last.what < PICKED && last.what !== ABSORBED && last.t === e.t;   // a touch can cost several forms, and each is a line
const hitsTaken = rec => rec.log.filter((e, i) => e.what < PICKED && !sameHit(e, rec.log[i - 1])).length + (rec.won || rec.quit ? 0 : 1);

const costly = log => log.filter(e => e.what === DROPPED || e.what === UNCHOSEN).length;

/* A record names each power that was picked, not how strong it rolled. The drafts are dealt from the arena's seed,
   so dealing them again in the same order gives back the very build the run ended on: every power with its numbers,
   the permanent ones, and the shields still up. Null if the record does not fit the rules as they are now. */
const perkDice = seed => mulberry32(seed ^ 0x85EBCA6B);
function replay(rec) {
  if (rec.old || rec.dated) return null;
  const R = perkDice(rec.seed), powers = [], relics = [], lost = [];
  let shields = 0, streak = 0, fell = false;       // fell: a touch got through and nothing has been chosen since, so a power is still to come back
  const mend = () => { if (rec.shields == null && shields < AEGIS * relics.filter(id => id === 'aegis').length) shields++; };   // legacy Aegis
  for (const e of rec.log) {
    if (e.what === ABSORBED) shields = Math.max(0, shields - 1);
    else if (e.what === DROPPED) { const pw = powers.pop(); if (pw) lost.push(pw); streak = 0; fell = true; }
    else if (e.what === UNCHOSEN) { mend(); streak = 0; fell = true; }
    else if (isReward(e.what)) { relics.push(idOfCode(e.what - PICKED)); if (relics.at(-1) === 'aegis') shields += AEGIS; }
    else if (e.what >= BACK) {                     // the very power that was lost, with the numbers it rolled
      const pw = pluck(lost, e.what - BACK);
      if (!pw) return null;
      powers.push(pw); shields += pw.shield || 0; fell = false;
    } else {
      mend();
      const held = buildOf([...powers, ...relics.map(id => rewards.find(r => r.id === id))]);
      const hand = offer(held, powers.length + 1, R, streak);
      const id = idOfCode(e.what - PICKED);
      const pw = (evolution(id) ? specialize(hand, held, streak) : hand).find(o => o.id === id);
      if (!pw) return null;
      powers.push(pw); streak = pw.id === 'pi' || evolution(pw.id) ? streak + 1 : 0; shields += pw.shield || 0; fell = false;
    }
  }
  // Old runs mended on level-up. New runs record dodge-earned shields explicitly.
  return { powers, relics, shields: rec.shields ?? shields, mends: rec.mends ?? 0, streak, dice: R, lost, fell };
}

function checksum(bytes, seed) {                   // catches typos and edited numbers; it is not cryptography
  let h = seed ^ 0x811C9DC5;
  for (const b of bytes) h = Math.imul(h ^ b, 16777619);
  return (h ^ h >>> 15) >>> 0;
}
function pack(rec) {                               // small numbers in 7-bit groups, each step stored as the change since the last
  const out = [], put = n => { while (n > 127) { out.push(n % 128 + 128); n = Math.floor(n / 128); } out.push(n); };
  const version = rec.old ? 1 : rec.shields == null ? 3 : VERSION;
  put(version); put(rec.quit ? 2 : rec.won ? rec.owed ? 3 : 1 : 0); put(rec.log.length);   // how it ended: cornered, won, at rest, won at a Polygon's card
  let t = 0, score = 0;
  for (const e of [...rec.log, { t: rec.t, score: rec.score }]) {
    if ('what' in e) put(e.what);
    put(e.t - t); put(e.score - score); t = e.t; score = e.score;
  }
  if (version >= 4) { put(rec.shields); put(rec.mends || 0); }
  put(checksum(out, rec.seed));
  return btoa(String.fromCharCode(...out)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unpack(text, seed) {                      // null unless every byte adds up
  try {
    if (!/^[\w-]{4,60000}$/.test(text)) return null;
    const bytes = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    let at = 0;
    const get = () => { let n = 0, m = 1, b; do { if (at >= bytes.length) throw new Error('short'); b = bytes[at++]; n += (b & 127) * m; m *= 128; } while (b > 127); return n; };
    const version = get();
    if (version < 1 || version > VERSION) return null;
    const how = get(), won = how === 1 || how === 3, quit = how === 2, owed = how === 3, count = get(), log = [];
    if (how > 3) return null;
    let t = 0, score = 0;
    for (let i = 0; i < count; i++) { const what = get(); t += get(); score += get(); log.push({ what, t, score }); }
    t += get(); score += get();
    const defense = version >= 4 ? { shields: get(), mends: get() } : {};
    if (version >= 4 && (!Number.isSafeInteger(defense.shields) || !(defense.mends >= 0))) return null;
    const end = at;
    if (get() !== checksum(bytes.subarray(0, end), seed) || at !== bytes.length) return null;
    const rec = { ...defense, seed, won, quit, owed, t, score, log, old: version < 3, dated: version < DEALT };
    if (version >= 4 && defense.mends >= mend(crownsOf(rec))) return null;                       // more dodges than a shield takes to mend
    return levels(rec).every(e => e.form >= 0 && (e.what < BACK || e.code >= 0)) ? rec : null;   // nothing comes back that was never lost
  } catch { return null; }
}

export { DROPPED, ABSORBED, UNCHOSEN, PICKED, BACK, pluck, note, takeReceipt, crownsOf, levels, topForm, hitsTaken, costly, perkDice, replay, pack, unpack };
