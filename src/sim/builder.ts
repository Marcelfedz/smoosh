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
  /**
   * Beads where a real jump goes. how: a full jump by Bop, his double jump, or Noodle floating (with the wind, if any).
   * From the edge at x, y until the feet are back at y + land or the span is over.
   */
  arc(how: 'hop' | 'double' | 'float', x: number, y: number, n: number, span = 99, land = 0, wind = 0) {
    const dt = 1 / 60, path: [number, number][] = []; let px = -0.4, py = 0, vy = how === 'float' ? 17 : 15;
    for (let t = 0; t < 6 && px < span && (vy > 0 || py > land); t += dt) {
      if (how === 'double' && t >= 0.36 && t < 0.36 + dt) vy = 13;
      const floats = how === 'float' && vy < 0.5; vy = floats ? Math.max(vy - 52 * dt, -2.4) : vy - (vy > 0 ? 42 : 52) * dt;
      px += ((how === 'float' ? 6.8 : 8) + wind * (floats ? 1.5 : 1)) * dt; py += vy * dt; path.push([px, py]);
    }
    const from = 0.12, to = 0.9; for (let i = 0; i < n; i++) { const [ax, ay] = path[Math.floor((from + ((to - from) * i) / Math.max(1, n - 1)) * (path.length - 1))]; this.add('bead', x + ax, y + ay + (how === 'float' ? 0.8 : 0.5)); }
    return this;
  }
  /** Beads along the throw from a peg to ground whose edge is dx away and dy higher than the peg. Same sums as Sim.aim. */
  throwArc(px: number, py: number, dx: number, dy: number, n: number, part = 1) {
    const tx = dx + 1.3, up = dy + 1.5; let vy = Math.max(13, Math.sqrt(84 * (Math.max(0, up) + 0.9))); const time = () => vy / 42 + Math.sqrt(Math.max(0, (vy * vy) / 84 - up) / 26); while (tx / time() > 11 && vy < 19) vy += 0.5;
    const T = time(), vx = tx / T, peak = vy / 42; for (let i = 0; i < n; i++) { const t = T * part * (0.15 + (0.72 * i) / Math.max(1, n - 1)), f = Math.max(0, t - peak); this.add('bead', px + vx * t, py - 0.75 + (t < peak ? vy * t - 21 * t * t : (vy * vy) / 84 - 26 * f * f)); }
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
  /** A flat stretch of ground with ice on it, from dx to the end minus the same. */
  rink(w: number, dx = 1.5) { const o = this.g(w); this.add('ice', o.x + dx, o.y, { w: w - dx * 2 }); return o; }
  /** Quicksand level with the ground on both sides. */
  quick(w: number) { const g = this.gap(w); this.add('quick', g.x, g.y, { w }); return g; }
  wind(x: number, y: number, w: number, h: number, dx: number, per = 0, on = 0, ph = 0) { return this.add('wind', x, y, per ? { w, h, dx, per, on, ph } : { w, h, dx }); }
  /** A low roof only Bop fits under, with beads inside. */
  /** Two walls to bounce up between, too high for anyone but Tack. The near one hangs, so you walk in under it. */
  chimney(h = 8.4, gap = 3.4, hint = 'tackwall') {
    const o = this.g(gap + 11), l = o.x + 4, r = l + 1.4 + gap; this.check(o, 1.6); this.hint(o.x + 3, o.y, hint); this.box(l, o.y + 2.6, 1.4, h + 0.8).box(r, o.y, 1.6, h);
    for (let i = 0, y = o.y + 2.4; y < o.y + h; i++, y += 1.7) this.add('bead', i % 2 ? l + 2.1 : r - 0.7, y); return o;
  }
  tunnel(x: number, y: number, w: number, h = 5) { return this.box(x, y + 1.02, w, h).beads(x + 0.8, y + 0.5, Math.max(1, Math.floor(w - 1))); }
  /** A gap crossed on pegs, evenly spread, each a little higher or lower than the last. */
  pegs(n: number, step = 5.2, dy = 0, rise = 0) { const g = this.gap(4.2 + (n - 1) * step + 4.6, dy); for (let i = 0; i < n; i++) { this.add('peg', g.x + 4.2 + i * step, g.y + 4.3 + i * rise); if (i < n - 1) this.beads(g.x + 5.8 + i * step, g.y + 4.9 + i * rise, 3, 1, 0.5); } return g; }
  fallers(n: number, w = 2, step = 3, lift = [0, 0.7]) { const g = this.gap(n * step + 1); for (let i = 0; i < n; i++) this.add('faller', g.x + 0.9 + i * step, g.y + lift[i % lift.length], { w }); this.beads(g.x + 1.9, g.y + 1.8, n, step); return g; }
  fallersAt(x: number, y: number, n: number, step: number, w = 1.9) { for (let i = 0; i < n; i++) this.add('faller', x + i * step, y + (i % 2) * 0.6, { w }); return this.beads(x + 0.9, y + 2, n, step); }
  key(x: number, y: number, id: number) { return this.add('key', x, y + 0.9, { id }); }
  /** A door that opens with a key: h high, standing on y. */
  door(x: number, y: number, h: number, id: number) { return this.add('gate', x, y, { w: 1, h, id, text: 'lock' }); }
  /** Two walls to climb between, from y up; the floor is whatever ground is already there. */
  walls(x0: number, x1: number, y: number, h: number, t = 1.6) { return this.box(x0 - t, y, t, h).box(x1, y, t, h); }
  /** Ends the level with the arch at x, y, wherever that is. drop: how far one can fall below the last flag. */
  finish(x: number, y: number, drop = 0): Level { this.add('goal', x, y); this.L.end = Math.max(...this.L.grounds.map((g) => g.x1)); this.L.free = true; if (drop) this.L.drop = drop; this.pools(); return this.L; }
  /** The arena at the end: a flat floor, two shelves, a gate that opens when the boss is beaten. */
  arena(boss: Kind, w = 28, shots = 0, waves = 0) {
    const o = this.g(w); this.check(o, 0.6).hint(o.x + 2, o.y, boss).add(boss, o.e - 4.3, o.y, { a: o.x + 3, b: o.e - 0.4, id: 0 }).shelf(o.x + 6.5, o.y + 3, 3).shelf(o.e - 9.5, o.y + 3, 3).power(o.x + 4.6, o.y, 'shield', 25);
    for (let i = 0; i < shots; i++) this.add('toast', o.x + w / 2, o.y); for (let i = 0; i < waves; i++) this.add('wave', o.x + w / 2, o.y);
    this.add('shutter', o.x + 1.9, o.y, { w: 1, h: 10 }); this.add('gate', o.e, o.y, { w: 1.2, h: 10, id: 0 }); return o;
  }
  /** A big wheel over a gap, with seats that go round. */
  wheel(x: number, y: number, r: number, seats = 4, per = 9, w = 2.2) { for (let i = 0; i < seats; i++) this.add('mover', x, y, { a: r, w, per, ph: i / seats, id: i }); return this; }
  belt(x: number, y: number, w: number, dx: number) { return this.add('belt', x, y, { w, dx }); }
  /** Water with crocodiles to hop on. They take turns to dive. */
  crocs(n: number, step = 3.4, per = 4.6, w = 2.4) { const g = this.gap(n * step + 1); this.add('pool', g.x, g.y - 1, { w: g.e - g.x }); for (let i = 0; i < n; i++) this.add('croc', g.x + 1 + i * step, g.y - 0.2, { w, per, ph: -i * 0.16 }); return this.beadsOver(g, n, step); }
  private beadsOver(g: At, n: number, step: number) { this.beads(g.x + 2.2, g.y + 1.5, n, step); return g; }
  /** Open water; fish leap out of it. */
  water(w: number, fish: number[] = [], dy = 0) { const g = this.gap(w, dy); this.add('pool', g.x, g.y - 1.4 + Math.min(0, dy), { w }); fish.forEach((x, i) => this.add('piranha', g.x + x, g.y - 1.8 + Math.min(0, dy), { dy: 5, per: 2.6, ph: i * 0.37 })); return g; }
  /** Hands out the projectiles some creatures need. */
  private pools() { if (this.L.ents.some((e) => e.k === 'monkey' || e.k === 'drone') && !this.L.ents.some((e) => e.k === 'toast')) for (let i = 0; i < 6; i++) this.add('toast', 0, -50); if (this.L.ents.some((e) => e.k === 'power' && e.n === 2)) for (let i = 0; i < 6; i++) this.add('pellet', 0, -50); }
  done(): Level { this.pools(); const g = this.L.grounds[this.L.grounds.length - 1]; this.add('goal', g.x1 - 7, g.ys[g.ys.length - 1]); this.L.end = g.x1; return this.L; }
}

/** The same level the other way round: starts on the right and runs to the left. */
export function mirror(L: Level, name: string): Level {
  const E = L.end, W: Partial<Record<Kind, number>> = { mover: 3, faller: 2, crack: 1, lump: 1, gate: 1, spikes: 1, quick: 4, wind: 10, belt: 6, ice: 6, pool: 6, croc: 2.4, shutter: 1 };
  const ents = L.ents.filter((e) => e.k !== 'goal').map((e): Ent => {
    const q = { ...e }, wide = W[e.k]; q.x = wide !== undefined && !(e.k === 'mover' && e.a) ? E - e.x - (e.w ?? wide) : E - e.x;
    if (e.dx !== undefined && ['mover', 'wind', 'belt'].includes(e.k)) q.dx = -e.dx; if (e.k === 'mover' && e.a) q.per = -(e.per ?? 8);
    if (e.k !== 'mover' && e.k !== 'cutter' && e.a !== undefined && e.b !== undefined) { q.a = E - e.b; q.b = E - e.a; } if (e.k === 'tumble' || e.k === 'snowball') q.v = -(e.v ?? 0); return q;
  });
  const goal = L.ents.find((e) => e.k === 'goal')!; ents.push({ ...goal, x: E - goal.x - 1.2 });
  return { ...L, name, free: true, start: [E - L.start[0], L.start[1]], grounds: L.grounds.map((g) => ({ x0: E - g.x1, x1: E - g.x0, ys: [...g.ys].reverse() })), boxes: L.boxes.map((q) => ({ ...q, x: E - q.x - q.w })), ents };
}
