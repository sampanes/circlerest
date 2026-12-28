/* Arena links: ?arena=SEED opens that exact arena. */
import { fmt } from '../lib/math.js';
import { coarse } from '../config.js';
import { S } from '../state.js';
import { toast } from './hud.js';

function linkedSeed() {                            // the seed in the address, or null if there is none worth trusting
  const v = new URLSearchParams(location.search).get('arena');
  return /^\d{1,10}$/.test(v) && +v <= 0xFFFFFFFF ? +v : null;
}
const linkTo = seed => `${location.origin}${location.pathname}?arena=${seed}`;
function forgetLink(seed) {                        // once you move on to another arena, the address stops naming the old one
  if (location.search && linkedSeed() !== seed) history.replaceState(null, '', location.pathname);
}
async function shareArena() {                      // a phone opens its share sheet; anything else copies the link
  const { seed, name } = S.world, url = linkTo(seed);
  const text = `I scored ${fmt(S.score)} in arena ${name} on Circlerest. Can you beat it?`;
  if (coarse && navigator.share) {
    try { await navigator.share({ title: 'Circlerest', text, url }); return; }
    catch (e) { if (e.name === 'AbortError') return; }                 // closed the sheet on purpose
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link copied. Paste it anywhere.'); }
  catch { history.replaceState(null, '', url); toast('Copy the link from the address bar.'); }
}

export { linkedSeed, forgetLink, shareArena };
