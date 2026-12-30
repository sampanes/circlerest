/* The seal card and the shelf: a run as a picture to keep, save or send, and your seven best side by side. */
import { fmt, clock } from '../lib/math.js';
import { gif } from '../lib/gif.js';
import { calm, coarse } from '../config.js';
import { makeWorld } from '../world/world.js';
import { S } from '../state.js';
import { shelf } from '../storage.js';
import { drawSeal } from '../draw/seal.js';
import { el } from './dom.js';
import { C } from './view.js';
import { toast, showWorld, setMode } from './hud.js';
import { showRun, shownRun, verdict } from './review.js';
import { linkTo, sendLink } from './share.js';

const trail = [];                                  // the cards you came through, so Back always goes where you were
function open(mode) {
  if (S.mode === 'title' || S.mode === 'over') trail.length = 0;
  trail.push(S.mode); setMode(mode);
}
function visit(seed) { if (S.world.seed !== seed) { S.world = makeWorld(seed); showWorld(); } }
function back() {
  const to = trail.pop() ?? 'title';
  if (to === 'over') visit(S.last.seed);
  if (to === 'shelf') { showShelf(false); return; }
  setMode(to);
  if (to === 'title') el.shelfOpen.focus({ preventScroll: true });
}

let onCard = null, drawing = 0;
function paint(canvas, rec, art, u = 1) {
  const side = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)) || 200;
  if (canvas.width !== side) canvas.width = canvas.height = side;
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, side, side); g.translate(side / 2, side / 2);
  drawSeal(g, side / 2 - 1, rec, art, C, u);
}
function wind() {                                  // the seal draws itself, once each time the card opens or the seal is pressed
  cancelAnimationFrame(drawing);
  const rec = onCard, art = S.world.art, t0 = performance.now();
  const step = now => {
    const u = calm ? 1 : Math.min(1, Math.max(0, (now - t0) / 1800));
    paint(el.seal, rec, art, u);
    if (u < 1 && S.mode === 'seal') drawing = requestAnimationFrame(step);
  };
  step(t0);
}
function showSeal(rec) {
  onCard = rec; visit(rec.seed); open('seal');
  el.sealName.textContent = `Arena ${S.world.name}`;
  el.sealSum.textContent = `${fmt(rec.score)} · ${verdict(rec)}`;
  el.seal.setAttribute('aria-label', `The seal of this run: ${el.sealSum.textContent}. Press to draw it again.`);
  wind();
}
function openRun(rec, mine) { visit(rec.seed); open('review'); showRun(rec, mine); }
function showShelf(step = true) {
  if (step) open('shelf'); else setMode('shelf');
  const kept = shelf(), order = [3, 2, 4, 0, 1, 5, 6];                // best in the middle, the rest around it
  const cells = kept.map(rec => {
    const b = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('span'), w = makeWorld(rec.seed);
    b.type = 'button'; b.className = 'kept'; s.textContent = fmt(rec.score); b.append(c, s);
    b.setAttribute('aria-label', `${fmt(rec.score)}, ${verdict(rec)}, arena ${w.name}`);
    b.addEventListener('click', () => showSeal(rec));
    return [b, c, rec, w.art];
  });
  const rows = [[], [], []];
  cells.forEach((cell, i) => { const at = order[i]; rows[at < 2 ? 0 : at < 5 ? 1 : 2].push([at, cell]); });
  el.shelfGrid.replaceChildren(...rows.filter(r => r.length).map(r => { const d = document.createElement('div'); d.append(...r.sort((a, b) => a[0] - b[0]).map(x => x[1][0])); return d; }));
  for (const [, c, rec, art] of cells) paint(c, rec, art);
}

/* the picture: the seal, with the rest written in the corners a circle leaves free */
function picture(rec, art, name, side, u = 1) {
  const c = document.createElement('canvas'); c.width = c.height = side;
  const g = c.getContext('2d', { willReadFrequently: true }), k = side / 1080, face = getComputedStyle(document.documentElement).getPropertyValue('--display');
  g.fillStyle = C.paper; g.fillRect(0, 0, side, side);
  g.save(); g.translate(side / 2, side / 2); const score = drawSeal(g, 425 * k, rec, art, C, u); g.restore();
  const write = (s, x, y, size, color, align) => {
    g.fillStyle = color; g.textAlign = align; g.font = `700 ${size * k}px ${face}`;
    const wide = g.measureText(s).width, room = 480 * k; if (wide > room) g.font = `700 ${size * k * room / wide}px ${face}`;
    g.fillText(s, x * k, y * k);
  };
  write('circlerest', 48, 88, 54, C.ink, 'left');
  write((location.host + location.pathname).replace(/\/(index\.html)?$/, ''), 48, 126, 23, C.soft, 'left');
  write(`Arena ${name}`, 1032, 82, 38, C.ink, 'right');
  write(clock(rec.t * u), 1032, 126, 27, C.soft, 'right');
  write(fmt(Math.round(score)), 48, 1032, 66, C.circle, 'left');
  if (u >= 1) write(verdict(rec), 1032, 1028, 34, rec.won ? C.gold : C.soft, 'right');
  return c;
}
async function hand(blob, name, rec) {             // a phone opens its share sheet with the picture and the link; anything else saves the file
  const file = new File([blob], name, { type: blob.type }), data = { files: [file], text: linkTo(rec) };
  if (coarse && navigator.canShare?.(data)) {
    try { await navigator.share(data); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'), url = URL.createObjectURL(blob);
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  toast(`Saved as ${name}.`);
}
const fileName = (rec, name, kind) => `circlerest-${name.toLowerCase()}-${Math.round(rec.score)}.${kind}`;
async function savePicture() {
  const rec = onCard, w = S.world;
  await document.fonts?.ready;
  const blob = await new Promise(r => picture(rec, w.art, w.name, 1080).toBlob(r, 'image/png'));
  await hand(blob, fileName(rec, w.name, 'png'), rec);
}
async function saveGif() {
  const rec = onCard, w = S.world, side = 480, n = 40, frames = [], delays = [];
  if (el.sealGif.disabled) return;
  el.sealGif.disabled = true; el.sealGif.textContent = 'Winding…';
  try {
    await document.fonts?.ready;
    for (let i = 1; i <= n; i++) {
      frames.push(picture(rec, w.art, w.name, side, i / n).getContext('2d').getImageData(0, 0, side, side).data); delays.push(i < n ? 6 : 300);
      if (i % 8 === 0) await new Promise(r => setTimeout(r));          // let the page breathe
    }
    await hand(new Blob([gif(side, side, frames, delays)], { type: 'image/gif' }), fileName(rec, w.name, 'gif'), rec);
  } finally { el.sealGif.disabled = false; el.sealGif.textContent = 'Save GIF'; }
}

el.sealOpen.addEventListener('click', () => showSeal(S.last));
el.runSeal.addEventListener('click', () => showSeal(shownRun()));
el.shelfOpen.addEventListener('click', () => showShelf());
el.levels.addEventListener('click', () => openRun(S.last, true));
el.sealLevels.addEventListener('click', () => openRun(onCard, true));
el.sealShare.addEventListener('click', () => sendLink(onCard));
el.sealSave.addEventListener('click', savePicture);
el.sealGif.addEventListener('click', saveGif);
el.seal.addEventListener('click', wind);
for (const b of [el.runBack, el.sealBack, el.shelfBack]) b.addEventListener('click', back);

export { back, picture };
