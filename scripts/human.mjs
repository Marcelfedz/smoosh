#!/usr/bin/env node
/**
 * Could a person get every hidden eye? Looks for a simple plan from a place where the hero can stand: up to six moves such as
 * "run right and hold jump for half a second", with one hero. Then repeats the best plans with sloppy timing (every press up to 0.06 s
 * off, starting up to 0.2 units away) and counts how often they work and the hero survives.
 *   node scripts/human.mjs [--levels=0,1] [--secs=30] [--all]     without --all only the hard ones (under 60 of 100)
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { Sim } from '../src/sim/sim.ts';
import { LEVELS } from '../src/sim/levels.ts';

if (isMainThread) {
  const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
  const list = args.levels ? String(args.levels).split(',').map(Number) : LEVELS.map((_, i) => i), out = []; let bad = 0;
  const one = async () => { while (list.length) { const l = list.shift(); out.push([l, await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { l, secs: Number(args.secs ?? 30) } }); w.on('message', ok); w.on('error', no); })]); } };
  await Promise.all(Array.from({ length: Math.min(6, Math.max(1, availableParallelism() - 2)) }, one));
  for (const [l, r] of out.sort((a, b) => a[0] - b[0])) for (const q of r) { if (q.rate < 0.6) bad++; if (args.all || q.rate < 0.6) console.log(`level ${String(l + 1).padStart(2)} ${LEVELS[l].name.padEnd(22)} eye ${q.id} at ${q.x.toFixed(1)},${q.y.toFixed(1)}  ${String(Math.round(q.rate * 100)).padStart(3)}%  ${q.how}`); }
  console.log(bad ? `${bad} eyes are too hard` : 'every eye is within reach'); process.exit(bad ? 1 : 0);
}

const { l, secs } = workerData, L = LEVELS[l], TEAM = L.heroes.includes(3) || L.ents.some((e) => e.k === 'pick' && e.n === 3) ? 15 : 7, sim = new Sim(L); sim.collect = false;
let seed = 4242 + l; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const eyes = L.ents.filter((e) => e.k === 'eye'), H = [[0.4, 0.9], [0.34, 1.5], [0.6, 1.15], [0.4, 0.95]], idle = { x: 0, jump: false, down: false, pick: -1 };
// Places to stand, found by wandering.
const spots = new Map(), pool = [], add = (s) => { const k = `${Math.floor(s.p.x / 1.2)},${Math.floor(s.p.y / 1.2)},${s.p.hero},${s.gates},${s.p.on >= 0 ? s.p.on : -1}`; if (spots.has(k)) return; const c = { s: sim.clone(s), n: 0, firm: s.p.on !== -2 }; spots.set(k, c); pool.push(c); };
const air = new Map(); add(sim.init(TEAM));
// That the way there exists is the solver's business: start from every floor, block and shelf, with the gates open.
for (const [x0, x1, top] of [...L.grounds.map((g) => [g.x0, g.x1, (x) => sim.groundTop(x)]), ...L.boxes.map((b) => [b.x, b.x + b.w, () => b.y + b.h])]) for (let x = x0 + 0.5; x < x1 - 0.2; x += 1.6) for (const h of TEAM > 7 ? [0, 1, 2, 3] : [0, 1, 2]) { const s = sim.init(TEAM); s.gates = 1; L.ents.forEach((e, i) => { if (e.k === 'gate' && e.id) { s.gates |= 1 << e.id; s.e[i * 8 + 6] = 1; } }); if (!L.ents.some((e) => e.k === 'eye' && Math.abs(e.x - x) < 16)) continue; Object.assign(s.p, { x, y: top(x) + 0.02, hero: h, on: -1 }); const f0 = s.falls; for (let f = 0; f < 4; f++) sim.step(s, idle); if (s.falls === f0 && s.p.on !== -2 && Math.abs(s.p.x - x) < 0.6) add(s); }
const t0 = Date.now();
while (Date.now() - t0 < secs * 250) {
  let c = pool[Math.floor(rnd() * pool.length)]; for (let j = 0; j < 4; j++) { const q = pool[rnd() < 0.4 ? pool.length - 1 - Math.floor(rnd() * Math.min(150, pool.length)) : Math.floor(rnd() * pool.length)]; if (q.n < c.n) c = q; } c.n++;
  const s = sim.clone(c.s), falls = s.falls, inp = { ...idle }; for (let m = 0; m < 9 && s.falls === falls && !s.done; m++) { const r = rnd(); inp.x = r < 0.6 ? 1 : r < 0.88 ? -1 : 0; inp.jump = rnd() < 0.6; inp.down = rnd() < 0.08; inp.pick = rnd() < 0.12 ? Math.floor(rnd() * 4) : -1; for (let f = 3 + Math.floor(rnd() * rnd() * 45); f > 0 && s.falls === falls; f--) { sim.step(s, inp); inp.pick = -1; } if (s.falls === falls && !s.done) { if (s.p.on !== -2 && s.p.inv <= 0) add(s); else { const k = `${Math.floor(s.p.x / 1.5)},${Math.floor(s.p.y / 1.5)},${s.p.hero},${s.p.swing},${s.p.wall},${s.p.kicked},${s.gates}`; if (!air.has(k)) { air.set(k, 1); pool.push({ s: sim.clone(s), n: 0, firm: false }); } } } }
}
const firm = [...spots.values()].filter((c) => c.firm);
/** A plan is hero plus moves [x, jump, frames]; jump presses are fresh at the start of each move that has one. */
function attempt(c, hero, plan, e, sloppy) {
  const s = sim.clone(c.s), p = s.p, falls = s.falls; p.hp = 3; if (hero !== p.hero) { sim.step(s, { ...idle, pick: hero }); if (p.hero !== hero) return false; } if (sloppy) { p.x += (rnd() - 0.5) * 0.4; for (let f = Math.floor(rnd() * 20); f > 0; f--) sim.step(s, idle); }
  let got = false; const see = () => { const [hw, h] = H[p.hero]; if (Math.abs(e.x - p.x) < 0.45 + hw * 0.85 && p.y < e.y + 0.45 && p.y + h > e.y - 0.45) got = true; };
  for (const [x, jump, n] of plan) { const len = Math.max(2, n + (sloppy ? Math.round((rnd() - 0.5) * 7) : 0)); for (let f = 0; f < len; f++) { sim.step(s, { x, jump: jump && f > (sloppy ? 1 : 0), down: false, pick: -1 }); see(); if (s.falls > falls) return false; if (got && p.on !== -2) return true; } }
  if (!got) return false; for (let f = 0; f < 150; f++) { const x = p.on === -2 ? (f < 90 ? Math.sign(p.vx) || 1 : 0) : 0; sim.step(s, { x, jump: hero === 1, down: false, pick: -1 }); if (s.falls > falls) return false; if (p.on !== -2 || p.swing >= 0 || p.wall) return true; } return false;
}
const out = eyes.map((e) => {
  // The shelf put there for the eye does not count as a start: getting onto it is part of the job.
  const own = L.boxes.filter((b) => b.one && e.x > b.x - 1 && e.x < b.x + b.w + 1 && e.y - b.y - b.h > -0.5 && e.y - b.y - b.h < 5 && !L.ents.some((q) => q.k === 'check' && q.x >= b.x && q.x <= b.x + b.w && Math.abs(q.y - b.y - b.h) < 0.6));
  const near = firm.filter(({ s: { p } }) => !own.some((b) => p.x > b.x - 0.8 && p.x < b.x + b.w + 0.8 && Math.abs(p.y - b.y - b.h) < 0.4)).map((c) => [Math.hypot(c.s.p.x - e.x, (c.s.p.y - e.y) * 0.8), c]).filter(([d]) => d < 17).sort((a, b) => a[0] - b[0]).slice(0, 110).map(([, c]) => c), t1 = Date.now(); let best = 0, how = near.length ? 'no plan found' : 'nowhere to stand nearby'; const good = [];
  while (near.length && best < 0.75 && Date.now() - t1 < ((secs * 750) / 3) * (best < 0.6 ? 4 : 1) /* a bad mark needs a longer look */) {
    let c, hero, plan; if (good.length && rnd() < 0.35) { const g = good[Math.floor(rnd() * good.length)]; c = g.c; hero = g.hero; plan = g.plan.map(([x, j, n]) => [x, j, Math.max(3, n + Math.floor((rnd() - 0.5) * 14))]); }
    else { c = near[Math.floor(rnd() * rnd() * near.length)]; hero = Math.floor(rnd() * (TEAM > 7 ? 4 : 3)); const dir = Math.sign(e.x - c.s.p.x) || 1; plan = Array.from({ length: 1 + Math.floor(rnd() * 6) }, () => [rnd() < 0.72 ? dir : rnd() < 0.6 ? -dir : 0, rnd() < 0.62, 7 + Math.floor(rnd() * (hero === 1 ? 75 : 42))]); }
    if (!attempt(c, hero, plan, e, false)) continue; let hit = 0; for (let j = 0; j < 24; j++) { if (attempt(c, hero, plan, e, true)) hit++; if (j === 7 && hit < 2) break; } good.push({ c, hero, plan }); if (good.length > 30) good.shift(); if (hit / 24 > best) { best = hit / 24; how = `${['Bop', 'Noodle', 'Thud', 'Tack'][hero]} from ${c.s.p.x.toFixed(0)},${c.s.p.y.toFixed(0)}, ${plan.length} moves`; }
  }
  return { id: e.id, x: e.x, y: e.y, rate: best, how };
});
parentPort.postMessage(out);
