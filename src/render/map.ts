/** The road through all the levels: a clay board with a path, padlocks and the hero as the playing piece. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOSSES, type Level } from '../sim/sim.ts';
import { Bits } from './bits.ts';
import { boil, boilStep, clay, rng, sculpt, tint } from './clay.ts';
import { cheer, Eye, figure, hatMesh, hero, letters, mesh, prop, type Figure, type Rig } from './models.ts';
import { LOOKS, slab } from './world.ts';

const STEP = 5.4, DOTS = 6, Z = [1.3, -1.5, 1.1, -1.4, 1.5, -1.2, 1.4, -1.5, 1.2, -0.4], RISE = 0.75, GREY = new THREE.Color(0x8d8793), DISC = [0x3f9a35, 0xd94f7c, 0x5a48c8, 0xd9622a, 0x2f9fb8, 0xb8703a, 0x2f8f4a, 0xa8488f];
interface Node { p: THREE.Vector3; disc: THREE.MeshStandardMaterial; group: THREE.Group; lock: THREE.Object3D; eyes: Eye[]; blanks: THREE.Object3D[]; open: number; color: THREE.Color; shake: number; pop: number }
export type MapEvent = 'dot' | 'shake' | 'unlock' | 'hop' | 'land' | 'ready';

export class MapView {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(30, 16 / 9, 2, 90); focus = 18; at = 0; exposure = 1;
  on: (e: MapEvent, node: number) => void = () => {};
  private nodes: Node[] = []; private dots: THREE.InstancedMesh; private lit: number[] = []; private rigs: Rig[]; private who = 0; private bosses: { f: Figure; node: number; flat: number }[] = [];
  private bits = new Bits(); private sun = new THREE.DirectionalLight(0xfff0dc, 3.2); private look = new THREE.Vector3(); private tick = -1; private t = 0; private yaw = 0;
  private plan: { at: number; run: () => void }[] = []; private clock = 0; private hop: { a: THREE.Vector3; b: THREE.Vector3; u: number; len: number; h: number } | null = null; private pos = new THREE.Vector3();
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private v = new THREE.Vector3(); private s = new THREE.Vector3(); private col = new THREE.Color();
  private skyA: THREE.Color[]; private levels: Level[]; private beaten: (i: number) => boolean = () => false;

  /** levels: the ten of this board; first: the number of the first one, counting from 0. */
  constructor(levels: Level[], first: number, env: THREE.Texture | null) {
    this.levels = levels; this.scene.environment = env; this.scene.environmentIntensity = 0.32; this.skyA = LOOKS.map((k) => new THREE.Color(k.sky[0]).lerp(new THREE.Color(k.sky[1]), 0.55)); this.scene.background = this.skyA[0].clone();
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.035; this.sun.shadow.radius = 5; Object.assign(this.sun.shadow.camera, { left: -16, right: 16, top: 14, bottom: -14, near: 1, far: 60 });
    this.scene.add(this.sun, this.sun.target, new THREE.HemisphereLight(0xe8f4ff, 0x9a7a5a, 1.15), this.bits.mesh);
    const steps = [...new Set(levels.map((l) => l.world))], at = (i: number) => new THREE.Vector3(i * STEP, steps.indexOf(levels[i].world) * RISE, Z[i % Z.length]), P = levels.map((_, i) => at(i)), r = rng(21), still: THREE.BufferGeometry[] = [];
    const put = (name: string, x: number, y: number, z: number, s: number) => still.push(prop(name).clone().scale(s, s, s).rotateY((r() - 0.5) * 0.8).translate(x, y, z));
    // One slab per world, each a step higher.
    for (let a = 0; a < levels.length;) {
      const w = levels[a].world, K = LOOKS[w]; let b = a; while (b + 1 < levels.length && levels[b + 1].world === w) b++;
      const x0 = a === 0 ? -9 : (a - 0.5) * STEP, x1 = b === levels.length - 1 ? b * STEP + 9 : (b + 0.5) * STEP, y = steps.indexOf(w) * RISE;
      still.push(slab(x0, y - 7, x1 - x0, 6.75, -8, 3.7, 0.25, K.body, 0.08, a + 1), slab(x0 - 0.12, y - 0.55, x1 - x0 + 0.3, 0.55, -8.1, 3.9, 0.22, K.top, 0.06, a + 2));
      for (let q = 0; q < 3; q++) still.push(slab(x0 + 0.3, y - 1.6 - q * 1.3, x1 - x0 - 0.6, 0.24, 3.3, 3.82, 0.1, K.strata[q], 0.16, a * 9 + q));
      for (let x = x0 + 1; x < x1 - 0.6; x += 1.5 + r() * 1.3) { const n = K.dress[(r() * K.dress.length) | 0][0]; put(n, x, y - 0.03, -4.6 - r() * 2.8, 0.9 + r() * 0.5); if (r() < 0.6) { const m = K.dress[(r() * 2) | 0][0]; put(m, x + 0.6, y - 0.03, 2.9 + r() * 0.4, 0.5 + r() * 0.25); } }
      for (let x = x0; x < x1; x += 4.6) { const [n, s] = K.back[(r() * K.back.length) | 0]; still.push(tint(prop('bush').clone().scale(5 + r() * 2, 6 + r() * 3, 3).translate(x + r() * 2, y - 3.4, -13 - r() * 2), K.hills[0]), tint(prop('bush').clone().scale(8, 11, 3).translate(x + 2, y - 3, -20), K.hills[1])); put(n, x + r() * 3, y - 1.2, -10.5, s * 1.15); }
      a = b + 1;
    }
    for (const g of still) for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(n)) g.deleteAttribute(n);
    // Merged in stretches, so whatever is off screen is skipped; the hills at the back cast no shadow.
    const bins = new Map<string, THREE.BufferGeometry[]>(), mat = clay({ vertexColors: true });
    for (const g of still) { g.computeBoundingBox(); const c = g.boundingBox!, far = c.max.z < -8.5, k = (far ? 'b' : 'a') + Math.floor((c.min.x + c.max.x) / 2 / 9); (bins.get(k) ?? bins.set(k, []).get(k)!).push(g); }
    for (const [k, list] of bins) { const m = new THREE.Mesh(mergeGeometries(list)!, mat); m.castShadow = k[0] === 'a'; m.receiveShadow = true; this.scene.add(m); list.forEach((g) => g.dispose()); }

    // Stepping stones between levels.
    this.dots = new THREE.InstancedMesh(tint(new THREE.SphereGeometry(0.27, 14, 10).scale(1, 0.45, 1), 0xffffff), clay({ vertexColors: true, scale: 0.7 }), (levels.length - 1) * DOTS); this.dots.castShadow = this.dots.receiveShadow = true; this.dots.frustumCulled = false; this.dots.setColorAt(0, GREY); this.scene.add(this.dots); this.lit = Array((levels.length - 1) * DOTS).fill(0);
    const lockMesh = new THREE.Group(); lockMesh.add(mesh(sculpt([{ t: 'c', a: [-0.27, 0.5, 0], b: [-0.27, 0.85, 0], r: 0.085, c: 0xc4d0de }, { t: 'c', a: [0.27, 0.5, 0], b: [0.27, 0.85, 0], r: 0.085, c: 0xc4d0de }, { t: 'c', a: [-0.27, 0.85, 0], b: [0, 1.08, 0], r: 0.085, c: 0xc4d0de, k: 0.06 }, { t: 'c', a: [0.27, 0.85, 0], b: [0, 1.08, 0], r: 0.085, c: 0xc4d0de, k: 0.06 }, { t: 'b', p: [0, 0.32, 0], s: [0.46, 0.34, 0.2], r: 0.12, c: 0xffb81c, k: 0.02 }, { t: 'e', p: [0, 0.38, 0.2], r: [0.09, 0.09, 0.06], c: 0x3a2130, k: 0.01 }, { t: 'c', a: [0, 0.36, 0.2], b: [0, 0.2, 0.2], r: 0.035, c: 0x3a2130, k: 0.02 }], 0.04)));
    P.forEach((p, i) => {
      const w = levels[i].world, g = new THREE.Group(), color = new THREE.Color(DISC[w]), disc = clay({ vertexColors: true, color, scale: 0.5 }); g.position.copy(p); this.scene.add(g);
      const d = mesh(prop('button'), disc); d.scale.set(1.6, 1.9, 1.6); g.add(d); const base = mesh(prop('buttonBase'), clay({ vertexColors: true, color: 0xffffff })); base.scale.set(1.5, 1, 1.5); g.add(base);
      for (const l of letters(String(first + i + 1), [0xfff6e6])) { const m = mesh(l.g, clay({ vertexColors: true, scale: 0.5 })); m.scale.set(0.68, 0.68, 0.6); m.position.set(0.6 + l.x * 0.6, 0.95, 0.35); m.rotation.x = -0.5; g.add(m); }
      const eyes: Eye[] = [], blanks: THREE.Object3D[] = []; [-0.5, 0, 0.5].forEach((x) => { const e = new Eye(0.19); e.position.set(x, 0.2, 1.62 - Math.abs(x) * 0.25); e.rotation.x = -0.5; eyes.push(e); const b = mesh(tint(new THREE.SphereGeometry(0.15, 12, 8), 0x8d8793)); b.position.copy(e.position); blanks.push(b); g.add(e, b); });
      const L = lockMesh.clone(); L.position.set(-0.6, 0.4, 0.1); L.scale.setScalar(1.15); g.add(L);
      this.nodes.push({ p, disc, group: g, lock: L, eyes, blanks, open: 0, color, shake: 0, pop: 0 });
      const boss = levels[i].ents.find((e) => e.k in BOSSES); if (boss) { const f = figure(boss.k); f.root.scale.setScalar(0.85); f.root.position.set(p.x + 1.3, p.y, -4.2); this.scene.add(f.root); this.bosses.push({ f, node: i, flat: 0 }); }
    });
    this.rigs = [0, 1, 2].map((h) => { const g = hero(h); g.root.scale.setScalar(1.25); g.root.visible = false; this.scene.add(g.root); return g; });
  }

  private stand(i: number) { const n = this.nodes[i].p; return new THREE.Vector3(n.x - 0.62, n.y + 0.4, n.z + 0.05); }
  /** Where the k-th stone between two levels lies: a lazy curve that steps up with the ground. */
  private stone(i: number, u: number, out: THREE.Vector3) {
    const a = this.nodes[i].p, b = this.nodes[i + 1].p, e = u * u * (3 - 2 * u); out.set(a.x + (b.x - a.x) * u, u < 0.5 ? a.y : b.y, a.z + (b.z - a.z) * e); return out;
  }

  /** Puts the board in a given state. closed: a level to keep locked for now, because its opening is about to be shown. */
  set(o: { open: (i: number) => boolean; done: (i: number) => boolean; eyes: (i: number) => number; at: number; hero: number; hat: number; closed?: number }) {
    this.plan = []; this.clock = 0; this.hop = null; this.bits.clear(); this.at = o.at; this.who = o.hero; this.beaten = o.done;
    this.nodes.forEach((n, i) => { n.open = o.open(i) && i !== o.closed ? 1 : 0; n.shake = n.pop = 0; n.lock.visible = !n.open; n.eyes.forEach((e, k) => { const has = !!(o.eyes(i) & (1 << k)); e.visible = has; n.blanks[k].visible = !has && !!n.open; }); });
    this.lit = this.lit.map((_, k) => { const i = Math.floor(k / DOTS) + 1; return o.open(i) && i !== o.closed ? 1 : 0; });
    this.rigs.forEach((g, h) => { g.root.visible = h === o.hero; g.hat.clear(); if (o.hat) g.hat.add(hatMesh(o.hat)); }); this.pos.copy(this.stand(o.at)); this.look.copy(this.nodes[o.at].p); this.bosses.forEach((b) => (b.flat = o.done(b.node) ? 1 : 0));
  }
  private burstOpen(i: number) { const n = this.nodes[i]; n.open = 1; n.pop = 1; n.lock.visible = false; n.blanks.forEach((b) => (b.visible = true)); this.bits.burst(n.p.x, n.p.y + 0.9, n.p.z, 40, [0xffb81c, 0xc4d0de, 0xffd23f, 0xff4f8b, 0x59d0ff], 8, 0.15, n.p.y); for (const d of [-1, 1]) this.bits.cannon(n.p.x - d * 2.6, n.p.y, n.p.z, d * 0.6, 26, [0xff7a1f, 0x59c43b, 0x7a4fd0, 0xffd23f, 0xff4f8b, 0x59d0ff], n.p.y); this.on('unlock', i); }
  /** Finishing a level for the first time: stones light up, the padlock bursts, and the piece hops over. */
  advance(to: number, unlock: boolean) {
    const from = this.at, base = (to - 1) * DOTS; let t = 0.7; const plan = (at: number, run: () => void) => this.plan.push({ at, run }); this.plan = []; this.clock = 0;
    if (unlock) {
      for (let k = 0; k < DOTS; k++) { plan(t, () => { this.lit[base + k] = 1; this.on('dot', k); }); t += 0.13; }
      t += 0.15; plan(t, () => { this.nodes[to].shake = 1; this.on('shake', to); }); t += 0.75;
      plan(t, () => this.burstOpen(to));
      t += 0.9;
    }
    plan(t, () => this.walk(from, to));
  }
  /** Off to the next board: hops away over the edge. */
  leave() { const a = this.stand(this.at), stops = [2.4, 4.8, 7.2, 9.8].map((d) => new THREE.Vector3(a.x + d, a.y - 0.3, a.z)); this.hopAll(stops, () => {}); }
  /** Comes in from the left, breaks the first padlock and lands on it. */
  arrive() {
    const n = this.nodes[0], to = this.stand(0); this.at = 0; this.pos.set(to.x - 7.6, to.y - 0.36, to.z); this.look.copy(n.p); this.clock = 0;
    this.plan = [{ at: 0.6, run: () => { n.shake = 1; this.on('shake', 0); } }, { at: 1.35, run: () => this.burstOpen(0) }, { at: 2.2, run: () => this.hopAll([new THREE.Vector3(to.x - 5, to.y - 0.3, to.z), new THREE.Vector3(to.x - 2.5, to.y - 0.3, to.z), to], () => { n.pop = 0.6; this.on('land', 0); this.on('ready', 0); }) }];
  }
  /** Hops along the stones, two at a time. */
  walk(from: number, to: number) {
    this.at = to; const dir = Math.sign(to - from), stops: THREE.Vector3[] = []; if (!dir) { this.on('ready', to); return; }
    for (let i = from; i !== to; i += dir) { if (Math.abs(to - from) === 1) for (const u of [0.3, 0.62]) stops.push(this.stone(Math.min(i, i + dir), dir > 0 ? u : 1 - u, new THREE.Vector3()).add(new THREE.Vector3(0, 0.14, 0))); stops.push(this.stand(i + dir)); }
    this.hopAll(stops, () => { this.nodes[to].pop = 0.6; this.on('land', to); this.on('ready', to); }, Math.abs(to - from) === 1 ? 0.34 : 0.26);
  }
  private hopAll(stops: THREE.Vector3[], done: () => void, len = 0.34) {
    let k = 0; const next = () => { const a = this.pos.clone(), b = stops[k++]; this.hop = { a, b, u: 0, len, h: k === stops.length ? 1.5 : 0.95 }; this.after = k < stops.length ? next : done; this.on('hop', this.at); }; next();
  }
  private after: () => void = () => {};
  get busy() { return this.plan.length > 0 || !!this.hop; }
  refuse(i: number) { this.nodes[i].shake = 1; }

  frame(dt: number, aspect: number) {
    this.t += dt; this.clock += dt; while (this.plan.length && this.clock >= this.plan[0].at) this.plan.shift()!.run();
    const st = Math.floor(this.t * 12), k = st / 12, fresh = st !== this.tick; this.tick = st; if (fresh) { boil.value.set((st * 0.37) % 1, (st * 0.71) % 1, (st * 0.53) % 1).multiplyScalar(0.35); boilStep.value = st % 60; }
    let lift = 0; const dirX = this.hop ? this.hop.b.x - this.hop.a.x : 0;
    if (this.hop) { const h = this.hop; h.u += dt / h.len; const u = Math.min(1, h.u); this.pos.lerpVectors(h.a, h.b, u); lift = Math.sin(u * Math.PI) * h.h; if (u >= 1) { this.pos.copy(h.b); this.hop = null; this.bits.burst(h.b.x, h.b.y, h.b.z, 4, [0xfff0d8], 2, 0.07, h.b.y); this.after(); } }
    const g = this.rigs[this.who]; this.yaw += ((dirX ? Math.sign(dirX) * 1.1 : 0) - this.yaw) * (1 - Math.exp(-dt * 14));
    if (this.hop) { const u = this.hop.u, sy = 1 + Math.sin(u * Math.PI) * 0.16; g.body.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); g.body.rotation.set(0, 0, 0); g.hands.forEach((q, i) => { q.position.x = (i ? 1 : -1) * [0.55, 0.47, 0.8][this.who]; q.position.y = [0.75, 1, 0.8][this.who]; }); g.root.rotation.set(0, this.yaw, 0); g.eyes.forEach((e) => { e.look(0.3, 0.3); e.scale.y = 1; }); }
    else if (fresh) { const up = cheer(g, k * 0.62, 0) * 0.25; g.root.rotation.y = Math.sin(k) * 0.3 + this.yaw; g.root.userData.up = up; }
    g.root.position.set(this.pos.x, this.pos.y + lift + (this.hop ? 0 : (g.root.userData.up ?? 0)), this.pos.z);
    this.bosses.forEach((b) => (b.f.root.visible = Math.abs(b.f.root.position.x - this.look.x) < 16));
    this.nodes.forEach((n, i) => {
      n.group.visible = Math.abs(n.p.x - this.look.x) < 14;
      n.shake = Math.max(0, n.shake - dt * 1.35); n.pop = Math.max(0, n.pop - dt * 1.6); n.lock.rotation.z = Math.sin(this.t * 42) * 0.24 * (n.shake > 0 ? 1 : 0); n.lock.scale.setScalar(1.15 + (n.shake > 0 ? (1 - n.shake) * 0.35 : 0));
      const pulse = i === this.at && !this.hop ? Math.sin(k * 4) * 0.025 : 0, w = 1 + pulse + Math.sin((1 - n.pop) * 20) * n.pop * 0.22; n.group.scale.set(w, n.pop ? 2 - w : 1, w); n.disc.color.copy(GREY).lerp(n.color, n.open); if (fresh) n.eyes.forEach((e, q) => e.look(Math.sin(k * 1.3 + i + q) * 0.5, 0.4));
    });
    for (let d = 0; d < this.lit.length; d++) { const i = Math.floor(d / DOTS), u = (d % DOTS + 1.6) / (DOTS + 2.2), on = this.lit[d]; this.lit[d] = on > 0 && on < 2 ? Math.min(2, on + dt * 3) : on; const pop = on >= 1 && on < 2 ? 1 + Math.sin((on - 1) * Math.PI) * 0.8 : 1; this.stone(i, u, this.v); this.v.y += 0.07; this.m4.compose(this.v, this.q.identity(), this.s.setScalar(on ? pop : 0.8)); this.dots.setMatrixAt(d, this.m4); this.dots.setColorAt(d, on ? this.col.set(0xffe9a8) : this.col.copy(GREY)); }
    this.dots.instanceMatrix.needsUpdate = true; this.dots.instanceColor!.needsUpdate = true;
    if (fresh) this.bosses.forEach((b, i) => { b.flat += ((this.beaten(b.node) ? 1 : 0) - b.flat) * 0.3; const sq = (1 - b.flat * 0.86) * (1 + Math.sin(k * 3 + i) * 0.03 * (1 - b.flat)), w = 0.85 / Math.sqrt(Math.max(0.35, sq)); b.f.root.scale.set(w, 0.85 * sq, w); b.f.eyes.forEach((e) => e.look((this.pos.x - b.f.root.position.x) * 0.25, -0.35)); });
    this.bits.frame(dt);
    const target = this.nodes[this.at].p, wait = this.plan.length ? this.nodes[Math.min(this.nodes.length - 1, this.at + 1)].p : target, tx = (this.pos.x + wait.x) / 2; this.look.x += (tx - this.look.x) * (1 - Math.exp(-dt * 3)); this.look.y += ((this.pos.y - 0.36) - this.look.y) * (1 - Math.exp(-dt * 3));
    const far = 0.9 * Math.max(1, 1.35 / aspect), x = this.look.x, y = this.look.y; this.cam.aspect = aspect; this.cam.position.set(x, y + 8.6 * far, 15.5 * far); this.cam.lookAt(x, y + 0.1, -0.9); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); this.focus = Math.hypot(8.5, 16) * far;
    this.sun.target.position.set(x, y, -1); this.sun.position.set(x - 8, y + 18, 10);
    const f = Math.max(0, Math.min(this.levels.length - 1, x / STEP)), a = this.levels[Math.floor(f)].world, b = this.levels[Math.min(this.levels.length - 1, Math.floor(f) + 1)].world; (this.scene.background as THREE.Color).copy(this.skyA[a]).lerp(this.skyA[b], f % 1);
  }
  /** The level under a point of the screen (−1..1), or −1. */
  pick(x: number, y: number): number { let best = -1, d = 0.16; this.nodes.forEach((n, i) => { this.v.copy(n.p).setY(n.p.y + 0.5).project(this.cam); const q = Math.hypot(this.v.x - x, (this.v.y - y) / this.cam.aspect * 1.2); if (q < d) { d = q; best = i; } }); return best; }
}
