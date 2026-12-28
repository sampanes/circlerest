/* music: a key, a scale, a tempo and four rhythms. Each rhythm spreads k beats as evenly as it can round a 16-step circle */
const NOTE = ['C', 'C sharp', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'A flat', 'A', 'B flat', 'B'];
const MAJOR = [0, 2, 4, 7, 9], MINOR = [0, 3, 5, 7, 10];
const euclid = (k, rot) => Array.from({ length: 16 }, (_, i) => ((i + rot) * k) % 16 < k);
function makeMusic(R) {
  const root = Math.floor(R() * 12), minor = R() < 0.5;
  return {
    root, minor, bpm: 92 + 4 * Math.floor(R() * 5), label: `${NOTE[root]} ${minor ? 'minor' : 'major'}`,
    bass: euclid(3 + Math.floor(R() * 3), 0), arp: euclid(5 + Math.floor(R() * 5), Math.floor(R() * 16)),
    bell: euclid(2 + Math.floor(R() * 3), Math.floor(R() * 16)), tick: euclid(4 + Math.floor(R() * 5), Math.floor(R() * 16)),
  };
}

export { MAJOR, MINOR, makeMusic };
