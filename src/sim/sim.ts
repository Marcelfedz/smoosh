/**
 * The whole game as a deterministic 60 Hz simulation: no rendering, no clock, no randomness.
 * That is what lets scripts/solve.mjs prove every level can be finished.
 */
export const DT = 1 / 60;

export interface Input { x: number; jump: boolean; down: boolean; pick: number; fire?: boolean }
export interface Ground { x0: number; x1: number; ys: number[] }
export interface Box { x: number; y: number; w: number; h: number; one?: boolean }
export type Kind =
  | 'mover' | 'faller' | 'crack' | 'lump' | 'gate' | 'button' | 'bounce' | 'spikes' | 'burner' | 'cutter' | 'peg' | 'steam' | 'seesaw'
  | 'bead' | 'eye' | 'power' | 'check' | 'pick' | 'goal' | 'hint'
  | 'slug' | 'egg' | 'buzz' | 'urchin' | 'moth' | 'fork'
  | 'quick' | 'wind' | 'scorpion' | 'tumble' | 'vulture' | 'worm' | 'sphinx'
  | 'pool' | 'croc' | 'frog' | 'monkey' | 'snapper' | 'piranha' | 'toad' | 'totem'
  | 'ice' | 'snowball' | 'penguin' | 'wisp' | 'yeti' | 'walrus'
  | 'key' | 'tide' | 'shutter' | 'belt' | 'press' | 'drone' | 'mouse' | 'cuckoo' | 'robot'
  | 'gulpo' | 'toaster' | 'pin' | 'toast' | 'wave' | 'pellet' | 'chaser';
export interface Ent {
  k: Kind; x: number; y: number;
  w?: number; h?: number; dx?: number; dy?: number; per?: number; ph?: number; on?: number;
  a?: number; b?: number; v?: number; id?: number; n?: number; heavy?: boolean; text?: string;
}
export interface Level {
  name: string; world: number; heroes: number[]; start: [number, number];
  grounds: Ground[]; boxes: Box[]; ents: Ent[]; end: number; par: number;
  /** free: the way may go up, down or back, so flags count in the order they were written and the arch must be reached, not passed. */
  free?: boolean;
  /** Falling this far below the last flag brings you back to it. */
  drop?: number;
}

/** What an entity of kind 'power' gives, by its n. */
export const POWERS = ['shield', 'springs', 'pepper'] as const;
export const SPRINGS = 12, PEPPER = 12; // seconds

/** Seconds the arms take to pull Noodle up to the peg before throwing him. */
const SLING = 0.13;

export const HEROES = [
  { name: 'Bop', hw: 0.4, h: 0.9, run: 8, acc: 62, jump: 15 },
  { name: 'Noodle', hw: 0.34, h: 1.5, run: 6.8, acc: 48, jump: 17 },
  { name: 'Thud', hw: 0.6, h: 1.15, run: 5.6, acc: 36, jump: 12.6 },
  { name: 'Tack', hw: 0.4, h: 0.95, run: 7.4, acc: 56, jump: 15 },
] as const;

// wall: side Tack is stuck to (-1, 0, 1); kicked: side he left last, no use again until he touches another wall or the floor; stuck: seconds on this wall
// grip: 1 holding on, 2 asked to go; sling: time into the pull; again: until the same peg can be caught; ball: a thrown Noodle flattens foes
export interface Player {
  x: number; y: number; vx: number; vy: number; hero: number; face: number; on: number; // on: -2 air, -1 static, >=0 entity
  coy: number; buf: number; dj: number; glide: number; pound: number; swing: number; ang: number; angv: number; cd: number;
  wall: number; kicked: number; stuck: number;
  hp: number; inv: number; lock: number; dead: number; cp: number; pj: number; pd: number; morph: number; sink: number; fly: number; rope: number; hung: number; last: number; flung: number; grip: number; sling: number; again: number; ball: number; shield: number; springs: number; pepper: number; shot: number; // pepper: seconds left of spitting clay; shot: time until the next one; shield: takes one hit; springs: seconds left of triple jump; flung: keeps the speed of the throw until something ends it; rope: arm length; hung: time on the peg; last: peg just left; fly: thrown by a mushroom, full height whatever the button does
}
export interface State { t: number; p: Player; e: Float64Array; got: Uint8Array; gates: number; heroes: number; beads: number; eyes: number; falls: number; done: number }

// Per-entity mutable slots.
export const N = 8, X = 0, Y = 1, VX = 2, VY = 3, A = 4, T = 5, S = 6, HP = 7;
const SOLID: Kind[] = ['mover', 'faller', 'crack', 'lump', 'gate', 'seesaw', 'toaster', 'quick', 'croc', 'shutter'];
const FOES: Kind[] = ['slug', 'egg', 'buzz', 'urchin', 'moth', 'scorpion', 'tumble', 'vulture', 'frog', 'monkey', 'snapper', 'piranha', 'snowball', 'penguin', 'wisp', 'drone', 'mouse'];
/** Only Thud's slam, a thrown Noodle or a pellet flattens these. */
const SPIKY: Kind[] = ['urchin', 'tumble', 'snapper', 'snowball'];
export const FOE_SIZE: Partial<Record<Kind, [number, number]>> = { slug: [0.55, 0.75], egg: [0.42, 0.95], buzz: [0.5, 0.75], urchin: [0.6, 0.85], moth: [0.5, 0.8], scorpion: [0.6, 0.6], tumble: [0.55, 1.1], vulture: [0.65, 0.8], frog: [0.55, 0.75], monkey: [0.45, 1], snapper: [0.4, 0.7], piranha: [0.4, 0.8], snowball: [0.85, 1.7], penguin: [0.45, 0.85], wisp: [0.5, 0.9], drone: [0.6, 0.8], mouse: [0.55, 0.6] };
/** Every boss: hearts, half width, height. */
export const BOSSES: Partial<Record<Kind, { hp: number; hw: number; h: number }>> = { gulpo: { hp: 3, hw: 1.5, h: 2.1 }, toaster: { hp: 3, hw: 1.7, h: 2.7 }, pin: { hp: 5, hw: 1.2, h: 2.4 }, worm: { hp: 4, hw: 1.35, h: 1.7 }, sphinx: { hp: 5, hw: 1.8, h: 2.8 }, toad: { hp: 4, hw: 1.7, h: 2.1 }, totem: { hp: 6, hw: 1.15, h: 3.75 }, yeti: { hp: 5, hw: 1.5, h: 2.7 }, walrus: { hp: 5, hw: 1.8, h: 2.1 }, cuckoo: { hp: 5, hw: 1.4, h: 3 }, robot: { hp: 7, hw: 1.7, h: 3.1 } };
/** The totem is three heads tall and loses one every second hit. */
export const bossHeight = (k: Kind, hp: number) => (k === 'totem' ? Math.max(1, Math.ceil(hp / 2)) * 1.25 : BOSSES[k]!.h);
/**
 * What the later bosses do before they get dizzy, by hearts left (first entry: one heart).
 * l: leap with shock waves, h: hop, b: barrage, c: charge, u: dig under and burst out, s: roll things along the floor, d: bring them down from above.
 */
const MOVES: Partial<Record<Kind, string[]>> = { worm: ['uuu', 'uu', 'uu', 'u'], sphinx: ['blcl', 'lbl', 'bl', 'l', 'b'], toad: ['hhhl', 'hhl', 'hhh', 'hh'], totem: ['clbl', 'lcb', 'cl', 'bl', 'l', 'b'], yeti: ['slcs', 'lsl', 'sl', 'ls', 's'], walrus: ['dcdc', 'dcc', 'cd', 'dc', 'd'], cuckoo: ['hbhb', 'hhb', 'bh', 'hb', 'hh'], robot: ['clsd', 'bcl', 'dsc', 'lb', 'cd', 'sl', 's'] };
export const GULPO = [1.5, 2.1], TOASTER = [1.7, 2.7], PIN = [1.2, 2.4];

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const toward = (v: number, to: number, d: number) => (v < to ? Math.min(v + d, to) : Math.max(v - d, to));

/** Height of a ground piece at x: control heights evenly spaced, eased between them. */
export function gy(g: Ground, x: number): number {
  const n = g.ys.length - 1;
  if (n < 1) return g.ys[0];
  const f = clamp((x - g.x0) / (g.x1 - g.x0), 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
  return g.ys[i] + (g.ys[i + 1] - g.ys[i]) * (u * u * (3 - 2 * u));
}

type Rect = { x: number; y: number; w: number; h: number; one: boolean };

export class Sim {
  L: Level;
  ev: { k: string; x: number; y: number; v: number }[] = [];
  solids: number[] = []; active: number[] = []; items: number[] = [];
  killLine: Float64Array;
  /** The solver turns this off: beads never change what is reachable. */
  collect = true;
  private r: Rect = { x: 0, y: 0, w: 0, h: 0, one: false };

  constructor(L: Level) {
    this.L = L;
    L.ents.forEach((e, i) => {
      if (SOLID.includes(e.k)) this.solids.push(i);
      if (e.k === 'bead' || e.k === 'eye') this.items.push(i);
      else if (e.k !== 'mover' && e.k !== 'hint' && e.k !== 'pool' && e.k !== 'croc') this.active.push(i);
    });
    this.killLine = new Float64Array(Math.ceil(L.end) + 40);
    for (let x = 0; x < this.killLine.length; x++) {
      let m = Infinity;
      for (const g of L.grounds) if (g.x1 > x - 14 && g.x0 < x + 14) m = Math.min(m, ...g.ys);
      this.killLine[x] = (m === Infinity ? 0 : m) - 6;
    }
  }

  init(heroes?: number): State {
    const L = this.L, e = new Float64Array(L.ents.length * N);
    L.ents.forEach((d, i) => this.resetEnt(e, i, d));
    const mask = heroes ?? L.heroes.reduce((m, h) => m | (1 << h), 0);
    return {
      t: 0, e, got: new Uint8Array(L.ents.length), gates: 0, heroes: mask, beads: 0, eyes: 0, falls: 0, done: 0,
      p: { x: L.start[0], y: L.start[1], vx: 0, vy: 0, hero: L.heroes[0], face: L.start[0] > L.end / 2 ? -1 : 1, on: -1, coy: 0, buf: 0, dj: 1, glide: 0, pound: 0, swing: -1, wall: 0, kicked: 0, stuck: 0, ang: 0, angv: 0, cd: 0, hp: 3, inv: 0, lock: 0, dead: 0, cp: -1, pj: 0, pd: 0, morph: 0, sink: 0, fly: 0, rope: 0, hung: 0, last: -1, flung: 0, grip: 0, sling: 0, again: 0, ball: 0, shield: 0, springs: 0, pepper: 0, shot: 0 },
    };
  }
  clone(s: State): State { return { ...s, p: { ...s.p }, e: s.e.slice(), got: this.collect ? s.got.slice() : s.got }; }

  private resetEnt(e: Float64Array, i: number, d: Ent) {
    const o = i * N;
    e.fill(0, o, o + N);
    e[o + X] = d.x; e[o + Y] = d.y; e[o + A] = 1; e[o + VX] = d.v ?? 0;
    if (d.k === 'slug' || d.k === 'urchin') e[o + VX] = -(d.v ?? (d.k === 'slug' ? 1.6 : 1.1));
    if (d.k === 'egg') e[o + VX] = -1;
    if (d.k === 'toast' || d.k === 'wave' || d.k === 'pellet') e[o + A] = 0;
    if (BOSSES[d.k]) e[o + HP] = BOSSES[d.k]!.hp;
    if (d.k === 'tumble') e[o + VX] = d.v ?? -3.4;
    if (d.k === 'lump') e[o + HP] = d.n ?? 1;
  }

  static moverPos(d: Ent, t: number): [number, number] {
    if (d.a) { const g = 2 * Math.PI * (t / (d.per ?? 8) + (d.ph ?? 0)); return [d.x + Math.cos(g) * d.a - (d.w ?? 2) / 2, d.y + Math.sin(g) * d.a]; } // a seat on a big wheel
    const u = 0.5 - 0.5 * Math.cos(2 * Math.PI * (t / (d.per ?? 4) + (d.ph ?? 0)));
    return [d.x + (d.dx ?? 0) * u, d.y + (d.dy ?? 0) * u];
  }
  /** Cookie cutters swing on a string: pivot at x,y; w is the string length, a the half-angle. */
  static cutterPos(d: Ent, t: number): [number, number] {
    const g = (d.a ?? 1) * Math.sin(2 * Math.PI * (t / (d.per ?? 2.4) + (d.ph ?? 0)));
    return [d.x + Math.sin(g) * (d.w ?? 3), d.y - Math.cos(g) * (d.w ?? 3)];
  }
  /** Crocodiles float for a while, tremble, and dive: 1 floating, between 0 and 1 about to dive, 0 under water. */
  static crocUp(d: Ent, t: number): number { const per = d.per ?? 4.4, u = (((t / per + (d.ph ?? 0)) % 1) + 1) % 1 * per, on = d.on ?? per * 0.68; return u < on - 0.7 ? 1 : u < on ? Math.max(0.01, (on - u) / 0.7) : 0; }
  /** Where a snapper's head is, from its base: folded, or stretched towards where the hero was. */
  static snapHead(e: Float64Array, o: number): [number, number] { const st = e[o + S], t = e[o + T], k = st === 2 ? Math.min(1, t / 0.16) : st === 3 ? Math.max(0, 1 - t / 0.5) : 0; return [e[o + VX] * k, 0.85 + (e[o + VY] - 0.85) * k]; }
  /** Wisps glow for a while and fade away. Only a glowing one can hurt, or be hurt. 0 gone, 1 bright. */
  static wispOn(d: Ent, t: number): number { const per = d.per ?? 3.6, u = (((t / per + (d.ph ?? 0)) % 1) + 1) % 1 * per, on = d.on ?? per * 0.55; return u < on ? Math.min(1, u * 3.5, (on - u) * 3.5) : 0; }
  /** Snowballs grow on their way: size from 0.45 to 1. */
  static ballSize(d: Ent, x: number): number { const a = d.a ?? d.x - 8, b = d.b ?? d.x; return 0.45 + 0.55 * clamp((b - x) / Math.max(1, b - a), 0, 1); }
  /** How far a press is from the floor: it hangs, trembles, drops, rests and climbs. */
  static pressAt(d: Ent, t: number): number { const per = d.per ?? 3.2, h = d.h ?? 4, u = (((t / per + (d.ph ?? 0)) % 1) + 1) % 1 * per, a = per - 1.75; return u < a ? h : u < a + 0.5 ? h - Math.abs(Math.sin(u * 40)) * 0.08 : u < a + 0.62 ? h * (1 - (u - a - 0.5) / 0.12) : u < a + 1.05 ? 0 : h * Math.min(1, (u - a - 1.05) / 0.7); }
  static burnerOn(d: Ent, t: number): number { // 0 off, 1 about to light, 2 on
    const per = d.per ?? 3, u = (((t / per + (d.ph ?? 0)) % 1) + 1) % 1 * per, on = d.on ?? 1.2;
    return u < on ? 2 : u > per - 0.6 ? 1 : 0;
  }

  groundTop(x: number, yMax = Infinity): number {
    let m = -Infinity;
    for (const g of this.L.grounds) if (x >= g.x0 && x <= g.x1) { const y = gy(g, x); if (y > m && y <= yMax) m = y; }
    return m;
  }

  /** The floor under a point: only the ground in ordinary levels, any block or shelf as well where there are storeys. */
  under(x: number, y: number): number {
    if (!this.L.free) return this.groundTop(x);
    let m = this.groundTop(x, y + 0.7); for (const b of this.L.boxes) if (x >= b.x && x <= b.x + b.w && b.y + b.h > m && b.y + b.h <= y + 0.7) m = b.y + b.h; return m;
  }

  private rect(s: State, i: number): Rect | null {
    const d = this.L.ents[i], o = i * N, e = s.e, r = this.r;
    r.one = false;
    switch (d.k) {
      case 'mover': if (d.a) { const [mx, my] = Sim.moverPos(d, s.t); r.x = mx; r.y = my - 0.5; r.w = d.w ?? 2; r.h = 0.5; r.one = true; return r; } else { const u = 0.5 - 0.5 * Math.cos(2 * Math.PI * (s.t / (d.per ?? 4) + (d.ph ?? 0))); r.x = d.x + (d.dx ?? 0) * u; r.y = d.y + (d.dy ?? 0) * u - 0.5; r.w = d.w ?? 3; r.h = 0.5; r.one = true; return r; }
      case 'faller': if (e[o + S] === 2) return null; r.x = d.x; r.y = e[o + Y] - 0.45; r.w = d.w ?? 2; r.h = 0.45; r.one = true; return r;
      case 'croc': { const k = Sim.crocUp(d, s.t); if (k <= 0) return null; r.x = d.x; r.y = d.y - 0.5 - (k < 1 ? (1 - k) * 0.25 : 0); r.w = d.w ?? 2.4; r.h = 0.5; r.one = true; return r; }
      case 'crack': case 'lump': if (!e[o + A]) return null; r.x = d.x; r.y = d.y; r.w = d.w ?? 1; r.h = d.h ?? 1; return r;
      case 'shutter': if (e[o + S] < 0.5) return null; r.x = d.x; r.y = d.y; r.w = d.w ?? 1; r.h = d.h ?? 9; return r;
      case 'gate': if (e[o + S] > 0.7) return null; r.x = d.x; r.y = d.y; r.w = d.w ?? 1; r.h = d.h ?? 4; return r;
      case 'toaster': if (e[o + S] === 5) return null; r.x = d.x - TOASTER[0]; r.y = d.y; r.w = TOASTER[0] * 2; r.h = TOASTER[1]; return r;
    }
    return null;
  }

  step(s: State, inp: Input) {
    const p = s.p, L = this.L;
    s.t += DT;
    if (s.done) { // stroll in under the arch
      s.done += DT; const g = L.ents.find((d) => d.k === 'goal')!; p.vx = toward(p.vx, clamp((g.x + 0.6 - p.x) * 5, -4, 4), 60 * DT); p.vy -= 40 * DT; p.x += p.vx * DT; this.moveY(s, p.y); this.edges(p, inp); return; }
    if (p.dead > 0) { p.dead -= DT; if (p.dead <= 0) this.respawn(s); this.edges(p, inp); return; }

    const jumpEdge = inp.jump && !p.pj, downEdge = inp.down && !p.pd;
    p.inv = Math.max(0, p.inv - DT); p.lock = Math.max(0, p.lock - DT); p.cd = Math.max(0, p.cd - DT); p.again = Math.max(0, p.again - DT); p.ball = Math.max(0, p.ball - DT); p.morph = Math.max(0, p.morph - DT);
    p.shot = Math.max(0, p.shot - DT);
    if (p.pepper > 0) { if ((p.pepper -= DT) <= 0) { p.pepper = 0; this.emit('powerout', p.x, p.y, 2); } else if (inp.fire && p.shot <= 0) this.spit(s); }
    if (p.springs > 0 && (p.springs -= DT) <= 0) { p.springs = 0; p.dj = Math.min(p.dj, 1); this.emit('powerout', p.x, p.y, 1); }
    p.buf = jumpEdge ? 0.12 : Math.max(0, p.buf - DT);

    // Ride whatever we stand on.
    if (p.on >= 0 && L.ents[p.on].k === 'mover') {
      const [ax, ay] = Sim.moverPos(L.ents[p.on], s.t - DT), [bx, by] = Sim.moverPos(L.ents[p.on], s.t);
      p.x += bx - ax; p.y += by - ay;
    }
    if (inp.pick >= 0 && inp.pick !== p.hero && s.heroes & (1 << inp.pick)) this.morph(s, inp.pick);
    const H = HEROES[p.hero];

    if (p.swing >= 0) this.swing(s, inp);
    else {
      let kick = false;
      if (p.wall) { // Tack on a wall: jump to bounce off, down to let go
        if (p.hero !== 3 || p.on !== -2) p.wall = 0;
        else if (downEdge) { p.kicked = p.wall; p.wall = 0; }
        else if (p.buf > 0) { kick = true; p.vx = -p.wall * 8.2; p.vy = 15.5; p.face = -p.wall; p.kicked = p.wall; p.wall = 0; p.buf = 0; p.lock = 0.16; p.flung = 1; this.emit('kick', p.x, p.y, p.face); }
      }
      const ix = p.lock > 0 || p.wall ? 0 : clamp(inp.x, -1, 1);
      if (ix) p.face = Math.sign(ix);
      const ground = p.on !== -2;
      if (p.pound !== 1) {
        const slip = ground && p.hero !== 2 && this.onIce(p); // Thud digs his feet in
        const acc = H.acc * (slip ? 0.3 : ground ? 1 : 0.72) * (ix && Math.sign(ix) !== Math.sign(p.vx) ? 1.5 : 1);
        if (ground || p.glide || (ix && Math.sign(ix) !== Math.sign(p.vx))) p.flung = 0;
        const keep = p.flung && (!ix || Math.abs(p.vx) > H.run);
        if (!keep) p.vx = toward(p.vx, ix * H.run, (ix ? acc : p.lock > 0 ? 6 : slip ? 5 : ground ? 58 : 22) * DT);
      } else p.vx = toward(p.vx, ix * 2, 60 * DT);

      p.coy = ground ? 0.1 : Math.max(0, p.coy - DT);
      if (ground) { p.kicked = 0; p.ball = 0; p.dj = p.springs > 0 ? 2 : 1; p.last = -1; }
      if (p.buf > 0 && p.coy > 0) { p.vy = H.jump; p.on = -2; p.coy = 0; p.buf = 0; this.emit('jump', p.x, p.y, p.hero); }
      else if (jumpEdge && !kick && !p.wall && (p.hero === 0 || p.springs > 0) && p.dj > 0 && !ground && !p.pound) { p.vy = p.springs > 0 ? 14 : 13; p.dj--; p.buf = 0; this.emit('djump', p.x, p.y, 0); }

      if (p.hero === 2 && downEdge && !p.pound) {
        if (ground) { p.vy = 8.5; p.on = -2; p.coy = 0; p.pound = 2; } else { p.pound = 1; p.vy = 2; this.emit('windup', p.x, p.y, 0); }
      }
      if (p.pound === 2 && p.vy <= 0) { p.pound = 1; this.emit('windup', p.x, p.y, 0); }

      // Gravity: floaty while the button is held, heavy once it is let go.
      const rising = p.vy > 0; if (!rising) p.fly = 0;
      p.vy -= (p.pound === 1 ? 130 : rising ? (inp.jump || p.fly || p.pound === 2 || p.lock > 0 ? 42 : 84) : 52) * DT;
      p.vy = Math.max(p.vy, p.pound === 1 ? -28 : -21);
      if (p.wall) { p.stuck += DT; p.vx = 0; p.vy = p.stuck < 0.7 ? 0 : -1.8; }
      const g0 = p.glide;
      p.glide = p.hero === 1 && !ground && inp.jump && p.vy < 0.5 ? 1 : 0;
      if (p.glide) {
        let lift = false;
        for (const i of this.active) { const d = L.ents[i]; if (d.k === 'steam' && Math.abs(p.x - d.x) < (d.w ?? 2) / 2 && p.y > d.y - 0.5 && p.y < d.y + (d.h ?? 6)) lift = true; }
        p.vy = lift ? Math.min(6.5, Math.max(p.vy, -2.4) + 105 * DT) : Math.max(p.vy, -2.4);
        if (lift) p.glide = 2;
        if (!g0) this.emit('glide', p.x, p.y, 0);
      } else if (g0 === 2 && inp.jump && p.hero === 1 && p.vy > 0) p.glide = 1;
      if (p.hero === 1 && inp.jump && p.vy >= 0.5 && g0) { // still inside a steam column while rising
        for (const i of this.active) { const d = L.ents[i]; if (d.k === 'steam' && Math.abs(p.x - d.x) < (d.w ?? 2) / 2 && p.y > d.y - 0.5 && p.y < d.y + (d.h ?? 6)) { p.vy = Math.min(6.5, p.vy + 105 * DT); p.glide = 2; } }
      }

      const py = p.y, soft = p.on >= 0 && L.ents[p.on].k === 'quick';
      if (!soft) p.sink = Math.max(0, p.sink - 4 * DT);
      p.x += p.vx * DT * (soft ? 0.6 : 1) + (this.wind(s) + this.belt(p)) * DT;
      this.moveX(s);
      this.moveY(s, py);
      if (p.hero === 3 && p.on === -2 && p.lock <= 0) { // he sticks when pushed against a wall, or when a bounce carries him to the next one
        const side = p.wall || (p.vy <= 3 ? (ix && ix !== p.kicked ? ix : -p.kicked) : 0);
        if (side && this.beside(s, side)) { if (!p.wall) { p.wall = side; p.kicked = 0; p.stuck = 0; p.face = -side; p.flung = 0; p.vx = 0; this.emit('stick', p.x + side * H.hw, p.y + 0.5, side); } } else if (p.wall) { p.kicked = p.wall; p.wall = 0; }
      } else if (p.wall) p.wall = 0;
      if (p.hero === 1 && p.on === -2 && p.cd <= 0) {
        const hx = p.x, hy = p.y + H.h;
        for (const i of this.active) {
          const d = L.ents[i];
          if (d.k === 'peg' && (i !== p.last || p.again <= 0) && Math.hypot(hx - d.x, hy - d.y) < 2.1) {
            p.swing = i; p.ang = Math.atan2(hx - d.x, d.y - hy); p.rope = Math.max(0.5, Math.hypot(hx - d.x, hy - d.y)); p.hung = 0; p.flung = 0; p.sling = 0; p.ball = 0; p.buf = 0; p.grip = inp.jump ? 1 : 0; p.angv = clamp((p.vx * Math.cos(p.ang) + p.vy * Math.sin(p.ang)) / Math.max(1.2, p.rope), -4.5, 4.5); p.glide = 0; p.fly = 0;
            this.emit('grab', d.x, d.y, 0); break;
          }
        }
      }
    }

    this.entities(s);
    if (L.drop && p.dead <= 0 && p.cp >= 0 && p.y < L.ents[p.cp].y - L.drop) { this.emit('fall', p.x, p.y, 0); this.kill(s, 0.7); }
    if (p.dead <= 0 && p.y < this.killLine[clamp(Math.round(p.x), 0, this.killLine.length - 1)]) { this.emit('fall', p.x, p.y, 0); this.kill(s, 0.7); }
    this.edges(p, inp);
  }
  /** Conveyor belts carry everyone, Thud included. */
  private belt(p: Player): number { if (p.on !== -1) return 0; for (const i of this.active) { const d = this.L.ents[i]; if (d.k === 'belt' && p.x > d.x && p.x < d.x + d.w! && Math.abs(p.y - d.y) < 0.4) return d.dx!; } return 0; }
  private onIce(p: Player): boolean { for (const i of this.active) { const d = this.L.ents[i]; if (d.k === 'ice' && p.x > d.x && p.x < d.x + d.w! && Math.abs(p.y - d.y) < 0.8) return true; } return false; }
  /** Wind blows in gusts, or all the time without a period. It carries a gliding Noodle further and never moves Thud. */
  static gust(d: Ent, t: number): number { if (!d.per) return 1; const u = (((t / d.per + (d.ph ?? 0)) % 1) + 1) % 1 * d.per, on = d.on ?? d.per / 2; return u < on ? Math.min(1, u * 3, (on - u) * 3) : 0; }
  private wind(s: State): number {
    const p = s.p; if (p.hero === 2 || p.swing >= 0) return 0; let v = 0;
    for (const i of this.active) { const d = this.L.ents[i]; if (d.k === 'wind' && p.x > d.x && p.x < d.x + d.w! && p.y > d.y - 0.5 && p.y < d.y + d.h!) v += d.dx! * Sim.gust(d, s.t) * (p.glide ? 1.5 : 1); }
    return v;
  }
  private edges(p: Player, i: Input) { p.pj = i.jump ? 1 : 0; p.pd = i.down ? 1 : 0; }
  private emit(k: string, x: number, y: number, v: number) { if (this.collect) this.ev.push({ k, x, y, v }); }

  private morph(s: State, to: number) {
    const p = s.p, h = HEROES[to];
    // Needs head room: Bop cannot turn into Noodle inside a tunnel.
    if (this.blocked(s, p.x, p.y + 0.05, h.hw * 0.9, h.h - 0.08)) { this.emit('nope', p.x, p.y, to); return; }
    if (p.swing >= 0) { p.swing = -1; p.cd = 0.4; }
    p.hero = to; p.wall = 0; p.morph = 0.28; p.pound = 0; p.glide = 0;
    this.emit('morph', p.x, p.y, to);
  }
  /** Is there something upright to stick to on that side? */
  private beside(s: State, side: number): boolean {
    const p = s.p, H = HEROES[p.hero], x = p.x + side * (H.hw + 0.05), y0 = p.y + 0.3, y1 = p.y + H.h - 0.25;
    for (const b of this.L.boxes) if (!b.one && x > b.x && x < b.x + b.w && y1 > b.y && y0 < b.y + b.h) return true;
    for (const i of this.solids) { const r = this.rect(s, i); if (r && !r.one && x > r.x && x < r.x + r.w && y1 > r.y && y0 < r.y + r.h) return true; }
    for (const g of this.L.grounds) if (x > g.x0 && x < g.x1 && y1 < gy(g, x) - 0.3) return true;
    return false;
  }
  private blocked(s: State, x: number, y: number, hw: number, h: number): boolean {
    for (const b of this.L.boxes) if (!b.one && x + hw > b.x && x - hw < b.x + b.w && y + h > b.y && y < b.y + b.h) return true;
    for (const i of this.solids) { const r = this.rect(s, i); if (r && !r.one && x + hw > r.x && x - hw < r.x + r.w && y + h > r.y && y < r.y + r.h) return true; }
    return false;
  }

  /**
   * Noodle on a peg is a slingshot. Hold the button to hang and swing, let go to be shot off (a fresh press does it too).
   * The arms first pull him up to the peg and throw him from there, so the flight never depends on the moment of the swing.
   */
  private swing(s: State, inp: Input) {
    const p = s.p, d = this.L.ents[p.swing], H = HEROES[1], hold = p.lock > 0 ? 0 : inp.x;
    if (hold) p.face = Math.sign(hold);
    p.hung += DT;
    if (!p.sling) {
      if ((p.grip === 1 && !inp.jump) || p.buf > 0) p.grip = 2; // asked to go; honoured once the hands have closed
      if (p.grip === 2 && p.hung > 0.1) { p.sling = DT; p.buf = 0; this.emit('sling', d.x, d.y, 0); }
      else if (inp.down) { p.last = p.swing; p.again = 0.5; p.swing = -1; p.cd = 0.2; return; }
    }
    if (p.sling) {
      p.sling += DT; const u = Math.min(1, p.sling / SLING); p.rope += (0.2 - p.rope) * u * u; p.angv *= 0.8;
      if (u >= 1) {
        const [vx, vy] = this.aim(p.swing, p.face); p.x = d.x + p.rope * Math.sin(p.ang); p.y = d.y - H.h - p.rope * Math.cos(p.ang) * 0.5; p.vx = vx; p.vy = vy; p.on = -2; p.coy = 0; p.buf = 0;
        p.last = p.swing; p.again = 0.5; p.swing = -1; p.sling = 0; p.cd = 0.1; p.fly = 1; p.flung = 1; p.ball = 0.75; this.emit('fling', p.x, p.y, 1); return;
      }
    } else {
      p.rope += (1.75 + Math.abs(p.angv) * 0.09 - p.rope) * (1 - Math.exp(-9 * DT));
      // Pushing with the swing feeds it; pushing against it only slows it a little.
      const helps = hold && (Math.sign(hold) === Math.sign(p.angv) || Math.abs(p.angv) < 0.6);
      p.angv += (-14 * Math.sin(p.ang) + hold * (helps ? 7 : 5) * Math.max(0, Math.cos(p.ang))) * DT; p.angv *= 1 - (hold ? 0.2 : 0.9) * DT;
      p.angv = clamp(p.angv, -4.5, 4.5);
      if (Math.abs(p.ang) > 1.25 && Math.sign(p.angv) === Math.sign(p.ang)) p.angv *= 1 - 12 * DT;
    }
    p.ang += p.angv * DT;
    p.x = d.x + p.rope * Math.sin(p.ang); p.y = d.y - p.rope * Math.cos(p.ang) - H.h;
    p.vx = p.angv * p.rope * Math.cos(p.ang); p.vy = p.angv * p.rope * Math.sin(p.ang); p.on = -2; p.coy = 0;
  }
  /** The throw from a peg: at the next peg or the next piece of ground that way, whichever comes first; a plain arc if there is neither. */
  aim(peg: number, dir: number): [number, number, number] {
    const d = this.L.ents[peg], feet = d.y - HEROES[1].h; let bd = 12.5, up = 0, vy = 13.5, tx = 0;
    for (const q of this.L.ents) { const dx = (q.x - d.x) * dir; if (q.k === 'peg' && dx > 1.5 && dx < bd && Math.abs(q.y - d.y) < 4) { bd = dx; tx = dx; up = q.y - d.y - 1.1; vy = Math.max(11.5, Math.sqrt(84 * (Math.max(0, up) + 0.7))); } }
    for (const g of this.L.grounds) {
      const edge = dir > 0 ? g.x0 : g.x1, dx = (edge - d.x) * dir, y = gy(g, edge + dir * 1.3);
      if (dx > 0.5 && dx + 1.3 < bd && y < feet + 3 && y > feet - 9) { bd = dx + 1.3; tx = bd; up = y - feet; vy = Math.max(13, Math.sqrt(84 * (Math.max(0, up) + 0.9))); }
    }
    if (this.L.free) for (const b of this.L.boxes) { const top = b.y + b.h, near = dir > 0 ? b.x : b.x + b.w, dx = Math.max((near - d.x) * dir + Math.min(1.3, b.w / 2), 1.6); if ((dir > 0 ? b.x + b.w > d.x + 1.6 : b.x < d.x - 1.6) && dx < bd && top < feet + 2.6 && top > feet - 9 && b.w >= 1.7) { bd = dx; tx = dx; up = top - feet; vy = Math.max(13, Math.sqrt(84 * (Math.max(0, up) + 0.9))); } }
    if (!tx) return [dir * 8.5, 13.5, 0.95];
    const time = () => vy / 42 + Math.sqrt(Math.max(0, (vy * vy) / 84 - up) / 26);
    while (tx / time() > 11 && vy < 19) vy += 0.5; // far away: throw higher rather than harder
    const t = time(); return [dir * clamp(tx / t, 3, 13), vy, t];
  }

  /** Noodle arriving a little low hooks the edge and pulls itself up instead of sliding down the wall. */
  private ledge(p: Player, top: number) {
    if (p.hero !== 1 || p.on !== -2 || p.vy > 1 || p.lock > 0 || top - p.y > 1.4) return;
    p.vy = Math.sqrt(84 * (top - p.y + 0.3)); p.fly = 1; p.glide = 0; this.emit('hoist', p.x, top, 0);
  }

  private moveX(s: State) {
    const p = s.p, H = HEROES[p.hero], hw = H.hw;
    for (const g of this.L.grounds) {
      if (p.x + hw <= g.x0 || p.x - hw >= g.x1) continue;
      if (p.x < g.x0) { if (p.y < g.ys[0] - 0.35) { p.x = g.x0 - hw; if (p.vx > 0) { p.vx = 0; this.ledge(p, g.ys[0]); } } }
      else if (p.x > g.x1) { if (p.y < g.ys[g.ys.length - 1] - 0.35) { p.x = g.x1 + hw; if (p.vx < 0) { p.vx = 0; this.ledge(p, g.ys[g.ys.length - 1]); } } }
      else {
        const top = gy(g, p.x);
        if (p.y < top - 0.45) { // inside: leave by the nearest side, or by the top if that is closer
          const l = p.x - g.x0, r = g.x1 - p.x;
          if (Math.min(l, r) < top - p.y && Math.min(l, r) < 1.2) p.x = l < r ? g.x0 - hw : g.x1 + hw; else p.y = top;
        }
      }
    }
    const solve = (x: number, y: number, w: number, h: number, i: number) => {
      if (p.x + hw <= x || p.x - hw >= x + w || p.y + H.h <= y + 0.02 || p.y >= y + h - 0.02) return;
      if (y + h - p.y < 0.3 && p.vy <= 0) return;
      // A head clipping a corner while jumping is a ceiling, not a wall.
      if (p.vy > 0 && p.y + H.h - y < 0.3) return;
      // Same while falling, right after growing into a taller hero under a ceiling: he goes down, never out through the side.
      if (p.y + H.h - y < 0.3 && Math.min(p.x + hw - x, x + w - p.x + hw) > 0.4) { p.y = y - H.h; return; }
      const d = i >= 0 ? this.L.ents[i] : null;
      if (d && d.k === 'crack' && p.hero === 2 && Math.abs(p.vx) > 3.6) { this.smash(s, i); p.vx *= 0.7; return; }
      const into = p.x < x + w / 2 ? p.vx > 0 : p.vx < 0; p.x = p.x < x + w / 2 ? x - hw : x + w + hw;
      if (into) p.vx = 0;
    };
    for (const b of this.L.boxes) if (!b.one) solve(b.x, b.y, b.w, b.h, -1);
    for (const i of this.solids) { const r = this.rect(s, i); if (r && !r.one) solve(r.x, r.y, r.w, r.h, i); }
    if (p.x < 0.5) { p.x = 0.5; p.vx = Math.max(0, p.vx); }
    if (p.x > this.L.end - 1.5) { p.x = this.L.end - 1.5; p.vx = Math.min(0, p.vx); }
  }

  private smash(s: State, i: number) { const d = this.L.ents[i]; s.e[i * N + A] = 0; this.emit('smash', d.x + (d.w ?? 1) / 2, d.y + (d.h ?? 1) / 2, i); }

  private moveY(s: State, py: number) {
    const p = s.p, H = HEROES[p.hero], hw = H.hw, was = p.on, vy0 = p.vy;
    p.y += p.vy * DT;
    if (p.vy > 0) {
      const head = (x: number, y: number, w: number, i: number) => {
        if (p.x + hw - 0.06 <= x || p.x - hw + 0.06 >= x + w || p.y + H.h <= y || py + H.h > y + 0.32) return;
        p.y = y - H.h; p.vy = 0;
        if (i >= 0 && this.L.ents[i].k === 'lump') {
          const o = i * N;
          if (s.e[o + HP] > 0) { s.e[o + HP]--; s.e[o + T] = 0.25; s.beads++; this.emit('lump', x + w / 2, y + 1, s.e[o + HP]); } else this.emit('bonk', p.x, y, 0);
        } else this.emit('bonk', p.x, y, 0);
      };
      for (const b of this.L.boxes) if (!b.one) head(b.x, b.y, b.w, -1);
      for (const i of this.solids) { const r = this.rect(s, i); if (r && !r.one) head(r.x, r.y, r.w, i); }
      p.on = -2; return;
    }
    let best = -Infinity, ref = -2;
    const reach = was !== -2 && p.pound !== 1 ? 0.28 : 0; // hug slopes
    const sup = hw * 0.75;
    for (const g of this.L.grounds) {
      if (p.x + sup <= g.x0 || p.x - sup >= g.x1) continue;
      const top = gy(g, clamp(p.x, g.x0, g.x1));
      if (p.y - reach <= top && py >= top - 0.45 && top > best) { best = top; ref = -1; }
    }
    const land = (x: number, top: number, w: number, tol: number, i: number) => {
      if (p.x + sup <= x || p.x - sup >= x + w) return;
      if (p.y - reach <= top && py >= top - tol && top > best) { best = top; ref = i; }
    };
    for (const b of this.L.boxes) land(b.x, b.y + b.h, b.w, b.one ? 0.2 : 0.32, -1);
    for (const i of this.solids) {
      const d = this.L.ents[i];
      if (d.k === 'seesaw') {
        const half = (d.w ?? 6) / 2, u = p.x - d.x;
        if (Math.abs(u) < half) { const top = d.y + Math.tan(s.e[i * N + X]) * u; if (p.y - reach - 0.12 <= top && py >= top - 0.5 && top > best) { best = top; ref = i; } }
        continue;
      }
      if (d.k === 'quick') { if (p.x > d.x && p.x < d.x + d.w!) { const top = d.y - p.sink; if (p.y - reach - 0.1 <= top && py >= top - 0.5 && top > best) { best = top; ref = i; } } continue; }
      const r = this.rect(s, i); if (r) land(r.x, r.y + r.h, r.w, r.one ? 0.22 : 0.32, i);
    }
    if (ref === -2) { p.on = -2; return; }
    if (ref >= 0) {
      const d = this.L.ents[ref];
      if (d.k === 'crack' && p.pound === 1) { this.smash(s, ref); p.vy = Math.max(p.vy, -20); p.on = -2; return; }
      if (d.k === 'toaster') { this.toasterTop(s, ref); return; }
    }
    p.y = best; p.vy = 0; p.on = ref;
    if (was === -2) this.emit(p.pound === 1 ? 'pound' : 'land', p.x, p.y, -vy0);
    if (p.pound === 1) { this.quake(s); p.lock = 0.12; p.vx = 0; }
    p.pound = 0;
  }

  private spit(s: State) {
    const p = s.p, H = HEROES[p.hero];
    for (const i of this.active) {
      const o = i * N; if (this.L.ents[i].k !== 'pellet' || s.e[o + A]) continue;
      s.e[o + A] = 1; s.e[o + T] = 0; s.e[o + X] = p.x + p.face * (H.hw + 0.1); s.e[o + Y] = p.y + H.h * 0.55; s.e[o + VX] = p.face * 15 + p.vx * 0.3; s.e[o + VY] = 0.8; p.shot = 0.28; this.emit('spit', s.e[o + X], s.e[o + Y], p.face); return;
    }
  }

  /** Thud's landing: flattens anything standing close by. */
  private quake(s: State) {
    const p = s.p;
    for (const i of this.active) {
      const k = this.L.ents[i].k, o = i * N;
      if (FOES.includes(k) && s.e[o + A] && Math.abs(s.e[o + X] - p.x) < 2.6 && Math.abs(s.e[o + Y] - p.y) < 1.2) this.squash(s, i);
    }
  }
  private squash(s: State, i: number) { const o = i * N; s.e[o + A] = 0; s.e[o + T] = 0; s.beads++; this.emit('squash', s.e[o + X], s.e[o + Y], i); }

  hurt(s: State, fromX: number) {
    const p = s.p;
    if (p.inv > 0 || p.dead > 0 || s.done) return;
    if (p.swing >= 0 && (p.shield || p.hp > 1)) { // a firm grip: it hurts, but he does not let go
      if (p.shield) { p.shield = 0; this.emit('shieldpop', p.x, p.y, 0); } else { p.hp--; this.emit('hurt', p.x, p.y, p.hp); } p.inv = 1.5; p.angv += (p.x < fromX ? -1 : 1) * 2; return;
    }
    p.swing = -1; p.pound = 0; p.glide = 0;
    if (p.shield) { p.shield = 0; p.inv = 1.5; p.lock = 0.16; p.vx = (p.x < fromX ? -1 : 1) * 4; p.vy = 8; p.on = -2; p.coy = 0; this.emit('shieldpop', p.x, p.y, 0); return; }
    p.hp--;
    this.emit('hurt', p.x, p.y, p.hp);
    if (p.hp <= 0) { this.kill(s, 1); return; }
    p.inv = 1.5; p.lock = 0.22; p.vx = (p.x < fromX ? -1 : 1) * 6; p.vy = 9; p.on = -2; p.coy = 0;
  }
  private kill(s: State, wait: number) { const p = s.p; if (p.hp > 0) p.hp--; p.dead = wait; p.swing = -1; p.wall = 0; s.falls++; }
  respawn(s: State) {
    const p = s.p, L = this.L, out = p.hp <= 0;
    if (out) { p.hp = 3; p.shield = p.springs = p.pepper = 0; }
    if (p.cp >= 0) { p.x = L.ents[p.cp].x; p.y = L.ents[p.cp].y + 0.02; } else [p.x, p.y] = L.start;
    p.vx = p.vy = 0; p.on = -2; p.fly = 0; p.last = -1; p.flung = 0; p.sink = 0; p.inv = 1.2; p.dead = 0; p.pound = 0; p.glide = 0; p.swing = -1; p.lock = 0;
    L.ents.forEach((d, i) => {
      if (d.k === 'chaser' && p.x > d.b!) { s.e[i * N + S] = 4; return; } // already escaped: it stays gone
      if (d.k === 'power' || d.k === 'chaser' || d.k === 'fork' || d.k === 'faller' || d.k === 'toast' || d.k === 'wave') this.resetEnt(s.e, i, d);
      if (out && BOSSES[d.k] && s.e[i * N + S] !== 5) this.resetEnt(s.e, i, d);
      // A foe camping on the checkpoint would be unfair.
      if (FOES.includes(d.k) && s.e[i * N + A] && Math.abs(s.e[i * N + X] - p.x) < 3) this.resetEnt(s.e, i, d);
    });
    L.ents.forEach((d, i) => { if (d.k === 'tide') { s.e[i * N + Y] = Math.max(d.y, p.y - 6.5); s.e[i * N + S] = p.y > d.a! ? 1 : 0; } }); // the flood waits a moment for whoever comes back
    this.emit('respawn', p.x, p.y, out ? 1 : 0);
  }

  private touch(p: Player, x: number, y: number, hw: number, h: number) { const H = HEROES[p.hero]; return Math.abs(p.x - x) < hw + H.hw * 0.85 && p.y < y + h && p.y + H.h > y; }
  private bounceOff(p: Player, held: number) { p.vy = held ? 15.5 : 11; p.on = -2; p.dj = p.springs > 0 ? 2 : 1; p.coy = 0; p.pound = 0; }

  private entities(s: State) {
    const p = s.p, L = this.L, e = s.e, H = HEROES[p.hero];
    if (this.collect || s.eyes !== 7) for (const i of this.items) {
      if (s.got[i]) continue;
      const d = L.ents[i];
      const reach = d.k === 'bead' ? 0.55 : 0.35; // beads are generous: brushing past is enough
      if (Math.abs(d.x - p.x) > 1.2 || !this.touch(p, d.x, d.y - reach, reach, reach * 2)) continue;
      if (d.k === 'eye') { if (s.eyes & (1 << d.id!)) continue; s.eyes |= 1 << d.id!; if (this.collect) s.got[i] = 1; this.emit('eye', d.x, d.y, d.id!); }
      else if (this.collect) { s.got[i] = 1; s.beads++; this.emit('bead', d.x, d.y, i); }
    }
    for (const i of this.active) {
      const d = L.ents[i], o = i * N;
      const far = Math.abs((d.k === 'chaser' ? p.x : e[o + X]) - p.x) > 24;
      switch (d.k) {
        case 'faller':
          if (e[o + S] === 0 && p.on === i) { e[o + S] = 1; e[o + T] = 0; this.emit('creak', d.x, d.y, 0); }
          else if (e[o + S] === 1) { e[o + T] += DT; if (e[o + T] > 0.45) { e[o + S] = 2; e[o + T] = 0; if (p.on === i) p.on = -2; } }
          else if (e[o + S] === 2) { e[o + T] += DT; if (e[o + T] > 2.6) { e[o + S] = 0; e[o + T] = 0; } }
          break;
        case 'lump': e[o + T] = Math.max(0, e[o + T] - DT); break;
        case 'seesaw': {
          const half = (d.w ?? 6) / 2, m = p.hero === 2 ? 2 : 1;
          let acc = -e[o + X] * 5;
          if (p.on === i) acc -= (p.x - d.x) / half * 5 * m;
          e[o + VX] = (e[o + VX] + acc * DT) * (1 - 2.2 * DT); e[o + X] = clamp(e[o + X] + e[o + VX] * DT, -0.42, 0.42);
          if (Math.abs(e[o + X]) >= 0.42) e[o + VX] = 0;
          if (p.on === i) p.y = d.y + Math.tan(e[o + X]) * (p.x - d.x);
          break;
        }
        case 'button':
          if (!(s.gates & (1 << d.id!))) {
            if (p.on !== -2 && Math.abs(p.x - d.x) < 0.75 && Math.abs(p.y - d.y) < 0.5 && (!d.heavy || p.hero === 2)) { s.gates |= 1 << d.id!; this.emit('button', d.x, d.y, d.id!); }
          }
          break;
        case 'gate': e[o + S] = toward(e[o + S], s.gates & (1 << d.id!) ? 1 : 0, 1.4 * DT); break;
        case 'shutter': { // comes down behind the hero once the boss is awake; opens if the fight starts over
          const b = L.ents.findIndex((q) => q.k in BOSSES), st = e[b * N + S], shut = st > 0 && st !== 5 && (e[o + S] > 0 || p.x > d.x + (d.w ?? 1) + 0.7); if (shut && !e[o + S]) this.emit('clang', d.x, d.y, 0); e[o + S] = toward(e[o + S], shut ? 1 : 0, 5 * DT); break;
        }
        case 'bounce':
          e[o + T] = Math.max(0, e[o + T] - DT);
          if (p.vy <= 0 && p.swing < 0 && Math.abs(p.x - d.x) < (d.w ?? 1.6) / 2 + 0.2 && p.y <= d.y + 0.75 && p.y > d.y - 0.1 && (p.on === -2 || p.y > d.y + 0.3 || p.on === -1)) {
            p.vy = d.v ?? 21; p.fly = 1; p.y = d.y + 0.75; p.on = -2; p.coy = 0; p.dj = 1; p.pound = 0; e[o + T] = 0.35; this.emit('bounce', d.x, d.y + 0.7, 0);
          }
          break;
        case 'spikes': if (this.touch(p, d.x + (d.w ?? 1) / 2, d.y, (d.w ?? 1) / 2 - 0.2, 0.5)) this.hurt(s, d.x + (d.w ?? 1) / 2 + p.vx); break;
        case 'burner': if (Sim.burnerOn(d, s.t) === 2 && this.touch(p, d.x, d.y, 0.35, (d.h ?? 2.6) - 0.3)) this.hurt(s, d.x + p.vx * 0.2); break;
        case 'cutter': { const [cx, cy] = Sim.cutterPos(d, s.t); if (Math.hypot(p.x - cx, p.y + H.h / 2 - cy) < 0.72 + H.hw * 0.7) this.hurt(s, cx); break; }
        case 'press': {
          const y = Sim.pressAt(d, s.t), was = Sim.pressAt(d, s.t - DT), hw = (d.w ?? 2) / 2; if (y === 0 && was > 0 && Math.abs(p.x - d.x) < 16) this.emit('clang', d.x, d.y, 0);
          if ((y < was || y === 0) && y < 3 && this.touch(p, d.x, d.y + y, hw - 0.15, 1)) this.hurt(s, d.x); break;
        }
        case 'power':
          if (!e[o + A]) { e[o + T] += DT; if (e[o + T] > (d.per ?? 20) && Math.abs(p.x - d.x) > 2.5) e[o + A] = 1; }
          else if (this.touch(p, d.x, d.y - 0.5, 0.5, 1)) { e[o + A] = 0; e[o + T] = 0; if (d.n === 0) p.shield = 1; else if (d.n === 1) { p.springs = SPRINGS; p.dj = 2; } else p.pepper = PEPPER; this.emit('power', d.x, d.y, d.n!); }
          break;
        case 'key': if (!(s.gates & (1 << d.id!)) && this.touch(p, d.x, d.y - 0.5, 0.55, 1)) { s.gates |= 1 << d.id!; this.emit('key', d.x, d.y, d.id!); } break;
        case 'tide': { // rises once the climb has begun, a little faster if left far behind
          if (e[o + S] === 0) { if (p.y > d.a!) { e[o + S] = 1; this.emit('rumble', p.x, e[o + Y], 0); } break; }
          if (e[o + Y] < d.dy!) e[o + Y] += ((d.v ?? 1.3) + Math.max(0, p.y - e[o + Y] - 9) * 0.45) * DT; if (p.dead <= 0 && p.y < e[o + Y] - 0.15) { this.emit('gulp', p.x, e[o + Y], 0); this.kill(s, 0.8); } break;
        }
        case 'check': if (p.cp !== i && (L.free || p.x > d.x - 0.6) && Math.abs(p.x - d.x) < 1.2 && Math.abs(p.y - d.y) < (L.free ? 1.6 : 3) && (p.cp < 0 || (L.free ? p.cp < i : L.ents[p.cp].x < d.x))) { p.cp = i; p.hp = Math.max(p.hp, Math.min(3, p.hp + 1)); this.emit('check', d.x, d.y, 0); } break;
        case 'pick':
          if (e[o + A] && Math.abs(p.x - d.x) < 0.9 && Math.abs(p.y - d.y) < 1.6) { e[o + A] = 0; const h = d.n!; const fresh = !(s.heroes & (1 << h)); s.heroes |= 1 << h; this.emit('pick', d.x, d.y, fresh ? h : h + 10); if (p.hero !== h) this.morph(s, h); }
          break;
        case 'goal': if (L.free ? Math.abs(p.x - d.x - 0.6) < 1.3 && p.y > d.y - 0.5 && p.y < d.y + 2.4 : p.x > d.x - 0.4 && p.y > d.y - 2) { s.done = DT; this.emit('goal', d.x, d.y, 0); } break;
        case 'slug': case 'egg': case 'buzz': case 'urchin': case 'moth': case 'scorpion': case 'tumble': case 'vulture': case 'frog': case 'monkey': case 'snapper': case 'piranha': case 'snowball': case 'penguin': case 'wisp': case 'drone': case 'mouse': if (!far || d.k === 'tumble') this.foe(s, i, d); else if (!e[o + A]) e[o + T] += DT; break;
        case 'fork': {
          const st = e[o + S];
          if (st === 0) { if (!far && Math.abs(p.x - d.x) < 1.7 && p.y < d.y) { e[o + S] = 1; e[o + T] = 0; this.emit('creak', d.x, d.y, 0); } }
          else if (st === 1) { e[o + T] += DT; if (e[o + T] > 0.42) { e[o + S] = 2; e[o + VY] = 0; } }
          else if (st === 2) {
            e[o + VY] -= 55 * DT; e[o + Y] += e[o + VY] * DT;
            const f = this.under(d.x, e[o + Y] + 0.8);
            if (this.touch(p, d.x, e[o + Y], 0.3, 1.8)) this.hurt(s, d.x);
            if (e[o + Y] <= f || e[o + Y] < d.y - 25) { e[o + Y] = Math.max(f, d.y - 25); e[o + S] = 3; e[o + T] = 0; this.emit('stab', d.x, e[o + Y], 0); }
          } else { e[o + T] += DT; if (e[o + T] > 1.6) e[o + Y] = Math.min(d.y, e[o + Y] + 6 * DT); if (e[o + Y] >= d.y) { e[o + S] = 0; } }
          break;
        }
        case 'gulpo': this.gulpo(s, i, d); break;
        case 'toaster': this.toaster(s, i, d); break;
        case 'pin': this.pin(s, i, d); break;
        case 'worm': case 'sphinx': case 'toad': case 'totem': case 'yeti': case 'walrus': case 'cuckoo': case 'robot': this.beast(s, i, d); break;
        case 'quick': // the longer you stand, the deeper you are
          if (p.on !== i || p.dead > 0) break;
          p.sink += [0.85, 0.5, 1.7][p.hero] * DT; p.y = d.y - p.sink;
          if (p.sink > 1.25) { this.emit('gulp', p.x, d.y, 0); this.kill(s, 0.8); p.sink = 0; }
          break;
        case 'toast':
          if (!e[o + A]) break;
          e[o + T] += DT; e[o + VY] -= 26 * DT; e[o + X] += e[o + VX] * DT; e[o + Y] += e[o + VY] * DT;
          if (this.touch(p, e[o + X], e[o + Y], 0.5, 0.6)) this.hurt(s, e[o + X]);
          if (e[o + Y] <= this.under(e[o + X], e[o + Y] + 0.3)) { e[o + A] = 0; this.emit('crumb', e[o + X], e[o + Y], 0); }
          break;
        case 'pellet': { // flies nearly straight; flattens the first foe it meets or splats on whatever is solid
          if (!e[o + A]) break;
          e[o + T] += DT; e[o + VY] -= 5 * DT; e[o + X] += e[o + VX] * DT; e[o + Y] += e[o + VY] * DT; const x = e[o + X], y = e[o + Y];
          let hit = e[o + T] > 0.9 || y < this.groundTop(x);
          if (!hit) for (const b of L.boxes) if (!b.one && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) hit = true;
          if (!hit) for (const j of this.solids) { const r = this.rect(s, j); if (r && !r.one && x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) hit = true; }
          if (!hit) for (const j of this.active) {
            const q = L.ents[j], w = j * N, size = FOE_SIZE[q.k], big = q.k !== 'toaster' && e[w + S] !== 7 && e[w + S] !== 8 ? BOSSES[q.k] : null;
            if (size && e[w + A] && Math.abs(x - e[w + X]) < size[0] + 0.25 && y > e[w + Y] - 0.2 && y < e[w + Y] + size[1] + 0.25) { this.squash(s, j); hit = true; break; }
            if (big && e[w + S] !== 5 && Math.abs(x - e[w + X]) < big.hw && y > e[w + Y] && y < e[w + Y] + big.h) { hit = true; break; }
          }
          if (hit) { e[o + A] = 0; this.emit('splat', x, y, 0); }
          break;
        }
        case 'wave':
          if (!e[o + A]) break;
          e[o + T] += DT; e[o + X] += e[o + VX] * DT; e[o + Y] = this.groundTop(e[o + X]);
          if (this.touch(p, e[o + X], e[o + Y], 0.4, 0.75)) this.hurt(s, e[o + X]);
          if (e[o + T] > 3.8 || e[o + Y] < d.y - 1) e[o + A] = 0;
          break;
        case 'chaser': this.chaser(s, i, d); break;
      }
    }
  }

  private foe(s: State, i: number, d: Ent) {
    const p = s.p, e = s.e, o = i * N, [hw, h] = FOE_SIZE[d.k]!;
    e[o + T] += DT;
    if (!e[o + A]) return;
    const a = d.a ?? d.x - 3, b = d.b ?? d.x + 3;
    if (d.k === 'slug' || d.k === 'urchin') {
      e[o + X] += e[o + VX] * DT;
      if (e[o + X] < a) e[o + VX] = Math.abs(e[o + VX]); if (e[o + X] > b) e[o + VX] = -Math.abs(e[o + VX]);
      if (!d.h) { const g = this.under(e[o + X], e[o + Y]); if (g > -Infinity) e[o + Y] = g; }
    } else if (d.k === 'egg') { // sits, then hops
      const g = this.under(e[o + X], e[o + Y]);
      if (e[o + S] === 0) { e[o + Y] = g; if (e[o + T] > 0.85) { e[o + S] = 1; e[o + VY] = 12; e[o + T] = 0; } }
      else {
        e[o + X] += e[o + VX] * 2.6 * DT; e[o + VY] -= 34 * DT; e[o + Y] += e[o + VY] * DT;
        if (e[o + X] < a) e[o + VX] = 1; if (e[o + X] > b) e[o + VX] = -1;
        if (e[o + VY] < 0 && e[o + Y] <= g) { e[o + Y] = g; e[o + S] = 0; e[o + T] = 0; }
      }
    } else if (d.k === 'buzz') {
      const w = 2 * Math.PI * (s.t / (d.per ?? 3.6) + (d.ph ?? 0));
      const nx = d.x + Math.sin(w) * (d.dx ?? 2.5); e[o + VX] = nx - e[o + X]; e[o + X] = nx; e[o + Y] = d.y + Math.sin(w * 2) * (d.dy ?? 0.5);
    } else if (d.k === 'scorpion') { // strolls, raises the tail, lunges, catches its breath
      const st = e[o + S], g = this.under(e[o + X], e[o + Y]); e[o + Y] = g;
      if (st === 0) {
        e[o + X] += e[o + VX] * DT; if (e[o + X] < a) e[o + VX] = Math.abs(e[o + VX]); if (e[o + X] > b) e[o + VX] = -Math.abs(e[o + VX]);
        if (e[o + T] > 0.7 && Math.abs(p.x - e[o + X]) < 3.4 && Math.abs(p.y - g) < 1.6 && p.dead <= 0) { e[o + S] = 1; e[o + T] = 0; e[o + VX] = (p.x < e[o + X] ? -1 : 1) * 1.4; this.emit('rattle', e[o + X], g, 0); }
      } else if (st === 1) { if (e[o + T] > 0.45) { e[o + S] = 2; e[o + T] = 0; } }
      else if (st === 2) { const x = e[o + X] + Math.sign(e[o + VX]) * 9.5 * DT; if (this.under(x, g) > g - 0.6) e[o + X] = clamp(x, a - 1.5, b + 1.5); if (e[o + T] > 0.28) { e[o + S] = 3; e[o + T] = 0; } }
      else if (e[o + T] > 0.9) { e[o + S] = 0; e[o + T] = 0; }
    } else if (d.k === 'tumble') { // bounces along with the wind, over and over
      const g = this.under(e[o + X], e[o + Y]); e[o + VY] -= 24 * DT; e[o + X] += e[o + VX] * DT; e[o + Y] += e[o + VY] * DT;
      if (e[o + VY] < 0 && e[o + Y] <= g) { e[o + Y] = g; e[o + VY] = 6.5 + ((i * 7) % 3); }
      if (e[o + VX] < 0 ? e[o + X] < a : e[o + X] > b) { e[o + X] = e[o + VX] < 0 ? b : a; e[o + Y] = Math.max(this.under(e[o + X], e[o + Y]), d.y) + 2.5; e[o + VY] = 0; }
    } else if (d.k === 'drone') { // hovers over you and lets go of a bolt
      if (e[o + S] === 0) { const near = Math.abs(p.x - e[o + X]) < 11 && p.dead <= 0, to = clamp(near ? p.x + p.vx * 0.25 : d.x, a, b), dx = clamp(to - e[o + X], -2.7 * DT, 2.7 * DT); e[o + X] += dx; e[o + VX] = p.x < e[o + X] ? -1 : 1; e[o + Y] = d.y + Math.sin(s.t * 2.4 + i) * 0.15; if (near && e[o + T] > 1.9 && Math.abs(p.x - e[o + X]) < 1.4 && p.y < e[o + Y]) { e[o + S] = 1; e[o + T] = 0; this.emit('beep', e[o + X], e[o + Y], 0); } }
      else if (e[o + T] > 0.42) { e[o + S] = 0; e[o + T] = 0; if (this.under(e[o + X], e[o + Y]) > -Infinity) this.lob(s, e[o + X], e[o + Y] - 0.4, e[o + X], 0.62); }
    } else if (d.k === 'mouse') { // wound up: a dash, a pause to wind down, a dash back
      const g = this.under(e[o + X], e[o + Y]); e[o + Y] = g; if (!e[o + VX]) e[o + VX] = -1;
      if (e[o + S] === 0) { if (e[o + T] > 0.8) { e[o + S] = 1; e[o + T] = 0; e[o + VX] = e[o + X] > (a + b) / 2 ? -1 : 1; } } else { e[o + X] += Math.sign(e[o + VX]) * (d.v ?? 7.5) * DT; if (e[o + X] < a || e[o + X] > b) { e[o + X] = clamp(e[o + X], a, b); e[o + S] = 0; e[o + T] = 0; } }
    } else if (d.k === 'snowball') { // rolls down its lane, bigger and bigger, breaks at the end and starts again
      if (e[o + S] === 1) { if (e[o + T] > (d.per ?? 1.2)) { e[o + S] = 0; e[o + T] = 0; e[o + X] = b; } return; }
      e[o + VX] = -(d.v ?? 4.6); e[o + X] += e[o + VX] * DT; const g = this.under(e[o + X], e[o + Y]); if (g > -Infinity) e[o + Y] = Math.max(g, e[o + Y] - 12 * DT);
      if (e[o + X] < a) { e[o + S] = 1; e[o + T] = 0; this.emit('poof', e[o + X], e[o + Y] + 0.8, 0); return; }
    } else if (d.k === 'penguin') { // waddles; sees you, flops on its belly and slides
      const g = this.under(e[o + X], e[o + Y]), st = e[o + S]; e[o + Y] = g;
      if (st === 0) { e[o + X] += e[o + VX] * DT; if (e[o + X] < a) e[o + VX] = Math.abs(e[o + VX]); if (e[o + X] > b) e[o + VX] = -Math.abs(e[o + VX]); if (e[o + T] > 0.9 && Math.abs(p.x - e[o + X]) < 7 && Math.abs(p.y - g) < 1.6 && p.dead <= 0) { e[o + S] = 1; e[o + T] = 0; e[o + VX] = (p.x < e[o + X] ? -1 : 1) * 1.3; this.emit('squeak', e[o + X], g, 0); } }
      else if (st === 1) { if (e[o + T] > 0.4) { e[o + S] = 2; e[o + T] = 0; } }
      else if (st === 2) { const x = e[o + X] + Math.sign(e[o + VX]) * 9 * (1 - e[o + T] / 1.5) * DT; if (this.under(x, g) > g - 0.6 && x > a - 2 && x < b + 2) e[o + X] = x; if (e[o + T] > 1.1) { e[o + S] = 3; e[o + T] = 0; } }
      else if (e[o + T] > 0.6) { e[o + S] = 0; e[o + T] = 0; }
    } else if (d.k === 'wisp') {
      e[o + X] = d.x + Math.sin(s.t * 1.1 + (d.ph ?? 0) * 6) * (d.dx ?? 0.6); e[o + Y] = d.y + Math.sin(s.t * 1.7 + (d.ph ?? 0) * 6) * (d.dy ?? 0.35); e[o + VX] = p.x < e[o + X] ? -1 : 1; if (Sim.wispOn(d, s.t) < 0.45) return;
    } else if (d.k === 'frog') { // sits, then leaps at the hero, as far as its patch allows
      const g = this.under(e[o + X], e[o + Y]);
      if (e[o + S] === 0) { e[o + Y] = g; e[o + VX] = p.x < e[o + X] ? -1 : 1; if (e[o + T] > 1.05 && Math.abs(p.x - e[o + X]) < 9 && p.dead <= 0) { e[o + S] = 1; e[o + T] = 0; e[o + VY] = 14; e[o + VX] = clamp(clamp(p.x, a, b) - e[o + X], -4.2, 4.2) / 0.82; this.emit('croak', e[o + X], g, 0); } }
      else { e[o + VY] -= 34 * DT; e[o + X] = clamp(e[o + X] + e[o + VX] * DT, a, b); e[o + Y] += e[o + VY] * DT; if (e[o + VY] < 0 && e[o + Y] <= g) { e[o + Y] = g; e[o + S] = 0; e[o + T] = 0; } }
    } else if (d.k === 'monkey') { // stays put and throws
      e[o + VX] = p.x < e[o + X] ? -1 : 1; if (e[o + S] === 0 && e[o + T] > 1.7 && Math.abs(p.x - e[o + X]) < 10 && Math.abs(p.y - e[o + Y]) < 7 && p.dead <= 0) { e[o + S] = 1; e[o + T] = 0; }
      if (e[o + S] === 1 && e[o + T] > 0.4) { e[o + S] = 0; e[o + T] = 0; if (this.under(p.x, p.y) > -Infinity) this.lob(s, e[o + X], e[o + Y] + 1.1, p.x, 1.05); }
    } else if (d.k === 'snapper') { // rooted; stretches its neck at whoever comes close
      const st = e[o + S], g = this.under(d.x, d.y); if (!d.h) e[o + Y] = g;
      if (st === 0) { if (e[o + T] > 1.1 && Math.abs(p.x - d.x) < 3.3 && Math.abs(p.y - e[o + Y]) < 3 && p.dead <= 0) { e[o + S] = 1; e[o + T] = 0; this.emit('rattle', d.x, g, 0); } }
      else if (st === 1) { if (e[o + T] > 0.42) { const dx = p.x - d.x, dy = p.y + 0.4 - e[o + Y], L = Math.max(1, Math.hypot(dx, dy) / 2.7); e[o + VX] = dx / L; e[o + VY] = Math.max(0.4, dy / L); e[o + S] = 2; e[o + T] = 0; this.emit('snap', d.x, g, 0); } }
      else if (st === 2) { if (e[o + T] > 0.42) { e[o + S] = 3; e[o + T] = 0; } } else if (e[o + T] > 0.5) { e[o + S] = 0; e[o + T] = 0; }
      const [hx, hy] = Sim.snapHead(e, o); if (p.dead <= 0 && this.touch(p, d.x + hx, e[o + Y] + hy - 0.35, 0.36, 0.75)) { if (p.ball > 0 || p.pound === 1) this.squash(s, i); else this.hurt(s, d.x + hx); return; }
    } else if (d.k === 'piranha') { // out of the water and back, always in the same rhythm
      const per = d.per ?? 2.6, u = (((s.t / per + (d.ph ?? 0)) % 1) + 1) % 1 * per, k = u / 1.05, was = e[o + Y]; e[o + X] = d.x; e[o + Y] = k < 1 ? d.y + (d.dy ?? 4) * 4 * k * (1 - k) : d.y - 2; e[o + VY] = e[o + Y] - was; if (k < DT * 2 && Math.abs(p.x - d.x) < 14) this.emit('plop', d.x, d.y, 0);
    } else if (d.k === 'vulture') { // circles, then swoops through where you are and climbs out on the other side
      const st = e[o + S], hx = d.x + Math.sin(s.t * 1.3) * (d.dx ?? 2.2), hy = d.y + Math.sin(s.t * 2.6) * 0.3;
      if (st === 0) { e[o + VX] = Math.cos(s.t * 1.3); e[o + X] = hx; e[o + Y] = hy; if (e[o + T] > 1.5 && Math.abs(p.x - hx) < 5 && p.y < hy - 1.2 && p.y > hy - 9 && p.dead <= 0) { e[o + S] = 1; e[o + T] = 0; e[o + HP] = hx; e[o + VX] = clamp(p.x + p.vx * 0.3 - hx, -6, 6) * 2; e[o + VY] = hy - p.y - 0.4; this.emit('screech', hx, hy, 0); } }
      else if (st === 1) { const u = Math.min(1, e[o + T] / 1.55); e[o + X] = e[o + HP] + e[o + VX] * u; e[o + Y] = d.y - e[o + VY] * Math.sin(u * Math.PI); if (u >= 1) { e[o + S] = 2; e[o + T] = 0; } }
      else { const dx = hx - e[o + X], dy = hy - e[o + Y], L = Math.hypot(dx, dy); if (L < 0.25) { e[o + S] = 0; e[o + T] = 0; } else { e[o + VX] = dx; e[o + X] += dx / L * 5 * DT; e[o + Y] += dy / L * 5 * DT; } }
    } else { // moth: drawn to the hero, gives up when they get away
      const near = Math.hypot(p.x - d.x, p.y - d.y) < 9 && p.dead <= 0, tx = near ? p.x : d.x, ty = near ? p.y + 0.4 : d.y;
      const L = Math.hypot(tx - e[o + X], ty - e[o + Y]) || 1, sp = near ? 3.1 : 2;
      e[o + VX] = toward(e[o + VX], (tx - e[o + X]) / Math.max(1, L) * sp, 9 * DT); e[o + VY] = toward(e[o + VY], (ty - e[o + Y]) / Math.max(1, L) * sp, 9 * DT);
      e[o + X] += e[o + VX] * DT; e[o + Y] += e[o + VY] * DT;
    }
    const grown = d.k === 'snowball' ? Sim.ballSize(d, e[o + X]) : 1; if (p.dead > 0 || !this.touch(p, e[o + X], e[o + Y], hw * grown * 0.85, h * grown)) return;
    if (p.ball > 0) { this.squash(s, i); return; }
    const above = p.vy < 0 && p.y > e[o + Y] + h * 0.45;
    const guarded = SPIKY.includes(d.k) || (d.k === 'scorpion' && (e[o + S] === 1 || e[o + S] === 2)); // a raised sting
    if (above && (!guarded || p.pound === 1)) { const smashing = p.pound === 1; this.squash(s, i); if (!smashing) this.bounceOff(p, p.pj); }
    else this.hurt(s, e[o + X]);
  }

  /**
   * The giant pin that hunts the hero. It has weight: drops in, rolls, leaps over gaps and ploughs through cracked clay.
   * At the last gap it jumps short, hits the far wall and falls for good.
   * States: 0 waiting, 1 rolling, 2 in the air, 3 falling to its end, 4 gone.
   */
  private chaser(s: State, i: number, d: Ent) {
    const p = s.p, e = s.e, o = i * N, G = 40, st = e[o + S];
    if (st === 4) return;
    if (st === 0) {
      if (p.x < d.a! || p.dead > 0) return;
      const x = Math.max(2.5, p.x - 10.5); e[o + X] = x; e[o + Y] = this.groundTop(x) + 9; e[o + VX] = 2.5; e[o + VY] = -4; e[o + S] = 2; e[o + T] = 0; this.emit('chase', x, e[o + Y], 0); return;
    }
    e[o + T] += DT;
    if (st === 1) {
      const x = e[o + X], v = (d.v ?? 5) + clamp((p.x - x - 10) * 0.8, 0, 6);
      if (this.groundTop(x + 0.7) === -Infinity) { // an edge: gather itself and leap to the next ground
        let to = Infinity, y = 0; for (const g of this.L.grounds) if (g.x0 > x && g.x0 < to) { to = g.x0; y = g.ys[0]; }
        const last = to > d.b!, dx = to - x + (last ? -1.9 : 2.2), t = clamp(dx / 10.5, 0.55, 1.05);
        e[o + VX] = dx / t; e[o + VY] = ((last ? y - 1.4 : y) - e[o + Y]) / t + (G * t) / 2; e[o + S] = 2; e[o + T] = 0; this.emit('leap', x, e[o + Y], 0);
      } else { e[o + VX] = v; e[o + X] += v * DT; e[o + Y] = this.groundTop(e[o + X]); }
    } else {
      e[o + VY] -= G * DT; e[o + X] += e[o + VX] * DT; e[o + Y] += e[o + VY] * DT;
      const floor = this.groundTop(e[o + X]);
      if (st === 2) {
        if (e[o + X] > d.b! && this.groundTop(e[o + X] + 2) > e[o + Y]) { e[o + S] = 3; e[o + VX] = -1.6; e[o + VY] = Math.min(e[o + VY], 1); this.emit('crash', e[o + X] + 1.9, e[o + Y] + 2, 0); this.emit('plunge', e[o + X], e[o + Y], 0); }
        else if (e[o + VY] < 0 && e[o + Y] <= floor) { e[o + Y] = floor; e[o + S] = 1; e[o + T] = 0; this.emit('slam', e[o + X], floor, 0); }
      } else if (e[o + T] > 1.6 && e[o + Y] < d.y - 16) { e[o + S] = 4; this.emit('slam', e[o + X], e[o + Y], 0); return; }
    }
    // Whatever stands in the way is flattened.
    for (const j of this.active) {
      const q = this.L.ents[j], w = j * N; if (!e[w + A]) continue;
      if (FOES.includes(q.k) && Math.abs(e[w + X] - e[o + X]) < 2 && Math.abs(e[w + Y] - e[o + Y]) < 3) { e[w + A] = 0; e[w + T] = 0; this.emit('squash', e[w + X], e[w + Y], j); }
      if (q.k === 'crack' && q.x < e[o + X] + 1.9 && q.x + (q.w ?? 1) > e[o + X] - 1 && Math.abs(q.y - e[o + Y]) < 4) this.smash(s, j);
    }
    const lead = p.x - e[o + X];
    if (st !== 3 && lead < 2 && lead > -2 && p.y < e[o + Y] + 3.9 && p.y > e[o + Y] - 1.4 && p.dead <= 0 && !s.done) { this.emit('hurt', p.x, p.y, 0); this.kill(s, 0.9); }
  }

  private bossHit(s: State, i: number, next: number) {
    const o = i * N, p = s.p;
    s.e[o + HP]--; s.e[o + T] = 0;
    this.emit('bosshit', s.e[o + X], s.e[o + Y] + 2, s.e[o + HP]);
    if (s.e[o + HP] <= 0) { s.e[o + S] = 5; s.gates |= 1 << this.L.ents[i].id!; s.beads += 25; this.emit('bossdead', s.e[o + X], s.e[o + Y] + 1, i); }
    else s.e[o + S] = next;
    p.inv = Math.max(p.inv, 0.6);
  }
  private bossTouch(s: State, i: number, hw: number, h: number, weak: boolean) {
    const p = s.p, o = i * N, e = s.e;
    if (p.dead > 0 || !this.touch(p, e[o + X], e[o + Y], hw, h)) return;
    if (p.vy < 0 && p.y > e[o + Y] + h * 0.5) {
      this.bounceOff(p, 1);
      if (weak) this.bossHit(s, i, 4); else this.emit('boing', p.x, p.y, 0);
      p.vx = (p.x < e[o + X] ? -1 : 1) * 5;
    } else if (!weak) this.hurt(s, e[o + X]);
  }

  /** Throws one of the pooled projectiles so that it lands at tx. */
  private lob(s: State, x: number, y: number, tx: number, flight = 1.55) {
    const e = s.e, slot = this.L.ents.findIndex((q, j) => q.k === 'toast' && !e[j * N + A]); if (slot < 0) return;
    const q = slot * N, floor = this.under(tx, this.L.free ? s.p.y + 0.5 : 0); e[q + A] = 1; e[q + T] = 0; e[q + X] = x; e[q + Y] = y; e[q + VY] = ((26 * flight * flight) / 2 - (y - floor)) / flight; e[q + VX] = (tx - x) / flight; this.emit('toast', x, y, 0);
  }

  /**
   * The later bosses share one brain: a list of moves for each number of hearts left, then a dizzy spell to jump on them.
   * A counts the moves made. States: 1 gathering, 2 charge, 3 dizzy, 4 hit, 5 beaten, 6 in the air, 7 underground, 8 about to burst out, 9 barrage.
   */
  private beast(s: State, i: number, d: Ent) {
    const p = s.p, e = s.e, o = i * N, { hw } = BOSSES[d.k]!, h = bossHeight(d.k, e[o + HP]), a = d.a! + hw, b = d.b! - hw, hp = e[o + HP], moves = MOVES[d.k]![Math.max(0, hp - 1)], now = moves[e[o + A] - 2], rush = 1 - (hp - 1) / BOSSES[d.k]!.hp;
    e[o + T] += DT; const floor = this.groundTop(clamp(e[o + X], a, b)), go = (st: number) => { e[o + S] = st; e[o + T] = 0; };
    switch (e[o + S]) {
      case 0: if (p.x > d.a! && p.x < d.b!) { go(1); e[o + A] = 1; this.emit('boss', e[o + X], e[o + Y], i); } return;
      case 1: {
        if (e[o + T] < 0.95 - rush * 0.35) break;
        const m = moves[e[o + A] - 1]; if (!m) { e[o + A] = 1; go(3); this.emit('dizzy', e[o + X], floor + h, 0); break; }
        e[o + A]++; e[o + VX] = p.x < e[o + X] ? -1 : 1;
        if (m === 'c') { go(2); this.emit('charge', e[o + X], e[o + Y], 0); } else if (m === 'b') { go(9); e[o + VX] = 0; } else if (m === 's') { go(10); e[o + VY] = 0; } else if (m === 'd') { go(11); e[o + VX] = 0; this.emit('roar', e[o + X], floor + h, 0); } else if (m === 'u') { go(7); this.emit('dig', e[o + X], floor, 0); }
        else { go(6); e[o + VY] = m === 'h' ? 13 : 17; e[o + VX] = (clamp(p.x, a, b) - e[o + X]) / (e[o + VY] / 17); this.emit('leap', e[o + X], e[o + Y], 0); }
        break;
      }
      case 2: e[o + X] += e[o + VX] * (8.5 + rush * 3) * DT; if (e[o + X] < a || e[o + X] > b) { e[o + X] = clamp(e[o + X], a, b); this.emit('crash', e[o + X] + e[o + VX] * hw, floor + 1, 0); go(1); } break;
      case 6:
        e[o + VY] -= 34 * DT; e[o + X] = clamp(e[o + X] + e[o + VX] * DT, a, b); e[o + Y] += e[o + VY] * DT;
        if (e[o + VY] < 0 && e[o + Y] <= floor) { if (now === 'l') this.slam(s, o, floor, 1); else { e[o + Y] = floor; go(1); this.emit('slam', e[o + X], floor, 0); } }
        break;
      case 7: e[o + X] = clamp(toward(e[o + X], p.x, (7 + rush * 3) * DT), a, b); e[o + Y] = floor; if ((e[o + T] > 0.9 && Math.abs(e[o + X] - clamp(p.x, a, b)) < 0.3) || e[o + T] > 3.4) { go(8); this.emit('rumble', e[o + X], floor, 0); } break;
      case 8: if (e[o + T] > 0.6) { go(6); e[o + Y] = floor - 1; e[o + VY] = 19; e[o + VX] = (e[o + X] < (a + b) / 2 ? 1 : -1) * 4.2; this.emit('burst', e[o + X], floor, 0); } break;
      case 9: { const n = 4 + Math.round(rush * 4); if (e[o + VX] < n && e[o + T] > 0.36) { e[o + T] = 0; this.lob(s, e[o + X], e[o + Y] + h, clamp(p.x + [0, 3, -3, 1.5, -1.5][e[o + VX] % 5], d.a! + 0.4, d.b! - 0.4), 1.35); e[o + VX]++; } else if (e[o + VX] >= n && e[o + T] > 1.1) go(1); break; }
      case 10: { const n = 2 + Math.round(rush * 2); if (e[o + VY] < n && e[o + T] > 0.62) { e[o + T] = 0; e[o + VY]++; const j = this.L.ents.findIndex((q, k2) => q.k === 'wave' && !e[k2 * N + A]); if (j >= 0) { const w = j * N; e[w + A] = 1; e[w + T] = 0; e[w + X] = e[o + X] + e[o + VX] * (hw + 0.4); e[w + Y] = floor; e[w + VX] = e[o + VX] * 9.5; this.emit('spit', e[w + X], floor + 0.6, 0); } } else if (e[o + VY] >= n && e[o + T] > 1.3) { e[o + VY] = 0; go(1); } break; }
      case 11: { const n = 4 + Math.round(rush * 4); if (e[o + VX] < n && e[o + T] > 0.42) { e[o + T] = 0; const x = clamp(p.x + [0, 2.6, -2.6, 0, 4][e[o + VX] % 5], d.a! + 0.4, d.b! - 0.4); this.lob(s, x, floor + 12, x, 1); e[o + VX]++; } else if (e[o + VX] >= n && e[o + T] > 1.2) go(1); break; }
      case 3: if (e[o + T] > 3.2) go(1); break; // long enough for Thud to cross half the arena
      case 4: e[o + A] = 1; if (e[o + T] > 0.9) go(1); break;
      case 5: return;
    }
    if (e[o + S] < 6 || e[o + S] >= 9) e[o + Y] = floor;
    if (e[o + S] !== 4 && e[o + S] !== 7 && e[o + S] !== 8) this.bossTouch(s, i, hw - 0.15, h, e[o + S] === 3);
  }

  /** King Gulpo: aims, charges, knocks himself silly on the wall. */
  private gulpo(s: State, i: number, d: Ent) {
    const p = s.p, e = s.e, o = i * N, a = d.a!, b = d.b!;
    e[o + T] += DT;
    switch (e[o + S]) {
      case 0: if (p.x > a && p.x < b) { e[o + S] = 1; e[o + T] = 0; this.emit('boss', e[o + X], e[o + Y], i); } return;
      case 1: e[o + VX] = p.x < e[o + X] ? -1 : 1; if (e[o + T] > 1.05) { e[o + S] = 2; e[o + T] = 0; this.emit('charge', e[o + X], e[o + Y], 0); } break;
      case 2:
        e[o + X] += e[o + VX] * (7.5 + (3 - e[o + HP]) * 1.8) * DT;
        if (e[o + X] < a + 1.6 || e[o + X] > b - 1.6) { e[o + X] = clamp(e[o + X], a + 1.6, b - 1.6); e[o + S] = 3; e[o + T] = 0; this.emit('crash', e[o + X] + e[o + VX] * 1.5, e[o + Y] + 1, 0); }
        break;
      case 3: if (e[o + T] > 2.5) { e[o + S] = 1; e[o + T] = 0; } break;
      case 4: if (e[o + T] > 0.9) { e[o + S] = 1; e[o + T] = 0; } break;
      case 5: return;
    }
    e[o + Y] = this.groundTop(e[o + X]);
    if (e[o + S] !== 4) this.bossTouch(s, i, GULPO[0] - 0.2, GULPO[1], e[o + S] === 3);
  }

  /** The Toastmaster: never moves, fires toast, overheats. */
  private toaster(s: State, i: number, d: Ent) {
    const p = s.p, e = s.e, o = i * N;
    e[o + T] += DT;
    const lvl = 3 - e[o + HP];
    if (e[o + S] === 0) { if (p.x > d.a! && p.x < d.b!) { e[o + S] = 1; e[o + T] = 0; this.emit('boss', d.x, d.y, i); } return; }
    if (e[o + S] === 1 && e[o + T] > 1.3) { e[o + S] = 2; e[o + T] = 0; e[o + VX] = 0; }
    else if (e[o + S] === 2) {
      const total = 4 + lvl * 2, gap = 0.55 - lvl * 0.07;
      if (e[o + VX] < total && e[o + T] > gap) {
        e[o + T] = 0;
        let slot = -1; this.L.ents.forEach((q, j) => { if (q.k === 'toast' && !e[j * N + A] && slot < 0) slot = j; });
        if (slot >= 0) {
          const q = slot * N, spread = [0, 3.2, -3.2, 1.6, -1.6][e[o + VX] % 5], flight = 1.55, tx = clamp(p.x + spread, d.a! + 0.4, d.b! - 0.4);
          e[q + A] = 1; e[q + T] = 0; e[q + X] = d.x; e[q + Y] = d.y + TOASTER[1]; e[q + VY] = (26 * flight * flight / 2 - TOASTER[1]) / flight; e[q + VX] = (tx - d.x) / flight;
          this.emit('toast', d.x, d.y + TOASTER[1], 0);
        }
        e[o + VX]++;
      } else if (e[o + VX] >= total && e[o + T] > 1.5) { e[o + S] = 3; e[o + T] = 0; this.emit('overheat', d.x, d.y + TOASTER[1], 0); }
    } else if (e[o + S] === 3 && e[o + T] > 3.6) { e[o + S] = 1; e[o + T] = 0; }
    else if (e[o + S] === 4 && e[o + T] > 0.8) { e[o + S] = 1; e[o + T] = 0; }
  }
  private toasterTop(s: State, i: number) {
    const p = s.p, d = this.L.ents[i], weak = s.e[i * N + S] === 3;
    p.y = d.y + TOASTER[1]; this.bounceOff(p, 1); p.vy = 13; p.vx = (p.x < d.x ? -1 : 1) * 8; p.lock = 0.35;
    if (weak) this.bossHit(s, i, 4); else { this.emit('sizzle', p.x, p.y, 0); this.hurt(s, d.x); }
  }

  private slam(s: State, o: number, floor: number, next: number) {
    const e = s.e; let dir = -1;
    e[o + Y] = floor; e[o + VY] = 0; e[o + S] = next; e[o + T] = 0;
    this.L.ents.forEach((q, j) => {
      const w = j * N;
      if (q.k !== 'wave' || e[w + A] || dir > 1) return;
      e[w + A] = 1; e[w + T] = 0; e[w + X] = e[o + X] + dir * 2; e[w + Y] = floor; e[w + VX] = dir * 8.5; dir += 2;
    });
    this.emit('slam', e[o + X], floor, 0);
  }

  /** The Rolling Pin: rolls, leaps, and ends up dizzy. */
  private pin(s: State, i: number, d: Ent) {
    const p = s.p, e = s.e, o = i * N, a = d.a! + 1.3, b = d.b! - 1.3, hp = e[o + HP], floor = this.groundTop(clamp(e[o + X], a, b));
    e[o + T] += DT;
    const leap = hp === 4 || hp <= 2;
    switch (e[o + S]) {
      case 0: if (p.x > d.a! && p.x < d.b!) { e[o + S] = 1; e[o + T] = 0; e[o + VX] = 0; this.emit('boss', e[o + X], e[o + Y], i); } return;
      case 1: if (e[o + T] > (hp > 2 ? 1 : 0.75)) { e[o + T] = 0; e[o + VX] = p.x < e[o + X] ? -1 : 1; e[o + S] = leap ? 6 : 2; if (leap) { e[o + VY] = 17; e[o + VX] = (clamp(p.x, a, b) - e[o + X]) / 1; this.emit('leap', e[o + X], e[o + Y], 0); } else this.emit('charge', e[o + X], e[o + Y], 0); } break;
      case 2:
        e[o + X] += e[o + VX] * (hp === 5 ? 9 : 11) * DT;
        if (e[o + X] < a || e[o + X] > b) { e[o + X] = clamp(e[o + X], a, b); e[o + S] = 3; e[o + T] = 0; this.emit('crash', e[o + X] + e[o + VX] * 2, e[o + Y] + 1, 0); }
        break;
      case 6:
        e[o + VY] -= 34 * DT; e[o + X] = clamp(e[o + X] + e[o + VX] * DT, a, b); e[o + Y] += e[o + VY] * DT;
        if (e[o + Y] <= floor) this.slam(s, o, floor, hp <= 2 ? 7 : 3);
        break;
      case 7: if (e[o + T] > 0.7) { e[o + S] = 8; e[o + T] = 0; e[o + VX] = clamp(p.x, a, b) - e[o + X]; e[o + VY] = 17; this.emit('leap', e[o + X], e[o + Y], 0); } break;
      case 8:
        e[o + VY] -= 34 * DT; e[o + X] = clamp(e[o + X] + e[o + VX] * DT, a, b); e[o + Y] += e[o + VY] * DT;
        if (e[o + Y] <= floor) this.slam(s, o, floor, 3);
        break;
      case 3: if (e[o + T] > 2.4) { e[o + S] = 1; e[o + T] = 0; } break;
      case 4: if (e[o + T] > 0.9) { e[o + S] = 1; e[o + T] = 0; } break;
      case 5: return;
    }
    if (e[o + S] < 6) e[o + Y] = floor;
    if (e[o + S] !== 4) this.bossTouch(s, i, PIN[0] - 0.15, PIN[1], e[o + S] === 3);
  }
}
