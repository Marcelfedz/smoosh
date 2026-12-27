#!/usr/bin/env node
/**
 * Can every bead, lump and power be taken, and lived to tell? Explores each level with all heroes, then hunts for what is missing.
 * Something counts only if the hero is standing, hanging or swinging safely afterwards.
 * With --first it is played as the first time: only the heroes the level gives, no quick taps, setting off from firm ground,
 * and it lists what is taken in fewer than 3 of 100 tries aimed at it.
 *   node scripts/beads.mjs [--levels=0,6] [--secs=20] [--first]
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { Sim } from '../src/sim/sim.ts';
import { LEVELS } from '../src/sim/levels.ts';

if (isMainThread) {
  const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
  const list = args.levels ? String(args.levels).split(',').map(Number) : LEVELS.map((_, i) => i); let bad = 0; const out = [];
  const one = async () => { while (list.length) { const l = list.shift(), r = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { l, secs: Number(args.secs ?? 20), first: !!args.first } }); w.on('message', ok); w.on('error', no); }); out.push([l, r]); } };
  await Promise.all(Array.from({ length: Math.min(5, Math.max(1, availableParallelism() - 3)) }, one));
  for (const [l, r] of out.sort((a, b) => a[0] - b[0])) { bad += r.miss.length; console.log(`level ${String(l + 1).padStart(2)} ${LEVELS[l].name.padEnd(20)} ${r.got}/${r.all}${r.miss.length ? '  never taken: ' + r.miss.join('  ') : ''}${r.springs.length ? '  only with springs: ' + r.springs.join('  ') : ''}${r.hard?.length ? '  hard: ' + r.hard.join('  ') : ''}`); }
  console.log(bad ? `${bad} out of reach` : 'everything can be taken'); process.exit(bad ? 1 : 0);
}

const { l, secs, first } = workerData, L = LEVELS[l], TEAM = L.heroes.includes(3) || L.ents.some((e) => e.k === 'pick' && e.n === 3) ? 15 : 7, sim = new Sim(L); sim.collect = false;
let seed = 777 + l; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const want = L.ents.map((e, i) => ({ e, i })).filter(({ e }) => ['bead', 'lump', 'power', 'eye'].includes(e.k)), got = new Set(), plain = new Set();
const cells = new Map(), keys = [], tide = L.ents.findIndex((e) => e.k === 'tide') * 8 + 1; /* of two visits to a place, keep the one with the flood further down */ const cracks = sim.solids.filter((i) => L.ents[i].k === 'crack');
const key = (s) => { let b = 0; for (const i of cracks) if (!s.e[i * 8 + 4]) b++; return `${Math.floor(s.p.x / 1.1)},${Math.floor(s.p.y / 1.1)},${s.p.hero},${s.p.swing},${s.p.wall},${s.p.kicked},${s.gates},${b},${s.p.springs > 0 ? 1 : 0}`; };
const push = (s) => { const k = key(s), o = cells.get(k); if (o) { const w = tide < 0 ? 0 : o.s.e[tide] - s.e[tide]; if (w > 0.5 || (w > -0.5 && s.p.hp > o.s.p.hp)) { o.s = sim.clone(s); if (w > 0.5) o.n = 0; } return; } cells.set(k, { s: sim.clone(s), n: 0 }); keys.push(k); };
const H = [[0.4, 0.9], [0.34, 1.5], [0.6, 1.15], [0.4, 0.95]], inp = { x: 0, jump: false, down: false, pick: -1 };
function play(c, aim) {
  const s = sim.clone(c.s), falls = s.falls, goal = aim ? want.find((w) => w.e === aim).i : -1; let pend = []; c.n++;
  for (let m = 0; m < 9; m++) {
    const r = rnd(), dir = aim ? Math.sign(aim.x - s.p.x) || 1 : 1; inp.x = r < (aim ? 0.6 : 0.6) ? dir : r < 0.85 ? -dir : 0; inp.jump = rnd() < 0.6; inp.down = rnd() < 0.08; inp.pick = rnd() < 0.12 ? Math.floor(rnd() * 4) : -1;
    const len = first && aim ? 11 + Math.floor(rnd() * 32) : 3 + Math.floor(rnd() * rnd() * 45);
    for (let f = 0; f < len; f++) {
      const lumps = want.filter(({ e }) => e.k === 'lump' && Math.abs(e.x - s.p.x) < 3).map(({ i }) => [i, s.e[i * 8 + 7]]), pw = want.filter(({ i, e }) => e.k === 'power' && s.e[i * 8 + 4]).map(({ i }) => i);
      sim.step(s, inp); inp.pick = -1; if (s.falls > falls) return; if (s.done) return;
      const p = s.p, [hw, h] = H[p.hero];
      for (const { e, i } of want) if ((e.k === 'bead' || e.k === 'eye') && Math.abs(e.x - p.x) < 0.35 + hw * 0.85 && p.y < e.y + 0.35 && p.y + h > e.y - 0.35) pend.push(i);
      for (const [i, n] of lumps) if (s.e[i * 8 + 7] < n) pend.push(i); for (const i of pw) if (!s.e[i * 8 + 4]) pend.push(i);
      if (pend.length && (p.on !== -2 || p.swing >= 0 || p.wall || p.glide === 2)) { for (const i of pend) { got.add(i); if (!(p.springs > 0)) plain.add(i); } pend = []; if (got.has(goal)) { push(s); return; } }
    }
    push(s);
  }
}
push(sim.init(first ? undefined : TEAM)); const t0 = Date.now(), left = () => want.filter(({ i }) => !got.has(i));
while (Date.now() - t0 < secs * 500 && (left().length || Date.now() - t0 < 3000)) { // spread out: the least visited of a few cells
  let k = keys[Math.floor(rnd() * keys.length)]; for (let j = 0; j < 5; j++) { const q = keys[rnd() < 0.4 ? keys.length - 1 - Math.floor(rnd() * Math.min(200, keys.length)) : Math.floor(rnd() * keys.length)]; if (cells.get(q).n < cells.get(k).n) k = q; } play(cells.get(k), null);
}
// Then hunt: start from the closest places known.
const t1 = Date.now(); for (let round = 0; left().length && Date.now() - t1 < secs * 500; round++) for (const { e, i } of left()) {
  const near = [...cells.values()].filter((c) => Math.abs(c.s.p.x - e.x) < 14).map((c) => [Math.hypot(c.s.p.x - e.x, (c.s.p.y - e.y) * 0.7) + rnd() * 5 + c.n * 0.01, c]).sort((a, b) => a[0] - b[0]).slice(0, 40); if (!near.length) continue;
  for (let j = 0; j < 160 && !got.has(i); j++) play(near[Math.floor(rnd() * near.length)][1], e); if (Date.now() - t1 > secs * 500) break;
}
const hard = [];
if (first) for (const w of want.filter(({ i }) => got.has(i))) {
  const { e, i } = w, spots = [...cells.values()].filter((c) => (c.s.p.on !== -2 || c.s.p.swing >= 0) && Math.abs(c.s.p.x - e.x) < 13 && Math.abs(c.s.p.y - e.y) < 9).map((c) => [Math.hypot(c.s.p.x - e.x, c.s.p.y - e.y) + rnd() * 3, c]).sort((a, b) => a[0] - b[0]).slice(0, 30); let hit = 0; const n = 100;
  for (let j = 0; j < n && spots.length; j++) { got.delete(i); play(spots[j % spots.length][1], e); if (got.has(i)) hit++; if (hit >= 4) break; } got.add(i); if (hit < 3) hard.push(`${e.k}(${e.x.toFixed(1)},${e.y.toFixed(1)}) ${hit}%`);
}
const name = ({ e }) => `${e.k}(${e.x.toFixed(1)},${e.y.toFixed(1)})`;
parentPort.postMessage({ all: want.length, got: got.size, miss: left().map(name), hard, springs: want.filter(({ i }) => got.has(i) && !plain.has(i)).map(name) });
