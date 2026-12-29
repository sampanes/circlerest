/* Fixed rules: sizes, speeds, keys, and what this device prefers. */
const A = 500;                                   // the arena is a disc of radius 500 world units
const ROUND_T = 0.3, VOL = 0.14;
const FOLLOW = 9, VMAX = 1500, KEY_SPEED = 640, TOUCH_GAIN = 1.35;
const KEYS = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
const STORE = 'circlerest.v6', OLD_STORES = ['circlerest.v5', 'circlerest.v4', 'circlerest.v3', 'circlerest.v2', 'circlerest.v1'];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;

export { OLD_STORES, A, ROUND_T, VOL, FOLLOW, VMAX, KEY_SPEED, TOUCH_GAIN, KEYS, STORE, calm, coarse };
