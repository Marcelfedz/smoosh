/** The third map: five levels on the jungle floor and five through the ruins. */
import { B, type At } from './builder.ts';
import type { Level } from './sim.ts';

const ALL = [0, 1, 2];

function welcome(): Level {
  const b = new B('Welcome to the Tangle', 6, ALL, 65); let o: At, g: At;
  o = b.g(14, 0, 0.8, 0.2, 0.4); b.beads(6, 1.6, 5);
  o = b.g(12, 0, 0.7, 0); b.hint(o.x + 2, o.y, 'frog'); b.add('frog', o.x + 8, o.y, { a: o.x + 4, b: o.x + 11 });
  g = b.gap(5); b.arc('hop', g.x, g.y, 4, 5);
  o = b.g(8, 0, 0.5, 0); b.check(o, 2); b.hint(o.x + 5, o.y, 'croc');
  b.crocs(3);
  o = b.g(12, 0, 0.9, 0.2); b.check(o, 2); b.add('frog', o.x + 7, o.y, { a: o.x + 4, b: o.x + 11 }); b.shelf(o.x + 6, o.y + 4.2, 3); b.beads(o.x + 6.4, o.y + 5, 3); b.eye(o.x + 7.5, o.y + 7.2, 0);
  b.up(3); o = b.g(9); b.add('bounce', o.x + 7.4, o.y); b.beads(o.x + 2, o.y + 1, 4);
  b.up(5.2); o = b.g(9, 0, 0.5, 0); b.check(o, 2); b.add('buzz', o.x + 6, o.y + 2.4);
  b.pegs(2, 5.2, -1);
  o = b.g(13, 0, 0.8, 0); b.check(o, 2); b.hint(o.x + 4.4, o.y, 'snapper'); b.add('snapper', o.x + 9, o.y);
  g = b.water(10); b.mover(g.x + 0.8, g.y - 0.2, 2.6, 5.6, 0, 4.4); b.beads(g.x + 2, g.y + 1.2, 5, 1.6);
  o = b.g(14); b.check(o, 2); b.tunnel(o.x + 4.6, o.y, 6, 2.6); b.eye(o.x + 7.5, o.y + 4.6, 1); b.add('frog', o.x + 12.4, o.y, { a: o.x + 11.4, b: o.x + 13.4 });
  b.crocs(2, 3.6); b.eye(b.x - 4.2, b.y + 4.8, 2);
  b.g(18, 0, 0.8, 0.2);
  return b.done();
}

function crossing(): Level {
  const b = new B('Crocodile Crossing', 6, ALL, 75); let o: At, g: At;
  o = b.g(12, 0, 0.6, 0); b.beads(5, 1.4, 5);
  b.crocs(4, 3.3, 4.2);
  o = b.g(9, 0, 0.6, 0); b.check(o, 2); b.hint(o.x + 5, o.y, 'fish');
  g = b.water(9, [3, 6]); b.shelf(g.x + 3.8, g.y, 1.8); b.beads(g.x + 4.2, g.y + 1, 2);
  o = b.g(10, 0, 0.7, 0); b.add('snapper', o.x + 6, o.y); b.power(o.x + 2.4, o.y + 0.2, 'pepper');
  b.crocs(3, 4, 4.4, 2.2); b.add('buzz', b.x - 6, b.y + 3.4, { dx: 3 });
  b.up(2.4); o = b.g(9); b.check(o, 2); b.gate(o.e - 1.2, o.y, 10, 1, o.x + 5.4, o.y, true); b.add('frog', o.x + 5, o.y, { a: o.x + 3.6, b: o.x + 7.4 });
  o = b.g(9, 0, -0.6, 0); b.beads(o.x + 1.5, o.y + 1, 5); b.shelf(o.x + 4, o.y + 4.4, 2.6); b.eye(o.x + 5.3, o.y + 7, 0);
  g = b.water(20, [6.5, 13], -2); b.add('peg', g.x + 4.4, g.y + 4.2).add('peg', g.x + 10, g.y + 4).add('peg', g.x + 15.6, g.y + 3.6);
  o = b.g(14); b.check(o, 2); b.tunnel(o.x + 4, o.y, 7, 5); b.shelf(o.x + 0.6, o.y + 4, 1.8); b.eye(o.x + 8, o.y + 7.4, 1);
  b.crocs(2, 3.6, 3.8); o = b.g(4); b.add('frog', o.x + 2, o.y, { a: o.x + 0.6, b: o.x + 3.4 }); b.crocs(3, 3.6, 3.8);
  o = b.g(9, 0, 0.6, 0); b.check(o, 2);
  g = b.water(8, [4]); b.eye(g.x + 4, g.y + 4.8, 2);
  b.g(18, 0, 0.8, 0.2);
  return b.done();
}

function monkeys(): Level {
  const b = new B('Monkey Business', 6, ALL, 80); let o: At, g: At;
  o = b.g(13, 0, 0.6, 0); b.beads(5, 1.4, 4); b.hint(o.x + 9.6, o.y, 'monkey');
  o = b.g(16, 0, 0.8, 0); b.shelf(o.x + 9, o.y + 3, 3); b.add('monkey', o.x + 10.5, o.y + 3, { h: 1 }); b.beads(o.x + 3, o.y + 1.6, 4);
  b.pegs(2, 5.2, 1); b.shelf(b.x - 3.4, b.y + 4.4, 2.4); b.add('monkey', b.x - 2.2, b.y + 4.4, { h: 1 });
  o = b.g(9, 0, 0.5, 0); b.check(o, 2); b.power(o.x + 4.4, o.y + 0.3, 'shield');
  b.up(3); o = b.g(6); b.up(3); o = b.g(10); b.add('monkey', o.x + 8, o.y, { h: 1 }); b.box(o.x + 4, o.y, 1.6, 1.6);
  g = b.gap(12, -4); b.fallersAt(g.x + 0.9, g.y - 0.6, 2, 3); b.beads(g.x + 8, g.y + 0.6, 3);
  o = b.g(13); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 8); b.add('snapper', o.x + 9.6, o.y);
  b.crocs(3); b.shelf(b.x - 6.6, b.y + 4.6, 2.4); b.add('monkey', b.x - 5.4, b.y + 4.6, { h: 1 }); 
  o = b.g(10, 0, 0.7, 0); b.check(o, 2); b.power(o.x + 4, o.y + 0.4, 'springs'); b.shelf(o.x + 6, o.y + 6.6, 2.6); b.eye(o.x + 7.3, o.y + 7.4, 0);
  o = b.g(14); b.tunnel(o.x + 3.6, o.y, 8, 4.4); b.add('monkey', o.x + 9, o.y + 5.42, { h: 1 }); b.eye(o.x + 11, o.y + 7.6, 1); b.shelf(o.x + 0.4, o.y + 3.6, 1.8);
  g = b.gap(16, 1); b.add('peg', g.x + 4.4, g.y + 4.4).add('peg', g.x + 11, g.y + 4.6); b.shelf(g.x + 6.8, g.y - 1, 2.2); b.add('monkey', g.x + 7.9, g.y - 1, { h: 1 }); b.eye(g.x + 7.7, g.y + 7.4, 2);
  b.g(18, 0, 0.8, 0.2);
  return b.done();
}

function canopy(): Level {
  const b = new B('Up the Canopy', 6, ALL, 85); let o: At, g: At;
  o = b.g(12, 0, 0.5, 0); b.beads(5, 1.3, 5);
  // Climb from branch to branch.
  o = b.g(16); b.shelf(o.x + 3, o.y + 2.6, 3).shelf(o.x + 8, o.y + 5, 3).shelf(o.x + 3.4, o.y + 7.4, 3).beads(o.x + 3.6, o.y + 3.5, 3).beads(o.x + 8.6, o.y + 5.9, 3).beads(o.x + 4, o.y + 8.3, 3); b.add('buzz', o.x + 6.4, o.y + 6.4, { dx: 2.6 }); b.shelf(o.x + 10, o.y + 9.4, 4);
  b.up(9.4); o = b.g(10, 0, 0.6, 0); b.check(o, 2); b.add('frog', o.x + 6, o.y, { a: o.x + 4, b: o.x + 9 });
  b.pegs(3, 5.4, 0, 0.3); b.eye(b.x - 9.4, b.y - 1.6, 0); b.shelf(b.x - 10.6, b.y - 2.4, 2.4);
  o = b.g(9); b.check(o, 2); b.add('snapper', o.x + 5.6, o.y);
  g = b.gap(12, 0); b.mover(g.x + 0.8, g.y - 1, 2.4, 0, 4.4, 4); b.mover(g.x + 4.8, g.y + 3.4, 2.4, 0, -4.4, 4); b.mover(g.x + 8.8, g.y - 1, 2.4, 0, 4.4, 4); b.beads(g.x + 5.6, g.y + 4.8, 2); b.eye(g.x + 6, g.y + 7.6, 1);
  o = b.g(12); b.check(o, 2); b.gate(o.e - 1.2, o.y, 10, 1, o.x + 7.6, o.y, true); b.shelf(o.x + 4, o.y + 3.4, 2.4); b.add('monkey', o.x + 5.2, o.y + 3.4, { h: 1 });
  // Down again through the hollow trunk.
  g = b.gap(4); b.box(g.x + 4, g.y - 9, 1.2, 15); for (let i = 0; i < 3; i++) b.add('crack', g.x, g.y - 0.9 - i * 3, { w: 4, h: 0.9 }); for (const y of [1.5, 2.3, 4.5, 5.3]) b.add('bead', g.x + 2, g.y - y);
  b.x = g.x; b.y = g.y - 12; o = b.g(16); b.check(o, 7); b.tunnel(o.x + 9, o.y, 5, 9);
  b.crocs(4, 3.4, 4.4); b.eye(b.x - 7.2, b.y + 5, 2);
  b.g(18, 0, 0.7, 0.2);
  return b.done();
}

function toad(): Level {
  const b = new B('The Big Toad', 6, ALL, 95); let o: At, g: At;
  o = b.g(12, 0, 0.6, 0); b.beads(5, 1.4, 5);
  g = b.water(12, [3.4, 8.6]); b.shelf(g.x + 5, g.y + 0.2, 2.2); b.beads(g.x + 5.4, g.y + 1.2, 2);
  o = b.g(13, 0, 0.6, 0); b.check(o, 2); b.add('frog', o.x + 6, o.y, { a: o.x + 4, b: o.x + 8 }).add('frog', o.x + 10, o.y, { a: o.x + 8.4, b: o.x + 12.4 });
  b.crocs(3, 3.8, 4); b.shelf(b.x - 7, b.y + 4.4, 2.4); b.add('monkey', b.x - 5.8, b.y + 4.4, { h: 1 });
  o = b.g(12); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 8); b.eye(o.x + 8.4, o.y + 0.8, 0); b.add('snapper', o.x + 10, o.y);
  g = b.water(19, [6.6, 12.4]); b.add('peg', g.x + 4.4, g.y + 4.4).add('peg', g.x + 9.6, g.y + 4.6).add('peg', g.x + 14.8, g.y + 4.4); b.eye(g.x + 11.2, g.y + 5.9, 1);
  o = b.g(13); b.check(o, 2); b.tunnel(o.x + 4, o.y, 6, 6); 
  b.up(3.2); o = b.g(9, 0, 0.4, 0); b.add('monkey', o.x + 7.4, o.y, { h: 1 }); b.box(o.x + 3.4, o.y, 1.4, 1.5);
  g = b.gap(8, -3); b.mover(g.x + 0.8, g.y - 0.6, 2.4, 3.6, -1, 3.8); b.eye(g.x + 4, g.y + 4.6, 2);
  o = b.g(6);
  b.arena('toad', 32, 0, 4);
  b.g(18, 0, 0.7, 0.2);
  return b.done();
}

function ruins(): Level {
  const b = new B('Mossy Stones', 7, ALL, 80); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  o = b.g(13); b.box(o.x + 3, o.y, 2, 1.6); b.box(o.x + 5, o.y, 2, 3.2); b.box(o.x + 9, o.y, 2, 2); b.beads(o.x + 3.6, o.y + 2.4, 1); b.beads(o.x + 5.6, o.y + 4, 1); b.add('frog', o.x + 8, o.y, { a: o.x + 7.6, b: o.x + 8.4 });
  b.fallers(4, 1.9, 3, [0, 0.8, 0.2]); b.add('buzz', b.x - 6, b.y + 3.4, { dx: 4 });
  o = b.g(10); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 7); b.add('snapper', o.x + 8.4, o.y);
  b.up(-3); o = b.g(15); b.tunnel(o.x + 4, o.y, 7, 4); b.eye(o.x + 8, o.y + 6.2, 0); b.add('urchin', o.x + 12.6, o.y, { a: o.x + 11.8, b: o.x + 14 });
  g = b.gap(7, 5); b.add('steam', g.x + 3.5, g.y - 6, { w: 3.6, h: 12.5 }); b.col(g.x + 3.5, g.y, 5);
  o = b.g(9); b.check(o, 2); b.shelf(o.x + 4, o.y + 3.4, 2.4); b.add('monkey', o.x + 5.2, o.y + 3.4, { h: 1 });
  g = b.water(11, [5.5], 0); b.add('seesaw', g.x + 5.5, g.y - 0.1, { w: 7 }); b.eye(g.x + 5.5, g.y + 4.8, 1);
  o = b.g(13); b.check(o, 2); b.gate(o.e - 1.2, o.y, 11, 1, o.x + 8, o.y, true); b.add('fork', o.x + 5, o.y + 6); b.add('frog', o.x + 9, o.y, { a: o.x + 7, b: o.x + 11 });
  b.pegs(3, 5.4, 0, 0.2); b.eye(b.x - 9.4, b.y - 1.8, 2); b.shelf(b.x - 10.6, b.y - 2.6, 2.4);
  b.g(18);
  return b.done();
}

function garden(): Level {
  const b = new B('Garden of Teeth', 7, ALL, 85); let o: At, g: At;
  o = b.g(12, 0, 0.4, 0); b.beads(5, 1.2, 4);
  o = b.g(19); b.add('snapper', o.x + 5, o.y).add('snapper', o.x + 12.4, o.y); b.shelf(o.x + 7.6, o.y + 2.8, 2.6); b.beads(o.x + 8, o.y + 3.7, 3);
  g = b.water(10, [2.6, 7.4]); b.shelf(g.x + 4, g.y + 0.2, 2); 
  o = b.g(9); b.check(o, 2); b.power(o.x + 3.6, o.y, 'pepper'); b.add('snapper', o.x + 7.4, o.y);
  o = b.g(12); b.add('snapper', o.x + 3.6, o.y).add('snapper', o.x + 7, o.y).add('snapper', o.x + 10.4, o.y); b.shelf(o.x + 5, o.y + 5, 3); b.eye(o.x + 6.5, o.y + 7.6, 0);
  g = b.gap(12, 2); b.mover(g.x + 0.8, g.y - 0.4, 2.4, 3.4, 1.4, 4); b.mover(g.x + 8.8, g.y + 1, 2.4, -2.6, 0.4, 4); b.beads(g.x + 5, g.y + 3, 3);
  o = b.g(13); b.check(o, 2); b.box(o.x + 4, o.y + 1.02, 5, 6); b.beads(o.x + 4.8, o.y + 0.5, 4); b.gate(o.e - 1.2, o.y, 11, 1, o.x + 10.6, o.y, true);
  b.pegs(2, 5.6); b.add('snapper', b.x - 1.2, b.y - 1, { h: 1 }); 
  o = b.g(9); b.check(o, 2); b.shelf(o.x + 4, o.y + 3.6, 2.4); b.add('monkey', o.x + 5.2, o.y + 3.6, { h: 1 }); b.eye(o.x + 5.2, o.y + 7, 1);
  b.crocs(4, 3.5, 4); b.add('piranha', b.x - 5, b.y - 1.8, { dy: 5, per: 2.8 });
  o = b.g(10, 0, 0.5, 0); b.check(o, 2); b.cracked(o.x + 6, o.y, 1.4, 7);
  g = b.gap(8, 1); b.arc('double', g.x, g.y, 5, 8, 1); b.eye(g.x + 4, g.y + 7.4, 2); b.shelf(g.x + 3, g.y + 3.8, 2);
  b.g(18);
  return b.done();
}

function falls(): Level {
  const b = new B('Leaky Temple', 7, ALL, 90); let o: At, g: At;
  o = b.g(11); b.beads(5, 1, 4);
  g = b.water(16, [5, 11]); b.add('faller', g.x + 1, g.y, { w: 2 }).add('faller', g.x + 7, g.y + 0.4, { w: 2 }).add('faller', g.x + 12.4, g.y, { w: 2 }); b.beads(g.x + 2, g.y + 1.6, 3, 5.6);
  b.up(3); o = b.g(9); b.check(o, 2); b.add('frog', o.x + 6, o.y, { a: o.x + 4, b: o.x + 8.4 });
  b.up(-6); o = b.g(17); b.check(o, 3); b.cracked(o.x + 6, o.y, 1.4, 8); b.tunnel(o.x + 9.4, o.y, 5, 9);
  g = b.gap(8, 6); b.add('steam', g.x + 4, g.y - 6, { w: 3.6, h: 13.5 }); b.col(g.x + 4, g.y + 0.5, 5); b.add('cutter', g.x + 4, g.y + 9.6, { w: 3, a: 1, per: 3 });
  o = b.g(10); b.check(o, 2); b.add('monkey', o.x + 8, o.y, { h: 1 }); b.shelf(o.x + 3, o.y + 4.2, 2.6); b.eye(o.x + 4.3, o.y + 7.4, 0);
  g = b.water(20, [7, 13.4]); b.add('peg', g.x + 4.4, g.y + 4.3).add('peg', g.x + 10, g.y + 4.7).add('peg', g.x + 15.6, g.y + 4.3); b.eye(g.x + 11.6, g.y + 6, 1);
  o = b.g(14); b.check(o, 2); b.box(o.x + 4, o.y + 4.6, 6, 0.8); b.add('steam', o.x + 12, o.y, { w: 2.8, h: 8 }); b.gate(o.e - 1, o.y, 11, 1, o.x + 6, o.y + 5.4, true); b.add('snapper', o.x + 7, o.y);
  b.crocs(2, 3.6, 3.8); o = b.g(5); b.add('burner', o.x + 2.6, o.y, { per: 2.4, on: 1.1 }); b.crocs(2, 3.6, 3.8);
  o = b.g(9); b.check(o, 2); b.power(o.x + 4, o.y, 'springs'); b.shelf(o.x + 5.4, o.y + 6.6, 2.6); b.eye(o.x + 6.7, o.y + 7.4, 2);
  g = b.gap(9, 1); b.fallersAt(g.x + 0.9, g.y, 2, 4);
  b.g(18);
  return b.done();
}

function moonlit(): Level {
  const b = new B('The Long Way Round', 7, ALL, 100); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  b.crocs(3, 3.6, 3.8); b.add('buzz', b.x - 6, b.y + 3, { dx: 4 });
  o = b.g(11); b.check(o, 2); b.add('snapper', o.x + 5, o.y); b.add('frog', o.x + 9, o.y, { a: o.x + 7.4, b: o.x + 10.4 });
  b.pegs(4, 5.2, 2, 0.4); b.add('cutter', b.x - 12, b.y + 9, { w: 3.4, a: 0.9, per: 2.8 });
  o = b.g(9); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 7);
  b.wind(b.x - 1, b.y - 4, 22, 14, 4.6); g = b.gap(20, -2); b.arc('float', g.x, g.y, 9, 20, -2, 4.6); b.add('moth', g.x + 12, g.y + 5.5); b.shelf(g.x + 9, g.y - 4, 2.4); b.eye(g.x + 10.2, g.y - 3.2, 0);
  o = b.g(14); b.check(o, 2); b.tunnel(o.x + 4, o.y, 5, 7); b.gate(o.e - 1.2, o.y, 11, 1, o.x + 11, o.y, true);
  g = b.water(13, [3, 10]); b.mover(g.x + 0.6, g.y, 2.2, 4, 1, 3.8); b.mover(g.x + 10.2, g.y, 2.2, -4, 1, 3.8); b.eye(g.x + 6.5, g.y + 6.4, 1);
  o = b.g(11); b.check(o, 2); b.shelf(o.x + 4, o.y + 3.4, 2.4); b.add('monkey', o.x + 5.2, o.y + 3.4, { h: 1 }); b.add('urchin', o.x + 8, o.y, { a: o.x + 6.4, b: o.x + 10 });
  g = b.gap(8, 4); b.add('bounce', g.x + 4, g.y - 1.6, { v: 24 }); b.shelf(g.x + 2.9, g.y - 1.6, 2.2); b.beads(g.x + 4, g.y + 3, 1);
  o = b.g(9); b.check(o, 2); b.power(o.x + 4, o.y, 'shield'); 
  b.fallers(3, 1.8, 3.2, [0, 0.8]); b.eye(b.x - 5.2, b.y + 6.4, 2);
  b.g(18);
  return b.done();
}

function totem(): Level {
  const b = new B('The Totem', 7, ALL, 130); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  g = b.water(11, [3, 8]); b.add('croc', g.x + 4.2, g.y - 0.2, { w: 2.6, per: 4 });
  o = b.g(12); b.check(o, 2); b.cracked(o.x + 5, o.y, 1.4, 8); b.add('snapper', o.x + 9.4, o.y);
  b.pegs(3, 5.4, 1, 0.3); b.shelf(b.x - 9, b.y + 6.6, 2.4); b.add('monkey', b.x - 7.8, b.y + 6.6, { h: 1 }); 
  o = b.g(13); b.check(o, 2); b.tunnel(o.x + 4, o.y, 6, 5); b.shelf(o.x + 0.6, o.y + 4, 1.8); b.eye(o.x + 7, o.y + 7.4, 0);
  g = b.gap(8, 5); b.add('steam', g.x + 4, g.y - 6, { w: 3.6, h: 12.5 }); b.col(g.x + 4, g.y + 0.5, 4); b.eye(g.x + 4, g.y + 7.6, 1);
  o = b.g(11); b.check(o, 2); b.add('frog', o.x + 5, o.y, { a: o.x + 3.6, b: o.x + 7 }).add('frog', o.x + 8.4, o.y, { a: o.x + 7, b: o.x + 10.4 });
  b.crocs(3, 3.6, 3.8); b.eye(b.x - 5.6, b.y + 4.8, 2);
  o = b.g(12); b.check(o, 2); b.gate(o.e - 1.2, o.y, 11, 1, o.x + 7.6, o.y, true); b.add('fork', o.x + 4.8, o.y + 6);
  o = b.g(6);
  b.arena('totem', 34, 9, 4);
  b.g(18);
  return b.done();
}

export const JUNGLE: Level[] = [welcome(), crossing(), monkeys(), canopy(), toad(), ruins(), garden(), falls(), moonlit(), totem()];
