/* Pictures: a corner or a piece of roundness is drawn once into a picture of its own, then stamped every frame.
   A stamp is far less work for the graphics chip than filling and stroking the same outline sixty times a second. */
import { S } from '../state.js';
import { ctx } from '../ui/dom.js';
import { V } from '../ui/view.js';

const P = { on: true, wipe: true, made: 0 };       // on: stamp pictures. wipe: no clip for the arena's edge (scene.js). Both off draws the long way; the checks compare the two
const held = new Map();
let revision, world;
function fresh() {                                 // a new size, new colours or a new arena: every picture is out of date
  if (revision === V.revision && world === S.world && held.size < 600) return;
  revision = V.revision; world = S.world;
  for (const p of held.values()) p.img.close?.();
  held.clear();
}
const kept = key => held.get(key);
function keep(key, reach, paint) {                 // reach: how far the drawing gets from its middle, in world units; paint draws it about the origin
  try {
    const u = 2 * V.s, n = Math.ceil(reach * u) + 1;   // two picture pixels to a CSS pixel, as sharp as the canvas itself ever is, so a turned stamp stays crisp
    const c = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(2 * n, 2 * n) : Object.assign(document.createElement('canvas'), { width: 2 * n, height: 2 * n });
    const g = c.getContext('2d');
    g.translate(n, n); g.scale(u, u); g.lineCap = 'round';
    paint(g);
    const p = { img: c.transferToImageBitmap ? c.transferToImageBitmap() : c, w: n / u };
    held.set(key, p); P.made++;
    return p;
  } catch { P.on = false; return null; }           // a browser that cannot make one draws the long way from here on
}
function stamp(p, x, y, turn) {                    // false when there is no picture to stamp
  if (!p) return false;
  if (!turn) { ctx.drawImage(p.img, x - p.w, y - p.w, 2 * p.w, 2 * p.w); return true; }
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.drawImage(p.img, -p.w, -p.w, 2 * p.w, 2 * p.w); ctx.restore();
  return true;
}

export { P, fresh, kept, keep, stamp };
