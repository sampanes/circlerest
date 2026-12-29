import { S } from '../state.js';
import { boost } from './scaling.js';

export const TARGET = 3141592;

// Smooth out sustained swarms without slowing the roundness meter: however strong the build, this settles
// near 3,800 points a second. Slices of pi multiply what comes out, so they are the way past that ceiling.
export function earn(points) {
  const raw = points * boost(S.peak);
  const value = Math.max(1, Math.round(raw / (1 + S.pace / 3800) * S.build.slice));
  S.pace += raw / 20;
  S.score += value;
}
export function settle(dt) { S.pace *= Math.exp(-dt / 20); }
