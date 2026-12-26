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
{ // springs
  const jumps = (hero, on) => { const s = new Sim(world([])), st = s.init(); st.p.hero = hero; st.p.springs = on ? 12 : 0; run(s, st, 0.1); s.ev.length = 0; for (let k = 0; k < 6; k++) run(s, st, 0.15, (i) => ({ jump: i === 0 })); const land = s.ev.findIndex((e) => e.k === 'land'), n = s.ev.slice(0, land < 0 ? undefined : land).filter((e) => /jump/.test(e.k)).length; return n; };
  ok('without springs: 2, 1 and 1 jumps', [0, 1, 2].map((h) => jumps(h, false)).join() === '2,1,1'); ok('with springs everyone jumps 3 times', [0, 1, 2].map((h) => jumps(h, true)).join() === '3,3,3');
  const s = new Sim(world([power('springs')])), st = s.init(); run(s, st, 3, { x: 1 }, (q) => q.p.springs > 0); st.p.x = 20; run(s, st, 11.5); ok('they last about 12 seconds', st.p.springs > 0); run(s, st, 1); ok('and then run out', st.p.springs === 0);
}
{ // pepper
  const pool = Array.from({ length: 6 }, () => ({ k: 'pellet', x: 0, y: -50 })), foe = (k, x) => ({ k, x, y: 0, a: x - 0.2, b: x + 0.2 });
  const s = new Sim(world([power('pepper'), foe('slug', 12), foe('urchin', 14), ...pool])), st = s.init(), alive = (i) => st.e[i * 8 + 4] === 1;
  run(s, st, 1, { fire: true }); ok('no pepper, no spitting', !s.ev.some((e) => e.k === 'spit')); run(s, st, 3, { x: 1 }, (q) => q.p.pepper > 0); ok('the pepper gives about 12 seconds', st.p.pepper > 11.9);
  run(s, st, 1.5, { fire: true }); ok('it flattens a slug and even a spiky urchin', !alive(1) && !alive(2) && st.p.hp === 3); s.ev.length = 0; run(s, st, 1, { fire: true }); const n = s.ev.filter((e) => e.k === 'spit').length; ok(`holding the key keeps spitting (${n} a second)`, n >= 3 && n <= 4);
  run(s, st, 11); s.ev.length = 0; run(s, st, 1, { fire: true }); ok('and it runs out', st.p.pepper === 0 && !s.ev.some((e) => e.k === 'spit'));
  const w = world([foe('slug', 9), ...pool]); w.boxes = [{ x: 6, y: 0, w: 1, h: 3 }]; const s2 = new Sim(w), t = s2.init(); t.p.pepper = 5; run(s2, t, 2, { fire: true }); ok('walls stop it', t.e[4] === 1);
}
process.exit(bad ? 1 : 0);
