/* Links: ?arena=SEED opens that arena, and &run=... carries a run through it. */
import { coarse } from '../config.js';
import { S } from '../state.js';
import { pack, unpack } from '../game/receipt.js';
import { toast } from './hud.js';
import { summary } from './review.js';

const param = name => new URLSearchParams(location.search).get(name);
function linkedSeed() {                            // the seed in the address, or null if there is none worth trusting
  const v = param('arena');
  return /^\d{1,10}$/.test(v) && +v <= 0xFFFFFFFF ? +v : null;
}
const hasLinkedRun = () => param('run') !== null;
const linkedRun = () => unpack(param('run') ?? '', linkedSeed());       // null if it was cut short or altered
const linkTo = rec => `${location.origin}${location.pathname}?arena=${rec.seed}&run=${pack(rec)}`;
function forgetLink(seed) {                        // once you move on to another arena, the address stops naming the old one
  if (location.search && linkedSeed() !== seed) history.replaceState(null, '', location.pathname);
}
async function shareRun() {                        // a phone opens its share sheet; anything else copies the link
  const rec = S.last, url = linkTo(rec), text = `Circlerest, arena ${S.world.name}: ${summary(rec)} Every level is in the link. Can you beat it?`;
  if (coarse && navigator.share) {
    try { await navigator.share({ title: 'Circlerest', text, url }); return; }
    catch (e) { if (e.name === 'AbortError') return; }                 // closed the sheet on purpose
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link copied. Paste it anywhere.'); }
  catch { history.replaceState(null, '', url); toast('Copy the link from the address bar.'); }
}

export { linkedSeed, hasLinkedRun, linkedRun, forgetLink, shareRun };
