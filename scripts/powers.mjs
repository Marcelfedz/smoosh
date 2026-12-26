#!/usr/bin/env node
/** Checks the rules of the powers on a tiny made-up level, straight on the simulation. */
import { POWERS, Sim } from '../src/sim/sim.ts';
let bad = 0; const ok = (n, c) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) bad++; };
const world = (ents) => ({ name: 't', world: 0, heroes: [0, 1, 2], start: [3, 0], grounds: [{ x0: 0, x1: 80, ys: [0] }], boxes: [], ents: [...ents, { k: 'goal', x: 75, y: 0 }], end: 80, par: 1 });
const power = (k, x = 5) => ({ k: 'power', n: POWERS.indexOf(k), x, y: 0.75, per: 4 });
const run = (s, st, sec, inp = {}, until = () => false) => { for (let i = 0; i < sec * 60 && !until(st); i++) s.step(st, { x: 0, jump: false, down: false, pick: -1, ...(typeof inp === 'function' ? inp(i, st) : inp) }); return st; };

{ // shield
  const s = new Sim(world([power('shield'), { k: 'spikes', x: 9, y: 0, w: 1 }])), st = s.init();
  run(s, st, 3, { x: 1 }, (q) => q.p.shield); ok('walking into it gives a shield', st.p.shield === 1);
  run(s, st, 3, { x: 1 }, (q) => !q.p.shield); ok('the first hit only takes the shield', st.p.hp === 3 && st.p.shield === 0 && st.p.inv > 1);
  run(s, st, 2.5); run(s, st, 3, { x: 1 }, (q) => q.p.hp < 3); ok('the next hit costs a heart', st.p.hp === 2);
  st.p.x = 20; run(s, st, 5); const e = s.L.ents.findIndex((q) => q.k === 'power'); ok('it comes back after a while', st.e[e * 8 + 4] === 1);
  st.p.shield = 1; st.p.hp = 1; s.hurt(st, 0); ok('a shield saves the last heart', st.p.hp === 1 && st.p.dead <= 0);
}
process.exit(bad ? 1 : 0);
