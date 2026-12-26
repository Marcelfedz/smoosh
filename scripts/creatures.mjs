#!/usr/bin/env node
/** Checks the enemies, hazards and later bosses one by one on small made-up levels. */
import { BOSSES, bossHeight, Sim } from '../src/sim/sim.ts';
let bad = 0; const ok = (n, c) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) bad++; };
const world = (ents, grounds = [{ x0: 0, x1: 90, ys: [0] }]) => ({ name: 't', world: 0, heroes: [0, 1, 2], start: [3, 0], grounds, boxes: [], ents: [...ents, { k: 'goal', x: 85, y: 0 }], end: 90, par: 1 });
const run = (s, st, sec, inp = {}, until = () => false) => { for (let i = 0; i < sec * 60 && !until(st); i++) s.step(st, { x: 0, jump: false, down: false, pick: -1, ...(typeof inp === 'function' ? inp(i, st) : inp) }); return st; };
const put = (st, x, y, hero = 0) => { Object.assign(st.p, { x, y, hero, vx: 0, vy: 0, on: -2 }); }, slot = (st, i, k) => st.e[i * 8 + k];

{ // quicksand
  const split = [{ x0: 0, x1: 10, ys: [0] }, { x0: 16, x1: 90, ys: [0] }], q = { k: 'quick', x: 10, y: 0, w: 6 }, time = (h) => { const s = new Sim(world([q], split)), st = s.init(); put(st, 13, 0.1, h); run(s, st, 6, {}, (z) => z.falls); return st.falls ? st.t : 99; };
  const t = [0, 1, 2].map(time); ok(`quicksand swallows everyone, Thud first (${t.map((v) => v.toFixed(1)).join(', ')} s)`, t[2] < t[0] && t[0] < t[1] && t[1] < 4);
  const s = new Sim(world([q], split)), st = s.init(); put(st, 9, 0.1); run(s, st, 3, (i) => ({ x: 1, jump: i % 30 < 14 }), (z) => z.p.x > 17); ok('jumping gets you across', st.p.x > 17 && !st.falls);
}
{ // wind
  const w = { k: 'wind', x: 5, y: 0, w: 60, h: 9, dx: -9.5 }, go = (h) => { const s = new Sim(world([w])), st = s.init(); put(st, 20, 0.1, h); run(s, st, 2, { x: 1 }); return st.p.x; };
  ok('a storm pushes Bop and Noodle back', go(0) < 20 && go(1) < 20); ok('Thud walks through it', go(2) > 28);
}
{ // enemies
  const s = new Sim(world([{ k: 'scorpion', x: 12, y: 0, a: 9, b: 15, v: 1.2 }])), st = s.init(); put(st, 9.5, 0.1); run(s, st, 3, {}, () => slot(st, 0, 6) === 1); ok('the scorpion warns before it strikes', slot(st, 0, 6) === 1 && st.p.hp === 3); run(s, st, 1.2); ok('and stings whoever stays', st.p.hp === 2);
  const s2 = new Sim(world([{ k: 'scorpion', x: 12, y: 0, a: 11.9, b: 12.1, v: 0 }])), t = s2.init(); put(t, 12, 3); run(s2, t, 1, {}, () => !slot(t, 0, 4)); ok('it can be jumped on while strolling', !slot(t, 0, 4) && t.p.hp === 3);
  const s3 = new Sim(world([{ k: 'tumble', x: 30, y: 0, a: 4, b: 30 }])), u = s3.init(); put(u, 60, 0.1); let lo = 99, hi = 0; run(s3, u, 20, () => { lo = Math.min(lo, slot(u, 0, 0)); hi = Math.max(hi, slot(u, 0, 0)); return {}; }); ok('tumbleweeds cross the whole stretch again and again', lo < 5 && hi > 29);
  const s4 = new Sim(world([{ k: 'vulture', x: 20, y: 6 }])), v = s4.init(); put(v, 19, 0.1); run(s4, v, 5, {}, () => v.p.hp < 3); ok('the vulture swoops down on you', v.p.hp === 2); const s5 = new Sim(world([{ k: 'vulture', x: 20, y: 6 }])), y = s5.init(); put(y, 40, 0.1); run(s5, y, 5); ok('but not from far away', slot(y, 0, 6) === 0);
}
{ // the jungle
  const water = [{ x0: 0, x1: 10, ys: [0] }, { x0: 16, x1: 90, ys: [0] }], s = new Sim(world([{ k: 'croc', x: 11, y: 0, w: 3, per: 4.6 }], water)), st = s.init(); put(st, 12.5, 0.4); run(s, st, 1); ok('a crocodile carries you', st.p.on === 0); run(s, st, 4, {}, () => st.falls); ok('until it dives', st.falls === 1);
  const f = new Sim(world([{ k: 'frog', x: 20, y: 0, a: 12, b: 26 }])), a = f.init(); put(a, 15, 0.1); run(f, a, 4, {}, () => a.p.hp < 3); ok('the frog leaps at you', a.p.hp === 2);
  const pool = Array.from({ length: 6 }, () => ({ k: 'toast', x: 0, y: -50 })), m = new Sim(world([{ k: 'monkey', x: 20, y: 0 }, ...pool])), b = m.init(); put(b, 13, 0.1); run(m, b, 5, {}, () => b.p.hp < 3); ok('the monkey hits whoever stands still', b.p.hp === 2); const b2 = m.init(); put(b2, 13, 0.1); run(m, b2, 6, (i) => ({ x: Math.floor(i / 45) % 2 ? 1 : -1 })); ok('but misses whoever keeps moving', b2.p.hp === 3);
  const n = new Sim(world([{ k: 'snapper', x: 20, y: 0 }])), d = n.init(); put(d, 17.8, 0.1); run(n, d, 4, {}, () => d.p.hp < 3); ok('the snapper reaches out', d.p.hp === 2); const d2 = n.init(); put(d2, 16, 0.1); run(n, d2, 5); ok('not further than its neck', d2.p.hp === 3); const d3 = n.init(); put(d3, 20, 5, 2); run(n, d3, 1.5, { down: true }); ok('and Thud flattens it', !slot(d3, 0, 4));
  const q = new Sim(world([{ k: 'piranha', x: 13, y: -1.8, dy: 5 }], water)), h = q.init(); let top = -9; run(q, h, 5, () => { top = Math.max(top, slot(h, 0, 1)); return {}; }); ok('fish leap above the banks', top > 2.8 && top < 3.6);
}
{ // the snow
  const slide = (h, ice) => { const s = new Sim(world(ice ? [{ k: 'ice', x: 0, y: 0, w: 80 }] : [])), st = s.init(); put(st, 10, 0.1, h); run(s, st, 1.6, { x: 1 }); const x = st.p.x; run(s, st, 1.6); return st.p.x - x; };
  ok(`ice makes Bop slide (${slide(0, true).toFixed(1)} units against ${slide(0, false).toFixed(1)})`, slide(0, true) > 3 && slide(0, false) < 0.8); ok('Thud keeps his grip', slide(2, true) < 0.6);
  const b = new Sim(world([{ k: 'snowball', x: 40, y: 0, a: 10, b: 40 }])), q = b.init(); let small = 9, big = 0, back = 0, was = 99; run(b, q, 18, () => { put(q, 25, 7); const x = slot(q, 0, 0), z = Sim.ballSize(b.L.ents[0], x); small = Math.min(small, z); big = Math.max(big, z); if (x > was + 5) back++; was = x; return {}; }); ok('snowballs grow, break and come again', small < 0.5 && big > 0.95 && back >= 1);
  const g = new Sim(world([{ k: 'penguin', x: 20, y: 0, a: 17, b: 23, v: 1.2 }])), a = g.init(); put(a, 14.8, 0.1); run(g, a, 5, {}, () => a.p.hp < 3); ok('the penguin slides into you', a.p.hp === 2);
  const w = new Sim(world([{ k: 'wisp', x: 20, y: 0.2, dx: 0, dy: 0, per: 4, on: 2 }])), z = w.init(); z.t = 2.2; put(z, 20, 0.1); run(w, z, 1.5); ok('a faded wisp is harmless', z.p.hp === 3); run(w, z, 1.2); ok('a glowing one is not', z.p.hp === 2);
}
{ // the factory
  const s = new Sim(world([{ k: 'belt', x: 5, y: 0, w: 40, dx: -4 }])), drift = (h) => { const st = s.init(); put(st, 30, 0.1, h); run(s, st, 1.5); return st.p.x; }; ok('belts carry everyone, Thud too', [0, 1, 2].every((h) => drift(h) < 25)); const up = s.init(); put(up, 20, 0.1, 2); run(s, up, 2, { x: 1 }); ok('but anyone can walk against them', up.p.x > 21);
  const p = new Sim(world([{ k: 'press', x: 20, y: 0, h: 4, per: 3.2 }])), a = p.init(); put(a, 20, 0.1); run(p, a, 4); ok('the press hits whoever waits under it', a.p.hp < 3); const a2 = p.init(); put(a2, 17, 0.1); run(p, a2, 1.2, { x: 1 }); ok('and there is time to pass', a2.p.hp === 3 && a2.p.x > 22);
  const w = new Sim(world([{ k: 'mover', x: 20, y: 5, w: 2.4, a: 3, per: 8, ph: 0.75 }])), b = w.init(); put(b, 20, 2.6); run(w, b, 4); ok('a wheel carries you to the top', b.p.on === 0 && b.p.y > 7.5);
  const pool = Array.from({ length: 6 }, () => ({ k: 'toast', x: 0, y: -50 })), d = new Sim(world([{ k: 'drone', x: 20, y: 5, a: 10, b: 30 }, ...pool])), e = d.init(); put(e, 17, 0.1); run(d, e, 6, {}, () => e.p.hp < 3); ok('the drone drops its bolt on you', e.p.hp === 2);
  const m = new Sim(world([{ k: 'mouse', x: 20, y: 0, a: 12, b: 20 }])), f = m.init(); put(f, 14, 0.1); run(m, f, 4, {}, () => f.p.hp < 3); ok('the mouse runs you over', f.p.hp === 2);
}
for (const k of Object.keys(BOSSES).filter((q) => !['gulpo', 'toaster', 'pin'].includes(q))) { // a patient fighter: keeps away, jumps on it when dizzy
  const pool = [...Array.from({ length: 9 }, () => ({ k: 'toast', x: 30, y: 0 })), ...Array.from({ length: 4 }, () => ({ k: 'wave', x: 30, y: 0 }))], s = new Sim(world([{ k, x: 40, y: 0, a: 20, b: 48, id: 0 }, ...pool])), st = s.init(); put(st, 24, 0.1); let dizzy = 0, was = 0;
  run(s, st, 150, (i) => { const x = slot(st, 0, 0), S = slot(st, 0, 6), p = st.p, B = BOSSES[k]; if (S === 3 && was !== 3) dizzy++; was = S; p.hp = Math.max(p.hp, 3); if (S === 3) return { x: Math.abs(x - p.x) < 0.3 ? 0 : Math.sign(x - p.x), jump: Math.abs(x - p.x) < 4.5 && (p.on !== -2 ? i % 8 < 5 : p.vy > 1 ? true : p.y < slot(st, 0, 1) + bossHeight(k, slot(st, 0, 7)) * 0.9 && p.vy < 1 ? i % 10 < 5 : false) }; const far = Math.max(22, Math.min(46, x + (x < 34 ? 13 : -13))); return { x: Math.abs(p.x - far) < 0.5 ? 0 : Math.sign(far - p.x), jump: i % 50 < 14 }; }, () => slot(st, 0, 6) === 5);
  ok(`${k} can be beaten (${st.t.toFixed(0)} s, dizzy ${dizzy} times)`, slot(st, 0, 6) === 5); ok(`${k} opens the gate`, st.gates === 1);
}
const { LEVELS } = await import('../src/sim/levels.ts');
for (const L of LEVELS.filter((q) => q.ents.some((e) => e.k in BOSSES))) { // nobody walks out of a fight
  const s = new Sim(L), st = s.init(7), i = L.ents.findIndex((e) => e.k in BOSSES), d = L.ents[i]; put(st, d.a + 1.5, d.y + 0.1); let left = Infinity, near = 0; run(s, st, 25, () => { if (slot(st, i, 7) < 3) st.e[i * 8 + 7] = 3; st.p.hp = 3; st.p.inv = 1; left = Math.min(left, st.p.x); if (Math.abs(slot(st, i, 0) - st.p.x) < 4) near++; return { x: -1, jump: Math.floor(st.t * 3) % 2 === 0 }; });
  ok(`${L.name}: running back does not leave the arena (${(left - d.a).toFixed(1)})`, left > d.a - 0.8); void near; const c = s.init(7); put(c, d.a + 1.5, d.y + 0.1); let hits = 0; run(s, c, 25, () => { if (c.p.hp < 3) { hits++; c.p.hp = 3; } return { x: -1 }; }); ok(`  the corner is no refuge (${hits} hits in 25 s)`, hits >= 2); const t = s.init(7); put(t, d.a + 1.5, d.y + 0.1); run(s, t, 1.5); t.p.hp = 1; t.p.inv = 0; t.p.shield = 0; s.hurt(t, 0); run(s, t, 3); ok('  and losing opens it again', slot(t, L.ents.findIndex((e) => e.k === 'shutter'), 6) === 0 || slot(t, i, 6) > 0);
}
process.exit(bad ? 1 : 0);
