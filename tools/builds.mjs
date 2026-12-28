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
  const { landing, missOf, past } = await import('../js/game/pi.js');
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
    const hits = costly(S.log), end = S.roll?.to ?? S.score;
    return { plan, skill, won: S.won, t: S.t, rate: S.topPace, form: S.form, power: S.peak, over: past(end), miss: missOf(end, hits), hits, top: S.topForm, lived: S.t, early, ids: S.powers.map(p => p.id) };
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
  const rho = (a, f, g) => {                       // rank correlation
    const rank = h => { const o = a.map((x, i) => [h(x), i]).sort((x, y) => x[0] - y[0]), r = []; o.forEach(([, i], n) => { r[i] = n; }); return r; };
    const x = rank(f), y = rank(g), m = (a.length - 1) / 2; let xy = 0, xx = 0;
    for (let i = 0; i < a.length; i++) { xy += (x[i] - m) * (y[i] - m); xx += (x[i] - m) ** 2; } return (xy / xx).toFixed(2);
  };
  const line = (...c) => console.log(c.map((x, i) => String(x)[i < 2 ? 'padEnd' : 'padStart'](i < 2 ? 9 : 10)).join(''));
  console.log('Whole runs, medians of the wins'); line('plan', 'skill', 'won', 'time', 'form', 'hits', 'power', 'points/s', 'past pi', 'miss');
  for (const plan in PLANS) for (const skill in SKILLS) {
    const a = out.filter(r => r.kind === 'play' && r.plan === plan && r.skill === skill), w = a.filter(r => r.won), m = f => mid(w.map(f));
    line(plan, skill, `${w.length}/${a.length}`, clock(m(r => r.t)), m(r => r.form), m(r => r.hits), m(r => r.power), Math.round(m(r => r.rate)), m(r => r.over).toFixed(2) + '%', m(r => r.miss).toFixed(2) + '%');
  }
  const wins = out.filter(r => r.won && !r.kind.startsWith('still'));
  console.log(`\n${wins.length} wins. Rank correlation with landing further from pi (1 = always further, 0 = no link):`);
  for (const [n, f] of [['slower win', r => r.t], ['higher form', r => r.form], ['stronger', r => r.power], ['points/s', r => r.rate], ['more hits', r => r.hits]]) console.log(`  ${n.padEnd(12)} past pi ${rho(wins, f, r => r.over)}  miss ${rho(wins, f, r => r.miss)}`);
  const groups = Object.keys(PLANS).flatMap(p => Object.keys(SKILLS).map(s => out.filter(r => r.kind === 'play' && r.won && r.plan === p && r.skill === s))).filter(a => a.length > 9);
  const within = f => (groups.reduce((n, a) => n + a.length * rho(a, r => r.hits, f), 0) / groups.reduce((n, a) => n + a.length, 0)).toFixed(2);
  console.log(`  more hits, comparing only runs with the same plan and skill: past pi ${within(r => r.over)}  miss ${within(r => r.miss)}`);
  const third = wins.length / 3 | 0, byTime = [...wins].sort((x, y) => x.t - y.t), k = n => Math.round(n).toLocaleString('en-US');
  for (const [n, a] of [['fastest third', byTime.slice(0, third)], ['middle third', byTime.slice(third, -third)], ['slowest third', byTime.slice(-third)]])
    console.log(`  ${n.padEnd(14)} won in ${clock(mid(a.map(r => r.t)))}, form ${mid(a.map(r => r.form))}, ${k(mid(a.map(r => r.rate)))} points/s, past pi by ${mid(a.map(r => r.over)).toFixed(2)}%, miss ${mid(a.map(r => r.miss)).toFixed(2)}%`);
  const beats = f => { let n = 0, all = 0; for (const a of byTime.slice(0, third)) for (const b of byTime.slice(-third)) { all++; if (f(a) > f(b)) n++; } return Math.round(n / all * 100); };
  console.log(`  a run from the fastest third lands further past than one from the slowest: ${beats(r => r.over)}%, misses by more: ${beats(r => r.miss)}% (50% = coin toss)`);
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
