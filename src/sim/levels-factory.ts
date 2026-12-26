/** The fifth map: five levels in the toy factory and five in the foundry. */
import { B, type At } from './builder.ts';
import type { Level } from './sim.ts';

const ALL = [0, 1, 2];

function clockin(): Level {
  const b = new B('Clocking In', 10, ALL, 70); let o: At, g: At;
  o = b.g(13); b.beads(5, 1, 5); b.hint(10, 0, 'belt');
  o = b.g(14); b.belt(o.x + 1.5, o.y, 11, 3.4); b.beads(o.x + 3, o.y + 0.8, 6, 1.4);
  g = b.gap(6); b.arc('double', g.x, g.y, 5, 6);
  o = b.g(14); b.check(o, 1.2); b.belt(o.x + 3, o.y, 9.5, -3.2); b.add('mouse', o.x + 11, o.y, { a: o.x + 5, b: o.x + 12 }); b.hint(o.x + 1.6, o.y, 'mouse');
  o = b.g(12); b.check(o, 1.6); b.hint(o.x + 3, o.y, 'press'); b.add('press', o.x + 7, o.y, { h: 4 }); b.beads(o.x + 6, o.y + 0.8, 3);
  g = b.gap(9, 4); b.wheel(g.x + 4.5, g.y + 2, 3, 4, 9); b.hint(o.e - 2, o.y, 'wheel'); b.eye(g.x + 4.5, g.y + 8, 0);
  o = b.g(11); b.check(o, 2); b.shelf(o.x + 5, o.y + 4, 3); b.beads(o.x + 5.5, o.y + 4.9, 3); b.eye(o.x + 6.5, o.y + 7, 1);
  b.pegs(2, 5.2, -2);
  o = b.g(14); b.check(o, 2); b.tunnel(o.x + 4, o.y, 7, 3); b.add('mouse', o.x + 9, o.y, { a: o.x + 5, b: o.x + 12, v: 5 });
  g = b.gap(9); b.mover(g.x + 0.8, g.y, 2.6, 4.4, 0.8, 4); b.beads(g.x + 2, g.y + 1.8, 5, 1.3);
  o = b.g(13); b.belt(o.x + 1, o.y, 11, 4); b.box(o.x + 6, o.y, 1.6, 1.6); b.shelf(o.x + 8.4, o.y + 4, 2.6); b.eye(o.x + 9.7, o.y + 6.6, 2);
  b.g(18);
  return b.done();
}

function belts(): Level {
  const b = new B('Belt Up', 10, ALL, 75); let o: At, g: At;
  o = b.g(11); b.beads(5, 1, 4);
  for (const v of [4, -3.4, 4]) { o = b.g(9); b.belt(o.x + 0.5, o.y, 8, v); g = b.gap(4.6); b.arc('hop', g.x, g.y, 3, 4.6); }
  o = b.g(9); b.check(o, 2); b.power(o.x + 4, o.y, 'shield'); b.hint(o.x + 6.4, o.y, 'drone');
  o = b.g(18); b.add('drone', o.x + 9, o.y + 4.6, { a: o.x + 3, b: o.x + 16 }); b.belt(o.x + 3, o.y, 12, -2.6); b.beads(o.x + 3, o.y + 0.9, 7, 1.9);
  b.up(3); o = b.g(9); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 7);
  g = b.gap(17, 1); b.add('peg', g.x + 4.4, g.y + 4.4).add('peg', g.x + 11.4, g.y + 4.8); b.shelf(g.x + 6.8, g.y - 1.4, 2.4); b.eye(g.x + 8, g.y - 0.6, 0);
  o = b.g(15); b.check(o, 1.4); b.belt(o.x + 3, o.y, 10, 4.4); b.add('press', o.x + 6, o.y, { h: 4 }).add('press', o.x + 11, o.y, { h: 4, ph: 0.5 }); b.shelf(o.x + 7.4, o.y + 6.4, 2.4); b.eye(o.x + 8.6, o.y + 7.2, 1); b.shelf(o.x + 2, o.y + 3.4, 2);
  o = b.g(12); b.gate(o.e - 1.2, o.y, 10, 1, o.x + 7.4, o.y, true); b.add('mouse', o.x + 5, o.y, { a: o.x + 3, b: o.x + 9.6 });
  g = b.gap(10); b.wheel(g.x + 5, g.y + 0.6, 3.2, 4, 8); b.eye(g.x + 5, g.y + 7.4, 2);
  b.g(18);
  return b.done();
}

function ferris(): Level {
  const b = new B('Round and Round', 10, ALL, 80); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  g = b.gap(10, 5); b.wheel(g.x + 5, g.y + 2.4, 3.4, 4, 9);
  o = b.g(9); b.check(o, 2); b.add('mouse', o.x + 7, o.y, { a: o.x + 3.4, b: o.x + 8.4 });
  g = b.gap(20, 0); b.wheel(g.x + 5, g.y, 3.2, 4, 8).wheel(g.x + 14.8, g.y, 3.2, 4, -8); b.add('drone', g.x + 10, g.y + 6.6, { a: g.x + 4, b: g.x + 16 }); b.eye(g.x + 10, g.y + 4.4, 0);
  o = b.g(12); b.check(o, 2); b.add('press', o.x + 5, o.y, { h: 4 }).add('press', o.x + 8.6, o.y, { h: 4, ph: 0.4 });
  b.up(-4); o = b.g(15); b.tunnel(o.x + 4, o.y, 7, 7); b.add('mouse', o.x + 8, o.y, { a: o.x + 5, b: o.x + 13, v: 5.6 });
  g = b.gap(10, 6); b.wheel(g.x + 5, g.y + 3, 3.6, 5, 10); b.eye(g.x + 5, g.y + 9.8, 1);
  o = b.g(10); b.check(o, 2); b.cracked(o.x + 5.4, o.y, 1.4, 7);
  b.pegs(3, 5.4, -1, 0.2); b.eye(b.x - 9.4, b.y - 1.6, 2); b.shelf(b.x - 10.6, b.y - 2.4, 2.4);
  o = b.g(13); b.check(o, 1.2); b.belt(o.x + 3, o.y, 8.6, -3.6); b.add('drone', o.x + 7, o.y + 4.4, { a: o.x + 3, b: o.x + 11 });
  b.g(18);
  return b.done();
}

function stampede(): Level {
  const b = new B('Mind Your Head', 10, ALL, 85); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  o = b.g(20); for (let i = 0; i < 4; i++) b.add('press', o.x + 4 + i * 4, o.y, { h: 4, ph: i * 0.22 }); b.beads(o.x + 6, o.y + 0.9, 4, 4);
  g = b.gap(11, 1); b.fallersAt(g.x + 0.9, g.y - 0.6, 3, 3.3);
  o = b.g(10); b.check(o, 2); b.power(o.x + 4, o.y, 'pepper'); b.add('mouse', o.x + 8, o.y, { a: o.x + 5, b: o.x + 9.4 });
  o = b.g(17); b.belt(o.x + 2, o.y, 13, 4); b.add('press', o.x + 6, o.y, { h: 4 }).add('press', o.x + 12, o.y, { h: 4, ph: 0.35 }); b.add('drone', o.x + 9, o.y + 6.4, { a: o.x + 4, b: o.x + 14 }); b.shelf(o.x + 8, o.y + 3.4, 2); b.eye(o.x + 9, o.y + 5.4, 0);
  b.up(3.2); o = b.g(9); b.check(o, 2); b.gate(o.e - 1.2, o.y, 10, 1, o.x + 5.4, o.y, true);
  o = b.g(14); b.box(o.x + 4, o.y + 1.02, 6, 5); b.beads(o.x + 4.8, o.y + 0.5, 5); b.add('press', o.x + 12.2, o.y, { h: 4 }); b.shelf(o.x + 0.8, o.y + 3.8, 1.8); b.eye(o.x + 7, o.y + 7.6, 1);
  g = b.gap(18, -2); b.add('peg', g.x + 4.4, g.y + 4).add('peg', g.x + 13, g.y + 3); b.wheel(g.x + 8.8, g.y - 2.6, 2.2, 3, 7); b.eye(g.x + 8.8, g.y + 6.4, 2);
  o = b.g(10); b.check(o, 2); b.add('mouse', o.x + 7, o.y, { a: o.x + 4, b: o.x + 9 });
  g = b.gap(8, 0); b.arc('double', g.x, g.y, 5, 8);
  b.g(18);
  return b.done();
}

function cuckoo(): Level {
  const b = new B('The Cuckoo Clock', 10, ALL, 105); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  o = b.g(13); b.belt(o.x + 1.5, o.y, 10, -3.4); b.add('mouse', o.x + 9, o.y, { a: o.x + 4, b: o.x + 11 });
  g = b.gap(10, 4); b.wheel(g.x + 5, g.y + 1.8, 3.2, 4, 9);
  o = b.g(12); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 8); b.shelf(o.x + 7.6, o.y + 3.6, 2.6); b.eye(o.x + 8.9, o.y + 6.2, 0);
  b.pegs(2, 5.6, 0); b.add('drone', b.x - 7, b.y + 8, { a: b.x - 12, b: b.x - 2 });
  o = b.g(14); b.check(o, 2); b.tunnel(o.x + 4, o.y, 6, 6); b.add('press', o.x + 12, o.y, { h: 4 });
  g = b.gap(12, -3); b.mover(g.x + 0.8, g.y - 0.6, 2.4, 3.4, -1, 4); b.mover(g.x + 8.8, g.y - 1.6, 2.4, -2.6, -0.6, 4); b.eye(g.x + 6.2, g.y + 4.4, 1);
  o = b.g(10); b.check(o, 2); b.add('press', o.x + 5, o.y, { h: 4 }); b.shelf(o.x + 6.6, o.y + 4, 2.4); b.eye(o.x + 7.8, o.y + 6.8, 2);
  o = b.g(6);
  b.arena('cuckoo', 32, 9, 0);
  b.g(18);
  return b.done();
}

function foundry(): Level {
  const b = new B('Into the Foundry', 11, ALL, 80); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  g = b.water(9); b.shelf(g.x + 3.4, g.y, 2.2); b.arc('double', g.x, g.y, 5, 9);
  o = b.g(13); b.check(o, 2); b.add('burner', o.x + 5, o.y, { per: 2.6, on: 1.1 }).add('burner', o.x + 9, o.y, { per: 2.6, on: 1.1, ph: 0.5 });
  g = b.water(13, []); b.mover(g.x + 0.8, g.y, 2.4, 3.6, 0.8, 3.8); b.mover(g.x + 9.6, g.y, 2.4, -3, 0.8, 3.8); b.add('drone', g.x + 6, g.y + 6, { a: g.x + 2, b: g.x + 11 });
  o = b.g(10); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 7);
  o = b.g(15); b.belt(o.x + 2, o.y, 11, -3.6); b.add('press', o.x + 7, o.y, { h: 4 }); b.shelf(o.x + 9.6, o.y + 4, 2.6); b.eye(o.x + 10.9, o.y + 6.6, 0);
  g = b.water(11); b.wheel(g.x + 5.5, g.y + 0.8, 3.4, 4, 8.5); b.eye(g.x + 5.5, g.y + 7.4, 1);
  o = b.g(14); b.check(o, 2); b.tunnel(o.x + 4, o.y, 6, 4); b.gate(o.e - 1.2, o.y, 11, 1, o.x + 11.2, o.y, true);
  g = b.water(20); b.add('peg', g.x + 4.4, g.y + 4.3).add('peg', g.x + 10, g.y + 4.6).add('peg', g.x + 15.6, g.y + 4.3); b.eye(g.x + 11.6, g.y + 5.9, 2);
  b.g(18);
  return b.done();
}

function crucible(): Level {
  const b = new B('Hot Metal', 11, ALL, 85); let o: At, g: At;
  o = b.g(11); b.beads(5, 1, 4);
  g = b.water(16); b.fallersAt(g.x + 1, g.y, 4, 3.6, 2.1); b.add('drone', g.x + 8, g.y + 6, { a: g.x + 2, b: g.x + 14 });
  o = b.g(9); b.check(o, 2); b.power(o.x + 4, o.y, 'springs'); b.shelf(o.x + 5.6, o.y + 6.6, 2.6); b.eye(o.x + 6.9, o.y + 7.4, 0);
  g = b.gap(8, 5); b.add('steam', g.x + 4, g.y - 6, { w: 3.6, h: 12.5 }); b.col(g.x + 4, g.y + 0.5, 4);
  o = b.g(17); b.check(o, 2); b.add('press', o.x + 5, o.y, { h: 4 }).add('press', o.x + 13, o.y, { h: 4, ph: 0.5 }).add('burner', o.x + 9, o.y, { per: 2.4, on: 1 });
  b.up(-3); o = b.g(15); b.box(o.x + 4, o.y + 4.6, 7, 0.8); b.add('steam', o.x + 12.8, o.y, { w: 2.8, h: 8 }); b.gate(o.e - 1, o.y, 11, 1, o.x + 6, o.y + 5.4, true); b.add('mouse', o.x + 8, o.y, { a: o.x + 4, b: o.x + 11 }); b.beads(o.x + 5, o.y + 6.4, 5);
  g = b.water(12); b.mover(g.x + 0.8, g.y, 2.4, 0, 4, 4); b.mover(g.x + 4.8, g.y + 4, 2.4, 0, -4, 4); b.mover(g.x + 8.8, g.y, 2.4, 0, 4, 4); b.eye(g.x + 6, g.y + 7.4, 1);
  o = b.g(14); b.check(o, 1.4); b.belt(o.x + 3, o.y, 9.6, 4.4); b.box(o.x + 7, o.y, 1.6, 2); b.add('drone', o.x + 8, o.y + 5.4, { a: o.x + 4, b: o.x + 12 });
  g = b.water(8); b.arc('double', g.x, g.y, 5, 8); b.eye(g.x + 4, g.y + 6.4, 2); b.shelf(g.x + 2.9, g.y + 3.6, 2.2);
  b.g(18);
  return b.done();
}

function gears(): Level {
  const b = new B('Works Like Clockwork', 11, ALL, 90); let o: At, g: At;
  o = b.g(11); b.beads(5, 1, 4);
  g = b.water(20); b.wheel(g.x + 5, g.y + 0.6, 3.2, 4, 8).wheel(g.x + 14.8, g.y + 0.6, 3.2, 4, -8); b.add('cutter', g.x + 10, g.y + 9, { w: 3.6, a: 0.9, per: 2.8 });
  o = b.g(10); b.check(o, 2); b.add('press', o.x + 6, o.y, { h: 4 });
  b.up(3); o = b.g(8); b.up(3); o = b.g(10); b.check(o, 2); b.add('mouse', o.x + 7, o.y, { a: o.x + 4, b: o.x + 9.4 });
  b.pegs(4, 5.2, -3, -0.2); b.add('drone', b.x - 12, b.y + 11, { a: b.x - 20, b: b.x - 4 }); b.shelf(b.x - 9.6, b.y - 2.6, 2.4); b.eye(b.x - 8.4, b.y - 1.8, 0);
  o = b.g(14); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 8); b.tunnel(o.x + 8, o.y, 4, 9);
  g = b.gap(10, 5); b.wheel(g.x + 5, g.y + 2.6, 3.4, 5, 9); b.eye(g.x + 5, g.y + 9.2, 1);
  o = b.g(16); b.check(o, 1.4); b.belt(o.x + 3, o.y, 11, -3.8); b.add('press', o.x + 6, o.y, { h: 4 }).add('press', o.x + 11, o.y, { h: 4, ph: 0.45 });
  g = b.water(9); b.add('seesaw', g.x + 4.5, g.y, { w: 6 }); b.eye(g.x + 4.5, g.y + 4.7, 2);
  b.g(18);
  return b.done();
}

function overtime(): Level {
  const b = new B('Overtime', 11, ALL, 105); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  o = b.g(16); b.belt(o.x + 2, o.y, 12, 4.4); b.add('burner', o.x + 6, o.y, { per: 2.4, on: 1 }).add('burner', o.x + 11, o.y, { per: 2.4, on: 1, ph: 0.5 });
  g = b.water(11); b.wheel(g.x + 5.5, g.y + 0.4, 3.2, 3, 7);
  o = b.g(11); b.check(o, 2); b.power(o.x + 4, o.y, 'shield'); b.add('mouse', o.x + 8, o.y, { a: o.x + 5.4, b: o.x + 10.4 });
  g = b.gap(20, 1); b.add('peg', g.x + 4.4, g.y + 4.4).add('peg', g.x + 10, g.y + 4.8).add('peg', g.x + 15.6, g.y + 5.2); b.add('cutter', g.x + 7.2, g.y + 9.6, { w: 3.4, a: 1, per: 2.6 }).add('cutter', g.x + 12.8, g.y + 10, { w: 3.4, a: 1, per: 2.6, ph: 0.5 }); b.eye(g.x + 11.6, g.y + 6.1, 0);
  o = b.g(14); b.check(o, 2); b.gate(o.e - 1.2, o.y, 11, 1, o.x + 8.6, o.y, true); b.add('press', o.x + 5, o.y, { h: 4 }); b.add('drone', o.x + 7, o.y + 6, { a: o.x + 4, b: o.x + 11 });
  o = b.g(13); b.box(o.x + 4, o.y + 1.02, 5, 6); b.beads(o.x + 4.8, o.y + 0.5, 4); b.add('mouse', o.x + 11, o.y, { a: o.x + 9.6, b: o.x + 12.4 });
  g = b.gap(8, 5); b.add('steam', g.x + 4, g.y - 6, { w: 3.6, h: 12.5 }); b.col(g.x + 4, g.y + 0.5, 4); b.add('cutter', g.x + 4, g.y + 8.4, { w: 2.6, a: 1, per: 3 });
  o = b.g(10); b.check(o, 2); b.cracked(o.x + 5.4, o.y, 1.4, 7); b.eye(o.x + 8, o.y + 4.6, 1); b.shelf(o.x + 7, o.y + 3.4, 2);
  g = b.water(16); b.fallersAt(g.x + 1, g.y, 2, 3.6, 2.1); b.mover(g.x + 12.6, g.y, 2.4, -3.6, 1, 3.8); b.eye(g.x + 8, g.y + 6, 2);
  b.g(18);
  return b.done();
}

function robot(): Level {
  const b = new B('The Big Robot', 11, ALL, 150); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  g = b.water(11); b.wheel(g.x + 5.5, g.y + 0.6, 3.2, 4, 8);
  o = b.g(13); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 8); b.add('press', o.x + 10, o.y, { h: 4 }); b.eye(o.x + 8, o.y + 4.4, 0); b.shelf(o.x + 7, o.y + 3.2, 2);
  b.pegs(3, 5.4, 1, 0.3); b.add('drone', b.x - 8, b.y + 9, { a: b.x - 16, b: b.x - 2 });
  o = b.g(14); b.check(o, 2); b.tunnel(o.x + 4, o.y, 6, 6); b.add('mouse', o.x + 12, o.y, { a: o.x + 10.6, b: o.x + 13.4 });
  g = b.gap(8, 5); b.add('steam', g.x + 4, g.y - 6, { w: 3.6, h: 12.5 }); b.col(g.x + 4, g.y + 0.5, 4); b.eye(g.x + 4, g.y + 7.4, 1);
  o = b.g(14); b.check(o, 1.4); b.belt(o.x + 3, o.y, 9.6, -3.8); b.add('press', o.x + 7.6, o.y, { h: 4 });
  g = b.water(12); b.mover(g.x + 0.8, g.y, 2.4, 3.4, 1, 3.8); b.mover(g.x + 8.8, g.y, 2.4, -2.6, 1, 3.8); b.eye(g.x + 6.2, g.y + 6, 2);
  o = b.g(9); b.check(o, 2); b.power(o.x + 5, o.y, 'springs');
  b.arena('robot', 36, 9, 6);
  b.g(18);
  return b.done();
}

export const FACTORY: Level[] = [clockin(), belts(), ferris(), stampede(), cuckoo(), foundry(), crucible(), gears(), overtime(), robot()];
