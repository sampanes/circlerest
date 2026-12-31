/* Links: ?arena=SEED opens that arena, and &run=... carries a run through it. */
import { coarse } from '../config.js';
import { pack, unpack } from '../game/receipt.js';
import { toast } from './hud.js';

const param = name => new URLSearchParams(location.search).get(name);
function linkedSeed() {                            // the seed in the address, or null if there is none worth trusting
  const v = param('arena');
  return /^\d{1,10}$/.test(v) && +v <= 0xFFFFFFFF ? +v : null;
}
const hasLinkedRun = () => param('run') !== null;
const linkedRun = () => unpack(param('run') ?? '', linkedSeed());       // null if it was cut short or altered
const linkTo = rec => `${location.origin}${location.pathname}?arena=${rec.seed}&run=${pack(rec)}`;
function forgetLink(seed) {                        // once you move on to another arena, the address stops naming the old one
  if (!location.search || linkedSeed() === seed) return;
  const rest = new URLSearchParams(location.search); rest.delete('arena'); rest.delete('run');
  history.replaceState(null, '', location.pathname + (`${rest}` && `?${rest}`));     // ?embed stays, for when the frame is reloaded
}
function plainCopy(text) {                         // the older way to copy, for a page around the game that has not allowed the newer one
  const box = document.createElement('textarea'), was = document.activeElement;
  box.value = text; box.style.cssText = 'position:fixed;opacity:0'; document.body.append(box); box.select();
  try { return document.execCommand('copy'); } catch { return false; } finally { box.remove(); was?.focus({ preventScroll: true }); }
}
async function sendLink(rec) {                       // a phone opens its share sheet; anything else copies the link
  const url = linkTo(rec);                      // just the link: opening it shows the whole run
  if (coarse && navigator.share) {
    try { await navigator.share({ url }); return; }
    catch (e) { if (e.name === 'AbortError') return; }                 // closed the sheet on purpose
  }
  try { await navigator.clipboard.writeText(url); toast('Link copied. Paste it anywhere.'); }
  catch {
    if (window.parent !== window) toast(plainCopy(url) ? 'Link copied. Paste it anywhere.' : 'The page around the game does not allow copying.');   // no address bar in a frame
    else { history.replaceState(null, '', url); toast('Copy the link from the address bar.'); }
  }
}

export { linkedSeed, hasLinkedRun, linkedRun, forgetLink, linkTo, sendLink };
