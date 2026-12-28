/* The audio context and one enveloped tone. */
import { VOL } from '../config.js';
import { S } from '../state.js';

let ac = null, master = null;
const hz = m => 440 * 2 ** ((m - 69) / 12);
function audioOn() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = S.sound ? VOL : 0; master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch { ac = null; }
}
function tone(f0, f1, dur, type = 'sine', vol = 0.6, delay = 0) {
  if (!ac || !S.sound) return;
  try {
    const t0 = ac.currentTime + Math.max(0, delay), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch {}
}

export { ac, master, hz, audioOn, tone };
