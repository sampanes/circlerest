/* Small numeric helpers and number formatting. */
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);          // cosmetic only; anything that shapes a run uses its seed
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const fmt = n => Math.round(n).toLocaleString('en-US');
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export { clock, TAU, rand, clamp, fmt };
