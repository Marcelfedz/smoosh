#!/usr/bin/env node
/**
 * Proves the levels can be finished, by exploring the real simulation (Go-Explore: keep one state per visited cell, restart from promising ones).
 * --nokey=1 takes that key away: a level that can still be finished has a hole in it.
 *   node scripts/solve.mjs [--levels=0,1] [--eyes] [--secs=50]   one worker per level; writes src-independent routes to shots/route-N.json
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { BOSSES, Sim } from '../src/sim/sim.ts';
import { LEVELS } from '../src/sim/levels.ts';

if (isMainThread) {
  const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
  const list = args.levels ? String(args.levels).split(',').map(Number) : LEVELS.map((_, i) => i);
  const jobs = Math.min(5, Math.max(1, availableParallelism() - 3)); let bad = 0;
  mkdirSync('shots', { recursive: true });
  const one = async () => {
    while (list.length) {
      const l = list.shift();
      const r = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { l, secs: Number(args.secs ?? 25), eyes: !!args.eyes, ban: Number(args.ban ?? -1), nokey: args.nokey === undefined ? -1 : Number(args.nokey) } }); w.on('message', ok); w.on('error', no); });
      if (!r.ok) bad++;
      console.log(`${String(l + 1).padStart(2)} ${LEVELS[l].name.padEnd(18)} ${r.ok ? 'OK  ' : 'FAIL'} ${r.ok ? `finish in ${r.time.toFixed(0)}s` : `stuck at x=${r.far.toFixed(0)} y=${r.farY.toFixed(0)} of ${LEVELS[l].end.toFixed(0)}`}  eyes ${r.eyes.map((e) => (e ? 'o' : '-')).join('')}  falls ${r.falls} heroes ${r.used}  cells ${r.cells} cpu ${r.cpu.toFixed(0)}s`);
      if (r.route) writeFileSync(`shots/route-${l}${args.eyes ? '-eyes' : ''}.json`, JSON.stringify(r.route));
    }
  };
  await Promise.all(Array.from({ length: jobs }, one));
  process.exit(bad ? 1 : 0);
}

const { l, secs, eyes, ban, nokey } = workerData, L = ban >= 0 && (LEVELS[l].heroes[0] === ban || LEVELS[l].ents.some((e) => e.k === 'pick' && e.n === ban)) && LEVELS[l].heroes.some((h) => h !== ban) ? { ...LEVELS[l], heroes: LEVELS[l].heroes.filter((h) => h !== ban), ents: LEVELS[l].ents.map((e) => (e.k === 'pick' && e.n === ban ? { ...e, y: -500 } : e)) } : nokey < 0 ? LEVELS[l] : { ...LEVELS[l], ents: LEVELS[l].ents.map((e) => (e.k === 'key' && e.id === nokey ? { ...e, y: -500 } : e)) },  sim = new Sim(L); sim.collect = false;
let seed = 12345 + l; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const bossIdx = L.ents.findIndex((e) => e.k in BOSSES);
const start = Date.now(), cells = new Map(), keys = [], seenEyes = [0, 0, 0];
const cellKey = (s) => {
  const p = s.p, b = bossIdx >= 0 ? bossIdx * 8 : -1;
  const boss = b >= 0 && s.e[b + 6] > 0 ? `${s.e[b + 7]},${s.e[b + 6]},${Math.floor(s.t * 2) % 4}` : '';
  let broken = 0; for (const i of sim.solids) if (L.ents[i].k === 'crack' && s.e[i * 8 + 4] === 0) broken++;
  return `${Math.floor(p.x / 1.2)},${Math.floor(p.y / 1.2)},${p.hero},${p.swing},${p.wall},${p.kicked},${s.gates},${s.heroes},${broken},${eyes ? s.eyes : 0},${boss}`;
};
const way = L.free ? L.ents.map((e, i) => ({ e, i })).filter(({ e }) => ['check', 'key', 'button', 'goal'].includes(e.k)) : null, met = (s, { e, i }) => (e.k === 'check' ? s.p.cp >= i : e.k === 'goal' ? s.done > 0 : !!(s.gates & (1 << e.id)));
const score = (s) => { if (way) { let v = 0, next = null; for (const w of way) if (met(s, w)) v += 60; else if (!next) next = w.e; if (next) v -= Math.min(58, Math.hypot(s.p.x - next.x, s.p.y - next.y)); if (eyes) for (let i = 0; i < 3; i++) if (s.eyes & (1 << i)) v += 25; return v; }  let v = s.p.x; if (bossIdx >= 0 && s.e[bossIdx * 8 + 6] > 0) v += (6 - s.e[bossIdx * 8 + 7]) * 40; if (eyes) for (let i = 0; i < 3; i++) if (s.eyes & (1 << i)) v += 25; return v; };
let win = null, far = way ? -999 : 0, farY = 0;
const push = (s, from, acts) => {
  const k = cellKey(s), old = cells.get(k);
  if (old && (old.s.p.hp > s.p.hp || (old.s.p.hp === s.p.hp && old.s.t <= s.t + 0.5))) return;
  const c = { s: sim.clone(s), from, acts, v: score(s), n: old ? old.n : 0 };
  cells.set(k, c); if (!old) { keys.push(k); frontier.push(k); }
};
const frontier = [];
const s0 = sim.init(eyes ? 7 : undefined);
push(s0, null, []);
const inp = { x: 0, jump: false, down: false, pick: -1 };
while (!win && Date.now() - start < secs * 1000) {
  // Pick a cell: recent discoveries, the best few by progress, or anything.
  let k; const u = rnd();
  if (u < 0.45) k = frontier[Math.max(0, frontier.length - 1 - Math.floor(rnd() * rnd() * 300) % frontier.length)];
  else { k = keys[Math.floor(rnd() * keys.length)]; for (let j = 0; j < (u < 0.8 ? 10 : 2); j++) { const q = keys[Math.floor(rnd() * keys.length)], a = cells.get(q), b = cells.get(k); if (a.v / (1 + a.n * 0.05) > b.v / (1 + b.n * 0.05)) k = q; } }
  const c = cells.get(k); c.n++;
  const s = sim.clone(c.s), acts = []; let dead = false;
  for (let m = 0; m < 9 && !dead && !win; m++) {
    const r = rnd();
    let to = 1; if (way) { const n = way.find((w) => !met(s, w)); to = n ? Math.sign(n.e.x - s.p.x) || 1 : 1; } inp.x = way ? (r < 0.55 ? to : r < 0.86 ? -to : 0) : r < 0.68 ? 1 : r < 0.86 ? -1 : 0; inp.jump = rnd() < 0.55; inp.down = rnd() < 0.1; inp.pick = -1;
    if (rnd() < 0.12) { const h = Math.floor(rnd() * 4); if (h !== ban && s.heroes & (1 << h)) inp.pick = h; }
    const len = 3 + Math.floor(rnd() * rnd() * 45), falls = s.falls;
    acts.push([inp.x, inp.jump ? 1 : 0, inp.down ? 1 : 0, inp.pick, len]);
    for (let f = 0; f < len; f++) { sim.step(s, inp); if (f === 0) inp.pick = -1; if (s.falls > falls) { dead = true; break; } }
    if (dead) break;
    for (let i = 0; i < 3; i++) if (s.eyes & (1 << i)) seenEyes[i] = 1;
    if (way ? score(s) > far : s.p.x > far) { far = way ? score(s) : s.p.x; farY = s.p.y; }
    if (s.done && (!eyes || s.eyes === 7)) { win = { s, from: c, acts }; break; }
    if (s.done) break;
    push(s, c, acts.slice());
  }
}
let route = null;
if (win) { route = []; for (let n = win; n; n = n.from) route.unshift(...n.acts); }
const used = new Set([L.heroes[0]]); (route ?? []).forEach((a) => a[3] >= 0 && used.add(a[3]));
parentPort.postMessage({ ok: !!win, time: win?.s.t ?? 0, falls: win?.s.falls ?? 0, far, farY, eyes: seenEyes, cells: cells.size, cpu: (Date.now() - start) / 1000, route, used: [...used].join('') });
