/**
 * Ten levels, written left to right with a cursor.
 * Reach, in units: Bop jumps 2.6 high and 5 across (4.6 / 8 with the double jump); Noodle 3.4 high and glides about 14;
 * Thud 1.8 high and 3 across, but breaks cracked clay and is the only one heavy enough for the big buttons.
 */
import { POWERS, type Ent, type Kind, type Level } from './sim.ts';

type At = { x: number; y: number; e: number }; // left edge, start height, right edge

class B {
  x = 0; y = 0;
  L: Level;
  gid = 0;
  constructor(name: string, world: Level['world'], heroes: number[], par: number) {
    this.L = { name, world, heroes, start: [3, 0], grounds: [], boxes: [], ents: [], end: 0, par };
  }
  /** Ground: width, then heights relative to the cursor, evenly spaced. */
  g(w: number, ...rel: number[]): At {
    const ys = rel.length ? rel.map((r) => this.y + r) : [this.y];
    this.L.grounds.push({ x0: this.x, x1: this.x + w, ys });
    const r = { x: this.x, y: this.y, e: this.x + w };
    this.x += w; this.y = ys[ys.length - 1];
    return r;
  }
  gap(w: number, dy = 0) { this.x += w; this.y += dy; return { x: this.x - w, y: this.y - dy, e: this.x }; }
  up(dy: number) { this.y += dy; return this; }
  add(k: Kind, x: number, y: number, o: Partial<Ent> = {}) { this.L.ents.push({ k, x, y, ...o }); return this; }
  box(x: number, y: number, w: number, h: number) { this.L.boxes.push({ x, y, w, h }); return this; }
  /** One-way shelf; y is the walking surface. */
  shelf(x: number, y: number, w: number) { this.L.boxes.push({ x, y: y - 0.5, w, h: 0.5, one: true }); return this; }
  beads(x: number, y: number, n: number, dx = 1, arc = 0) {
    for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0; this.add('bead', x + i * dx, y + arc * 4 * u * (1 - u)); }
    return this;
  }
  col(x: number, y: number, n: number) { for (let i = 0; i < n; i++) this.add('bead', x, y + i); return this; }
  eye(x: number, y: number, id: number) { return this.add('eye', x, y, { id }); }
  hint(x: number, y: number, text: string) { return this.add('hint', x, y, { text }); }
  check(a: At, dx: number) { return this.add('check', a.x + dx, a.y); }
  mover(x: number, y: number, w: number, dx: number, dy: number, per: number, ph = 0) { return this.add('mover', x, y, { w, dx, dy, per, ph }); }
  /** A power floating over the ground; it comes back after a while. */
  power(x: number, y: number, k: (typeof POWERS)[number], per = 20) { return this.add('power', x, y + 0.75, { n: POWERS.indexOf(k), per }); }
  /** A wall of cracked clay, stacked in 1.4-high blocks. */
  cracked(x: number, y: number, w: number, n: number) { for (let i = 0; i < n; i++) this.add('crack', x, y + i * 1.4, { w, h: 1.4 }); return this; }
  gate(x: number, y: number, h: number, id: number, bx: number, by: number, heavy = false) { return this.add('gate', x, y, { w: 1, h, id }).add('button', bx, by, { id, heavy }); }
  done(): Level { if (this.L.ents.some((e) => e.k === 'power' && e.n === 2)) for (let i = 0; i < 6; i++) this.add('pellet', 0, -50); const g = this.L.grounds[this.L.grounds.length - 1]; this.add('goal', g.x1 - 7, g.ys[g.ys.length - 1]); this.L.end = g.x1; return this.L; }
}

function first(): Level {
  const b = new B('First Squish', 0, [0], 55); let o: At;
  o = b.g(15, 0, 0, 0.6, 0); b.hint(4, 0, 'move'); b.beads(8, 1, 4);
  o = b.g(10, 0, 0.4, 0); b.up(1.6); b.hint(o.x + 3, o.y, 'jump');
  o = b.g(12, 0, 0, 0.5, 0); b.beads(o.x + 2, o.y + 1, 3); b.add('slug', o.x + 8, o.y, { a: o.x + 4, b: o.x + 11 });
  let g = b.gap(3.5); b.beads(g.x - 0.4, g.y + 1.8, 4, 1.4, 0.9);
  o = b.g(13); b.add('lump', o.x + 4, o.y + 2.7, { n: 3 }).add('lump', o.x + 5, o.y + 2.7).add('lump', o.x + 6, o.y + 2.7, { n: 3 }); b.add('slug', o.x + 9, o.y, { a: o.x + 7, b: o.x + 12 });
  b.up(3.6);
  b.hint(o.e - 3, o.y, 'double'); b.col(o.e - 1.4, o.y + 1.5, 3);
  o = b.g(9); b.check(o, 2); b.beads(o.x + 4, o.y + 1, 4); b.power(o.x + 5, o.y, 'springs'); b.hint(o.x + 4, o.y, 'springs'); b.beads(o.x + 4.4, o.y + 6.4, 5, 1, 0.8); b.beads(o.x + 5.4, o.y + 8, 3);
  // First secret: the tunnel under the hill, only Bop fits.
  g = b.gap(6.5, -3); b.beads(g.x, g.y + 2, 5, 1.6, 1.5);
  o = b.g(20, 0, 0, 0); b.box(o.x + 6, o.y + 1.02, 9, 2.4); b.beads(o.x + 7, o.y + 0.5, 7); b.eye(o.x + 10.5, o.y + 4.6, 0); b.hint(o.x + 2.5, o.y, 'tunnel');
  b.add('slug', o.x + 17, o.y, { a: o.x + 15.6, b: o.x + 19 });
  g = b.gap(8); b.mover(g.x + 0.5, g.y, 3, 4, 0, 4.2); b.beads(g.x + 2, g.y + 1.2, 4, 1.4);
  o = b.g(16, 0, 1.4, 0, 1); b.check(o, 1.5); b.add('buzz', o.x + 7, o.y + 2.8); b.add('slug', o.x + 11, o.y, { a: o.x + 8, b: o.x + 14 });
  b.add('bounce', o.e - 1.6, b.y); b.shelf(o.e + 1, b.y + 6.2, 5); b.beads(o.e + 1.5, b.y + 7.2, 4); b.shelf(o.e + 9.5, b.y + 9.4, 3); b.eye(o.e + 11, b.y + 10.3, 1); b.hint(o.e - 4, b.y, 'mushroom');
  g = b.gap(4);
  o = b.g(9, 0, 0.5, 0); b.add('slug', o.x + 5, o.y); b.add('buzz', o.e + 1.5, o.y + 2.2, { dx: 1.2 });
  g = b.gap(3.4, 1);
  o = b.g(14, 0, 0.8, 1.6, 0.4); b.beads(o.x + 3, o.y + 2.4, 6); b.add('seesaw', o.e + 5, b.y + 0.2, { w: 7 });
  g = b.gap(10, 0.6); b.beads(g.x + 2.5, g.y + 2, 6);
  o = b.g(8); b.check(o, 2); b.up(2.2); b.shelf(o.x + 1, o.y + 4.4, 3); b.eye(o.x - 5, o.y + 7.4, 2);
  o = b.g(10, 0, -0.4, 0); b.add('slug', o.x + 4, o.y, { a: o.x + 2, b: o.x + 8 }); b.add('slug', o.x + 7, o.y, { a: o.x + 2, b: o.x + 8, v: 2.1 });
  g = b.gap(5); b.beads(g.x, g.y + 1.8, 5, 1.2, 1.2);
  b.g(18, 0, 0.6, 0);
  return b.done();
}

function long(): Level {
  const b = new B('Long Story', 0, [0], 75); let o: At, g: At;
  o = b.g(13, 0, 0.8, 0.2); b.beads(7, 1.8, 4);
  o = b.g(12, 0, 0, 0); b.add('pick', o.x + 6, o.y, { n: 1 }); b.hint(o.x + 9.5, o.y, 'noodle');
  b.up(3); // Noodle's high jump
  o = b.g(9); b.beads(o.x + 2, o.y + 1, 5);
  g = b.gap(12, -1); b.beads(g.x, g.y + 3, 9, 1.5, 0.8); b.hint(o.e - 2, o.y, 'glide');
  o = b.g(12, 0, 0.5, 0); b.check(o, 2); b.add('buzz', o.x + 8, o.y + 2.2); b.hint(o.e - 3, b.y, 'swing');
  g = b.gap(9, 0); b.add('peg', g.x + 4, g.y + 4.4); b.beads(g.x + 2.2, g.y + 2, 4, 1.2, -0.6);
  o = b.g(9); b.add('slug', o.x + 5, o.y); b.box(o.x + 2.4, o.y + 3.4, 4, 0.8); b.beads(o.x + 2.9, o.y + 5, 4); b.eye(o.x + 4.4, o.y + 7.2, 0);
  g = b.gap(17, 1); b.add('peg', g.x + 4, g.y + 4.6).add('peg', g.x + 9, g.y + 5.2).add('peg', g.x + 14, g.y + 5.8); b.beads(g.x + 5.3, g.y + 4.8, 3, 1, 0.5); b.beads(g.x + 10.3, g.y + 5.4, 3, 1, 0.5);
  o = b.g(8, 0, 0.3, 0); b.check(o, 2); b.power(o.x + 3.4, o.y, 'shield'); b.hint(o.x + 2.6, o.y, 'shield');
  // Back to Bop: a tunnel through the hill.
  b.hint(o.x + 5, o.y, 'swap');
  o = b.g(18); b.box(o.x + 3, o.y + 1.05, 11, 6.5); b.beads(o.x + 4, o.y + 0.5, 9); b.add('slug', o.x + 9, o.y, { a: o.x + 5, b: o.x + 12, v: 1.2 }); 
  g = b.gap(7, 1); b.beads(g.x, g.y + 2.4, 5, 1.6, 1.4);
  o = b.g(7); b.add('buzz', o.x + 3.5, o.y + 2, { dx: 2 });
  b.up(4.2); b.shelf(o.x - 1.5, o.y + 3.2, 3); b.eye(o.x - 5.5, o.y + 5.8, 1);
  o = b.g(12, 0, 0.9, 0.2); b.check(o, 2); b.add('slug', o.x + 6, o.y); b.add('slug', o.x + 9, o.y, { a: o.x + 5, b: o.x + 11 });
  g = b.gap(10); b.mover(g.x + 1, g.y - 0.5, 2.6, 0, 3.5, 4); b.mover(g.x + 6, g.y + 2.5, 2.6, 0, -3.5, 4); b.col(g.x + 2.3, g.y + 1, 3); b.col(g.x + 7.3, g.y + 1, 3);
  o = b.g(9, 0, 0, 1); b.add('lump', o.x + 3, o.y + 3.2, { n: 4 }).add('lump', o.x + 4, o.y + 3.2); 
  // Third secret: a cracked cellar, for when Thud is around.
  g = b.gap(3, -4); 
  o = b.g(15, 0, 0, 0); b.box(o.x + 6, o.y + 1.4, 9, 2.6); b.cracked(o.x + 5.8, o.y, 1.2, 1); b.hint(o.x + 4.3, o.y, 'later'); b.eye(o.x + 11, o.y + 0.7, 2); b.beads(o.x + 8, o.y + 0.5, 2); b.add('bounce', o.x + 2.5, o.y);
  b.up(4); 
  o = b.g(10, 0, 0.5, 0); b.beads(o.x + 2, o.y + 1.3, 6); b.add('buzz', o.x + 6, o.y + 2.6);
  g = b.gap(14, 0); b.add('peg', g.x + 4.6, g.y + 4.4); b.beads(g.x + 6.4, g.y + 5, 5, 1.2, 0.4);
  b.g(17, 0, 0.6, 0);
  return b.done();
}

function gulpo(): Level {
  const b = new B('King Gulpo', 0, [0, 1], 80); let o: At, g: At;
  o = b.g(12, 0, 0.4, 0); b.beads(6, 1.3, 4);
  g = b.gap(3); b.add('faller', g.x + 0.3, g.y, { w: 2.2 });
  o = b.g(4); g = b.gap(9); for (let i = 0; i < 3; i++) b.add('faller', g.x + 0.6 + i * 2.9, g.y + i * 0.5, { w: 2 }); b.beads(g.x + 1.6, g.y + 1.5, 3, 2.9);
  b.up(1);
  o = b.g(11, 0, 0.6, 0); b.add('slug', o.x + 4, o.y).add('slug', o.x + 7, o.y, { v: 2.4, a: o.x + 3, b: o.x + 10 }); b.power(o.x + 1.6, o.y, 'pepper'); b.hint(o.x + 1, o.y, 'pepper');
  o = b.g(9, 0, 2, 3.5); b.add('spikes', o.e, o.y + 2.4, { w: 3.4 });
  g = { ...b.gap(0) }; o = b.up(-1.1).g(3.4); b.up(1.1); b.beads(o.x - 0.2, o.y + 3.6, 4, 1.2, 0.8);
  o = b.g(8); b.check(o, 2.2); 
  g = b.gap(18, -1); b.add('peg', g.x + 4, g.y + 4.4); b.shelf(g.x + 7.5, g.y, 3.2); b.add('buzz', g.x + 9, g.y + 2.4, { dx: 1.4 }); b.add('peg', g.x + 14, g.y + 4.4); b.eye(g.x + 9.1, g.y + 6.6, 0);
  o = b.g(14); b.box(o.x + 5, o.y + 1.05, 6, 1); b.shelf(o.x + 6, o.y + 4.8, 4); b.beads(o.x + 5.5, o.y + 0.5, 5); b.add('urchin', o.x + 8, o.y + 2.05, { a: o.x + 5.8, b: o.x + 10.2, h: 1 }); b.eye(o.x + 8, o.y + 5.6, 1);
  g = b.gap(9, 1.5); b.add('seesaw', g.x + 4.5, g.y + 0.4, { w: 6.5 });
  o = b.g(9, 0, 0.4, 0); b.check(o, 2); b.add('egg', o.x + 6.5, o.y, { a: o.x + 4, b: o.x + 8.5 }); b.power(o.x + 3, o.y, 'shield');
  g = b.gap(13, 0); b.mover(g.x + 1, g.y, 2.4, 3.6, 0, 3.6); b.mover(g.x + 9.6, g.y, 2.4, -2.4, 2, 3.6, 0.25); b.add('buzz', g.x + 6.5, g.y + 3, { dx: 3 }); b.eye(g.x + 6.5, g.y - 2.2, 2); b.shelf(g.x + 5.6, g.y - 3, 1.8);
  o = b.g(7); b.beads(o.x + 1.5, o.y + 1, 4);
  // Arena
  o = b.g(26); b.check(o, 0.5); b.up(0); b.hint(o.x + 1, o.y, 'gulpo'); b.power(o.x + 13, o.y, 'shield', 25);
  b.add('gulpo', o.x + 19, o.y, { a: o.x + 2, b: o.x + 25, id: 0 }); b.shelf(o.x + 6, o.y + 3, 3.4); b.shelf(o.x + 16.5, o.y + 3, 3.4); b.beads(o.x + 6.6, o.y + 3.7, 3); b.beads(o.x + 17.1, o.y + 3.7, 3);
  b.add('gate', o.e, o.y, { w: 1.2, h: 9, id: 0 });
  b.g(18, 0, 0.5, 0);
  return b.done();
}

function counter(): Level {
  const b = new B('Kitchen Counter', 1, [0, 1], 80); let o: At, g: At;
  o = b.g(13); b.beads(6, 1, 5);
  o = b.g(13); b.add('pick', o.x + 4, o.y, { n: 2 }); b.hint(o.x + 6.5, o.y, 'thud'); b.cracked(o.x + 10, o.y, 1.4, 5);
  o = b.g(12); b.beads(o.x + 1, o.y + 1, 4); b.add('egg', o.x + 7, o.y, { a: o.x + 4, b: o.x + 11 });
  // Pound through the lid: the way on is below.
  b.add('crack', o.e, o.y - 0.9, { w: 3.2, h: 0.9 }); b.hint(o.e - 3, o.y, 'pound');
  b.box(o.e + 3.2, o.y - 0.9, 3, 9); 
  b.up(-5); o = b.g(20); b.box(o.x + 3.2, o.y + 3.4, 12.8, 0.72); b.check(o, 5); b.beads(o.x + 7, o.y + 1, 5); b.add('urchin', o.x + 12, o.y, { a: o.x + 8, b: o.x + 15 });
  b.eye(o.x + 13, o.y + 5.1, 0); b.shelf(o.e - 3.2, o.y + 2, 2.6);
  b.up(2); o = b.g(10); b.add('fork', o.x + 3.5, o.y + 6).add('fork', o.x + 6.5, o.y + 6); b.beads(o.x + 2, o.y + 1, 6);
  g = b.gap(5, 1); 
  o = b.g(13); b.check(o, 1.5); b.gate(o.e - 1.2, o.y, 10, 1, o.x + 5, o.y, true); b.hint(o.x + 3, o.y, 'heavy'); b.add('egg', o.x + 9, o.y, { a: o.x + 7, b: o.x + 11 });
  o = b.g(9); b.add('burner', o.x + 4, o.y, { per: 2.8, on: 1.2 }); b.add('burner', o.x + 7, o.y, { per: 2.8, on: 1.2, ph: 0.5 });
  g = b.gap(8); b.mover(g.x + 0.8, g.y, 2.6, 3.6, 0, 3.8); b.beads(g.x + 2, g.y + 1.3, 4, 1.4);
  o = b.g(14, 0); b.check(o, 1.5); b.box(o.x + 5, o.y, 2.4, 2.6); b.box(o.x + 7.4, o.y, 2.4, 5.2); b.add('egg', o.x + 12, o.y, { a: o.x + 10.6, b: o.x + 13.4 }); b.beads(o.x + 7.8, o.y + 6.2, 3, 0.8); b.shelf(o.x + 12, o.y + 7.2, 3); b.eye(o.x + 13.5, o.y + 8, 1); b.power(o.x + 3.2, o.y, 'springs'); b.beads(o.x + 2, o.y + 6.6, 4);
  g = b.gap(12, 1); b.add('peg', g.x + 4.2, g.y + 4.6).add('peg', g.x + 9.2, g.y + 5);
  o = b.g(9); b.add('crack', o.x + 3, o.y + 2.6, { w: 1.4, h: 1.4 }).add('lump', o.x + 4.4, o.y + 2.6, { n: 5, w: 1.4, h: 1.4 }); b.add('fork', o.x + 7.5, o.y + 6.4);
  g = b.gap(3.4, -3.4);
  o = b.g(16); b.box(o.x + 4, o.y + 1.02, 7, 5); b.beads(o.x + 5, o.y + 0.5, 6); b.add('slug', o.x + 8, o.y, { a: o.x + 5, b: o.x + 13, v: 1.4 }); b.hint(o.x + 2.6, o.y, 'swap'); b.shelf(o.x, o.y + 5, 2); b.eye(o.x + 7.5, o.y + 7.4, 2);
  b.up(1.6);
  b.g(17);
  return b.done();
}

function steam(): Level {
  const b = new B('Full Steam', 1, [0, 1, 2], 85); let o: At, g: At;
  o = b.g(12); b.beads(6, 1, 4); b.hint(9.5, 0, 'steam');
  g = b.gap(6, 5); b.add('steam', g.x + 3, g.y - 3, { w: 3.4, h: 10 }); b.col(g.x + 3, g.y + 2, 5);
  o = b.g(9); b.add('egg', o.x + 5, o.y); 
  g = b.gap(16, 0); b.add('steam', g.x + 5, g.y - 4, { w: 3, h: 8 }).add('steam', g.x + 11.5, g.y - 4, { w: 3, h: 9 }); b.beads(g.x + 2, g.y + 3, 10, 1.4, 0.8); b.eye(g.x + 11.5, g.y + 6.6, 0);
  o = b.g(11); b.check(o, 2); b.add('burner', o.x + 5, o.y, { per: 2.6, on: 1.2 }).add('burner', o.x + 8, o.y, { per: 2.6, on: 1.2, ph: 0.35 });
  b.up(-3.5); o = b.g(8); b.add('crack', o.x + 4.4, o.y, { w: 1.3, h: 1.4 }).add('crack', o.x + 4.4, o.y + 1.4, { w: 1.3, h: 1.4 }).add('crack', o.x + 4.4, o.y + 2.8, { w: 1.3, h: 1.4 }).add('crack', o.x + 4.4, o.y + 4.2, { w: 1.3, h: 1.4 }).add('crack', o.x + 4.4, o.y + 5.6, { w: 1.3, h: 1.4 }).add('crack', o.x + 4.4, o.y + 7, { w: 1.3, h: 1.4 });
  o = b.g(14); b.beads(o.x + 1, o.y + 1, 4); b.add('fork', o.x + 5, o.y + 6).add('fork', o.x + 8, o.y + 6).add('fork', o.x + 11, o.y + 6); 
  g = b.gap(9, 1); b.add('faller', g.x + 0.8, g.y, { w: 2 }).add('faller', g.x + 3.6, g.y + 0.6, { w: 2 }).add('faller', g.x + 6.4, g.y + 1, { w: 2 }); b.beads(g.x + 1.8, g.y + 1.8, 3, 2.8);
  o = b.g(9); b.check(o, 2); b.add('egg', o.x + 5, o.y, { a: o.x + 3.5, b: o.x + 8 }); b.power(o.x + 3, o.y, 'pepper');
  // Button upstairs, gate downstairs.
  o = b.g(18); b.box(o.x + 3, o.y + 5.6, 6, 0.8); b.add('steam', o.x + 11.5, o.y, { w: 3, h: 9.5 }); b.gate(o.e - 2, o.y, 12, 1, o.x + 5, o.y + 6.4, true); b.beads(o.x + 6.2, o.y + 7.3, 3); b.add('urchin', o.x + 6, o.y, { a: o.x + 3, b: o.x + 9 });
  g = b.gap(7); b.add('cutter', g.x + 3.5, g.y + 6, { w: 4.4, a: 0.9, per: 2.6 }); b.shelf(g.x + 2.4, g.y, 2.2);
  o = b.g(9); b.check(o, 2); b.box(o.x + 5, o.y, 1.6, 3); b.add('buzz', o.x + 6, o.y + 4.6, { dx: 2.4 }); b.power(o.x + 3.4, o.y, 'shield');
  g = b.gap(20, 2); b.add('steam', g.x + 4, g.y - 6, { w: 2.6, h: 9 }).add('peg', g.x + 9, g.y + 5.2).add('steam', g.x + 15, g.y - 6, { w: 2.6, h: 9.5 }); b.add('buzz', g.x + 12, g.y + 3, { dx: 1.5 }); b.eye(g.x + 9, g.y - 2.4, 1); b.shelf(g.x + 8, g.y - 3.2, 2.2); b.beads(g.x + 10.5, g.y + 5, 4, 1, 0.5);
  o = b.g(12); b.check(o, 1.5); b.box(o.x + 4, o.y + 1.02, 6, 1.6); b.beads(o.x + 5, o.y + 0.5, 5); b.add('egg', o.x + 7, o.y + 2.62 - 2.62, { a: o.x + 10.4, b: o.x + 11.6 });
  g = b.gap(7, 0); b.beads(g.x, g.y + 2.2, 5, 1.6, 1.2); b.shelf(g.x + 1, g.y + 6.6, 2.4); b.eye(g.x + 2.2, g.y + 7.4, 2);
  b.g(17);
  return b.done();
}

function toaster(): Level {
  const b = new B('The Toastmaster', 1, [0, 1, 2], 90); let o: At, g: At;
  o = b.g(11); b.beads(5, 1, 5);
  o = b.g(12); b.add('burner', o.x + 2, o.y, { per: 2.4, on: 1.1 }).add('burner', o.x + 5, o.y, { per: 2.4, on: 1.1, ph: 0.33 }).add('burner', o.x + 8, o.y, { per: 2.4, on: 1.1, ph: 0.66 });
  g = b.gap(12, 2); b.add('cutter', g.x + 3, g.y + 6, { w: 4.6, a: 0.8, per: 2.4 }).add('cutter', g.x + 9, g.y + 6, { w: 4.6, a: 0.8, per: 2.4, ph: 0.5 }); b.mover(g.x + 0.6, g.y - 1, 2.6, 8, 0.6, 6.5); b.beads(g.x + 2, g.y + 1, 7, 1.3);
  o = b.g(8); b.check(o, 2); b.add('egg', o.x + 5.5, o.y, { a: o.x + 4, b: o.x + 7.4 }); b.power(o.x + 3, o.y, 'pepper');
  b.up(5); b.add('steam', o.e - 1.5, o.y, { w: 2.6, h: 8 }); 
  o = b.g(10); b.box(o.x + 4, o.y + 1.02, 5.8, 7); b.beads(o.x + 4.6, o.y + 0.5, 5); 
  o = b.g(9); b.cracked(o.x + 4, o.y, 1.4, 4); b.add('urchin', o.x + 7, o.y, { a: o.x + 6, b: o.x + 8.6 });
  g = b.gap(9, -3); b.add('steam', g.x + 4.5, g.y - 4, { w: 3, h: 11 }); b.eye(g.x + 4.5, g.y + 8, 0);
  o = b.g(14); b.check(o, 2); b.gate(o.e - 1.2, o.y, 11, 1, o.x + 8, o.y - 2.9 + 2.9, true); b.add('fork', o.x + 6, o.y + 6).add('fork', o.x + 10, o.y + 6); b.shelf(o.x + 3, o.y + 4, 2.4); b.eye(o.x + 4.2, o.y + 7.6, 1);
  g = b.gap(14, 0); b.add('peg', g.x + 4, g.y + 4.4).add('cutter', g.x + 7, g.y + 8, { w: 4, a: 0.9, per: 2.8 }).add('peg', g.x + 10, g.y + 4.4); b.eye(g.x + 7, g.y - 1.2, 2); b.shelf(g.x + 6, g.y - 2, 2);
  o = b.g(8); b.beads(o.x + 2, o.y + 1, 5);
  o = b.g(27); b.check(o, 0.5); b.hint(o.x + 2, o.y, 'toaster'); b.power(o.x + 5, o.y, 'shield', 25);
  b.add('toaster', o.x + 14.5, o.y, { a: o.x + 3, b: o.x + 26, id: 0 }); for (let i = 0; i < 7; i++) b.add('toast', o.x + 14.5, o.y + 2.7);
  b.shelf(o.x + 6.4, o.y + 2.2, 2.6); b.shelf(o.x + 20, o.y + 2.2, 2.6);
  b.add('gate', o.e, o.y, { w: 1.2, h: 10, id: 0 });
  b.g(17);
  return b.done();
}

function moon(): Level {
  const b = new B('Paper Moon', 2, [0, 1, 2], 90); let o: At, g: At;
  o = b.g(12, 0, 0.6, 0.2); b.beads(6, 1.6, 4);
  o = b.g(10, 0, 1, 0.4); b.add('moth', o.x + 7, o.y + 4);
  g = b.gap(14, 1); for (let i = 0; i < 4; i++) b.add('faller', g.x + 1 + i * 3.3, g.y + [0, 0.8, 0.2, 0.9][i], { w: 1.9 }); b.beads(g.x + 2, g.y + 2, 4, 3.3); b.eye(g.x + 6.8, g.y + 5.4, 0);
  o = b.g(11, 0, -0.5, 0.5); b.check(o, 2); b.add('urchin', o.x + 6, o.y, { a: o.x + 4, b: o.x + 10 }); b.add('moth', o.x + 9, o.y + 5); b.power(o.x + 3.2, o.y - 0.2, 'pepper');
  b.up(2.4); o = b.g(5); b.up(2.4); o = b.g(5); b.up(2.4); o = b.g(9); b.beads(o.x + 2, o.y + 1, 5); b.add('urchin', o.x + 6, o.y, { a: o.x + 4, b: o.x + 8 });
  g = b.gap(20, -5); for (let i = 0; i < 6; i++) b.add('bead', g.x + 2 + i * 1.6, g.y + 3.4 - i * 0.5); b.beads(g.x + 14, g.y + 2, 4, 1.3, 0.6); b.add('moth', g.x + 9, g.y + 5.5).add('peg', g.x + 12, g.y + 1.6);
  o = b.g(10, 0, 0.6, 0); b.check(o, 2); b.add('crack', o.x + 5, o.y + 0.5, { w: 1.4, h: 1.2 }); b.cracked(o.x + 5, o.y + 1.7, 1.4, 8); b.power(o.x + 8, o.y, 'springs');
  g = b.gap(11); b.mover(g.x + 0.6, g.y, 2.2, 0, 4, 4.4); b.mover(g.x + 4.4, g.y + 4, 2.2, 0, -4, 4.4); b.mover(g.x + 8.2, g.y, 2.2, 0, 4, 4.4); b.col(g.x + 5.5, g.y + 1, 4);
  b.up(3); o = b.g(12, 0, 0.4, 0); b.add('urchin', o.x + 4, o.y, { a: o.x + 3, b: o.x + 7 }).add('urchin', o.x + 8, o.y, { a: o.x + 6, b: o.x + 11 }); b.shelf(o.x + 4, o.y + 3, 4); b.eye(o.x + 9.6, o.y + 7, 1);
  g = b.gap(7, -2); b.add('cutter', g.x + 3.5, g.y + 8, { w: 5, a: 0.8, per: 2.8 });
  o = b.g(15, 0, 0, 0); b.check(o, 2); b.box(o.x + 5, o.y + 1.02, 8, 3); b.beads(o.x + 6, o.y + 0.5, 7); b.add('spikes', o.x + 7, o.y + 4.02, { w: 4 }); b.hint(o.x + 3, o.y, 'swap'); b.power(o.x + 3.4, o.y, 'shield');
  g = b.gap(13, 1); b.add('seesaw', g.x + 4, g.y - 0.6, { w: 6 }); b.add('peg', g.x + 8.8, g.y + 3.6); b.add('moth', g.x + 11, g.y + 6); b.shelf(g.x + 12, g.y + 7.2, 2.4); b.eye(g.x + 13.2, g.y + 8, 2);
  o = b.g(9, 0, 0.5, 0); b.beads(o.x + 2, o.y + 1.4, 5);
  b.g(17, 0, 0.8, 0);
  return b.done();
}

function clock(): Level {
  const b = new B('Tick Tock Sky', 2, [0, 1, 2], 95); let o: At, g: At;
  o = b.g(11); b.beads(5, 1, 4);
  g = b.gap(18, 2); b.mover(g.x + 0.8, g.y - 2, 2.6, 4, 1, 4); b.mover(g.x + 9.5, g.y - 1, 2.6, -2, 2, 4, 0.5); b.mover(g.x + 13, g.y, 2.6, 2, 0, 3); b.add('buzz', g.x + 9, g.y + 3.6, { dx: 4 }); b.beads(g.x + 2, g.y + 1, 10, 1.5);
  o = b.g(7); b.check(o, 2); b.add('urchin', o.x + 5, o.y, { a: o.x + 3.6, b: o.x + 6.4 }); b.power(o.x + 3, o.y, 'springs');
  g = b.gap(24, 3); for (let i = 0; i < 4; i++) b.add('peg', g.x + 4 + i * 5.2, g.y + 2 + i * 0.7); b.add('cutter', g.x + 11.8, g.y + 8.6, { w: 4, a: 1, per: 2.6 }); b.beads(g.x + 5.6, g.y + 2.4, 3, 1, 0.5); b.beads(g.x + 16, g.y + 3.8, 3, 1, 0.5); b.shelf(g.x + 11, g.y - 4, 3); b.eye(g.x + 12.5, g.y - 3.2, 0);
  o = b.g(9); b.check(o, 2); b.add('moth', o.x + 7, o.y + 4.4);
  // Drop shaft with cracked floors: Thud goes straight down.
  g = b.gap(4, 0); b.box(g.x + 4, g.y - 9, 1.2, 14.5); for (let i = 0; i < 3; i++) b.add('crack', g.x, g.y - 0.9 - i * 3, { w: 4, h: 0.9 }); b.col(g.x + 2, g.y - 2, 2); b.col(g.x + 2, g.y - 5, 2);
  b.x = g.x; b.y = g.y - 12; o = b.g(18); b.check(o, 7); b.add('urchin', o.x + 11, o.y, { a: o.x + 9, b: o.x + 16 }); b.beads(o.x + 8, o.y + 1, 6); b.power(o.x + 8.2, o.y, 'pepper');
  g = b.gap(6, 5); b.add('steam', g.x + 3, g.y - 7, { w: 3.6, h: 13 }); b.col(g.x + 3, g.y, 5); b.eye(g.x + 3, g.y + 7.4, 1);
  o = b.g(10); b.add('urchin', o.x + 5, o.y, { a: o.x + 3, b: o.x + 9, v: 1.6 }); b.add('moth', o.x + 7, o.y + 5);
  g = b.gap(12); b.add('faller', g.x + 1, g.y, { w: 1.7 }).add('faller', g.x + 5, g.y + 0.8, { w: 1.7 }).add('faller', g.x + 9, g.y + 0.4, { w: 1.7 }).add('cutter', g.x + 3.8, g.y + 7, { w: 4.6, a: 0.8, per: 2.4 }).add('cutter', g.x + 7.8, g.y + 7, { w: 4.6, a: 0.8, per: 2.4, ph: 0.5 });
  o = b.g(15); b.check(o, 2); b.box(o.x + 5, o.y + 1.02, 4, 6); b.gate(o.e - 1.3, o.y, 12, 1, o.x + 11.5, o.y, true); b.add('moth', o.x + 11, o.y + 5); b.beads(o.x + 5.6, o.y + 0.5, 4);
  g = b.gap(16, 0); b.add('bounce', g.x + 3, g.y - 1.2, { v: 20 }).add('bounce', g.x + 8, g.y - 1.2, { v: 20 }).add('bounce', g.x + 13, g.y - 1.2, { v: 20 }); b.shelf(g.x + 2, g.y - 1.2, 2); b.shelf(g.x + 7, g.y - 1.2, 2); b.shelf(g.x + 12, g.y - 1.2, 2); b.beads(g.x + 3, g.y + 4, 3, 5); b.eye(g.x + 8, g.y + 6.8, 2);
  b.g(18);
  return b.done();
}

function chase(): Level {
  const b = new B('Rolling, Rolling', 2, [0, 1, 2], 85); let o: At, g: At;
  o = b.g(14, 0, 0.4, 0); b.beads(6, 1.2, 4); b.hint(9, 0.3, 'chase');
  b.add('chaser', -6, 0, { a: 16, b: 82, v: 5.6 });
  o = b.g(20, 0, 0.8, 0, 0.6); b.beads(o.x + 3, o.y + 1.6, 12, 1.3); b.add('urchin', o.x + 13, o.y, { a: o.x + 11, b: o.x + 15 });
  g = b.gap(4); b.beads(g.x, g.y + 2, 4, 1.3, 0.8);
  o = b.g(14, 0, 1, 0.4); b.add('crack', o.x + 9, o.y, { w: 1.6, h: 2.6 }); b.beads(o.x + 2, o.y + 1.6, 5);
  g = b.gap(6.5); b.beads(g.x, g.y + 2.4, 5, 1.5, 1.2);
  o = b.g(20, 0, -0.6, 0.4, 0); b.add('slug', o.x + 6, o.y, { a: o.x + 4, b: o.x + 9 }).add('slug', o.x + 14, o.y, { a: o.x + 11, b: o.x + 17 }); b.beads(o.x + 3, o.y + 1.4, 12, 1.3);
  g = b.gap(9, 1.4); b.add('faller', g.x + 3.4, g.y - 0.6, { w: 2.2 });
  o = b.g(12, 0, 0.5, 0); b.check(o, 4); b.eye(o.x + 9, o.y + 4.4, 0); b.power(o.x + 6, o.y + 0.5, 'pepper');
  g = b.gap(15, 2); b.add('peg', g.x + 4, g.y + 3).add('peg', g.x + 9.5, g.y + 3.8); b.add('moth', g.x + 8, g.y + 6).add('moth', g.x + 13, g.y + 5);
  o = b.g(17); b.check(o, 2); b.box(o.x + 5, o.y + 1.02, 4, 6.4); b.cracked(o.x + 11, o.y, 1.4, 5); b.beads(o.x + 5.6, o.y + 0.5, 4); b.add('urchin', o.x + 14.5, o.y, { a: o.x + 13.6, b: o.x + 16 }); b.power(o.x + 3.4, o.y, 'shield');
  g = b.gap(8, 4); b.add('steam', g.x + 4, g.y - 7, { w: 4, h: 12 }); b.add('cutter', g.x + 4, g.y + 7, { w: 3.6, a: 1, per: 2.8 }); b.col(g.x + 4, g.y - 3, 4);
  o = b.g(10); b.check(o, 2); b.add('burner', o.x + 5, o.y, { per: 2.2, on: 1.1 }).add('burner', o.x + 7.5, o.y, { per: 2.2, on: 1.1, ph: 0.5 }); b.shelf(o.x + 4, o.y + 4.4, 4); b.eye(o.x + 6, o.y + 7.6, 1); b.power(o.x + 3.4, o.y, 'springs');
  g = b.gap(16, 0); b.mover(g.x + 1, g.y, 2, 5, 2, 3.6); b.mover(g.x + 13, g.y, 2, -5, 2, 3.6); b.add('cutter', g.x + 8, g.y + 8, { w: 4, a: 0.9, per: 3 }); b.eye(g.x + 8, g.y - 2.4, 2); b.mover(g.x + 7, g.y - 3.2, 2, 0, 2.2, 5);
  b.g(18, 0, 0.6, 0);
  return b.done();
}

function finale(): Level {
  const b = new B('The Rolling Pin', 3, [0, 1, 2], 120); let o: At, g: At;
  o = b.g(12); b.beads(5, 1, 5);
  g = b.gap(8); b.mover(g.x + 0.6, g.y, 2.4, 4, 0, 3.4); b.add('cutter', g.x + 4, g.y + 6, { w: 4.2, a: 0.9, per: 2.6 });
  o = b.g(10); b.cracked(o.x + 5, o.y, 1.4, 5); b.add('egg', o.x + 8, o.y, { a: o.x + 7, b: o.x + 9.5 });
  g = b.gap(14, 2); b.add('peg', g.x + 4, g.y + 3).add('steam', g.x + 9.5, g.y - 6, { w: 3, h: 11 }); b.add('moth', g.x + 11, g.y + 4); b.eye(g.x + 9.5, g.y + 6, 0);
  o = b.g(12); b.check(o, 2); b.box(o.x + 5, o.y + 1.02, 5, 6); b.beads(o.x + 5.6, o.y + 0.5, 5);
  g = b.gap(12, 0); for (let i = 0; i < 4; i++) b.add('faller', g.x + 0.7 + i * 2.9, g.y + (i % 2) * 0.7, { w: 1.8 }); b.add('buzz', g.x + 6, g.y + 3, { dx: 4 }); b.eye(g.x + 6.2, g.y + 6, 1);
  o = b.g(13); b.check(o, 2); b.gate(o.e - 1.2, o.y, 11, 1, o.x + 9, o.y, true); b.add('fork', o.x + 5, o.y + 6).add('urchin', o.x + 7, o.y, { a: o.x + 4, b: o.x + 11 });
  b.up(4.2); b.add('bounce', o.e + 1.5, o.y); b.x -= 0; b.L.grounds.push({ x0: o.e, x1: o.e + 3, ys: [o.y] }); b.x += 3;
  o = b.g(8); b.beads(o.x + 2, o.y + 1, 4); b.eye(o.x + 4, o.y + 4.6, 2);
  g = b.gap(9, -3); b.beads(g.x, g.y + 5, 6, 1.6, 0.8);
  o = b.g(30); b.check(o, 0.8); b.hint(o.x + 2, o.y, 'pin'); b.power(o.x + 5.5, o.y, 'shield', 25);
  b.add('pin', o.x + 23, o.y, { a: o.x + 3, b: o.x + 29.5, id: 0 }); for (let i = 0; i < 4; i++) b.add('wave', o.x + 15, o.y);
  b.shelf(o.x + 7, o.y + 3, 3); b.shelf(o.x + 21, o.y + 3, 3);
  b.add('gate', o.e, o.y, { w: 1.2, h: 10, id: 0 });
  b.g(18);
  return b.done();
}

export const LEVELS: Level[] = [first(), long(), gulpo(), counter(), steam(), toaster(), moon(), clock(), chase(), finale()];
