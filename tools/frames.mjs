// How much drawing a crowded frame takes, with pictures off and on (js/draw/pictures.js).
// Stages a crowded late moment, draws it several times over inside each real frame, and prints how long a frame then takes.
// Every corner turns a little between drawings, as in play, so nothing is drawn twice the same.
// Nothing is read back from the canvas, so it stays on the graphics chip as it does for a player.
// Needs Chrome or Edge, and the server running: node tools/serve.mjs
// Usage: node tools/frames.mjs [corners] [width] [height] [pixel ratio]
import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path';

const corners = +process.argv[2] || 40, W = +process.argv[3] || 412, H = +process.argv[4] || 760, ratio = +process.argv[5] || 2;
const exe = ['/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const zz = ms => new Promise(r => setTimeout(r, ms)), port = 9398;

const PAGE = `(async () => {
  const { S } = await import('/js/state.js'), { resetRun } = await import('/js/game/run.js'), { draw } = await import('/js/draw/scene.js');
  const { ctx } = await import('/js/ui/dom.js'), { P } = await import('/js/draw/pictures.js'), { mulberry32 } = await import('/js/lib/random.js');
  resetRun(7); S.mode = 'paused'; S.shake = 0;
  const R = mulberry32(1), TAU = 2 * Math.PI, at = () => { const a = R() * TAU, r = 440 * Math.sqrt(R()); return { x: Math.cos(a) * r, y: Math.sin(a) * r }; };
  const kinds = [...S.world.species, S.world.heavy];
  for (let i = 0; i < ${corners}; i++) { const sp = kinds[i % kinds.length]; S.foes.push({ sp, size: sp.size, ...at(), rot: R() * TAU, state: i % 3 ? 'live' : 'rounding', t: R() * 0.3, hp: 1 + i % 4, full: 4 }); }
  for (let i = 0; i < 12; i++) S.bits.push({ ...at(), r: 8 + 3 * (1 + i % 3), val: 1, life: 6, age: 1 });
  for (let i = 0; i < 2; i++) S.waves.push({ ...at(), r: 150 + 120 * i, t: 0.2, dur: 0.5 });
  for (let i = 0; i < 12; i++) S.puffs.push({ ...at(), r0: 20, r1: 70, t: 0.1, dur: 0.3, tint: 'circle' });
  S.build.moons = 10;
  const frames = fn => new Promise(done => {         // the mean gap between frames while fn runs in each
    const gaps = []; let last = 0, n = 0;
    const f = now => { if (last) gaps.push(now - last); last = now; fn(); if (++n < 100) requestAnimationFrame(f); else done(gaps.slice(20).reduce((a, b) => a + b, 0) / (gaps.length - 20)); };
    requestAnimationFrame(f);
  });
  const turn = () => { for (const e of S.foes) e.rot += 0.013; };
  const over = K => () => {                          // the whole frame K times; the clears after the first are skipped so every copy is really drawn
    S.mode = 'playing'; turn(); draw(1); ctx.clearRect = () => {};
    try { for (let k = 1; k < K; k++) { turn(); draw(1); } } finally { delete ctx.clearRect; S.mode = 'paused'; }
  };
  const out = { idle: await frames(() => {}), off: [], on: [] };
  for (const K of [1, 2, 4, 8, 16, 32, 64]) for (const on of [false, true]) {
    const rows = out[on ? 'on' : 'off'];
    if (rows.length && rows.at(-1)[1] > 40) continue;
    P.on = on; rows.push([K, await frames(over(K))]);
  }
  P.on = true; out.made = P.made;
  return out;
})()`;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'circlerest-frames-'));
const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + dir, 'about:blank']);
try {
  let target;
  for (let i = 0; i < 50 && !target; i++) { await zz(200); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch {} }
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const waiting = {};
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) waiting[m.id](m); };
  const send = (method, params = {}) => new Promise(r => { waiting[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: ratio, mobile: W < 700 });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `if(location.host)localStorage.setItem('circlerest.v6',JSON.stringify({best:0,sound:false}))` });
  await send('Page.navigate', { url: 'http://127.0.0.1:8137/?arena=1234' }); await zz(1800);
  const r = await send('Runtime.evaluate', { expression: PAGE, returnByValue: true, awaitPromise: true });
  if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description);
  const v = r.result.result.value;
  console.log(`${W}x${H} at ${ratio}x: ${corners} corners (a third of them rounding), 12 roundness, 2 ripples, 12 puffs, 10 moons. With nothing drawn, a frame every ${v.idle.toFixed(1)} ms.`);
  for (const [name, rows] of [['pictures off', v.off], ['pictures on ', v.on]]) {
    const [a, b] = rows.slice(-2), each = a && b[1] > 1.5 * v.idle ? (b[1] - a[1]) / (b[0] - a[0]) : NaN;   // what one more drawing of the frame adds
    console.log(`${name}: ` + rows.map(([K, gap]) => `x${K} ${gap.toFixed(1)}`).join(', ') + (each ? `   about ${each.toFixed(1)} ms of drawing a frame` : ''));
  }
  console.log(`(ms between frames when the whole frame is drawn that many times over; ${v.made} pictures made)`);
} finally { chrome.kill(); }
