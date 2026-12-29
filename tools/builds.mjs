// Compares ways of building and levels of skill. Usage: node tools/builds.mjs [runs per combination]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';

const MOONS = ['moon', 'moon2', 'counter', 'big', 'spin', 'orbit'], RIPPLES = ['ripple', 'reflex', 'echo', 'quick', 'wide', 'halo', 'halo2'];
const PULLS = ['pull', 'worth', 'reach'], SAFE = ['shield', 'slim', 'grace'];
const PLANS = {                                    // what each plan reaches for first
  random: null, moons: [...MOONS, ...SAFE], ripples: [...RIPPLES, ...SAFE], greedy: [...PULLS, 'moon', 'ripple', ...MOONS, ...RIPPLES],
  mixed: ['moon', 'ripple', 'reflex', 'moon2', 'echo', 'counter', 'halo', 'quick', 'pull', 'worth', 'big', 'wide'],
  nerfed: 'weakest',
};
const SKILLS = { sharp: [6, 0], average: [15, 40], sloppy: [21, 70] };   // frames between decisions, and how far off they land

if (!isMainThread) {
  const { S, DT, wait, steer, aim, resetRun, choose, update, castRipple } = await import('./bot.mjs');
  const { mulberry32 } = await import('../js/lib/random.js');

  const { costly } = await import('../js/game/receipt.js');
  const { offer, buildOf, strengthOf } = await import('../js/world/powers.js');
  const prefer = (offers, plan, R) => {
    if (plan === 'weakest') { const p = offers.map(o => strengthOf(o.id)); return p.indexOf(Math.min(...p)); }
    if (!plan) return Math.floor(R() * offers.length);
    const rank = offers.map(o => { const i = plan.indexOf(o.id); return i < 0 ? 99 : i; });
    return rank.indexOf(Math.min(...rank));
  };
  function run({ seed, plan, skill, start = 0, idle = false, limit = 3600 }) {
    const R = mulberry32(seed * 7919 + 13), [every, miss] = SKILLS[skill], list = PLANS[plan];
    resetRun(seed); S.mode = 'playing';
    for (let f = 1; f <= start; f++) { const o = offer(S.build, f, S.perkRng); S.powers.push(o[prefer(o, list, R)]); S.build = buildOf(S.powers); S.form = f; }
    S.peak = S.build.power;
    let early = null;
    for (let i = 0; S.t < limit; i++) {
      wait(1000 * DT);
      if (S.mode === 'choosing') { wait(400); choose(prefer(S.offers, list, R)); continue; }
      if (S.mode !== 'playing') break;
      if (idle) { aim(S.p.x, S.p.y); castRipple(); }
      else if (i % every === 0) { steer(); aim(S.p.tx + (R() - 0.5) * 2 * miss, S.p.ty + (R() - 0.5) * 2 * miss); if (S.foes.some(e => e.state === 'live' && Math.hypot(e.x - S.p.x, e.y - S.p.y) < 200)) castRipple(); }
      update(DT);
      if (S.form >= 10 && !early) early = S.powers.map(p => p.id);
    }
    const hits = costly(S.log);
    return { plan, skill, won: S.crowns > 0, t: S.t, rate: S.score / S.t, form: S.form, power: S.peak, hits, top: S.topForm, lived: S.t, early };
  }
  parentPort.on('message', job => parentPort.postMessage(job ? run(job) : process.exit(0)));
} else {
  const each = +process.argv[2] || 20, jobs = [];
  for (const plan in PLANS) for (const skill in SKILLS) for (let s = 1; s <= each; s++) jobs.push({ kind: 'play', seed: s, plan, skill });
  for (let s = 1; s <= each * 8; s++) jobs.push({ kind: 'mix', seed: 1000 + s, plan: 'random', skill: 'average' });
  for (const start of [16, 45]) for (const plan in PLANS) for (let s = 1; s <= Math.ceil(each / 2); s++) jobs.push({ kind: 'still' + start, seed: 5000 + s, plan, skill: 'sharp', start, idle: true, limit: 600 });
  const out = []; let next = 0;
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() >> 1) }, () => new Promise((done, fail) => {
    const w = new Worker(new URL(import.meta.url)); let job;
    const feed = () => { job = jobs[next++]; if (job) w.postMessage(job); else { w.terminate(); done(); } };
    w.on('message', r => { out.push({ kind: job.kind, ...r }); feed(); }); w.on('error', fail); feed();
  })));
  const mid = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : NaN, clock = t => Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '-';
  const line = (...c) => console.log(c.map((x, i) => String(x)[i < 2 ? 'padEnd' : 'padStart'](i < 2 ? 9 : 10)).join(''));
  console.log('Whole runs, medians of the wins'); line('plan', 'skill', 'won', 'time', 'form', 'hits', 'power', 'points/s');
  for (const plan in PLANS) for (const skill in SKILLS) {
    const a = out.filter(r => r.kind === 'play' && r.plan === plan && r.skill === skill), w = a.filter(r => r.won), m = f => mid(w.map(f));
    line(plan, skill, `${w.length}/${a.length}`, clock(m(r => r.t)), m(r => r.form), m(r => r.hits), m(r => r.power), Math.round(m(r => r.rate)));
  }
  const mix = out.filter(r => r.kind === 'mix'), had = mix.filter(r => r.early), ids = [...new Set(had.flatMap(r => r.early))];
  console.log(`\nRandom builds, average skill: ${mix.filter(r => r.won).length}/${mix.length} won, ${had.length} reached form 10. What owning each power by then goes with:`);
  for (const [id, a, b] of ids.map(id => [id, had.filter(r => r.early.includes(id)), had.filter(r => !r.early.includes(id))]).filter(([, a, b]) => a.length > 7 && b.length > 7)
    .sort((x, y) => mid(x[1].map(r => r.won ? r.t : 3600)) - mid(y[1].map(r => r.won ? r.t : 3600))))
    console.log(`  ${id.padEnd(8)} with: ${Math.round(a.filter(r => r.won).length / a.length * 100)}% won, ${clock(mid(a.filter(r => r.won).map(r => r.t)))}   without: ${Math.round(b.filter(r => r.won).length / b.length * 100)}%, ${clock(mid(b.filter(r => r.won).map(r => r.t)))}   (${a.length} v ${b.length})`);
  for (const start of [16, 45]) {
    console.log(`\nHanded ${start} levels of each build, then standing still for up to 10 minutes`);
    for (const plan in PLANS) { const a = out.filter(r => r.kind === 'still' + start && r.plan === plan); console.log(`  ${plan.padEnd(8)} lived a median ${clock(mid(a.map(r => r.lived)))}, best ${clock(Math.max(...a.map(r => r.lived)))}, passed pi ${a.filter(r => r.won).length}/${a.length}`); }
  }
}
