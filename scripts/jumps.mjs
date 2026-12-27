#!/usr/bin/env node
/**
 * Does the hero ever leap across the screen in one frame? Plays every level at random, changing hero a lot, from all over the level,
 * and reports any step of more than one unit that is not a return to a flag.
 *   node scripts/jumps.mjs [--levels=0,1] [--secs=8]     seconds per level
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { Sim } from '../src/sim/sim.ts';
import { LEVELS } from '../src/sim/levels.ts';

if (isMainThread) {
  const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
  const list = args.levels ? String(args.levels).split(',').map(Number) : LEVELS.map((_, i) => i); let bad = 0, steps = 0;
  const one = async () => { while (list.length) { const l = list.shift(), r = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { l, secs: Number(args.secs ?? 8) } }); w.on('message', ok); w.on('error', no); }); steps += r.steps; if (r.found.length) { bad++; console.log(`level ${l + 1} ${LEVELS[l].name}: ${r.found.length} leaps\n  ${r.found.slice(0, 4).join('\n  ')}`); } } };
  await Promise.all(Array.from({ length: Math.min(6, Math.max(1, availableParallelism() - 2)) }, one));
  console.log(`${(steps / 1e6).toFixed(1)} million steps, ${bad ? `leaps in ${bad} levels` : 'no leaps'}`); process.exit(bad ? 1 : 0);
}
const { l, secs } = workerData, L = LEVELS[l], TEAM = L.heroes.includes(3) || L.ents.some((e) => e.k === 'pick' && e.n === 3) ? 15 : 7, sim = new Sim(L), found = []; let seed = 99 + l, steps = 0; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const tops = [...L.grounds.map((g) => [g.x0, g.x1, (x) => sim.groundTop(x)]), ...L.boxes.map((b) => [b.x, b.x + b.w, () => b.y + b.h])], t0 = Date.now();
while (Date.now() - t0 < secs * 1000) {
  const s = sim.init(TEAM), [x0, x1, top] = tops[Math.floor(rnd() * tops.length)], x = x0 + rnd() * (x1 - x0); Object.assign(s.p, { x, y: top(x) + 0.02 + rnd() * 2, hero: Math.floor(rnd() * (TEAM > 7 ? 4 : 3)), on: -2 }); let skip = 4; // the first frames may push him out of whatever he was put in
  if (sim.blocked(s, s.p.x, s.p.y, 0.6, 1.5)) continue;
  for (let m = 0; m < 40 && !s.done; m++) { const inp = { x: Math.floor(rnd() * 3) - 1, jump: rnd() < 0.55, down: rnd() < 0.1, pick: rnd() < 0.5 ? Math.floor(rnd() * 4) : -1 };
    for (let f = 2 + Math.floor(rnd() * 26); f > 0; f--) { const { x: px, y: py, hero } = s.p; sim.ev.length = 0; sim.step(s, inp); inp.pick = -1; steps++; if (skip > 0) { skip--; continue; } if (s.p.dead > 0 || sim.ev.some((e) => e.k === 'respawn')) continue; if (Math.hypot(s.p.x - px, s.p.y - py) > 1 && found.length < 50) found.push(`${px.toFixed(1)},${py.toFixed(1)} to ${s.p.x.toFixed(1)},${s.p.y.toFixed(1)}, hero ${hero} to ${s.p.hero}`); } }
}
parentPort.postMessage({ found, steps });
