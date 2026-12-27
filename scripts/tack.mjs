#!/usr/bin/env node
/** Tack's rules: he sticks, slides, bounces, cannot climb a single wall, and a person with poor timing gets up between two. node scripts/tack.mjs */
import { Sim } from '../src/sim/sim.ts';
let bad = 0; const ok = (n, c) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) bad++; }, none = { x: 0, jump: false, down: false, pick: -1 };
const world = (boxes, x = 3) => { const sim = new Sim({ name: 't', world: 0, heroes: [3], start: [x, 0], grounds: [{ x0: 0, x1: 60, ys: [0] }], boxes, ents: [{ k: 'goal', x: 55, y: 0 }], end: 60, par: 9 }), s = sim.init(8); s.p.hero = 3; for (let i = 0; i < 20; i++) sim.step(s, none); return [sim, s]; };
{ const [sim, s] = world([{ x: 8, y: 0, w: 2, h: 14 }], 6); const go = (x, jump, n) => { for (let i = 0; i < n; i++) sim.step(s, { ...none, x, jump }); };
  for (let i = 0; i < 60 && !s.p.wall; i++) go(1, true, 1); ok('jumping at a wall sticks him to it', s.p.wall === 1); const y = s.p.y; go(0, false, 20); ok('he holds still at first', s.p.wall === 1 && Math.abs(s.p.y - y) < 0.05); go(0, false, 60); ok('then slides down slowly', s.p.wall === 1 && s.p.y < y - 0.3 && s.p.y > y - 3);
  const y1 = s.p.y; go(0, true, 6); ok('jump throws him off, away from the wall', s.p.vx < -5 && s.p.y > y1); let top = 0; for (let i = 0; i < 900; i++) { sim.step(s, { ...none, x: 1, jump: i % 20 < 12 }); top = Math.max(top, s.p.y); } ok(`one wall alone cannot be climbed (reached ${top.toFixed(1)} of 14)`, top < 9);
}
{ const [sim, s] = world([{ x: 8, y: 0, w: 2, h: 14 }], 6); for (let i = 0; i < 45; i++) sim.step(s, { ...none, x: 1, jump: true }); sim.step(s, { ...none, down: true }); ok('down lets go', !s.p.wall); for (let i = 0; i < 90; i++) sim.step(s, { ...none }); ok('and he lands', s.p.on === -1); }
{ const [sim, s] = world([{ x: 8, y: 0, w: 2, h: 14 }], 6); s.heroes = 15; for (let i = 0; i < 45; i++) sim.step(s, { ...none, x: 1, jump: true }); sim.step(s, { ...none, pick: 0 }); ok('changing hero lets go', !s.p.wall && s.p.hero === 0); }
// A person: sees that he stuck, takes 0.15 to 0.5 s to press, holds it for a while. Falls are fine as long as he gets up within 25 s.
let seed = 5; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
for (const gap of [3.2, 3.4, 3.6, 3.8]) for (const h of [8.6, 9.6]) { let up = 0, secs = 0; const n = 60;
  for (let q = 0; q < n; q++) { const [sim, s] = world([{ x: 7.4, y: 2.6, w: 1.4, h: h + 0.8 }, { x: 8.8 + gap, y: 0, w: 1.6, h }], 9.4 + gap / 3); let wait = 0, hold = 0;
    for (let f = 0; f < 1500; f++) { if (hold > 0) hold--; else if ((s.p.wall || s.p.on !== -2) && --wait <= 0) { hold = 9 + Math.floor(rnd() * 14); wait = 9 + Math.floor(rnd() * 21); } sim.step(s, { ...none, x: s.p.wall ? 0 : s.p.kicked ? -s.p.kicked : 1, jump: hold > 0 }); if (s.p.x > 8.8 + gap && s.p.y > h - 0.1) { up++; secs += f / 60; break; } } }
  ok(`gap ${gap}, ${h} high: a person gets up ${Math.round((up / n) * 100)}% of the time, in ${(secs / Math.max(1, up)).toFixed(1)} s`, up / n > 0.9); }
{ const [sim, s] = world([{ x: 8, y: 1.02, w: 5, h: 4 }], 6); for (let i = 0; i < 120; i++) sim.step(s, { ...none, x: 1 }); ok('Bop\'s low gaps are too low for him', s.p.x < 8); }
process.exit(bad ? 1 : 0);
