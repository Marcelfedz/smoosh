/** The fourth map: five levels up the snowy slopes and five in the cave under the ice. */
import { B, type At } from './builder.ts';
import type { Level } from './sim.ts';

const ALL = [0, 1, 2];

function first(): Level {
  const b = new B('First Snow', 8, ALL, 65); let o: At, g: At;
  o = b.g(13, 0, 0.8, 0.2, 0); b.beads(5, 1.6, 5); b.hint(10.6, 0.1, 'ice');
  o = b.rink(14); b.beads(o.x + 3, o.y + 0.8, 6, 1.4);
  g = b.gap(5); b.arc('hop', g.x, g.y, 4, 5);
  o = b.g(12, 0, 0.6, 0); b.check(o, 2); b.hint(o.x + 4, o.y, 'penguin'); b.add('penguin', o.x + 9, o.y, { a: o.x + 6, b: o.x + 11 });
  o = b.rink(11); b.box(o.x + 5, o.y, 1.6, 1.6); b.beads(o.x + 4.4, o.y + 3, 4);
  g = b.gap(6); b.arc('double', g.x, g.y, 5, 6);
  o = b.g(8); b.check(o, 2); b.hint(o.x + 5, o.y, 'snowball');
  o = b.g(20, 0, 1, 2, 3); b.add('snowball', o.e - 0.5, o.y + 3, { a: o.x - 4, b: o.e - 0.5, per: 1.6 }); b.beads(o.x + 3, o.y + 2.6, 5, 2.6); b.shelf(o.x + 9, o.y + 5.4, 3); b.eye(o.x + 10.5, o.y + 7.2, 0);
  b.pegs(2, 5.2); b.check(o = b.g(10, 0, 0.5, 0), 2);
  g = b.gap(9, -1); b.mover(g.x + 0.8, g.y - 0.6, 2.6, 4.4, 0, 4); b.beads(g.x + 2, g.y + 1, 5, 1.4);
  o = b.g(13); b.check(o, 2); b.tunnel(o.x + 4, o.y, 6, 2.6); b.eye(o.x + 7, o.y + 4.6, 1); b.power(o.x + 11.6, o.y, 'springs');
  g = b.gap(5); b.arc('hop', g.x, g.y, 4, 5);
  o = b.rink(12); b.add('penguin', o.x + 8, o.y, { a: o.x + 6, b: o.x + 10 }); b.shelf(o.x + 5, o.y + 4, 2.6); b.eye(o.x + 6.3, o.y + 6.4, 2);
  b.g(18, 0, 0.8, 0.2);
  return b.done();
}

function slopes(): Level {
  const b = new B('Slippery Slopes', 8, ALL, 75); let o: At, g: At;
  o = b.g(11, 0, 0.5, 0); b.beads(5, 1.3, 4);
  o = b.rink(10); g = b.gap(4); b.arc('hop', g.x, g.y, 3, 4); o = b.rink(8, 1); g = b.gap(4); b.arc('hop', g.x, g.y, 3, 4); o = b.rink(8, 1);
  o = b.g(9, 0, 0.6, 0); b.check(o, 2); b.power(o.x + 4, o.y + 0.3, 'shield');
  o = b.g(24, 0, 1.2, 2.4, 3.6); b.add('snowball', o.e - 0.4, o.y + 3.6, { a: o.x - 3, b: o.e - 0.4, per: 0.4, v: 5 }); b.box(o.x + 7, o.y + 3.4, 2.4, 0.8); b.shelf(o.x + 14, o.y + 5.2, 2.6); b.beads(o.x + 14.4, o.y + 6.2, 3);
  o = b.g(9); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 7);
  b.wind(b.x - 1, b.y - 4, 20, 12, 4); g = b.gap(18, -2); b.arc('float', g.x, g.y, 9, 18, -2, 4); b.shelf(g.x + 8, g.y - 4, 2.4); b.eye(g.x + 9.2, g.y - 3.2, 0);
  o = b.rink(15); b.check(o, 0.8); b.add('penguin', o.x + 6, o.y, { a: o.x + 4, b: o.x + 8 }).add('penguin', o.x + 12, o.y, { a: o.x + 10, b: o.x + 13.6 }); b.shelf(o.x + 7, o.y + 4.2, 3); b.eye(o.x + 8.5, o.y + 7, 1);
  b.up(3); o = b.g(8, 0, 0.5, 0);
  b.fallers(3, 2, 3, [0, 0.6]);
  o = b.g(12); b.check(o, 2); b.gate(o.e - 1.2, o.y, 10, 1, o.x + 7.4, o.y, true); b.add('buzz', o.x + 6, o.y + 2.8);
  b.pegs(3, 5.4, 0, 0.3); b.eye(b.x - 9.4, b.y - 1.8, 2); b.shelf(b.x - 10.6, b.y - 2.6, 2.4);
  b.g(18, 0, 0.8, 0.2);
  return b.done();
}

function avalanche(): Level {
  const b = new B('Avalanche!', 8, ALL, 75); let o: At, g: At;
  o = b.g(14, 0, 0.4, 0); b.beads(6, 1.2, 4); b.hint(9, 0.3, 'avalanche'); const at = b.L.ents.length; b.add('chaser', -6, 0, { a: 16, b: 0, v: 5.8 });
  o = b.g(20, 0, -0.8, -0.4, -1.2); b.beads(o.x + 3, o.y + 0.6, 8, 1.8); b.add('penguin', o.x + 13, o.y, { a: o.x + 11, b: o.x + 15 });
  g = b.gap(5); b.arc('hop', g.x, g.y, 4, 5);
  o = b.g(16, 0, 0.6, 0); b.add('crack', o.x + 9, o.y, { w: 1.6, h: 2.4 }); b.beads(o.x + 2, o.y + 1.3, 4);
  g = b.gap(6.5, -1); b.arc('double', g.x, g.y, 5, 6.5, -1);
  o = b.g(18, 0, -0.6, 0.2); b.add('crack', o.x + 6, o.y - 0.4, { w: 1.4, h: 2 }).add('crack', o.x + 12, o.y - 0.4, { w: 1.4, h: 2.4 });
  g = b.gap(9, 1); b.L.ents[at].b = g.x + 2; b.add('faller', g.x + 3.4, g.y - 0.6, { w: 2.2 });
  o = b.g(11); b.check(o, 4); b.shelf(o.x + 6, o.y + 4, 2.8); b.eye(o.x + 7.4, o.y + 6.6, 0);
  b.pegs(2, 5.4, 1); b.add('buzz', b.x - 7, b.y + 6.4);
  o = b.rink(14); b.check(o, 0.8); b.box(o.x + 5, o.y + 1.02, 4.4, 6); b.beads(o.x + 5.8, o.y + 0.5, 3); b.add('wisp', o.x + 11.4, o.y + 0.2);
  g = b.gap(12, 0); b.mover(g.x + 0.8, g.y, 2.4, 0, 4, 4); b.mover(g.x + 4.8, g.y + 4, 2.4, 0, -4, 4); b.mover(g.x + 8.8, g.y, 2.4, 0, 4, 4); b.eye(g.x + 6, g.y + 7.4, 1);
  b.up(3); o = b.g(10); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 7);
  g = b.gap(9, -2); b.arc('double', g.x, g.y, 6, 9, -2); b.eye(g.x + 4.6, g.y - 3, 2); b.shelf(g.x + 3.4, g.y - 3.8, 2.4);
  b.g(18, 0, 0.7, 0.1);
  return b.done();
}

function village(): Level {
  const b = new B('Penguin Parade', 8, ALL, 80); let o: At, g: At;
  o = b.g(12, 0, 0.5, 0); b.beads(5, 1.3, 5);
  o = b.rink(20); b.add('penguin', o.x + 7, o.y, { a: o.x + 5, b: o.x + 9 }).add('penguin', o.x + 12, o.y, { a: o.x + 10, b: o.x + 14 }).add('penguin', o.x + 17, o.y, { a: o.x + 15, b: o.x + 18.6 }); b.beads(o.x + 5, o.y + 2.6, 5, 2.6);
  b.up(3); o = b.g(9); b.check(o, 2); b.power(o.x + 4, o.y, 'pepper');
  g = b.gap(8, 0); b.add('seesaw', g.x + 4, g.y - 0.2, { w: 6.4 });
  o = b.g(14); b.add('penguin', o.x + 6, o.y, { a: o.x + 4, b: o.x + 8 }).add('penguin', o.x + 11, o.y, { a: o.x + 9, b: o.x + 13 }); b.shelf(o.x + 5, o.y + 4, 3).shelf(o.x + 9.6, o.y + 6.6, 3); b.beads(o.x + 5.5, o.y + 4.9, 3); b.eye(o.x + 11, o.y + 8.6, 0);
  b.pegs(3, 5.2, -1, 0.2);
  o = b.g(13); b.check(o, 2); b.tunnel(o.x + 4, o.y, 7, 5); b.shelf(o.x + 0.6, o.y + 4, 1.8); b.eye(o.x + 8, o.y + 7.4, 1);
  o = b.g(20, 0, 1, 2, 3); b.add('snowball', o.e - 0.4, o.y + 3, { a: o.x - 1, b: o.e - 0.4, per: 1, v: 5.4 }); b.add('penguin', o.x + 11, o.y + 1.6, { a: o.x + 9, b: o.x + 13 });
  o = b.g(12); b.check(o, 2); b.gate(o.e - 1.2, o.y, 10, 1, o.x + 7.6, o.y, true); b.add('fork', o.x + 5, o.y + 6);
  g = b.gap(11, 1); b.fallersAt(g.x + 0.9, g.y - 0.6, 3, 3.3); b.eye(g.x + 5.6, g.y + 5.4, 2);
  b.g(18, 0, 0.8, 0.2);
  return b.done();
}

function yeti(): Level {
  const b = new B('The Yeti', 8, ALL, 95); let o: At, g: At;
  o = b.g(12, 0, 0.5, 0); b.beads(5, 1.3, 5);
  o = b.g(18, 0, 0.8, 1.6, 2.4); b.add('snowball', o.e - 0.4, o.y + 2.4, { a: o.x, b: o.e - 0.4, per: 1.2 });
  b.pegs(2, 5.4, 1); b.add('moth', b.x - 6, b.y + 6);
  o = b.g(12); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 8); b.eye(o.x + 8.4, o.y + 0.8, 0); b.add('penguin', o.x + 10, o.y, { a: o.x + 9, b: o.x + 11.4 });
  g = b.gap(12, 0); b.mover(g.x + 0.8, g.y - 0.4, 2.4, 3.4, 1.4, 4); b.mover(g.x + 8.8, g.y + 0.4, 2.4, -2.6, 0.6, 4); b.eye(g.x + 6.2, g.y + 5.8, 1);
  o = b.rink(13); b.check(o, 0.8); b.box(o.x + 4, o.y + 1.02, 5, 6); b.beads(o.x + 4.8, o.y + 0.5, 4);
  b.up(3); o = b.g(9, 0, 0.4, 0); b.add('penguin', o.x + 6, o.y, { a: o.x + 4, b: o.x + 8 });
  g = b.gap(9, -3); b.arc('double', g.x, g.y, 6, 9, -3); b.eye(g.x + 4.5, g.y + 5.8, 2);
  o = b.g(6);
  b.arena('yeti', 32, 0, 6);
  b.g(18, 0, 0.7, 0.2);
  return b.done();
}

function under(): Level {
  const b = new B('Under the Ice', 9, ALL, 80); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5); b.hint(9.4, 0, 'wisp');
  o = b.g(15); b.add('wisp', o.x + 4, o.y + 0.2, { per: 3.4 }).add('wisp', o.x + 8.4, o.y + 0.2, { per: 3.4, ph: 0.5 }).add('wisp', o.x + 12.4, o.y + 0.2, { per: 3.4 }); b.beads(o.x + 3, o.y + 3, 5, 2.4);
  g = b.gap(4); b.box(g.x + 4, g.y - 9, 1.2, 15); for (let i = 0; i < 3; i++) b.add('crack', g.x, g.y - 0.9 - i * 3, { w: 4, h: 0.9 }); for (const y of [1.5, 2.3, 4.5, 5.3]) b.add('bead', g.x + 2, g.y - y);
  b.x = g.x; b.y = g.y - 12; o = b.g(18); b.check(o, 7); b.add('ice', o.x + 8.4, o.y, { w: 8.6 }); b.add('fork', o.x + 11, o.y + 6).add('fork', o.x + 14.4, o.y + 6); b.beads(o.x + 9, o.y + 0.9, 5, 1.5);
  g = b.gap(8, 5); b.add('steam', g.x + 4, g.y - 6, { w: 3.6, h: 12.5 }); b.col(g.x + 4, g.y + 0.5, 4); b.eye(g.x + 4, g.y + 7.4, 0);
  o = b.g(10); b.check(o, 2); b.add('urchin', o.x + 6, o.y, { a: o.x + 4, b: o.x + 9 });
  b.pegs(3, 5.4, 0, 0.2); b.add('wisp', b.x - 12.2, b.y + 4.6, { per: 3 });
  o = b.g(13); b.check(o, 2); b.tunnel(o.x + 4, o.y, 6, 4); b.eye(o.x + 7, o.y + 6.4, 1); b.gate(o.e - 1.2, o.y, 11, 1, o.x + 2.9, o.y, true);
  b.fallers(4, 1.9, 3, [0, 0.8, 0.2]);
  o = b.rink(12); b.check(o, 0.8); b.add('penguin', o.x + 7, o.y, { a: o.x + 5, b: o.x + 10 }); b.shelf(o.x + 4, o.y + 4, 2.8); b.eye(o.x + 5.4, o.y + 6.6, 2);
  b.g(18);
  return b.done();
}

function echoes(): Level {
  const b = new B('Will-o\'-the-Wisp', 9, ALL, 85); let o: At, g: At;
  o = b.g(11); b.beads(5, 1, 4);
  g = b.gap(13, 0); b.fallersAt(g.x + 0.9, g.y, 4, 3.1); b.add('wisp', g.x + 5, g.y + 1.6, { per: 3.2 }).add('wisp', g.x + 11, g.y + 1.6, { per: 3.2, ph: 0.5 });
  o = b.g(9); b.check(o, 2); b.power(o.x + 4, o.y, 'shield');
  b.up(-3); o = b.g(16); b.cracked(o.x + 5, o.y, 1.4, 8); b.add('wisp', o.x + 8.4, o.y + 0.2, { per: 3 }).add('wisp', o.x + 11.6, o.y + 0.2, { per: 3, ph: 0.5 }); b.eye(o.x + 14, o.y + 4.4, 0); b.shelf(o.x + 12.8, o.y + 3.4, 2.4);
  b.up(4); o = b.g(8); b.check(o, 2);
  g = b.gap(20, 1); b.add('peg', g.x + 4.4, g.y + 4.4).add('peg', g.x + 10, g.y + 4.8).add('peg', g.x + 15.6, g.y + 5.2).add('wisp', g.x + 7.2, g.y + 4.4, { per: 3.4 }).add('wisp', g.x + 12.8, g.y + 4.8, { per: 3.4, ph: 0.4 }); b.eye(g.x + 10, g.y + 8.4, 1);
  o = b.rink(14); b.check(o, 0.8); b.add('fork', o.x + 5, o.y + 6).add('fork', o.x + 8, o.y + 6).add('fork', o.x + 11, o.y + 6); b.beads(o.x + 3, o.y + 0.9, 6, 1.6);
  o = b.g(13); b.box(o.x + 3, o.y + 1.02, 5, 6); b.beads(o.x + 3.8, o.y + 0.5, 4); b.gate(o.e - 1.2, o.y, 11, 1, o.x + 10.2, o.y, true);
  g = b.gap(8, 4); b.add('bounce', g.x + 4, g.y - 1.6, { v: 24 }); b.shelf(g.x + 2.9, g.y - 1.6, 2.2);
  o = b.g(10); b.check(o, 2); b.add('urchin', o.x + 6, o.y, { a: o.x + 4, b: o.x + 9 }); b.add('wisp', o.x + 6.4, o.y + 2.6, { per: 3 });
  g = b.gap(10, -1); b.mover(g.x + 0.8, g.y - 0.4, 2.4, 5, 0, 3.8); b.add('cutter', g.x + 5, g.y + 6, { w: 4, a: 0.9, per: 2.8 }); b.eye(g.x + 5, g.y - 3, 2); b.shelf(g.x + 3.8, g.y - 3.8, 2.4);
  b.g(18);
  return b.done();
}

function lake(): Level {
  const b = new B('The Frozen Lake', 9, ALL, 85); let o: At, g: At;
  o = b.g(11); b.beads(5, 1, 4);
  g = b.water(8, [4]); b.arc('double', g.x, g.y, 5, 8);
  o = b.rink(9, 0.6); b.add('penguin', o.x + 5, o.y, { a: o.x + 3, b: o.x + 7.4 }); g = b.water(5); b.arc('hop', g.x, g.y, 4, 5); o = b.rink(7, 0.6); g = b.water(5); b.arc('hop', g.x, g.y, 4, 5); o = b.rink(9, 0.6); b.check(o, 1); b.add('wisp', o.x + 6, o.y + 0.2);
  g = b.water(16, [4.6, 11.4]); b.add('peg', g.x + 4.4, g.y + 4.3).add('peg', g.x + 10.8, g.y + 4.4); b.shelf(g.x + 6.6, g.y - 0.2, 2.2); b.eye(g.x + 7.7, g.y + 7.4, 0);
  o = b.g(12); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 8); b.add('urchin', o.x + 9, o.y, { a: o.x + 7.6, b: o.x + 11 });
  g = b.water(11, [2.6, 8.6]); b.mover(g.x + 1, g.y, 2.4, 6.4, 0, 4.6); b.beads(g.x + 2, g.y + 1.2, 6, 1.4);
  o = b.g(14); b.check(o, 2); b.tunnel(o.x + 4.4, o.y, 7, 3); b.add('penguin', o.x + 8, o.y + 4.02, { a: o.x + 6, b: o.x + 10 }); b.L.ents[b.L.ents.length - 1].k = 'urchin'; b.L.ents[b.L.ents.length - 1].h = 1; b.eye(o.x + 7.6, o.y + 7, 1); b.shelf(o.x + 0.6, o.y + 2.6, 1.8);
  b.crocs(1, 3); o = b.rink(10, 0.8); b.add('fork', o.x + 5, o.y + 6); 
  g = b.water(9, [4.5]); b.add('seesaw', g.x + 4.5, g.y, { w: 6 }); 
  o = b.g(9); b.check(o, 2); b.power(o.x + 4, o.y, 'springs'); b.shelf(o.x + 5.6, o.y + 6.6, 2.6); b.eye(o.x + 6.9, o.y + 7.4, 2);
  b.g(18);
  return b.done();
}

function shaft(): Level {
  const b = new B('Icefall', 9, ALL, 95); let o: At, g: At;
  o = b.g(11); b.beads(5, 1, 4);
  o = b.g(15); b.shelf(o.x + 3, o.y + 2.6, 3).shelf(o.x + 7.6, o.y + 5.2, 3).shelf(o.x + 3.2, o.y + 7.8, 3).shelf(o.x + 9.4, o.y + 9.6, 4); b.beads(o.x + 3.5, o.y + 3.5, 3).beads(o.x + 8.1, o.y + 6.1, 3).beads(o.x + 3.7, o.y + 8.7, 3); b.add('wisp', o.x + 6.6, o.y + 6.4, { per: 3 });
  b.up(9.6); o = b.g(9); b.check(o, 2); b.add('fork', o.x + 5, o.y + 6).add('fork', o.x + 7.4, o.y + 6);
  b.pegs(4, 5.2, -2, -0.3); b.add('cutter', b.x - 12, b.y + 10, { w: 3.2, a: 0.9, per: 2.8 }); b.shelf(b.x - 9.6, b.y - 3, 2.4); b.eye(b.x - 8.4, b.y - 2.2, 0);
  o = b.rink(14); b.check(o, 0.8); b.add('penguin', o.x + 6, o.y, { a: o.x + 4, b: o.x + 8 }); b.add('burner', o.x + 11, o.y, { per: 2.6, on: 1.1 });
  o = b.g(12); b.gate(o.e - 1.2, o.y, 11, 1, o.x + 7.6, o.y, true); b.add('wisp', o.x + 4.6, o.y + 0.2);
  g = b.gap(8, 5); b.add('steam', g.x + 4, g.y - 6, { w: 3.6, h: 12.5 }); b.col(g.x + 4, g.y + 0.5, 4);
  o = b.g(13); b.check(o, 2); b.box(o.x + 4, o.y + 1.02, 6, 6); b.beads(o.x + 4.8, o.y + 0.5, 5); b.shelf(o.x + 0.8, o.y + 4.2, 1.8); b.eye(o.x + 7, o.y + 8.4, 1);
  o = b.g(20, 0, 0.8, 1.6, 2.4); b.add('snowball', o.e - 0.4, o.y + 2.4, { a: o.x, b: o.e - 0.4, per: 0.8, v: 5.4 }); b.power(o.x + 1.6, o.y, 'shield');
  g = b.gap(10, 0); b.fallersAt(g.x + 0.9, g.y, 3, 3); b.eye(g.x + 5, g.y + 6, 2);
  b.g(18);
  return b.done();
}

function walrus(): Level {
  const b = new B('Old Man Walrus', 9, ALL, 120); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  g = b.water(10, [3, 7.4]); b.shelf(g.x + 4, g.y + 0.2, 2.2); b.beads(g.x + 4.4, g.y + 1.2, 2);
  o = b.rink(12); b.check(o, 0.8); b.add('wisp', o.x + 5, o.y + 0.2, { per: 3 }).add('wisp', o.x + 8.6, o.y + 0.2, { per: 3, ph: 0.5 });
  b.pegs(2, 5.6, 2); b.add('fork', b.x - 1, b.y + 7);
  o = b.g(13); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 8); b.eye(o.x + 9, o.y + 4.6, 0); b.shelf(o.x + 7.8, o.y + 3.4, 2.4); b.add('urchin', o.x + 9, o.y, { a: o.x + 7.6, b: o.x + 11.6 });
  g = b.gap(12, 0); b.mover(g.x + 0.8, g.y - 1, 2.4, 0, 4, 4); b.mover(g.x + 4.8, g.y + 3, 2.4, 0, -4, 4); b.mover(g.x + 8.8, g.y - 1, 2.4, 0, 4, 4); b.eye(g.x + 6, g.y + 7.2, 1);
  o = b.g(13); b.check(o, 2); b.tunnel(o.x + 4, o.y, 6, 6); b.add('penguin', o.x + 11.6, o.y, { a: o.x + 11, b: o.x + 12.6 });
  g = b.gap(17, 0); b.wind(g.x - 1, g.y - 4, 19, 13, 3.6); b.arc('float', g.x, g.y, 8, 17, 0, 3.6); b.eye(g.x + 9, g.y - 3, 2); b.shelf(g.x + 7.8, g.y - 3.8, 2.4);
  o = b.g(7); b.check(o, 2);
  b.arena('walrus', 34, 9, 0);
  b.g(18);
  return b.done();
}

export const FROST: Level[] = [first(), slopes(), avalanche(), village(), yeti(), under(), echoes(), lake(), shaft(), walrus()];
