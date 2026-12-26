#!/usr/bin/env node
/** Level 9: the giant pin must move like something heavy. A runner that always gets away is followed by it from start to end. */
import { Sim } from '../src/sim/sim.ts';
import { LEVELS } from '../src/sim/levels.ts';
let bad = 0; const ok = (n, c) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) bad++; };
const L = LEVELS[8], sim = new Sim(L), s = sim.init(), p = s.p, c = L.ents.findIndex((e) => e.k === 'chaser') * 8, idle = { x: 0, jump: false, down: false, pick: -1 };
let jump = 0, seen = [], prev = null, under = 0, end = 0; const states = new Set();
for (let f = 0; f < 60 * 25 && !end; f++) {
  // Carried along at a runner's pace, above everything, so only the pin is on trial.
  p.x = Math.min(95, 3 + f * 7 / 60); p.y = Math.max(sim.groundTop(p.x), 0) + 9; p.vy = 0; p.on = -2; p.hp = 3; sim.step(s, idle);
  const x = s.e[c], y = s.e[c + 1], st = s.e[c + 6]; states.add(st); for (const e of sim.ev) if (['chase', 'leap', 'slam', 'crash', 'plunge'].includes(e.k)) seen.push(e.k); sim.ev.length = 0;
  if (prev && prev.st > 0 && st > 0 && st < 3) jump = Math.max(jump, Math.hypot(x - prev.x, y - prev.y)); if (st === 1 && y < sim.groundTop(x) - 0.01) under++; prev = { x, y, st }; if (st === 4) end = f / 60;
}
console.log('    ' + seen.join(' ')); ok(`never teleports while it hunts (biggest step ${jump.toFixed(2)})`, jump < 0.75); ok('never sinks into the ground', !under); ok('leaps the gaps', seen.filter((k) => k === 'leap').length === 3); ok(`falls at the last one and is gone (after ${end.toFixed(1)} s)`, seen.includes('plunge') && end > 0);
p.cp = L.ents.findIndex((e) => e.k === 'check'); sim.respawn(s); for (let f = 0; f < 120; f++) sim.step(s, idle); ok('dying after escaping does not bring it back', s.e[c + 6] === 4);
const s2 = sim.init(); s2.p.x = 17; s2.p.y = 1; for (let f = 0; f < 600 && !s2.falls; f++) sim.step(s2, idle); ok('standing still, it catches you', s2.falls === 1); for (let f = 0; f < 70; f++) sim.step(s2, idle); ok('and it waits again at the start', s2.e[c + 6] === 0);
process.exit(bad ? 1 : 0);
