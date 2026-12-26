/**
 * Levels are written left to right with a cursor.
 * Reach, in units: Bop jumps 2.6 high and 5 across (4.6 / 8 with the double jump); Noodle 3.4 high and glides about 14;
 * Thud 1.8 high and 3 across, but breaks cracked clay and is the only one heavy enough for the big buttons.
 */
import { POWERS, type Ent, type Kind, type Level } from './sim.ts';

export type At = { x: number; y: number; e: number }; // left edge, start height, right edge

export class B {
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
  /** Quicksand level with the ground on both sides. */
  quick(w: number) { const g = this.gap(w); this.add('quick', g.x, g.y, { w }); return g; }
  wind(x: number, y: number, w: number, h: number, dx: number, per = 0, on = 0, ph = 0) { return this.add('wind', x, y, per ? { w, h, dx, per, on, ph } : { w, h, dx }); }
  /** A low roof only Bop fits under, with beads inside. */
  tunnel(x: number, y: number, w: number, h = 5) { return this.box(x, y + 1.02, w, h).beads(x + 0.8, y + 0.5, Math.max(1, Math.floor(w - 1))); }
  /** A gap crossed on pegs, evenly spread, each a little higher or lower than the last. */
  pegs(n: number, step = 5.2, dy = 0, rise = 0) { const g = this.gap(4.2 + (n - 1) * step + 4.6, dy); for (let i = 0; i < n; i++) { this.add('peg', g.x + 4.2 + i * step, g.y + 4.3 + i * rise); if (i < n - 1) this.beads(g.x + 5.8 + i * step, g.y + 4.9 + i * rise, 3, 1, 0.5); } return g; }
  fallers(n: number, w = 2, step = 3, lift = [0, 0.7]) { const g = this.gap(n * step + 1); for (let i = 0; i < n; i++) this.add('faller', g.x + 0.9 + i * step, g.y + lift[i % lift.length], { w }); this.beads(g.x + 1.9, g.y + 1.8, n, step); return g; }
  fallersAt(x: number, y: number, n: number, step: number, w = 1.9) { for (let i = 0; i < n; i++) this.add('faller', x + i * step, y + (i % 2) * 0.6, { w }); return this.beads(x + 0.9, y + 2, n, step); }
  /** The arena at the end: a flat floor, two shelves, a gate that opens when the boss is beaten. */
  arena(boss: Kind, w = 28, shots = 0, waves = 0) {
    const o = this.g(w); this.check(o, 0.6).hint(o.x + 2, o.y, boss).add(boss, o.e - 4.3, o.y, { a: o.x + 3, b: o.e - 0.4, id: 0 }).shelf(o.x + 6.5, o.y + 3, 3).shelf(o.e - 9.5, o.y + 3, 3).power(o.x + 4.6, o.y, 'shield', 25);
    for (let i = 0; i < shots; i++) this.add('toast', o.x + w / 2, o.y); for (let i = 0; i < waves; i++) this.add('wave', o.x + w / 2, o.y);
    this.add('gate', o.e, o.y, { w: 1.2, h: 10, id: 0 }); return o;
  }
  done(): Level { if (this.L.ents.some((e) => e.k === 'power' && e.n === 2)) for (let i = 0; i < 6; i++) this.add('pellet', 0, -50); const g = this.L.grounds[this.L.grounds.length - 1]; this.add('goal', g.x1 - 7, g.ys[g.ys.length - 1]); this.L.end = g.x1; return this.L; }
}
