/** The second map: five levels over the dunes and five down in the tomb. */
import { B, type At } from './builder.ts';
import type { Level } from './sim.ts';

const ALL = [0, 1, 2];

function sunny(): Level {
  const b = new B('Sunny Side Dune', 4, ALL, 60); let o: At, g: At;
  o = b.g(14, 0, 1, 0.2, 0.6); b.beads(6, 1.9, 5);
  o = b.g(8, 0, -0.6); b.hint(o.x + 4, o.y, 'quick');
  b.quick(6); b.beads(o.e + 1, b.y + 1.8, 3, 2);
  o = b.g(13, 0, 1.2, 0.4); b.add('scorpion', o.x + 8, o.y, { a: o.x + 5, b: o.x + 11 }); b.hint(o.x + 2, o.y, 'scorpion');
  g = b.gap(5); b.beads(g.x, g.y + 1.8, 5, 1.2, 1.1);
  o = b.g(12, 0, 0.8, 0); b.check(o, 2); b.power(o.x + 4, o.y + 0.3, 'springs'); b.shelf(o.x + 6, o.y + 6.6, 3); b.eye(o.x + 7.5, o.y + 7.4, 0); b.beads(o.x + 5, o.y + 3.6, 4);
  b.quick(9); b.shelf(o.e + 3.6, b.y + 1.6, 2); b.beads(o.e + 3.8, b.y + 2.5, 2);
  o = b.g(10, 0, 0.7, 1.4); b.add('scorpion', o.x + 6, o.y, { a: o.x + 3, b: o.x + 9, v: 1.8 });
  b.up(2.6); o = b.g(9); b.add('tumble', o.x + 8, o.y, { a: o.x + 0.5, b: o.x + 8.5, v: -3 }); b.beads(o.x + 2, o.y + 1, 5);
  b.pegs(2, 5.2); b.check(o = b.g(9, 0, 0.6, 0), 2);
  g = b.gap(3, -4); o = b.g(14); b.tunnel(o.x + 5, o.y, 6, 2.4); b.eye(o.x + 8, o.y + 4.4, 1); b.add('scorpion', o.x + 12.5, o.y, { a: o.x + 11.6, b: o.x + 13.4 });
  b.up(3); o = b.g(8, 0, 0.5, 0);
  g = b.gap(9); b.mover(g.x + 0.8, g.y, 2.6, 4.4, 0.8, 4); b.beads(g.x + 2, g.y + 1.8, 5, 1.3);
  o = b.g(12, 0, 1.4, 0.4); b.check(o, 2); b.add('vulture', o.x + 7, o.y + 7);
  b.quick(8); b.eye(o.e + 4, b.y + 4.6, 2);
  b.g(18, 0, 0.9, 0.2);
  return b.done();
}

function wind(): Level {
  const b = new B('Gone With the Gust', 4, ALL, 75); let o: At, g: At;
  o = b.g(13, 0, 0.8, 0); b.beads(6, 1.6, 4); b.hint(9, 0.4, 'wind');
  g = b.gap(20, -1); b.wind(g.x - 1, g.y - 4, 22, 13, 4.6); b.arc('float', g.x, g.y, 12, 20, -1, 4.6);
  o = b.g(11, 0, 0.6, 0); b.check(o, 2); b.add('tumble', o.x + 10, o.y, { a: o.x + 3, b: o.x + 10.5 });
  o = b.g(17); b.wind(o.x + 3, o.y - 1, 11, 14, -9.6); b.hint(o.x + 1.4, o.y, 'storm'); b.beads(o.x + 4, o.y + 0.8, 9);
  o = b.g(8, 0, 0.8); b.check(o, 1.5); b.add('scorpion', o.x + 5, o.y, { a: o.x + 4, b: o.x + 7 });
  g = b.gap(12, 0); b.wind(g.x - 1, g.y - 4, 14, 12, 6, 4, 2); b.add('faller', g.x + 5, g.y - 0.3, { w: 2.2 }); b.beads(g.x + 1, g.y + 2.4, 7, 1.5, 0.8);
  b.up(2); o = b.g(10); b.tunnel(o.x + 3, o.y, 5, 5); b.shelf(o.x + 1, o.y + 3.6, 1.8); b.eye(o.x + 5.5, o.y + 7, 0);
  o = b.g(9, 0, -0.7, 0); b.check(o, 2); b.add('vulture', o.x + 5, o.y + 6.6); b.power(o.x + 4, o.y - 0.3, 'pepper');
  b.pegs(3, 5.4, 0.8, 0.3); b.add('vulture', b.x - 9, b.y + 9.5);
  o = b.g(12, 0, 0.9, 0); b.check(o, 2); b.add('tumble', o.x + 11, o.y, { a: o.x + 4, b: o.x + 11.5, v: -4.2 });
  b.up(-3); o = b.g(20); b.box(o.x + 4, o.y + 3.6, 12, 0.8); b.wind(o.x + 4, o.y - 1, 12, 4.4, -9.6); b.eye(o.x + 14, o.y + 0.8, 1); b.beads(o.x + 6, o.y + 5.2, 7); b.add('bounce', o.x + 1.6, o.y);
  b.up(2); o = b.g(8, 0, 0.6, 0); b.check(o, 2);
  g = b.gap(24, 0); b.wind(g.x - 1, g.y - 4, 13, 14, 5.4); b.add('peg', g.x + 15.5, g.y + 2.6); b.arc('float', g.x, g.y, 8, 13, -9, 5.4); b.shelf(g.x + 10, g.y - 3, 2.2); b.eye(g.x + 11, g.y - 2.2, 2);
  b.g(18, 0, 1, 0.3);
  return b.done();
}

function gulch(): Level {
  const b = new B('Vulture Gulch', 4, ALL, 80); let o: At, g: At;
  o = b.g(12, 0, 0.6, 0); b.beads(5, 1.4, 5);
  b.fallers(3, 1.9, 3, [0, 0.8, 0.3]); b.add('vulture', b.x - 5, 7.4);
  o = b.g(9, 0, 1, 0.3); b.check(o, 2); b.add('scorpion', o.x + 6, o.y, { a: o.x + 4, b: o.x + 8 });
  b.up(3); o = b.g(5); b.up(3); o = b.g(8); b.beads(o.x + 1, o.y + 1, 5); b.add('vulture', o.x + 9, o.y + 5.5);
  b.pegs(3, 5.2, -2, -0.4); b.add('vulture', b.x - 6, b.y + 9);
  o = b.g(10); b.check(o, 2); b.add('crack', o.x + 5, o.y, { w: 1.4, h: 1.4 }); b.cracked(o.x + 5, o.y + 1.4, 1.4, 7); b.power(o.x + 3.6, o.y, 'shield');
  b.quick(7); b.beads(b.x - 6, b.y + 1.8, 4, 1.5);
  o = b.g(10, 0, 0.8, 0.2); b.add('scorpion', o.x + 6, o.y, { a: o.x + 3, b: o.x + 9, v: 2 }); b.shelf(o.x + 3, o.y + 4.4, 3); b.eye(o.x + 4.5, o.y + 7.8, 0);
  g = b.gap(11, 1); b.mover(g.x + 0.8, g.y - 1, 2.4, 0, 4, 4.2); b.mover(g.x + 5, g.y + 3, 2.4, 0, -4, 4.2); b.beads(g.x + 5.4, g.y + 5, 2); b.add('vulture', g.x + 6, g.y + 9);
  o = b.g(13); b.check(o, 2); b.tunnel(o.x + 4, o.y, 6, 5); b.add('bounce', o.x + 2.8, o.y, { v: 24 }); b.beads(o.x + 5, o.y + 7, 4); b.eye(o.x + 11.6, o.y + 9.2, 1);
  g = b.gap(8, -1); b.add('seesaw', g.x + 4, g.y - 0.3, { w: 6 });
  o = b.g(9, 0, 0.6, 0); b.check(o, 2); b.add('tumble', o.x + 8, o.y, { a: o.x + 3, b: o.x + 8.5 });
  g = b.gap(18, 0); b.add('peg', g.x + 4.2, g.y + 4.2).add('peg', g.x + 12.8, g.y + 4.4); b.shelf(g.x + 7.6, g.y - 0.2, 2.2); b.add('vulture', g.x + 9, g.y + 8.6); b.eye(g.x + 8.7, g.y - 3, 2); b.shelf(g.x + 7.4, g.y - 3.8, 2.6);
  b.g(18, 0, 1, 0.2);
  return b.done();
}

function thirsty(): Level {
  const b = new B('Thirsty Valley', 4, ALL, 80); let o: At, g: At;
  o = b.g(11, 0, 0.5, 0); b.beads(5, 1.3, 4);
  b.quick(12); b.shelf(o.e + 3, b.y + 1.4, 1.8); b.shelf(o.e + 7.4, b.y + 2, 1.8); b.beads(o.e + 3.4, b.y + 2.4, 2); b.beads(o.e + 7.8, b.y + 3, 2);
  o = b.g(10, 0, 0.6, 0); b.check(o, 2); b.add('scorpion', o.x + 5, o.y, { a: o.x + 3.5, b: o.x + 6 }).add('scorpion', o.x + 8, o.y, { a: o.x + 6.5, b: o.x + 9.4 });
  g = b.quick(10); b.wind(g.x - 1, g.y - 2, 12, 9, -3.4, 4.4, 2.2); b.beads(g.x + 1, g.y + 2, 5, 1.8);
  b.up(3.4); o = b.g(9); b.check(o, 2); b.gate(o.e - 1.2, o.y, 10, 1, o.x + 5, o.y, true); b.add('vulture', o.x + 4, o.y + 7);
  o = b.g(12, 0, -0.8, 0); b.add('tumble', o.x + 11, o.y, { a: o.x + 2, b: o.x + 11.5, v: -4 }); b.add('lump', o.x + 5, o.y + 2.2, { n: 5 }).add('lump', o.x + 6, o.y + 2.2, { n: 3 });
  g = b.gap(4, -3.6); o = b.g(16); b.check(o, 2); b.tunnel(o.x + 4.4, o.y, 8, 2.6); b.add('urchin', o.x + 8, o.y + 3.62, { a: o.x + 5.4, b: o.x + 11.4, h: 1 }); b.eye(o.x + 8.4, o.y + 6.8, 0);
  b.quick(7); b.add('peg', b.x - 3.5, b.y + 4.4);
  o = b.g(8, 0, 0.8, 0); b.check(o, 2); b.power(o.x + 4.4, o.y + 0.4, 'springs');
  b.up(4.1); o = b.g(7); b.beads(o.x + 1, o.y + 1, 5); b.shelf(o.x + 2, o.y + 5.6, 2.6); b.eye(o.x + 3.3, o.y + 6.4, 1);
  g = b.gap(22, -4); b.wind(g.x, g.y - 8, 21, 15, 4.4); b.arc('float', g.x, g.y, 10, 21, -4, 4.4); b.add('vulture', g.x + 11, g.y + 6);
  o = b.g(9, 0, 0.6, 0); b.check(o, 2); b.add('scorpion', o.x + 6, o.y, { a: o.x + 4, b: o.x + 8, v: 2 });
  g = b.quick(8); b.eye(g.x + 4, g.y + 5.2, 2); b.shelf(g.x + 2.8, g.y + 1.8, 2.2);
  b.g(18, 0, 0.9, 0.2);
  return b.done();
}

function worm(): Level {
  const b = new B('The Dune Worm', 4, ALL, 90); let o: At, g: At;
  o = b.g(12, 0, 0.7, 0); b.beads(5, 1.4, 5);
  b.quick(7); o = b.g(9, 0, 0.6, 0); b.add('scorpion', o.x + 5, o.y, { a: o.x + 3, b: o.x + 8, v: 1.8 });
  b.pegs(2, 5.4, 1); b.add('vulture', b.x - 7, b.y + 8.4);
  o = b.g(9); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 8); b.eye(o.x + 7.6, o.y + 0.8, 0);
  g = b.gap(11, 0); b.wind(g.x - 1, g.y - 3, 13, 11, -2.2, 4, 2); b.fallersAt(g.x + 0.9, g.y, 3, 3.2, 2.2);
  o = b.g(15); b.wind(o.x + 3, o.y - 1, 9, 12, -9.6); b.beads(o.x + 4, o.y + 0.8, 7);
  b.up(2.4); o = b.g(9); b.check(o, 2); b.tunnel(o.x + 3.4, o.y, 4.4, 6); b.shelf(o.x + 0.4, o.y + 4, 2); b.eye(o.x + 5.6, o.y + 8.8, 1);
  g = b.gap(9, -2); b.mover(g.x + 0.8, g.y + 1, 2.4, 4.6, -1, 3.8); b.add('tumble', g.x + 14, g.y, { a: g.x + 9.6, b: g.x + 15 });
  o = b.g(8, 0, 0.5, 0); b.check(o, 2);
  b.quick(8); b.eye(o.e + 4, b.y + 5.4, 2); b.shelf(o.e + 3, b.y + 2, 2);
  o = b.g(6);
  b.arena('worm', 30);
  b.g(18, 0, 0.8, 0.2);
  return b.done();
}

function tomb(): Level {
  const b = new B('Down the Tomb', 5, ALL, 75); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  // Straight down through three cracked floors.
  g = b.gap(4); b.box(g.x + 4, g.y - 9, 1.2, 15); for (let i = 0; i < 3; i++) b.add('crack', g.x, g.y - 0.9 - i * 3, { w: 4, h: 0.9 }); for (const y of [1.5, 2.3, 4.5, 5.3]) b.add('bead', g.x + 2, g.y - y); b.hint(o.e - 3, o.y, 'pound');
  b.x = g.x; b.y = g.y - 12; o = b.g(17); b.check(o, 7); b.add('scorpion', o.x + 12, o.y, { a: o.x + 10, b: o.x + 15 }); b.beads(o.x + 8, o.y + 1, 6);
  g = b.gap(8); b.mover(g.x + 0.8, g.y, 2.4, 3.8, 0, 3.4); b.add('cutter', g.x + 4, g.y + 6.4, { w: 4.4, a: 0.9, per: 2.6 });
  o = b.g(12); b.check(o, 2); b.gate(o.e - 1.2, o.y, 10, 1, o.x + 8, o.y, true); b.add('fork', o.x + 5, o.y + 6);
  o = b.g(13); b.tunnel(o.x + 3, o.y, 8, 5); b.shelf(o.x + 0.4, o.y + 4, 1.8); b.eye(o.x + 7, o.y + 7.6, 0);
  g = b.gap(7, 5); b.add('steam', g.x + 3.5, g.y - 6, { w: 3.6, h: 12.5 }); b.col(g.x + 3.5, g.y, 5); b.eye(g.x + 3.5, g.y + 8, 1);
  o = b.g(9); b.check(o, 2); b.add('urchin', o.x + 5, o.y, { a: o.x + 3.4, b: o.x + 8 });
  b.fallers(4, 1.8, 2.9); 
  o = b.g(10); b.add('spikes', o.x + 4, o.y, { w: 3 }); b.beads(o.x + 4, o.y + 2.4, 4); b.add('scorpion', o.x + 8.6, o.y, { a: o.x + 7.8, b: o.x + 9.4 });
  b.pegs(2, 5.4); b.add('cutter', b.x - 7.4, b.y + 9, { w: 3.6, a: 1, per: 2.8 });
  o = b.g(9); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 6);
  g = b.quick(8); b.eye(g.x + 4, g.y + 4.8, 2); b.beads(g.x + 1.5, g.y + 1.8, 4, 1.6);
  b.g(18);
  return b.done();
}

function blades(): Level {
  const b = new B('Swinging Blades', 5, ALL, 80); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  o = b.g(14); b.add('cutter', o.x + 4, o.y + 5.4, { w: 4.4, a: 1, per: 2.6 }).add('cutter', o.x + 10, o.y + 5.4, { w: 4.4, a: 1, per: 2.6, ph: 0.35 }); b.beads(o.x + 6, o.y + 1, 3);
  g = b.gap(12, 1); b.mover(g.x + 0.8, g.y - 0.8, 2.4, 3, 0.4, 3.6); b.mover(g.x + 8.8, g.y - 0.2, 2.4, -2.6, 0.4, 3.6); b.add('cutter', g.x + 6.4, g.y + 6.4, { w: 4, a: 0.8, per: 2.8 });
  o = b.g(9); b.check(o, 2); b.power(o.x + 4, o.y, 'shield'); b.add('scorpion', o.x + 7, o.y, { a: o.x + 5.6, b: o.x + 8.4 });
  b.pegs(3, 5.4, 0, 0.2); b.add('cutter', b.x - 12.4, b.y + 9.2, { w: 3.6, a: 0.9, per: 3 }); b.shelf(b.x - 10.5, b.y - 3, 2.4); b.eye(b.x - 9.3, b.y - 2.2, 0);
  o = b.g(10); b.check(o, 2); b.box(o.x + 5, o.y, 2, 2.4); b.add('spikes', o.x + 7, o.y, { w: 2 });
  b.up(2.4); o = b.g(14); b.box(o.x + 4, o.y + 4.6, 6, 0.8); b.add('steam', o.x + 12, o.y, { w: 2.8, h: 8 }); b.gate(o.e - 1, o.y, 11, 1, o.x + 6, o.y + 5.4, true); b.beads(o.x + 5, o.y + 6.4, 4); b.add('urchin', o.x + 6, o.y, { a: o.x + 4, b: o.x + 9 });
  o = b.g(9); b.check(o, 2); b.add('fork', o.x + 5, o.y + 6).add('fork', o.x + 7.4, o.y + 6);
  g = b.gap(10); b.fallersAt(g.x + 0.9, g.y, 3, 3); b.add('cutter', g.x + 5, g.y + 7, { w: 4.6, a: 0.9, per: 2.6 });
  o = b.g(13); b.check(o, 2); b.tunnel(o.x + 4, o.y, 7, 3); b.add('bounce', o.x + 3, o.y, { v: 23 }); b.eye(o.x + 7.5, o.y + 6.4, 1); b.add('urchin', o.x + 8, o.y + 4.02, { a: o.x + 5, b: o.x + 10, h: 1 });
  g = b.gap(16, 1); b.add('peg', g.x + 4.4, g.y + 4.4).add('peg', g.x + 11.2, g.y + 4.6).add('cutter', g.x + 7.8, g.y + 9.4, { w: 3.4, a: 1, per: 2.4 }); b.eye(g.x + 7.8, g.y - 1.6, 2); b.shelf(g.x + 6.6, g.y - 2.4, 2.4);
  b.g(18);
  return b.done();
}

function sandclock(): Level {
  const b = new B('Sand Clock', 5, ALL, 85); let o: At, g: At;
  o = b.g(11); b.beads(5, 1, 4);
  b.quick(9); b.add('cutter', b.x - 4.5, b.y + 6, { w: 3.6, a: 0.9, per: 2.8 });
  o = b.g(9); b.check(o, 2); b.add('scorpion', o.x + 6, o.y, { a: o.x + 4, b: o.x + 8, v: 2 });
  g = b.gap(7, 5); b.add('steam', g.x + 3.5, g.y - 6, { w: 3.4, h: 12.5 }); b.col(g.x + 3.5, g.y + 0.5, 5);
  o = b.g(11); b.check(o, 2); b.add('burner', o.x + 5, o.y, { per: 2.4, on: 1.1 }).add('burner', o.x + 8, o.y, { per: 2.4, on: 1.1, ph: 0.5 }); b.shelf(o.x + 5, o.y + 3.7, 3); b.eye(o.x + 6.5, o.y + 6.4, 0);
  g = b.quick(12); b.mover(g.x + 4, g.y + 1.6, 2, 4, 1.4, 4); b.beads(g.x + 2, g.y + 3.6, 6, 1.6);
  b.up(-4); o = b.g(16); b.check(o, 2); b.cracked(o.x + 6, o.y, 1.4, 8); b.tunnel(o.x + 9, o.y, 5, 8); 
  g = b.gap(11, 2); b.mover(g.x + 0.8, g.y - 2, 2.2, 0, 4, 4); b.mover(g.x + 4.6, g.y + 2, 2.2, 0, -4, 4); b.mover(g.x + 8.2, g.y - 2, 2.2, 0, 4, 4); b.eye(g.x + 5.7, g.y + 6.4, 1);
  o = b.g(9); b.check(o, 2); b.add('urchin', o.x + 5, o.y, { a: o.x + 3.4, b: o.x + 8 }); b.power(o.x + 3.2, o.y, 'pepper');
  b.quick(6); o = b.g(4); b.quick(6); b.beads(o.x - 5, o.y + 1.8, 3, 1.6); b.beads(o.e + 1, o.y + 1.8, 3, 1.6);
  o = b.g(12); b.check(o, 2); b.gate(o.e - 1.2, o.y, 10, 1, o.x + 7, o.y, true); b.add('fork', o.x + 4.6, o.y + 6); b.add('scorpion', o.x + 9, o.y, { a: o.x + 8, b: o.x + 10.4 });
  b.pegs(3, 5.2, 0, 0.3); b.eye(b.x - 9.4, b.y - 1.6, 2); b.shelf(b.x - 10.6, b.y - 2.4, 2.4);
  b.g(18);
  return b.done();
}

function corridor(): Level {
  const b = new B('Cursed Corridor', 5, ALL, 80); let o: At, g: At;
  o = b.g(14, 0, 0.3, 0); b.beads(6, 1.1, 4); b.hint(9, 0.2, 'boulder'); const at = b.L.ents.length; b.add('chaser', -6, 0, { a: 16, b: 0, v: 5.7 });
  o = b.g(18, 0, 0.6, 0); b.add('crack', o.x + 9, o.y + 0.5, { w: 1.6, h: 2 }); b.beads(o.x + 2, o.y + 1.5, 6);
  g = b.gap(5); b.arc('hop', g.x, g.y, 4, 5);
  o = b.g(15, 0, 0.8, 0.2); b.add('scorpion', o.x + 8, o.y, { a: o.x + 6, b: o.x + 11 }); b.beads(o.x + 2, o.y + 1.6, 5);
  g = b.gap(7); b.arc('double', g.x, g.y, 5, 7);
  b.up(1.6); o = b.g(17, 0, -0.5, 0.3); b.add('crack', o.x + 6, o.y - 0.2, { w: 1.4, h: 1.8 }).add('crack', o.x + 11, o.y - 0.2, { w: 1.4, h: 2.4 }); b.beads(o.x + 8.1, o.y + 1.4, 3);
  g = b.gap(9, 1); b.L.ents[at].b = g.x + 2; b.add('faller', g.x + 3.4, g.y - 0.6, { w: 2.2 });
  o = b.g(11); b.check(o, 4); b.power(o.x + 6.4, o.y, 'springs'); b.shelf(o.x + 7, o.y + 6.8, 3); b.eye(o.x + 8.5, o.y + 7.6, 0);
  b.pegs(3, 5.4, 1, 0.3); b.add('cutter', b.x - 7.2, b.y + 9.4, { w: 3.4, a: 0.9, per: 2.8 });
  o = b.g(15); b.check(o, 2); b.tunnel(o.x + 4, o.y, 4, 6.4); b.cracked(o.x + 10, o.y, 1.4, 7); b.add('urchin', o.x + 13, o.y, { a: o.x + 12, b: o.x + 14.4 });
  g = b.quick(9); b.eye(g.x + 4.5, g.y + 5, 1); b.add('cutter', g.x + 4.5, g.y + 9, { w: 2.6, a: 1.1, per: 2.4 });
  o = b.g(9); b.check(o, 2); b.add('burner', o.x + 5, o.y, { per: 2.2, on: 1 }).add('burner', o.x + 7.2, o.y, { per: 2.2, on: 1, ph: 0.5 });
  g = b.gap(14, 1); b.mover(g.x + 0.8, g.y - 1, 2.2, 4, 1.4, 3.6); b.mover(g.x + 11, g.y - 1, 2.2, -4, 1.4, 3.6); b.eye(g.x + 7, g.y - 3, 2); b.mover(g.x + 6, g.y - 3.8, 2, 0, 2.2, 5);
  b.g(18);
  return b.done();
}

function sphinx(): Level {
  const b = new B('The Sphinx', 5, ALL, 110); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  b.quick(8); b.add('cutter', b.x - 4, b.y + 6.2, { w: 3.6, a: 0.9, per: 2.6 });
  o = b.g(10); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 7); b.add('scorpion', o.x + 8.4, o.y, { a: o.x + 7.4, b: o.x + 9.4 });
  b.pegs(2, 5.6, 2); b.add('steam', b.x - 2.4, b.y - 8, { w: 2.6, h: 12 }); b.eye(b.x - 2.4, b.y + 5, 0);
  o = b.g(13); b.check(o, 2); b.tunnel(o.x + 4, o.y, 6, 6); b.beads(o.x + 1, o.y + 4, 2);
  b.fallers(4, 1.8, 2.9, [0, 0.8, 0.2]); b.eye(b.x - 6.6, b.y + 6.2, 1);
  o = b.g(13); b.check(o, 2); b.gate(o.e - 1.2, o.y, 11, 1, o.x + 8, o.y, true); b.add('fork', o.x + 4.8, o.y + 6); b.add('urchin', o.x + 7, o.y, { a: o.x + 5, b: o.x + 10.6 });
  g = b.gap(8, 4); b.add('bounce', g.x + 4, g.y - 1.6, { v: 23 }); b.shelf(g.x + 2.9, g.y - 1.6, 2.2);
  o = b.g(9); b.check(o, 2); b.shelf(o.x + 4, o.y + 4.4, 3); b.eye(o.x + 5.5, o.y + 7.8, 2); b.add('burner', o.x + 6, o.y, { per: 2.4, on: 1 });
  b.up(-3); o = b.g(5);
  b.arena('sphinx', 32, 9, 4);
  b.g(18);
  return b.done();
}

export const SAND: Level[] = [sunny(), wind(), gulch(), thirsty(), worm(), tomb(), blades(), sandclock(), corridor(), sphinx()];
