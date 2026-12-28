/* Seeded randomness. One 32-bit seed decides everything that shapes a run. */
function mulberry32(a) {
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const newSeed = () => (Math.random() * 4294967296) >>> 0;
const pick = (R, list) => list[Math.floor(R() * list.length)];
const span = (R, lo, hi) => lo + R() * (hi - lo);
function shuffle(R, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function weighted(R, list, weight) {
  let x = R() * list.reduce((s, k) => s + weight(k), 0);
  for (const k of list) if ((x -= weight(k)) <= 0) return k;
  return list[list.length - 1];
}

export { mulberry32, newSeed, pick, span, shuffle, weighted };
