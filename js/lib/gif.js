/* A small animated GIF writer: one shared palette, and each frame stores only the pixels that changed. */
function palette(frames) {                         // the 255 commonest colours, five bits a channel; slot 0 is left for "unchanged"
  const seen = new Map();
  for (const d of frames) for (let i = 0; i < d.length; i += 4) {
    const k = d[i] >> 3 << 10 | d[i + 1] >> 3 << 5 | d[i + 2] >> 3, c = seen.get(k);
    if (c) { c[0]++; c[1] += d[i]; c[2] += d[i + 1]; c[3] += d[i + 2]; } else seen.set(k, [1, d[i], d[i + 1], d[i + 2]]);
  }
  return [[0, 0, 0], ...[...seen.values()].sort((a, b) => b[0] - a[0]).slice(0, 255).map(c => c.slice(1).map(v => Math.round(v / c[0])))];
}
function lzw(pixels, put) {                        // GIF's flavour: nine-bit codes to begin with, twelve at most, then start over
  const CLEAR = 256, END = 257;
  let bits = 0, held = 0, size = 9, next = 258, block = [], dict = new Map();
  const byte = b => { block.push(b); if (block.length === 255) { put(255, ...block); block = []; } };
  const code = c => { held |= c << bits; bits += size; while (bits >= 8) { byte(held & 255); held >>>= 8; bits -= 8; } };
  code(CLEAR);
  let run = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const key = run << 8 | pixels[i], known = dict.get(key);
    if (known !== undefined) { run = known; continue; }
    code(run);
    if (next === 4096) { code(CLEAR); dict = new Map(); size = 9; next = 258; }
    else { if (next === 1 << size) size++; dict.set(key, next++); }
    run = pixels[i];
  }
  code(run); code(END);
  if (bits) byte(held & 255);
  if (block.length) put(block.length, ...block);
  put(0);
}
function gif(w, h, frames, delays) {               // frames are RGBA byte arrays, delays are hundredths of a second
  const out = [], put = (...b) => { for (const x of b) out.push(x); }, word = n => put(n & 255, n >> 8), text = s => put(...[...s].map(c => c.charCodeAt(0)));
  const colors = palette([frames.at(-1), frames[frames.length >> 1]]), near = new Map();
  const slot = (r, g, b) => {
    const k = r >> 3 << 10 | g >> 3 << 5 | b >> 3;
    if (!near.has(k)) {
      let best = 1, least = Infinity;
      for (let i = 1; i < colors.length; i++) { const c = colors[i], d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2; if (d < least) { least = d; best = i; } }
      near.set(k, best);
    }
    return near.get(k);
  };
  text('GIF89a'); word(w); word(h); put(0xF7, 0, 0);
  for (let i = 0; i < 256; i++) put(...(colors[i] ?? [0, 0, 0]));
  put(0x21, 0xFF, 11); text('NETSCAPE2.0'); put(3, 1, 0, 0, 0);       // loop for ever
  let last = null;
  frames.forEach((d, n) => {
    const now = new Uint8Array(w * h), diff = new Uint8Array(w * h);
    for (let i = 0; i < now.length; i++) { now[i] = slot(d[4 * i], d[4 * i + 1], d[4 * i + 2]); diff[i] = last && last[i] === now[i] ? 0 : now[i]; }
    put(0x21, 0xF9, 4, 5); word(delays[n]); put(0, 0);
    put(0x2C, 0, 0, 0, 0); word(w); word(h); put(0, 8);
    lzw(diff, put);
    last = now;
  });
  put(0x3B);
  return Uint8Array.from(out);
}

export { gif };
