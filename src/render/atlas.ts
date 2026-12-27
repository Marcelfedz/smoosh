/** The table with every map on it: a small clay model of each, joined by a path, with the hero standing on one of them. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOSSES, type Level } from '../sim/sim.ts';
import { Bits } from './bits.ts';
import { boil, boilStep, clay, rng, tint } from './clay.ts';
import { cheer, figure, hatMesh, hero, padlock, prop, type Rig } from './models.ts';
import { LOOKS, slab } from './world.ts';

const W = 5.2, D = 3.9, GAP = 5.9;
interface Tile { p: THREE.Vector3; mat: THREE.MeshStandardMaterial; group: THREE.Group; lock: THREE.Object3D; pips: THREE.InstancedMesh; bosses: { o: THREE.Object3D; level: number }[]; open: number; shake: number; pop: number }
export type AtlasEvent = 'hop' | 'land' | 'shake' | 'unlock' | 'ready';

export class AtlasView {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(30, 16 / 9, 2, 90); focus = 26; at = 0; on: (e: AtlasEvent, map: number) => void = () => {};
  private tiles: Tile[] = []; private rigs: Rig[]; private who = 0; private bits = new Bits(); private pos = new THREE.Vector3(); private yaw = 0; private t = 0; private tick = -1; private clock = 0;
  private plan: { at: number; run: () => void }[] = []; private hop: { a: THREE.Vector3; b: THREE.Vector3; u: number; h: number } | null = null; private after: () => void = () => {}; private v = new THREE.Vector3(); private mid = new THREE.Vector3(); private span = 0;

  constructor(maps: Level[][], env: THREE.Texture | null) {
    this.scene.environment = env; this.scene.environmentIntensity = 0.32; this.scene.background = new THREE.Color(0x4a7f86); const sun = new THREE.DirectionalLight(0xfff0dc, 3.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.radius = 5; sun.position.set(-9, 20, 11);
    Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 14, bottom: -14, near: 1, far: 60 }); this.scene.add(sun, sun.target, new THREE.HemisphereLight(0xe8f4ff, 0x9a7a5a, 1.2), this.bits.mesh);
    const r = rng(41), n = maps.length, m4 = new THREE.Matrix4(); this.span = (n - 1) * GAP + W;
    // The table: broad planks of clay.
    const planks: THREE.BufferGeometry[] = []; for (let z = 0; z < 7; z++) planks.push(slab(-32, -1.6, 64, 1, -13 + z * 3.4, -9.7 + z * 3.4, 0.16, z % 2 ? 0x5f9a9a : 0x548e90, 0.06, z + 3)); const table = new THREE.Mesh(mergeGeometries(planks)!, clay({ vertexColors: true, scale: 0.16 })); table.receiveShadow = true; this.scene.add(table);
    maps.forEach((levels, i) => {
      const p = new THREE.Vector3((i - (n - 1) / 2) * GAP, 0, n > 2 ? (i % 2 ? -1.7 : 1.7) : 0), g = new THREE.Group(), parts: THREE.BufferGeometry[] = [], worlds = [...new Set(levels.map((l) => l.world))], w = W / worlds.length; g.position.copy(p); this.scene.add(g);
      worlds.forEach((k, q) => {
        const K = LOOKS[k], x = -W / 2 + q * w, y = q * 0.22; parts.push(slab(x, -0.7, w, 0.62 + y, -D / 2, D / 2, 0.14, K.body, 0.04, i * 9 + q), slab(x - 0.04, y - 0.16, w + 0.08, 0.26, -D / 2 - 0.07, D / 2 + 0.07, 0.11, K.top, 0.03, i * 9 + q + 4));
        const put = (name: string, px: number, pz: number, s: number) => parts.push(prop(name).clone().scale(s, s, s).rotateY((r() - 0.5) * 0.8).translate(px, y + 0.08, pz)), big = K.back[0], small = K.dress;
        put(big[0], x + w * 0.5, -D / 2 + 0.75, big[1] * (worlds.length > 2 ? 0.27 : 0.34)); if (worlds.length <= 2) put(K.back[1][0], x + w * 0.2, -D / 2 + 0.95, K.back[1][1] * 0.27);
        for (let c = 0; c < (worlds.length > 2 ? 2 : 4); c++) put(small[c % small.length][0], x + 0.25 + r() * (w - 0.5), c % 2 ? -0.75 - r() * 0.5 : 1.05 + r() * 0.35, 0.36 + r() * 0.1);
      });
      for (const q of parts) for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(a)) q.deleteAttribute(a);
      const mat = clay({ vertexColors: true, scale: 0.4 }), m = new THREE.Mesh(mergeGeometries(parts)!, mat); m.castShadow = m.receiveShadow = true; g.add(m); parts.forEach((q) => q.dispose());
      // One pip on the rim for every level.
      const pips = new THREE.InstancedMesh(tint(new THREE.SphereGeometry(0.15, 12, 8), 0xffffff), clay({ vertexColors: true, scale: 0.8 }), levels.length); levels.forEach((_, k) => pips.setMatrixAt(k, m4.makeTranslation((k - (levels.length - 1) / 2) * (W - 0.7) / levels.length, -0.3, D / 2 + 0.12))); pips.setColorAt(0, new THREE.Color(1, 1, 1)); pips.castShadow = true; g.add(pips);
      const lock = padlock(); lock.scale.setScalar(1.9); lock.position.set(0, 0.25, 0.7); g.add(lock);
      const bosses = levels.map((l, k) => ({ l, k })).filter(({ l }) => l.ents.some((e) => e.k in BOSSES)).map(({ l, k }, q, all) => { const o = figure(l.ents.find((e) => e.k in BOSSES)!.k).root, s = new THREE.Group(); s.add(o); s.scale.setScalar(0.3); s.position.set((q - (all.length - 1) / 2) * (W / Math.max(2, all.length)) * 0.82 + 0.3, 0.1 + worlds.indexOf(l.world) * 0.22, -0.35); g.add(s); return { o: s as THREE.Object3D, level: k }; });
      this.tiles.push({ p, mat, group: g, lock, pips, bosses, open: 0, shake: 0, pop: 0 });
    });
    const path: THREE.BufferGeometry[] = []; for (let i = 0; i + 1 < n; i++) for (let k = 1; k < 5; k++) { const a = this.tiles[i].p, b = this.tiles[i + 1].p, u = k / 5; path.push(tint(new THREE.SphereGeometry(0.2, 12, 8).scale(1, 0.4, 1), 0xffe9a8).translate(a.x + (b.x - a.x) * u, -0.52, a.z + (b.z - a.z) * u)); } if (path.length) { const m = new THREE.Mesh(mergeGeometries(path)!, clay({ vertexColors: true })); m.castShadow = m.receiveShadow = true; this.scene.add(m); }
    this.rigs = [0, 1, 2, 3].map((h) => { const g = hero(h); g.root.scale.setScalar(0.92); this.scene.add(g.root); return g; });
  }
  private stand(i: number) { const p = this.tiles[i].p; return new THREE.Vector3(p.x - 0.1, p.y + 0.12, p.z + 0.85); }
  /** closed: a map to keep locked for now, because its opening is about to be shown. */
  set(o: { open: (m: number) => boolean; done: (m: number, k: number) => boolean; at: number; hero: number; hat: number; closed?: number }) {
    this.plan = []; this.clock = 0; this.hop = null; this.bits.clear(); this.at = o.at; this.who = o.hero; const c = new THREE.Color();
    this.tiles.forEach((t, m) => { t.open = o.open(m) && m !== o.closed ? 1 : 0; t.shake = t.pop = 0; t.lock.visible = !t.open; for (let k = 0; k < t.pips.count; k++) t.pips.setColorAt(k, c.set(o.done(m, k) ? 0xffd23f : 0x6f6a78)); t.pips.instanceColor!.needsUpdate = true; t.bosses.forEach((b) => { const flat = o.done(m, b.level); b.o.scale.set(flat ? 0.42 : 0.3, flat ? 0.05 : 0.3, flat ? 0.42 : 0.3); }); });
    this.rigs.forEach((g, h) => { g.root.visible = h === o.hero; g.hat.clear(); if (o.hat) g.hat.add(hatMesh(o.hat)); }); this.pos.copy(this.stand(o.at));
  }
  get busy() { return this.plan.length > 0 || !!this.hop; }
  refuse(i: number) { this.tiles[i].shake = 1; }
  unlock(to: number) {
    const t = this.tiles[to]; this.clock = 0; this.plan = [{ at: 0.9, run: () => { t.shake = 1; this.on('shake', to); } }, { at: 1.7, run: () => { t.open = 1; t.pop = 1; t.lock.visible = false; const c = [0xff7a1f, 0x59c43b, 0x7a4fd0, 0xffd23f, 0xff4f8b, 0x59d0ff]; this.bits.burst(t.p.x, 1, t.p.z, 46, c, 8, 0.15, 0); for (const d of [-1, 1]) this.bits.cannon(t.p.x - d * 2.6, 0, t.p.z, d * 0.6, 30, c, 0); this.on('unlock', to); } }, { at: 2.6, run: () => this.walk(to) }];
  }
  walk(to: number) {
    const dir = Math.sign(to - this.at), stops: THREE.Vector3[] = []; if (!dir) { this.on('ready', to); return; }
    for (let i = this.at; i !== to; i += dir) { const a = this.stand(i), b = this.stand(i + dir); stops.push(new THREE.Vector3((a.x + b.x) / 2, -0.4, (a.z + b.z) / 2 - 0.85), b); }
    this.at = to; let k = 0; const next = () => { this.hop = { a: this.pos.clone(), b: stops[k++], u: 0, h: 1.7 }; this.after = k < stops.length ? next : () => { this.tiles[to].pop = 0.6; this.on('land', to); this.on('ready', to); }; this.on('hop', to); }; next();
  }
  frame(dt: number, aspect: number) {
    this.t += dt; this.clock += dt; while (this.plan.length && this.clock >= this.plan[0].at) this.plan.shift()!.run();
    const st = Math.floor(this.t * 12), k = st / 12, fresh = st !== this.tick; this.tick = st; if (fresh) { boil.value.set((st * 0.37) % 1, (st * 0.71) % 1, (st * 0.53) % 1).multiplyScalar(0.35); boilStep.value = st % 60; }
    const g = this.rigs[this.who]; let lift = 0; const dir = this.hop ? Math.sign(this.hop.b.x - this.hop.a.x) : 0; this.yaw += (dir * 1.1 - this.yaw) * (1 - Math.exp(-dt * 14));
    if (this.hop) { const h = this.hop; h.u += dt / 0.42; const u = Math.min(1, h.u); this.pos.lerpVectors(h.a, h.b, u); lift = Math.sin(u * Math.PI) * h.h; g.body.scale.set(0.95, 1.1, 0.95); g.root.rotation.set(0, this.yaw, 0); if (u >= 1) { this.pos.copy(h.b); this.hop = null; this.bits.burst(h.b.x, h.b.y, h.b.z, 4, [0xfff0d8], 2, 0.07, h.b.y); this.after(); } }
    else if (fresh) { g.root.userData.up = cheer(g, k * 0.62, 0) * 0.2; g.root.rotation.y = Math.sin(k) * 0.3 + this.yaw; }
    g.root.position.set(this.pos.x, this.pos.y + lift + (this.hop ? 0 : g.root.userData.up ?? 0), this.pos.z);
    this.tiles.forEach((t, i) => {
      t.shake = Math.max(0, t.shake - dt * 1.3); t.pop = Math.max(0, t.pop - dt * 1.6); t.lock.rotation.z = t.shake > 0 ? Math.sin(this.t * 42) * 0.22 : 0; const q = 1 + Math.sin((1 - t.pop) * 20) * t.pop * 0.12 + (i === this.at && !this.hop ? Math.sin(k * 4) * 0.008 : 0); t.group.scale.set(q, 2 - q, q);
      const c = 0.34 + 0.66 * t.open; t.mat.color.setRGB(c, c, c * (t.open ? 1 : 1.12)); t.bosses.forEach((b, j) => { b.o.visible = !!t.open; if (fresh) b.o.rotation.z = b.o.scale.y > 0.1 ? Math.sin(k * 3 + j) * 0.05 : 0; });
    });
    this.bits.frame(dt); const need = this.span + 4.2, d = Math.max(17, need / (2 * Math.tan(Math.PI / 12) * Math.max(0.6, aspect))); this.cam.aspect = aspect; this.mid.set(0, 0, 2.3); /* the maps sit high, to leave room for their levels and the card */ this.cam.position.set(0, d * 0.62, d * 0.79 + 1.75); this.cam.lookAt(this.mid); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); this.focus = d;
  }
  /** Where on the screen (0..1) the label of a map goes, just under its front edge. */
  label(i: number): [number, number] { const p = this.tiles[i].p; this.v.set(p.x, -0.7, p.z + D / 2 + 0.35).project(this.cam); return [(this.v.x + 1) / 2, (1 - this.v.y) / 2]; }
  pick(x: number, y: number): number { let best = -1, bd = 1; this.tiles.forEach((t, i) => { const a = this.v.set(t.p.x, 0.3, t.p.z).project(this.cam), cx = a.x, cy = a.y, hw = (W / 2) / (this.focus * Math.tan(Math.PI / 12) * this.cam.aspect), hh = 2.6 / (this.focus * Math.tan(Math.PI / 12)), q = Math.max(Math.abs(x - cx) / hw, Math.abs(y - cy) / hh); if (q < bd) { bd = q; best = i; } }); return best; }
}
