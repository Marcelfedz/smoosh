/** Draws a running simulation: figures posed on twos (12 a second) while the camera and positions stay smooth. */
import * as THREE from 'three';
import { A, bossHeight, BOSSES, FOE_SIZE, HEROES, HP, N, S, Sim, T, VX, VY, X, Y, type Ent, type State } from '../sim/sim.ts';
import { Bits } from './bits.ts';
import { boil, boilStep, clay, rng, sculpt, tint } from './clay.ts';
import { bubble, cheer, Eye, figure, hatMesh, hero, letters, mesh, padlock, prop, release, title, type Figure, type Rig } from './models.ts';
import { LOOKS, slab, World } from './world.ts';

interface View { i: number; d: Ent; o: THREE.Object3D; up: (e: Float64Array, o: number, t: number, s: State) => void; wide: number }


const r = rng(99), hot = (g: number) => clay({ vertexColors: true, alive: true, glow: g, scale: 0.5 });

export class Stage {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(30, 16 / 9, 2, 90);
  world!: World; sim!: Sim; views: View[] = []; rigs: Rig[]; hatId = -1;
  private sun = new THREE.DirectionalLight(0xffffff, 3); private hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); private lamp = new THREE.PointLight(0xffd9a0, 0, 9, 1.6);
  private dyn = new THREE.Group(); private beads!: THREE.InstancedMesh; private beadIds: number[] = [];
  private bits = new Bits();
  private cx = 0; private cy = 0; private cz = 19; shake = 0; private sq = 0; private sqv = 0; private lean = 0; private yaw = 0.7; private walk = 0; private pose = 0; private tick = -1;
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private v = new THREE.Vector3(); private sc = new THREE.Vector3(); private eul = new THREE.Euler();
  focus = 19; aspect = 16 / 9; blink = 0; private ghost = 0; private hang = 0; private hangA = 0; private peg = new THREE.Vector3(); private reach = 0; menu: THREE.Group | null = null;

  constructor(renderer: THREE.WebGLRenderer) {
    // Two soft boxes reflected in the clay.
    const env = new THREE.Scene(); env.background = new THREE.Color(0x50505a);
    for (const [x, y, z, w, h, k] of [[-4, 5, 4, 5, 3, 6], [6, 3, 2, 2, 5, 3], [0, 7, -3, 8, 2, 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); }
    const pm = new THREE.PMREMGenerator(renderer); this.scene.environment = pm.fromScene(env, 0.035).texture; this.scene.environmentIntensity = 0.32; pm.dispose();
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.035; this.sun.shadow.radius = 5;
    Object.assign(this.sun.shadow.camera, { left: -19, right: 19, top: 13, bottom: -13, near: 1, far: 60 });
    this.scene.add(this.sun, this.sun.target, this.hemi, this.lamp, this.dyn);
    this.rigs = [0, 1, 2, 3].map((h) => { const g = hero(h); g.root.visible = false; g.root.rotation.order = 'ZYX'; // lean on screen first, then turn: otherwise a hanging body leans away from its arms
      this.scene.add(g.root); g.arm?.forEach((a) => this.scene.add(a)); g.fist?.forEach((a) => this.scene.add(a)); return g; });
    this.scene.add(this.bits.mesh);
  }

  hat(i: number) { if (i === this.hatId) return; this.hatId = i; for (const g of this.rigs) { g.hat.clear(); if (i) g.hat.add(hatMesh(i)); } }

  load(sim: Sim, s: State) {
    this.world?.dispose(); release(this.dyn); this.dyn.clear(); this.views = []; if (this.menu) this.menu.visible = false;
    this.sim = sim; this.world = new World(sim.L); this.scene.add(this.world.group);
    const K = this.world.look; this.sun.color.set(K.key); this.sun.intensity = K.keyI; this.hemi.color.set(K.fill[0]); this.hemi.groundColor.set(K.fill[1]); this.hemi.intensity = K.fill[2];
    this.scene.background = new THREE.Color(K.sky[1]); this.lamp.intensity = K.lamp ?? 0;
    this.beadIds = []; sim.L.ents.forEach((d, i) => { if (d.k === 'bead') this.beadIds.push(i); else this.make(d, i); });
    this.beads = new THREE.InstancedMesh(prop('bead'), clay({ vertexColors: true, color: K.bead, scale: 0.9, rough: 0.35, glow: 0.12 }), this.beadIds.length || 1); this.beads.castShadow = true; this.beads.frustumCulled = false; this.dyn.add(this.beads);
    this.bits.clear(); this.party = -1; this.winY = -1e9; this.results = false; this.banner.forEach((m) => this.scene.remove(m)); this.banner = []; this.rigs.forEach((g) => g.root.scale.setScalar(1)); this.snap(s);
  }
  snap(s: State) { this.cx = s.p.x + 2; this.cy = s.p.y + 2.2; }

  private make(d: Ent, i: number) {
    const g = new THREE.Group(), K = LOOKS[this.sim.L.world]; let up: View['up'] = () => {}, wide = d.w ?? 2;
    const plain = clay({ vertexColors: true }), add = (geo: THREE.BufferGeometry, mat: THREE.Material = plain) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    switch (d.k) {
      case 'mover': case 'faller': {
        const w = d.w ?? 3, mv = d.k === 'mover', c = mv ? 0x2fb8d9 : 0xf4a6c0;
        add(slab(-0.05, -0.5, w + 0.1, 0.5, -1.4, 1, 0.2, c, 0.05, i)); for (let q = 0; q < Math.round(w); q++) add(tint(new THREE.SphereGeometry(0.13, 10, 8).scale(1, 1, 0.5).translate(0.5 + q * ((w - 1) / Math.max(1, Math.round(w) - 1)), -0.25, 1), mv ? 0xfff0d8 : 0xe5607f));
        if (mv && !d.a) { add(tint(new THREE.CylinderGeometry(0.03, 0.03, 26, 6).translate(w * 0.12, 13, -0.6), 0xfff0d8)); add(tint(new THREE.CylinderGeometry(0.03, 0.03, 26, 6).translate(w * 0.88, 13, -0.6), 0xfff0d8)); }
        let hub: THREE.Group | null = null; if (mv && d.a && d.id === 0) { // the first seat also draws the wheel they all hang from
          hub = new THREE.Group(); const R = d.a, rim = new THREE.Mesh(tint(new THREE.TorusGeometry(R, 0.13, 8, 48), 0xe5583a), plain), hb = new THREE.Mesh(prop('bigcog'), plain); hb.scale.setScalar(Math.max(0.7, R * 0.3)); hub.add(rim, hb); for (let q = 0; q < 6; q++) { const b = new THREE.Mesh(tint(new THREE.CylinderGeometry(0.08, 0.08, R, 8).translate(0, R / 2, 0), 0xfff0d8), plain); b.rotation.z = q * Math.PI / 3; hub.add(b); } hub.traverse((q) => { q.castShadow = q.receiveShadow = true; }); hub.position.set(d.x, d.y - 0.2, -1.9); this.dyn.add(hub); }
        if (mv && d.a) wide = d.a * 2 + 4;
        up = mv ? (_e, _o, t) => { const [x, y] = Sim.moverPos(d, t); g.position.set(x, y, 0); if (hub) hub.rotation.z = 2 * Math.PI * (t / (d.per ?? 8)); } : (e, o, t) => { const st = e[o + S], k = e[o + T]; g.position.set(d.x + (st === 1 ? Math.sin(t * 70) * 0.05 : 0), d.y - (st === 2 ? k * k * 22 : 0), 0); const sc = st === 2 ? (k > 2.2 ? (k - 2.2) / 0.4 : k > 0.9 ? 0.001 : 1) : 1; if (st === 2 && k > 2.2) g.position.y = d.y; g.scale.setScalar(Math.max(0.001, sc)); }; break;
      }
      case 'crack': {
        const w = d.w ?? 1, h = d.h ?? 1; add(slab(0, 0, w, h, -2.1, 0.95, 0.15, 0xe8d2b0, 0.09, i));
        const cr = rng(i * 7); for (let q = 0; q < 3; q++) { let x = w * (0.2 + cr() * 0.6), y = h * (q === 0 ? 0.95 : cr()); const pts = [new THREE.Vector3(x, y, 0.95)]; for (let j = 0; j < 4; j++) { x = Math.min(w - 0.1, Math.max(0.1, x + (cr() - 0.5) * 0.7)); y = Math.max(0.08, y - 0.12 - cr() * 0.3); pts.push(new THREE.Vector3(x, y, 0.955)); } add(tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 10, 0.035, 5), 0x6b4a35)); }
        g.position.set(d.x, d.y, 0); up = (e, o) => { g.visible = e[o + A] > 0; }; break;
      }
      case 'lump': {
        const w = d.w ?? 1, h = d.h ?? 1, m = add(slab(0, 0, w, h, -0.55, 0.55, 0.2, 0xffc531, 0.06, i), clay({ vertexColors: true, color: 0xffffff, glow: 0.1 })); const st = new THREE.Mesh(prop('star'), plain); st.scale.set(0.5, 0.5, 0.6); st.position.set(w / 2, h / 2, 0.56); const face = new THREE.Group(); for (const x of [-0.16, 0.16]) { const y = new Eye(0.12); y.position.set(w / 2 + x, h * 0.55, 0.52); face.add(y); } g.add(face);
        up = (e, o) => { const k = e[o + T] / 0.25; g.position.set(d.x, d.y + Math.sin(k * Math.PI) * 0.35, 0); const full = e[o + HP] > 0; (m.material as THREE.MeshStandardMaterial).color.set(full ? 0xffffff : 0x8a7a70); face.visible = full; }; break;
      }
      case 'gate': {
        const h = d.h ?? 4, w = d.w ?? 1, lk = d.text === 'lock'; for (let y = 0; y < h; y += 1.25) add(slab(0, y, w, Math.min(1.22, h - y), -2, 0.9, 0.16, Math.round(y / 1.25) % 2 ? 0xfff0d8 : lk ? 0x7a4fd0 : 0xe5342b, 0.06, i + y)); if (lk) { const l = padlock(); l.scale.setScalar(0.9); l.position.set(w / 2, 1.1, 0.95); g.add(l); }
        up = (e, o) => { const k = e[o + S]; g.position.set(d.x, d.y - k * k * (h + 0.6), -0.1); g.visible = k < 1; }; break;
      }
      case 'key': { const m = add(prop('key'), clay({ vertexColors: true, glow: 0.25, rough: 0.3 })), bb = bubble(0xffd76b); bb.scale.setScalar(0.68); g.add(bb); let k = 0, px = d.x, py = d.y; // taken, it trails behind the hero until its door is near
        up = (_e, _o, t, s) => { const has = !!(s.gates & (1 << d.id!)); if (!has) { k = 0; px = d.x; py = d.y + Math.sin(t * 2.6) * 0.12; } else { const door = this.sim.L.ents.find((q) => q.k === 'gate' && q.id === d.id), near = door && Math.abs(door.x - s.p.x) < 9 && Math.abs(door.y - s.p.y) < 8; const tx = near ? door!.x + 0.5 : s.p.x - s.p.face * 1.1, ty = near ? door!.y + 1.8 : s.p.y + 1.7; px += (tx - px) * 0.08; py += (ty - py) * 0.08; if (near && Math.hypot(tx - px, ty - py) < 0.5) k = Math.min(1, k + 0.05); } bb.visible = !has; g.position.set(px, py, 0.35); g.scale.setScalar(Math.max(0.001, 1 - k)); m.rotation.y = Math.floor(t * 12) / 12 * 1.7; }; wide = 400; break; }
      case 'tide': { const W2 = this.sim.L.end + 40, C = this.sim.L.world === 11 ? 0xff7a1f : K.top, hotOne = this.sim.L.world === 11; add(slab(-20, -60, W2, 60, -2.4, 1.6, 0.2, C, 0.05, i), clay({ vertexColors: true, rough: hotOne ? 0.2 : 0.7, glow: hotOne ? 1.0 : 0.05 })); const bl: THREE.Mesh[] = []; for (let q = 0; q < 14; q++) { const m = add(tint(new THREE.SphereGeometry(0.4, 12, 8), hotOne ? 0xffd23f : K.topDark)); bl.push(m); }
        up = (e, o, t, s) => { g.position.set(0, e[o + Y] + Math.sin(t * 2) * 0.06, 0); const f = Math.floor(t * 12) / 12; bl.forEach((m, q) => { const u = (f * 0.6 + q * 0.31) % 1; m.position.set(s.p.x - 12 + ((q * 5.3) % 24), -0.25 + Math.sin(u * Math.PI) * 0.4, -1 + (q % 3) * 0.9); m.scale.setScalar(0.4 + Math.sin(u * Math.PI) * 0.7); }); }; wide = 400; break; }
      case 'shutter': { const h = d.h ?? 9, w = d.w ?? 1; for (let y = 0; y < h; y += 1.25) add(slab(0, y, w, Math.min(1.22, h - y), -2, 0.9, 0.16, Math.round(y / 1.25) % 2 ? 0xfff0d8 : 0x2f3f66, 0.06, i + y)); up = (e, o) => { const k = e[o + S]; g.position.set(d.x, d.y + (1 - k) * (h + 6), -0.1); g.visible = k > 0; }; break; }
      case 'button': { add(prop('buttonBase')); const b = add(prop('button'), clay({ vertexColors: true, color: d.heavy ? 0x7a4fd0 : 0xe5342b })); g.position.set(d.x, d.y, 0); up = (_e, _o, _t, s) => { b.scale.y = s.gates & (1 << d.id!) ? 0.35 : d.heavy ? 1.5 : 1; }; break; }
      case 'bounce': { const m = add(prop('mushroom')); g.position.set(d.x, d.y, 0); up = (e, o) => { const k = e[o + T] / 0.35, q = Math.sin(k * 14) * k * 0.35; m.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5); }; break; }
      case 'spikes': { const w = d.w ?? 1; for (let q = 0; q < Math.round(w / 0.5); q++) for (const z of [-0.6, 0.15]) { const m = add(prop('spike')); m.position.set(0.25 + q * 0.5, 0, z); m.rotation.z = Math.sin(q * 9 + z) * 0.12; } g.position.set(d.x, d.y, 0); break; }
      case 'burner': { add(prop('burner')); const f = add(prop('flame'), hot(1.3)); f.castShadow = false; f.position.y = 0.1; g.position.set(d.x, d.y, 0); up = (_e, _o, t) => { const k = Sim.burnerOn(d, t), st = Math.floor(t * 12); f.visible = k > 0; const h = k === 2 ? 1.45 + Math.sin(st * 2.1) * 0.15 : 0.22 + (st % 2) * 0.08; f.scale.set(k === 2 ? 1.05 + Math.sin(st * 1.7) * 0.08 : 0.5, h, 1); }; break; }
      case 'cutter': { const m = add(prop('cutter'), clay({ vertexColors: true, rough: 0.25 })); add(tint(new THREE.CylinderGeometry(0.035, 0.035, d.w ?? 3, 6).translate(0, (d.w ?? 3) / 2, 0), 0xfff0d8)); up = (_e, _o, t) => { const [x, y] = Sim.cutterPos(d, t); g.position.set(x, y, 0); g.rotation.z = Math.atan2(d.x - x, d.y - y) * -1; m.rotation.z = Math.sin(t * 2) * 0.2; }; wide = 8; break; }
      case 'belt': { // ribs run along it in the direction it carries you
        const w = d.w ?? 6, n = Math.max(3, Math.round(w / 0.7)), ribs: THREE.Mesh[] = [], ends: THREE.Mesh[] = []; add(slab(0, -0.2, w, 0.24, -2.6, 1.3, 0.09, 0x3a3f50, 0.02, i)); for (let q = 0; q < n; q++) { const m = add(tint(new THREE.CapsuleGeometry(0.07, 3.3, 3, 8).rotateX(Math.PI / 2), 0xffc531)); m.castShadow = false; m.scale.y = 0.5; ribs.push(m); } for (const x of [0.15, w - 0.15]) { const m = add(prop('bigcog')); m.scale.setScalar(0.36); m.position.set(x, -0.14, 1.36); ends.push(m); } g.position.set(d.x, d.y, 0);
        up = (_e, _o, t) => { ribs.forEach((m, q) => m.position.set(((((q / n) * w + t * d.dx!) % w) + w) % w, 0.045, -0.65)); ends.forEach((m) => (m.rotation.z = -t * d.dx! * 2.2)); }; wide = w; break;
      }
      case 'press': { const w = d.w ?? 2, h = d.h ?? 4; add(slab(-w / 2, 0, w, 1.1, -1.7, 0.95, 0.16, 0xe5483a, 0.04, i)); add(slab(-w / 2 - 0.12, -0.02, w + 0.24, 0.3, -1.8, 1.05, 0.1, 0xffc531, 0.03, i + 2)); add(tint(new THREE.CylinderGeometry(0.34, 0.34, h + 14, 14).translate(0, (h + 14) / 2 + 1, -0.4), 0xc4d0de)); add(tint(new THREE.CylinderGeometry(0.6, 0.6, 0.5, 16).translate(0, 1.3, -0.4), 0x6a7488)); for (const x of [-0.32, 0.32]) { const y = new Eye(0.17); y.position.set(x * w / 2, 0.66, 0.92); g.add(y); } up = (_e, _o, t) => { const y = Sim.pressAt(d, t), low = y < 0.05; g.position.set(d.x, d.y + y, 0); g.scale.set(low ? 1.08 : 1, low ? 0.9 : 1, 1); }; wide = w + 2; break; }
      case 'ice': { const w = d.w ?? 6; add(slab(0, -0.16, w, 0.2, -2.7, 1.28, 0.08, 0x9fdcf6, 0.02, i), clay({ vertexColors: true, rough: 0.08, bump: 0.12, glow: 0.05 })); const r2 = rng(i * 3 + 1); for (let q = 0; q < w / 1.6; q++) { const m = add(tint(new THREE.SphereGeometry(0.5, 8, 5).scale(1.1, 0.02, 0.07), 0xe8faff)); m.castShadow = false; m.position.set(0.7 + r2() * (w - 1.4), 0.05, -1.9 + r2() * 2.8); m.rotation.y = 0.5; } g.position.set(d.x, d.y, 0); wide = w; break; }
      case 'pool': { // a slab of water with ripples
        const w = d.w ?? 6; add(slab(-0.3, -9, w + 0.6, 9, -3.4, 0.9, 0.12, this.sim.L.world === 11 ? 0xff7a1f : 0x2f9fb0, 0.03, i), clay({ vertexColors: true, rough: 0.22, bump: 0.3, glow: this.sim.L.world === 11 ? 1.1 : 0.12 })); const rp: THREE.Mesh[] = []; for (let q = 0; q < Math.max(3, Math.round(w / 2)); q++) { const m = add(tint(new THREE.TorusGeometry(0.4, 0.035, 5, 20).rotateX(Math.PI / 2), this.sim.L.world === 11 ? 0xffe066 : 0xbff0ee)); m.castShadow = false; rp.push(m); } g.position.set(d.x, d.y, 0);
        up = (_e, _o, t) => { const k = Math.floor(t * 12) / 12; rp.forEach((m, q) => { const u = (k * 0.35 + q * 0.37) % 1; m.position.set(((q * 0.618 + Math.floor(k * 0.35 + q * 0.37) * 0.31) % 1) * w, 0.03, -1.8 + (q % 3) * 0.95); m.scale.set(0.4 + u * 1.5, 1 - u, 0.3 + u * 0.8); }); }; wide = w; break;
      }
      case 'croc': {
        const w = d.w ?? 2.4, m = add(prop('croc')); m.scale.set(w / 2.9, 1, 1.15); for (const z of [0.3, -0.3]) { const y = new Eye(0.12); y.position.set(w / 2.9 * 1.12, 0.5, z); y.rotation.y = 0.7; g.add(y); }
        up = (_e, _o, t, s) => { const k = Sim.crocUp(d, t), prev = Sim.crocUp(d, t - 0.35), next = Sim.crocUp(d, t + 0.3), low = k > 0 ? (k < 1 ? (1 - k) * 0.25 + Math.sin(t * 50) * 0.03 : 0) : 1.1 - (next > 0 ? 0.6 : 0); void prev; g.position.set(d.x + w / 2, d.y - 0.45 - low - (s.p.on === i ? 0.08 : 0), 0); g.rotation.z = Math.sin(t * 1.6 + i) * 0.02; g.visible = low < 1; }; wide = w + 1; break;
      }
      case 'quick': { // rings that sink towards the middle
        const w = d.w ?? 4, pale = new THREE.Color(K.top).lerp(new THREE.Color(K.body), 0.55).getHex(), rings: THREE.Mesh[] = []; add(slab(-0.1, -9, w + 0.2, 8.9, -2.7, 1.05, 0.16, K.body, 0.05, i)); add(slab(-0.1, -1.1, w + 0.2, 1.02, -2.8, 1.15, 0.14, pale, 0.04, i + 3)); g.position.set(d.x, d.y, 0);
        for (let q = 0; q < 4; q++) { const m = add(tint(new THREE.TorusGeometry(1, 0.055, 6, 28).rotateX(Math.PI / 2), K.top)); m.castShadow = false; m.position.set(w / 2, -0.07, -0.7); rings.push(m); }
        up = (e, o, t, s) => { void e; void o; const k = Math.floor(t * 12) / 12, on = s.p.on === i; rings.forEach((m, q) => { const u = 1 - ((k * (on ? 0.7 : 0.3) + q / 4) % 1); m.scale.set(Math.max(0.05, u * w * 0.44), 1, Math.max(0.05, u * 1.5)); m.position.y = -0.1 + u * 0.05; }); if (on && Math.floor(t * 12) % 3 === 0) this.bits.burst(s.p.x, d.y, 0.3, 1, [pale, K.topDark], 1.8, 0.08, d.y - 0.1); }; wide = w; break;
      }
      case 'wind': {
        const n = 26, w = d.w ?? 10, h = d.h ?? 6, m = new THREE.InstancedMesh(tint(new THREE.SphereGeometry(0.5, 8, 6).scale(2.6, 0.15, 0.15), 0xffffff), clay({ vertexColors: true, color: new THREE.Color(K.top).lerp(new THREE.Color(0xffffff), 0.35), glow: 0.3, scale: 0.4 }), n); m.frustumCulled = false; g.add(m); let run = 0, last = 0;
        up = (_e, _o, t) => { const k = Sim.gust(d, t), dt2 = Math.max(0, Math.min(0.1, t - last)); last = t; run += dt2 * d.dx! * 1.9 * (0.15 + k); for (let q = 0; q < n; q++) { const u = (((q * 0.618 + run / w) % 1) + 1) % 1, fade = Math.sin(u * Math.PI) * k * (0.6 + (q % 3) * 0.3); this.m4.compose(this.v.set(d.x + u * w, d.y + 0.4 + ((q * 0.37) % 1) * (h - 0.8) + Math.sin(u * 9 + q) * 0.15, -1.4 + (q % 4) * 0.8), this.q.identity(), this.sc.setScalar(Math.max(0.001, fade))); m.setMatrixAt(q, this.m4); } m.instanceMatrix.needsUpdate = true; }; wide = w + 4; break;
      }
      case 'peg': { // swells when Noodle can catch it, and gives when caught
        const m = add(prop('peg')); let k = 0, w = 0, was = false; g.position.set(d.x, d.y, 0);
        up = (_e, _o, t, s) => { const p = s.p, on = p.swing === i, near = p.hero === 1 && p.on === -2 && p.last !== i && Math.hypot(p.x - d.x, p.y + 1.5 - d.y) < 5; k += ((near && !on ? 1 : 0) - k) * 0.15; if (on !== was) w = 1; was = on; w *= 0.93; const q = 1 + k * (0.18 + Math.sin(t * 11) * 0.07) + Math.sin(w * 22) * w * 0.16; m.scale.set(q, q, 1); g.position.y = d.y - (on ? 0.06 + Math.abs(p.angv) * 0.012 : 0); }; break;
      }
      case 'steam': {
        const n = 11, w = d.w ?? 2, h = d.h ?? 6, m = new THREE.InstancedMesh(tint(new THREE.IcosahedronGeometry(0.42, 2), 0xffffff), clay({ vertexColors: true, alive: false, glow: 0.18, scale: 0.4 }), n); m.frustumCulled = false; g.add(m); g.position.set(d.x, d.y, -0.7);
        up = (_e, _o, t) => { const st = Math.floor(t * 12) / 12; for (let q = 0; q < n; q++) { const u = (q / n + st * 0.42) % 1, k = Math.sin(Math.min(1, u * 1.15) * Math.PI) * (0.55 + (q % 3) * 0.3); this.m4.compose(this.v.set(Math.sin(q * 2.4 + st) * w * 0.38, u * h, Math.cos(q * 1.9) * 0.5), this.q.identity(), this.sc.set(k, k * 0.85, k * 0.7)); m.setMatrixAt(q, this.m4); } m.instanceMatrix.needsUpdate = true; }; wide = 4; break;
      }
      case 'seesaw': { const w = d.w ?? 6, b = new THREE.Group(); const pl = new THREE.Mesh(slab(-w / 2, -0.4, w, 0.4, -1.3, 1, 0.16, 0xff7a1f, 0.05, i), plain); pl.castShadow = pl.receiveShadow = true; b.add(pl); g.add(b); add(sculpt([{ t: 'c', a: [0, -0.5, 0], b: [0, -7, 0], r: 0.32, r2: 0.6, c: K.box }, { t: 'c', a: [0, -0.35, -1.3], b: [0, -0.35, 1.15], r: 0.26, c: 0xffc531, k: 0.05 }], 0.13)); g.position.set(d.x, d.y, 0); wide = w; up = (e, o) => { b.rotation.z = e[o + X]; }; break; }
      case 'eye': { const y = new Eye(0.36); g.add(y); y.castShadow = true; up = (_e, _o, t, s) => { g.visible = !(s.eyes & (1 << d.id!)); g.position.set(d.x, d.y + Math.sin(t * 2.4) * 0.12, 0); const st = Math.floor(t * 12) / 12; g.rotation.y = Math.sin(st * 1.7) * 0.5; y.look(Math.cos(st * 3), Math.sin(st * 3)); }; break; }
      case 'pellet': add(prop('pellet'), hot(0.7)); up = (e, o, t) => { g.visible = e[o + A] > 0; const k = 1 + Math.sin(Math.floor(t * 12) * 2.3) * 0.12; g.position.set(e[o + X], e[o + Y], 0.1); g.scale.set((e[o + VX] < 0 ? -1 : 1) * k, 2 - k, 1); g.rotation.z = Math.atan2(e[o + VY], Math.abs(e[o + VX])) * Math.sign(e[o + VX]); }; break;
      case 'power': {
        const m = add(prop(`power${d.n}`), clay({ vertexColors: true, glow: 0.2, rough: 0.35, scale: 0.5 })), b = bubble([0x59b8ff, 0xff7ab0, 0xffa040][d.n!]); b.scale.setScalar(0.62); g.add(b); g.position.set(d.x, d.y, 0);
        up = (e, o, t) => { const k = Math.floor(t * 12) / 12, on = e[o + A] > 0, back = Math.min(1, Math.max(0, e[o + T] - (d.per ?? 20) + 0.6)); g.position.y = d.y + Math.sin(t * 2.6) * 0.1; m.visible = b.visible = on; m.rotation.y = Math.sin(k * 1.8) * 0.7; const q = on ? 1 : back; g.scale.setScalar(Math.max(0.01, q)); }; break;
      }
      case 'check': { add(prop('pole')); const f = add(prop('flag'), clay({ vertexColors: true, color: 0x9a94a8, alive: true })); f.position.set(0, 2.1, 0); g.position.set(d.x, d.y, -0.9); up = (_e, _o, t, s) => { const on = s.p.cp >= i; (f.material as THREE.MeshStandardMaterial).color.set(on ? 0xff4f8b : 0x9a94a8); f.position.y = on ? 2.1 : 0.9; f.rotation.y = on ? Math.sin(Math.floor(t * 12) * 0.7) * 0.3 : 0; f.rotation.z = on ? 0 : -0.7; }; break; }
      case 'pick': { add(sculpt([{ t: 'b', p: [0, 0.25, 0], s: [0.8, 0.28, 0.8], r: 0.2, c: 0xfff0d8 }], 0.08)); const h = hero(d.n!); h.root.position.y = 0.55; h.root.scale.setScalar(1.05); g.add(h.root); g.position.set(d.x, d.y, -0.6); up = (e, o, t) => { h.root.visible = e[o + A] > 0; h.root.rotation.y = Math.floor(t * 12) / 12 * 1.6; }; break; }
      case 'goal': {
        add(prop('goal')); const star = add(prop('goalStar'), clay({ vertexColors: true, glow: 0.25, rough: 0.35 })); g.position.set(d.x + 0.6, d.y - 0.1, -1.1); g.rotation.y = -0.35; wide = 4;
        up = (_e, _o, t, s) => { // the star jumps off the arch and hangs over the winners
          const k = Math.floor((s.done || t) * 12) / 12, u = s.done ? Math.max(0, Math.min(1, (s.done - 0.45) / 0.65)) : 0, e2 = u * u * (3 - 2 * u); if (s.done) g.rotation.y *= 0.94;
          star.position.set(0, 4.4 - 1.35 * e2 + Math.sin(u * Math.PI) * 1.5 + (u === 1 ? Math.sin(k * 5) * 0.08 : 0), 0.1 + 1.5 * e2); star.rotation.set(0, e2 * Math.PI * 4 + Math.sin(k * 2) * 0.35, 0); star.scale.setScalar(1 + 0.35 * e2 + Math.max(0, Math.sin((s.done - 1.1) * 9)) * Math.exp(-Math.max(0, s.done - 1.1) * 3) * (u === 1 ? 0.5 : 0));
        }; break;
      }
      case 'hint': add(prop('sign')); g.position.set(d.x, d.y, -1.1); g.rotation.y = 0.15; break;
      default: this.creature(d, i, g); return;
    }
    g.visible = false; this.dyn.add(g); this.views.push({ i, d, o: g, up, wide });
  }

  private creature(d: Ent, i: number, g: THREE.Group) {
    const k = d.k === 'chaser' ? (({ 5: 'boulder', 8: 'avalanche' } as Record<number, string>)[this.sim.L.world] ?? 'pin') : d.k === 'toast' ? (['toast', 'toast', 'toast', 'toast', 'scarab', 'scarab', 'banana', 'banana', 'shard', 'shard', 'bolt', 'bolt'][this.sim.L.world] ?? 'toast') : d.k === 'fork' && [8, 9].includes(this.sim.L.world) ? 'icicle' : d.k === 'fork' && this.sim.L.world >= 10 ? 'claw' : d.k === 'wave' && this.sim.L.world >= 10 ? 'cogroll' : d.k === 'wave' && [8, 9].includes(this.sim.L.world) ? 'roller' : d.k, f: Figure = figure(k), foe = d.k in FOE_SIZE; g.add(f.root);
    let trail: { x: number; y: number }[] = [], puff = 0, yaw = 0, roll = 0, lastX = d.x;
    const up: View['up'] = (e, o, t, s) => {
      const x = e[o + X], y = e[o + Y], st = e[o + S], k2 = e[o + T], alive = e[o + A] > 0, t12 = Math.floor(t * 12) / 12, p = s.p;
      g.visible = true; g.position.set(x, y, 0);
      f.eyes.forEach((q) => q.look((p.x - x) * 0.4 * Math.cos(yaw), (p.y - y) * 0.4));
      if (foe) {
        if (!alive) { if (k2 > 0.75) { g.visible = false; return; } const q = Math.min(1, k2 * 9); g.scale.set(1 + q * 0.7, Math.max(0.1, 1 - q * 0.88), 1 + q * 0.4).multiplyScalar(k2 > 0.55 ? Math.max(0.01, 1 - (k2 - 0.55) * 5) : 1); return; }
        const want = (e[o + VX] < 0 ? -1 : 1) * 0.95; yaw += (want - yaw) * 0.15; f.root.rotation.y = yaw; let sq = 1;
        if (d.k === 'slug') sq = 1 + Math.sin(t12 * 9 + i) * 0.13; if (d.k === 'urchin') f.root.rotation.z = Math.sin(t12 * 7 + i) * 0.16;
        if (d.k === 'egg') sq = st === 0 ? (k2 > 0.6 ? 0.78 : 1 + Math.sin(k2 * 25) * 0.1 * Math.exp(-k2 * 6)) : 1 + Math.min(0.25, Math.abs(e[o + VY]) * 0.02);
        if (d.k === 'scorpion') { const tl = f.parts.tail, w2 = st === 1 ? -0.55 - Math.sin(t * 50) * 0.06 : st === 2 ? 1.05 : st === 3 ? 0.75 : Math.sin(t12 * 6) * 0.1; tl.rotation.x += (w2 - tl.rotation.x) * 0.35; sq = st === 1 ? 0.88 : 1 + Math.sin(t12 * 12) * 0.05; }
        if (d.k === 'frog') { sq = st === 0 ? (k2 > 0.75 ? 0.72 : 1 + Math.sin(t12 * 5) * 0.05) : 1 + Math.min(0.3, Math.abs(e[o + VY]) * 0.022); }
        if (d.k === 'monkey') { const am = f.parts.arm; am.rotation.z = st === 1 ? -1.1 : Math.sin(t12 * 5) * 0.2; am.rotation.x = st === 1 ? -0.5 : 0; sq = 1 + Math.sin(t12 * 7) * 0.05; }
        if (d.k === 'piranha') { g.visible = y > d.y - 1; f.root.rotation.y = 0.5; g.rotation.z = e[o + VY] < 0 ? Math.PI : 0; if (e[o + VY] < 0) g.position.y += 0.8; }
        if (d.k === 'snapper') { const [hx, hy] = Sim.snapHead(e, o), sd = st === 2 || st === 3 ? Math.sign(e[o + VX]) || 1 : p.x < x ? -1 : 1, open = st === 1 ? 0.75 + Math.sin(t * 40) * 0.08 : st === 2 ? (k2 < 0.16 ? 0.8 : 0.05) : 0.22 + Math.sin(t12 * 4) * 0.08, L2 = Math.hypot(hx, hy - 0.1); f.root.rotation.y = 0; f.parts.neck.scale.set(1, L2, 1); f.parts.neck.position.y = 0.1; f.parts.neck.rotation.z = -Math.atan2(hx, hy - 0.1) + Math.sin(t12 * 3) * 0.04; f.parts.head.position.set(hx, hy, 0.05); f.parts.head.scale.set(sd, 1, 1); f.parts.top.rotation.z = open; f.parts.low.rotation.z = -open; }
        if (d.k === 'drone') { f.parts.rotor.rotation.y = t * 26; g.rotation.z = st === 1 ? Math.sin(t * 45) * 0.08 : -Math.max(-0.2, Math.min(0.2, (x - lastX) * 5)); lastX = x; }
        if (d.k === 'mouse') { f.parts.key.rotation.y = st === 1 ? t12 * 14 : t12 * 2; if (st === 1) sq = 0.86 + Math.sin(t12 * 30) * 0.08; }
        if (d.k === 'penguin') { f.root.rotation.x = 0; const fl = st === 2 ? 1 : st === 1 ? Math.min(1, k2 / 0.35) * 0.35 : 0; f.root.rotation.order = 'YXZ'; f.root.rotation.x = fl * 1.35; f.root.position.y = st === 2 ? 0.32 : 0; g.rotation.z = st === 0 ? Math.sin(t12 * 9) * 0.12 : 0; if (st === 2 && Math.floor(t * 12) !== puff) { puff = Math.floor(t * 12); this.bits.burst(x, y + 0.1, 0.2, 1, [0xffffff], 2.4, 0.07, y); } }
        if (d.k === 'snowball') { if (st === 1) { g.visible = false; return; } const z = Sim.ballSize(d, x); roll -= (x - lastX) / (0.95 * z); if (Math.abs(x - lastX) > 3) roll = 0; lastX = x; f.root.rotation.set(0, 0, roll); f.root.position.y = 0.9; g.scale.setScalar(z); return; }
        if (d.k === 'wisp') { const v = Sim.wispOn(d, t); f.root.rotation.y = 0; g.visible = v > 0.02; g.scale.set(v, 0.3 + v * 0.7, v); g.position.y += Math.sin(t * 3 + i) * 0.03; return; }
        if (d.k === 'tumble') { f.parts.ball.rotation.z = -x * 1.7; f.root.rotation.y = 0; sq = 1 + Math.max(-0.2, Math.min(0.15, e[o + VY] * 0.02)); }
        if (d.k === 'vulture') { const w = st === 1 && k2 < 0.7 ? 0.35 : Math.sin(t12 * (st === 1 ? 20 : 8)) * 0.55; f.parts['wing1'].rotation.z = w; f.parts['wing-1'].rotation.z = -w; g.rotation.z = st === 1 ? Math.cos(Math.min(1, k2 / 1.55) * Math.PI) * -0.55 * Math.sign(e[o + VX] || 1) : 0; }
        if (d.k === 'buzz' || d.k === 'moth') { const w = Math.sin(t12 * (d.k === 'buzz' ? 40 : 16)) * 0.7; f.parts['wing1'].rotation.set(0, -w * 0.5, w); f.parts['wing-1'].rotation.set(0, w * 0.5, -w); }
        g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); return;
      }
      switch (d.k) {
        case 'fork': g.rotation.z = st === 1 ? Math.sin(t * 60) * 0.09 : 0; if (y < d.y - 0.1 || st) break; g.position.y += Math.sin(t12 * 2 + i) * 0.06; break;
        case 'gulpo': {
          const want = (e[o + VX] < 0 ? -1 : 1) * 1.05; yaw += (want - yaw) * 0.12; f.root.rotation.y = yaw; let sq = 1 + Math.sin(t12 * 5) * 0.04, tilt = 0;
          if (st === 1) { sq = 1 - Math.min(0.28, k2 * 0.3); g.position.x += Math.sin(t * 60) * 0.04 * k2; } if (st === 2) { sq = 0.92 + Math.sin(t12 * 24) * 0.08; tilt = -0.1 * Math.sign(e[o + VX]); }
          if (st === 3) { tilt = Math.sin(t12 * 6) * 0.12; f.eyes.forEach((q, j) => q.look(Math.cos(t12 * 9 + j * 2), Math.sin(t12 * 9 + j * 2))); } if (st === 4) sq = 0.45 + Math.min(0.55, k2 * 0.8);
          if (st === 5) { const q = Math.min(1, k2 / 1.4); sq = Math.max(0.06, 1 - q); if (k2 > 2.2) g.visible = false; } g.rotation.z = tilt; g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); f.parts.crown.rotation.z = Math.sin(t12 * 7) * 0.06; break;
        }
        case 'toaster': {
          let sq = 1 + Math.sin(t12 * 6) * 0.02; const L = f.parts.lever; L.position.y = st === 2 ? 1.0 : st === 3 ? 2.0 : 1.7 - Math.min(0.7, k2 * 0.5);
          if (st === 2) sq = 1 + Math.exp(-k2 * 12) * 0.12; if (st === 3) { g.rotation.z = Math.sin(t12 * 11) * 0.05; f.eyes.forEach((q, j) => q.look(Math.cos(t12 * 9 + j * 2), Math.sin(t12 * 9 + j * 2))); } else g.rotation.z = 0; if (st === 4) sq = 0.6 + Math.min(0.4, k2 * 0.7);
          if (st === 5) { sq = Math.max(0.06, 1 - k2 / 1.4); if (k2 > 2.2) g.visible = false; } g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); break;
        }
        case 'worm': { // the body follows the path the head has taken
          const under = st === 7 || st === 8, HD = f.parts.head, F = this.sim.groundTop(x); f.parts.mound.visible = under; f.parts.mound.scale.set(1 + Math.sin(t * 30) * 0.05, st === 8 ? 1.3 + Math.sin(t * 60) * 0.2 : 0.8 + Math.sin(t12 * 14) * 0.15, 1); HD.visible = !under && !(st === 5 && k2 > 2.2);
          if (!trail.length || Math.abs(trail[0].x - x) + Math.abs(trail[0].y - y) > 5) trail = Array.from({ length: 40 }, () => ({ x, y: y - 2 })); if (Math.hypot(trail[0].x - x, trail[0].y - y) > 0.12) { trail.unshift({ x, y }); trail.length = 40; }
          if (st !== 6) for (const q of trail) q.y = Math.max(F - 0.35, q.y - 0.16); let sq = 1; if (st === 3) { HD.rotation.z = Math.sin(t12 * 6) * 0.2; f.eyes.forEach((q, j) => q.look(Math.cos(t12 * 9 + j * 2), Math.sin(t12 * 9 + j * 2))); } else HD.rotation.z = st === 6 ? Math.max(-0.7, Math.min(0.7, e[o + VX] * -0.05)) : 0; if (st === 4) sq = 0.5 + Math.min(0.5, k2 * 0.7); if (st === 5) sq = Math.max(0.05, 1 - k2 / 1.4);
          const want = (e[o + VX] < 0 ? -1 : 1) * 0.7; yaw += (want - yaw) * 0.1; HD.rotation.y = yaw; HD.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); HD.position.y = 0.85 * sq;
          for (let q = 0; q < 6; q++) { const m = f.parts[`seg${q}`], pt = trail[Math.min(39, 5 + q * 6)]; m.visible = HD.visible && pt.y > F - 1.8 && st !== 5; m.position.set(pt.x - x, pt.y - y + 0.75 - q * 0.05, -0.12 * q); } if (st === 7 && Math.floor(t * 12) !== puff) { puff = Math.floor(t * 12); this.burst(x, y + 0.3, 2, [0xf0cf8a, 0xe0b468], 3.5, 0.12); } break;
        }
        case 'toad': {
          const want = (p.x < x ? -1 : 1) * 0.65; yaw += (want - yaw) * 0.1; f.root.rotation.y = yaw; let sq = 1 + Math.sin(t12 * 3) * 0.02; const ch = 0.55 + Math.max(0, Math.sin(t12 * 4)) * 0.3; f.parts.chin.scale.setScalar(st === 3 ? 1.35 + Math.sin(t12 * 9) * 0.2 : ch); g.rotation.z = st === 3 ? Math.sin(t12 * 6) * 0.06 : 0;
          if (st === 1) sq = 1 - Math.min(0.3, k2 * 0.4); if (st === 6) sq = 1 + Math.min(0.25, Math.abs(e[o + VY]) * 0.015); if (st === 3) f.eyes.forEach((q, j) => q.look(Math.cos(t12 * 9 + j * 2), Math.sin(t12 * 9 + j * 2))); if (st === 4) sq = 0.45 + Math.min(0.55, k2 * 0.8); if (st === 5) { sq = Math.max(0.05, 1 - k2 / 1.4); if (k2 > 2.2) g.visible = false; } g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); break;
        }
        case 'totem': {
          const want = (p.x < x ? -1 : 1) * 0.6; yaw += (want - yaw) * 0.1; const n = st === 5 ? 1 : Math.ceil(e[o + HP] / 2), H = bossHeight('totem', e[o + HP]) / n; let sq = 1; if (st === 1) sq = 1 - Math.min(0.16, k2 * 0.2); if (st === 6) sq = 1.1; if (st === 4) sq = 0.6 + Math.min(0.4, k2 * 0.7);
          for (let q = 0; q < 3; q++) { const m = f.parts[`head${q}`], slot = q - (3 - n); m.visible = slot >= 0; m.position.set(st === 3 ? Math.sin(t12 * 7 + slot * 1.3) * 0.14 * (slot + 1) : st === 2 ? -0.1 * slot * Math.sign(e[o + VX]) : 0, slot * H + (st === 6 ? slot * 0.1 : 0), 0); m.rotation.y = yaw + Math.sin(t12 * 2.4 + q * 2) * 0.18 + (st === 9 ? Math.sin(k2 * 18) * 0.4 : 0); m.rotation.z = st === 3 ? Math.sin(t12 * 6 + slot) * 0.08 : 0; }
          if (st === 3) f.eyes.forEach((q, j) => q.look(Math.cos(t12 * 9 + j * 2), Math.sin(t12 * 9 + j * 2))); if (st === 5) { sq = Math.max(0.05, 1 - k2 / 1.4); if (k2 > 2.2) g.visible = false; } g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); break;
        }
        case 'sphinx': {
          const want = (p.x < x ? -1 : 1) * 0.8; yaw += (want - yaw) * 0.08; f.root.rotation.y = yaw; let sq = 1 + Math.sin(t12 * 3) * 0.015; g.rotation.z = 0;
          if (st === 1) sq = 1 - Math.min(0.14, k2 * 0.18); if (st === 2) g.rotation.z = -0.07 * Math.sign(e[o + VX]) + Math.sin(t12 * 22) * 0.04; if (st === 9) sq = 1 + Math.exp(-k2 * 10) * 0.12; if (st === 6) sq = 1 + Math.min(0.16, Math.abs(e[o + VY]) * 0.01);
          if (st === 3) { g.rotation.z = Math.sin(t12 * 6) * 0.06; f.parts.nemes.position.y = Math.abs(Math.sin(t12 * 7)) * 0.12; f.eyes.forEach((q, j) => q.look(Math.cos(t12 * 9 + j * 2), Math.sin(t12 * 9 + j * 2))); } else f.parts.nemes.position.y = 0;
          if (st === 4) sq = 0.55 + Math.min(0.45, k2 * 0.7); if (st === 5) { sq = Math.max(0.05, 1 - k2 / 1.6); if (k2 > 2.4) g.visible = false; } g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); break;
        }
        case 'yeti': case 'walrus': case 'cuckoo': case 'robot': {
          if (f.parts.bird) { f.parts.bird.position.z = 0.45 + (st === 9 ? Math.max(0, 0.75 - k2 * 2.4) : 0); f.parts.pendulum.rotation.z = Math.sin(t12 * (st === 3 ? 12 : 4)) * 0.5; } if (f.parts.cog) f.parts.cog.rotation.z = t12 * (st === 1 || st === 2 ? 9 : 1.5);
          const want = (p.x < x ? -1 : 1) * 0.7; yaw += (want - yaw) * 0.1; f.root.rotation.y = yaw; let sq = 1 + Math.sin(t12 * 3.4) * 0.025; g.rotation.z = 0; if (st === 1) sq = 1 - Math.min(0.18, k2 * 0.24); if (st === 2) g.rotation.z = -0.12 * Math.sign(e[o + VX]) + Math.sin(t12 * 20) * 0.05; if (st === 6) sq = 1 + Math.min(0.2, Math.abs(e[o + VY]) * 0.012); if (st === 10) sq = 1 + Math.exp(-k2 * 9) * 0.16; if (st === 11) { sq = 1 + Math.sin(t12 * 24) * 0.05; g.position.x += Math.sin(t * 50) * 0.04; }
          if (st === 3) { g.rotation.z = Math.sin(t12 * 6) * 0.08; f.eyes.forEach((q, j) => q.look(Math.cos(t12 * 9 + j * 2), Math.sin(t12 * 9 + j * 2))); } if (st === 4) sq = 0.5 + Math.min(0.5, k2 * 0.75); if (st === 5) { sq = Math.max(0.05, 1 - k2 / 1.5); if (k2 > 2.3) g.visible = false; } g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); break;
        }
        case 'toast': case 'wave': g.visible = alive; g.rotation.z = d.k === 'toast' ? ([8, 9].includes(this.sim.L.world) ? 0 : t12 * 7 + i) : this.sim.L.world >= 8 ? -t12 * 9 * Math.sign(e[o + VX]) : 0; if (d.k === 'wave') { g.scale.set(e[o + VX] < 0 ? -1 : 1, 0.8 + Math.sin(t12 * 20) * 0.2, 1); } break;
        case 'pin': case 'chaser': {
          const big = d.k === 'chaser' ? 1.75 : 1; roll -= (x - lastX) / (1.2 * big); lastX = x; f.parts.roll.rotation.z = roll; let sq = 1; const face = f.parts.face; face.rotation.z = Math.sin(t12 * 10) * 0.08;
          if (d.k === 'chaser') { g.visible = st > 0 && st < 4; const q = st === 1 ? 1 - Math.exp(-k2 * 9) * Math.cos(k2 * 26) * 0.32 : 1 + Math.min(0.16, Math.abs(e[o + VY]) * 0.009); g.scale.set(big / Math.sqrt(q), big * q, big); if (st === 1 && Math.floor(t * 12) !== puff) { puff = Math.floor(t * 12); this.burst(x - 1.4, y + 0.2, 2, [LOOKS[this.sim.L.world].top], 3.5, 0.13); } if (st === 3) f.eyes.forEach((c, n) => c.look(Math.cos(t12 * 9 + n * 2), Math.sin(t12 * 9 + n * 2))); break; }
          if (st === 1) sq = 1 - Math.min(0.2, k2 * 0.25); if (st === 3) { face.rotation.z = Math.sin(t12 * 5) * 0.4; f.eyes.forEach((q, j) => q.look(Math.cos(t12 * 9 + j * 2), Math.sin(t12 * 9 + j * 2))); } if (st === 4) sq = 0.55 + Math.min(0.45, k2 * 0.7); if (st === 6 || st === 8) sq = 1 + Math.min(0.2, Math.abs(e[o + VY]) * 0.012);
          if (st === 5) { sq = Math.max(0.06, 1 - k2 / 1.6); if (k2 > 2.4) g.visible = false; } g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); break;
        }
      }
    };
    g.visible = false; this.dyn.add(g); this.views.push({ i, d, o: g, up, wide: 6 });
  }

  burst(x: number, y: number, n: number, colors: number[], speed = 6, size = 0.12) {
    const floor = this.sim.under(x, y + 0.4);
    this.bits.burst(x, y, 0, n, colors, speed, size, floor);
  }

  events(ev: Sim['ev'], s: State) {
    const C = [0xff7a1f, 0x59c43b, 0x7a4fd0, 0xff5f8f], me = C[s.p.hero], K = this.world.look, dust = [K.top, K.topDark];
    for (const e of ev) switch (e.k) {
      case 'grab': this.sqv += 7; this.burst(e.x, e.y, 5, [0xff4f8b, 0xffd76b], 2.6, 0.07); break;
      case 'hoist': this.sqv += 6; this.burst(e.x, e.y, 4, dust, 2, 0.07); break;
      case 'stick': this.sqv -= 7; this.burst(e.x, e.y, 5, [0xff5f8f, 0xffb3c7], 2.4, 0.07); break;
      case 'kick': this.sqv += 8; this.spin = 1; this.burst(e.x - e.v * 0.4, e.y + 0.5, 7, [0xff5f8f, 0xffb3c7, ...dust], 3.4, 0.08); break;
      case 'sling': this.sqv -= 6; break;
      case 'fling': this.sqv += 11; this.shake = Math.max(this.shake, 0.14); this.burst(e.x, e.y + 1.4, 8, [0x59c43b, 0xb9ec7a], 4, 0.09); break;
      case 'jump': case 'djump': this.sqv += 5; if (e.k === 'djump') this.burst(e.x, e.y, s.p.springs > 0 ? 12 : 6, s.p.springs > 0 ? [0xff4f8b, 0xc4d0de] : [me, 0xfff0d8], 3.4, 0.09); else this.burst(e.x, e.y, 3, dust, 2, 0.08); break;
      case 'land': this.sqv -= Math.min(9, e.v * 0.45); if (e.v > 9) this.burst(e.x, e.y + 0.1, 5, dust, 3, 0.09); break;
      case 'pound': this.sqv -= 11; this.shake = 0.45; this.burst(e.x, e.y + 0.1, 20, [...dust, 0x7a4fd0], 8, 0.14); break;
      case 'morph': this.burst(e.x, e.y + 0.6, 14, [me, C[(e.v + 1) % 3], C[(e.v + 2) % 3]], 5, 0.13); this.sq = -0.5; this.sqv = 8; break;
      case 'squash': { const c: Record<string, number[]> = { slug: [0xff6fa5, 0x8f4fd6], egg: [0xfff0d8, 0xffb81c], buzz: [0xffc531, 0x2a1a24], urchin: [0x3a2b52, 0xe5342b], moth: [0x8c78c4, 0xffd76b], scorpion: [0x2f8f8a, 0xe5342b], tumble: [0xb98a4a, 0x8f6a34], vulture: [0x6a4a6a, 0xf29a9a], frog: [0xff8f2f, 0x2f7fd0], monkey: [0x8a5230, 0xffd23f], snapper: [0xd83a7a, 0x57bd4c], piranha: [0x2f7fd0, 0xff7a5a], snowball: [0xeef4ff, 0xcfe0f6], penguin: [0x2f3f66, 0xffa02f], wisp: [0x9ff4ff, 0xffffff], drone: [0x3fb0c8, 0xffc531], mouse: [0xb9b4d0, 0xffc531] }; this.burst(e.x, e.y + 0.3, 12, c[this.sim.L.ents[e.v].k], 5.5, 0.12); this.shake = Math.max(this.shake, 0.12); break; }
      case 'smash': this.burst(e.x, e.y, 24, [0xe8d2b0, 0xc9a77a, 0x9a7a5a], 8, 0.2); this.shake = 0.3; break;
      case 'bead': this.burst(e.x, e.y, 3, [K.bead], 2.4, 0.06); break;
      case 'key': this.burst(e.x, e.y, 34, [0xffd23f, 0xfff0d8, 0x7a4fd0], 8, 0.12); this.sqv += 8; break;
      case 'eye': this.burst(e.x, e.y, 26, [0xffffff, 0xff4f8b, 0x59d0ff, 0xffd23f], 7, 0.11); break;
      case 'lump': this.burst(e.x, e.y + 0.4, 5, [0xffc531], 4, 0.1); break;
      case 'hurt': this.burst(e.x, e.y + 0.5, 12, [me], 6, 0.12); this.shake = 0.35; break;
      case 'respawn': this.burst(e.x, e.y + 0.4, 14, [me, 0xfff0d8], 5, 0.12); this.sq = -0.6; break;
      case 'check': this.burst(e.x, e.y + 2, 18, [0xff4f8b, 0xffd23f, 0x59d0ff], 5, 0.1); break;
      case 'power': this.burst(e.x, e.y, 22, [[0x59b8ff, 0xfff6e6], [0xff4f8b, 0xc4d0de], [0xe5342b, 0xffc531]][e.v], 6, 0.1); this.sqv += 8; break;
      case 'spit': this.sqv += 5; this.burst(e.x, e.y, 3, [0xff5a1f, 0xffc531], 3, 0.06); break;
      case 'splat': this.burst(e.x, e.y, 9, [0xff5a1f, 0xffc531, 0xe5342b], 5, 0.09); break;
      case 'shieldpop': this.burst(e.x, e.y + 0.6, 30, [0x59b8ff, 0xbfe4ff, 0xffffff], 9, 0.1); this.shake = 0.3; break;
      case 'pick': this.burst(e.x, e.y + 1.5, 50, C.concat(0xffd23f, 0xff4f8b, 0x59d0ff), 10, 0.14); break;
      case 'goal': this.shake = 0.35; this.burst(e.x, e.y + 1.2, 26, [me, 0xffd23f, 0xfff0d8], 7, 0.12); break;
      case 'bounce': this.sqv += 9; break;
      case 'crash': case 'slam': this.shake = 0.7; this.burst(e.x, e.y + 0.2, 24, dust, 9, 0.16); break;
      case 'bosshit': this.shake = 0.5; this.burst(e.x, e.y, 30, [0xffd23f, 0xff4f8b, 0xffffff], 9, 0.15); break;
      case 'bossdead': this.shake = 0.9; this.burst(e.x, e.y, 120, [0x3fae5a, 0xe8473f, 0xe0a05a, 0xffd23f], 13, 0.22); break;
      case 'clang': this.shake = Math.max(this.shake, 0.2); this.burst(e.x, e.y + 0.1, 8, dust, 5, 0.1); break;
      case 'poof': this.burst(e.x, e.y, 26, [0xffffff, 0xd3e2f6], 7, 0.16); break;
      case 'plop': this.burst(e.x, e.y + 0.3, 7, [0x8fe0e0, 0xffffff], 4, 0.08); break;
      case 'gulp': this.burst(e.x, e.y, 16, dust, 6, 0.14); break;
      case 'burst': this.shake = 0.6; this.burst(e.x, e.y + 0.2, 40, dust, 11, 0.2); break;
      case 'rumble': this.shake = 0.35; this.burst(e.x, e.y + 0.2, 12, dust, 6, 0.13); break;
      case 'crumb': this.burst(e.x, e.y + 0.2, 10, [0xc9803a, 0xffdf9e], 5, 0.12); break;
      case 'stab': this.shake = Math.max(this.shake, 0.18); this.burst(e.x, e.y + 0.1, 7, dust, 4, 0.1); break;
    }
  }

  /** a: how far between the previous and the current simulation step we are. */
  frame(s: State, prev: { x: number; y: number }, a: number, dt: number) {
    const p = s.p, L = this.sim.L, st = Math.floor(s.t * 12);
    const newPose = st !== this.tick; this.tick = st;
    if (newPose) { boil.value.set((st * 0.37) % 1, (st * 0.71) % 1, (st * 0.53) % 1).multiplyScalar(0.35); boilStep.value = st % 60; }
    const jump = Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y) > 3, x = jump ? p.x : prev.x + (p.x - prev.x) * a, y = jump ? p.y : prev.y + (p.y - prev.y) * a;

    // Camera: look ahead, settle on the ground, frame the arena in a boss fight.
    let tx = x + p.face * 1.3 + p.vx * 0.22, ty = y + 1.75, tz = 17;
    const boss = this.views.find((v) => v.d.k in BOSSES && s.e[v.i * N + S] > 0 && s.e[v.i * N + S] !== 5);
    if (boss) { const bx = s.e[boss.i * N + X], apart = Math.abs(bx - x); tx = (x + bx) / 2; ty = boss.d.y + 4 + Math.max(0, apart - 14) * 0.06; tz = Math.max(24, Math.min(33, 15.5 + apart * 0.74)); } // both in the picture, always
    // Hold still on the peg: following the swing would make the whole world sway.
    if (p.swing >= 0) { const d = L.ents[p.swing]; tx = d.x + p.face * 2; ty = d.y - 1.5; }
    if (L.ents.some((d, i) => d.k === 'chaser' && s.e[i * N + S] > 0 && s.e[i * N + S] < 4)) { tx = x + 0.2; tz = 22.5; }
    // Finish line: close in on the arch; once the results are up, lift the winners above them.
    if (s.done) { const g = L.ents.find((d) => d.k === 'goal')!; tx = g.x + 0.6; ty = g.y + (this.results ? 0.7 : 2.15); tz = this.results ? 18.4 : 13.2; }
    tz *= Math.max(1, 1.45 / this.aspect);
    const kx = 1 - Math.exp(-dt * (s.done ? 3.2 : 5)), ky = 1 - Math.exp(-dt * (Math.abs(ty - this.cy) > 3.4 ? 7 : p.on !== -2 || p.glide || p.swing >= 0 || p.wall || p.kicked ? 4 : 1.8));
    this.cx += (tx - this.cx) * kx; this.cy += (ty - this.cy) * ky; this.cz += (tz - this.cz) * (1 - Math.exp(-dt * 2));
    this.shake = Math.max(0, this.shake - dt * 1.6); const sh = this.shake * this.shake * 0.8;
    this.cam.position.set(this.cx + Math.sin(s.t * 71) * sh, this.cy + 2.3 + Math.sin(s.t * 83) * sh, this.cz); this.cam.lookAt(this.cx, this.cy + 0.2, 0); this.focus = this.cz;
    const gx = Math.round(this.cx * 2) / 2, gy2 = Math.round(this.cy * 2) / 2; this.sun.target.position.set(gx, gy2, -1); this.sun.position.set(gx - 9, gy2 + 17, 13); this.lamp.position.set(x + p.face * 0.6, y + 1.6, 1.6);

    this.hero(s, x, y, newPose, dt); this.celebrate(s, x, y);

    const half = this.cz * 0.62 * Math.max(1, this.aspect / 1.78) + 3;
    for (const v of this.views) {
      const o = v.i * N, vx = v.d.k === 'seesaw' ? v.d.x : s.e[o + X];
      if (Math.abs(vx - this.cx) > half + v.wide + Math.abs(v.d.k === 'mover' ? v.d.dx ?? 0 : 0)) { v.o.visible = false; continue; }
      v.o.visible = true; v.up(s.e, o, s.t - (1 - a) / 60, s);
    }
    let n = 0; const spin = (st / 12) * 2.6;
    for (const i of this.beadIds) { const d = L.ents[i]; if (s.got[i] || Math.abs(d.x - this.cx) > half) continue; this.m4.compose(this.v.set(d.x, d.y + Math.sin(s.t * 3 + d.x) * 0.06, 0), this.q.setFromEuler(this.eul.set(0, spin + d.x * 0.5, 0)), this.sc.set(1, 1, 1)); this.beads.setMatrixAt(n++, this.m4); }
    this.beads.count = n; this.beads.instanceMatrix.needsUpdate = true;
    this.weather();
    this.bits.frame(dt, this.ground);
  }

  private hero(s: State, x: number, y: number, newPose: boolean, dt: number) {
    const p = s.p, ground = p.on !== -2;
    this.rigs.forEach((g, i) => { g.root.visible = i === p.hero && p.dead <= 0 && !(p.inv > 0 && p.inv < 1.45 && Math.floor(s.t * 20) % 4 === 0 && !s.done); });
    const g = this.rigs[p.hero], k = p.hero;
    // A damped spring for squash and stretch.
    this.sqv += (-this.sq * 260 - this.sqv * 17) * dt; this.sq += this.sqv * dt; this.sq = Math.max(-0.6, Math.min(0.45, this.sq));
    if (!ground && p.swing < 0) this.walk += dt * 5; else this.walk += Math.abs(p.vx) * dt * [2.3, 2.2, 2.0, 2.3][k];
    this.ghost += dt; if (this.blink > 0) this.blink -= dt; else if (r() < dt * 0.35) this.blink = 0.13;
    const wy = s.done ? 0 : p.face * 0.92; this.yaw += (wy - this.yaw) * (1 - Math.exp(-dt * 16));
    this.lean += ((ground ? -p.vx * 0.022 : -p.vx * 0.014) - this.lean) * (1 - Math.exp(-dt * 12));
    this.hanging(s, x, y, dt);
    // Pepper makes the hero smoke at the ears.
    if (newPose && p.pepper > 0 && p.dead <= 0 && !s.done && this.tick % 3 === 0) this.bits.burst(x, y + HEROES[k].h * 0.85, 0, 2, [0xff7a3a, 0xffe0c0], 1.6, 0.06, -1e9);
    // Springs under both feet while they last; they blink before running out.
    if (!this.coils.length) this.coils = [0, 1].map(() => { const m = mesh(prop('power1')); this.scene.add(m); return m; });
    const springy = g.root.visible && p.springs > 0 && !s.done && p.swing < 0, press = ground ? 0.2 + Math.abs(Math.sin(this.walk)) * 0.1 * Math.min(1, Math.abs(p.vx) / 3) : 0.42; this.stilts += ((springy ? press : 0) - this.stilts) * (1 - Math.exp(-dt * 22)); g.root.position.y += this.stilts;
    this.coils.forEach((m, i) => { const f = g.feet[i], c = Math.cos(this.yaw), n = Math.sin(this.yaw); m.visible = springy && (p.springs > 2.5 || Math.floor(p.springs * 6) % 2 === 0); m.scale.set(0.62, Math.max(0.05, this.stilts * 1.15), 0.62); m.position.set(x + f.position.x * c + f.position.z * n, y + this.stilts * 0.5 + Math.max(0, f.position.y), f.position.z * c - f.position.x * n); });
    // The shield swells in, wobbles, and is gone the moment it takes a hit.
    this.guardK = p.shield && p.dead <= 0 && !s.done ? this.guardK + (1 - this.guardK) * (1 - Math.exp(-dt * 9)) : 0; const gd = this.guard, H2 = HEROES[k].h; gd.visible = this.guardK > 0.01; if (!gd.parent) this.scene.add(gd);
    gd.position.set(x, y + H2 * 0.52, 0.05); const gw = (H2 * 0.5 + 0.38) * this.guardK * (1 + Math.sin(this.ghost * 5) * 0.025); gd.scale.set(gw * (k === 2 ? 1.12 : 1), gw * (1 + Math.sin(this.ghost * 5 + 1.6) * 0.025), gw);
    if (!newPose) return; // everything below is held for a whole drawing
    this.pose++;
    const w = this.walk, run = ground ? Math.min(1, Math.abs(p.vx) / 4) : 0, idle = Math.sin(this.ghost * 3.2) * 0.025 * (1 - run);
    let sy = 1 + this.sq + idle + (ground ? 0 : Math.max(-0.12, Math.min(0.16, p.vy * 0.012))), sx: number;
    if (p.glide) sy = 0.8; if (p.pound === 1) sy = 0.82; sx = 1 / Math.sqrt(Math.max(0.35, sy)); if (p.glide) sx = 1.32;
    g.root.rotation.y = this.yaw; g.body.rotation.set(0, 0, 0);
    g.body.rotation.x = Math.min(0.35, Math.abs(this.lean) * 1.5) * (Math.sign(p.vx) === p.face ? 1 : -1); if (p.pound === 1) g.body.rotation.x = -0.15;
    g.body.scale.set(sx, sy, sx); g.body.position.y = run * Math.abs(Math.sin(w)) * 0.09 + (p.glide ? 0.12 : 0);
    if (s.done && ground) { const j = Math.abs(Math.sin(this.ghost * 6)); g.body.position.y = j * 0.35; }
    g.feet.forEach((f, i) => {
      const a = w + i * Math.PI; f.position.z = run * Math.sin(a) * 0.3; f.position.y = run * Math.max(0, Math.cos(a)) * 0.2; f.rotation.x = run * Math.sin(a + 0.6) * 0.5;
      if (!ground) { f.position.y = p.vy > 0 ? -0.04 + i * 0.12 : 0.05 + i * 0.05; f.position.z = i ? 0.12 : -0.14; f.rotation.x = 0.4; } if (p.swing >= 0 || p.glide) { f.position.y = -0.06; f.position.z = Math.sin(this.ghost * 8 + i * 2) * 0.12; }
    });
    const by = [0.42, 0.62, 0.42, 0.62][k], bx = [0.5, 0.42, 0.76, 0.56][k];
    g.hands.forEach((q, i) => {
      const sgn = i ? 1 : -1, a = w + (i ? 0 : Math.PI); q.position.set(sgn * bx, by + idle, 0.1 + run * Math.sin(a) * 0.28);
      if (!ground) q.position.set(sgn * (bx + 0.1), by + (p.vy > 0 ? 0.22 : 0.42), 0.05); if (p.glide) q.position.set(sgn * (bx + 0.35), 1.15 + Math.sin(this.ghost * 14) * 0.05, 0); if (p.pound === 1) q.position.set(sgn * bx * 0.8, by + 0.62, 0.15);
      if (s.done && ground) q.position.set(sgn * (bx + 0.05), by + 0.65, 0.1);
    });
    g.eyes.forEach((e) => { e.look(0.25, p.vy > 3 ? 0.5 : p.vy < -5 ? -0.6 : 0); e.scale.y = this.blink > 0 && !s.done ? 0.15 : p.inv > 1 ? 1.25 : 1; });
    const sp = g.hat.getObjectByName('spin'); if (sp) sp.rotation.y += p.glide || !ground ? 1.9 : 0.35 + Math.abs(p.vx) * 0.12;
  }

  private air: THREE.InstancedMesh | null = null;
  /** Where a point of the level falls on the screen, both ways from 0 to 1 when it is in view. */
  toScreen(x: number, y: number): [number, number] { this.v3.set(x, y, 0).project(this.cam); return [(this.v3.x + 1) / 2, (1 - this.v3.y) / 2]; }
  private v3 = new THREE.Vector3();
  /** Snow, sparks or dust drifting around the camera; each flake wraps around, so there is always the same amount in view. */
  private weather() {
    const F = this.world.look.fall, n = 70; if (!F) { if (this.air) this.air.visible = false; return; }
    if (!this.air) { this.air = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), n); this.air.frustumCulled = false; this.scene.add(this.air); } this.air.visible = true; (this.air.material as THREE.MeshBasicMaterial).color.set(F.color);
    const t = this.ghost, wrap = (v: number, c: number, w: number) => c - w / 2 + ((((v - c + w / 2) % w) + w) % w);
    for (let i = 0; i < n; i++) { const z = -6 + ((i * 0.618) % 1) * 9, s = F.size * (0.6 + ((i * 0.37) % 1) * 0.9); this.m4.compose(this.v.set(wrap(i * 7.31 + Math.sin(t * 0.7 + i) * 0.8 - t * 0.5, this.cx, 34), wrap(i * 3.77 - t * F.speed * (0.7 + ((i * 0.23) % 1) * 0.6), this.cy, 20), z), this.q.identity(), this.sc.setScalar(s)); this.air.setMatrixAt(i, this.m4); } this.air.instanceMatrix.needsUpdate = true;
  }
  private winY = -1e9;
  private ground = (x: number) => Math.max(this.sim.groundTop(x), this.winY);
  private guard = bubble(0x59b8ff); private guardK = 0; private coils: THREE.Mesh[] = []; private stilts = 0;
  results = false; private party = -1; private banner: THREE.Mesh[] = [];
  /** Everything that happens at the arch, on one clock: walk in, split into all the heroes, letters, confetti. */
  private celebrate(s: State, x: number, y: number) {
    if (!s.done) { if (this.banner.length) { this.banner.forEach((m) => this.scene.remove(m)); this.banner = []; } this.rigs.forEach((g) => g.root.scale.setScalar(1)); return; }
    this.winY = this.sim.L.free ? this.sim.L.ents.find((q) => q.k === 'goal')!.y : -1e9;
    const t = s.done, d = this.sim.L.ents.find((q) => q.k === 'goal')!, gx = d.x + 0.6, all = [0xff7a1f, 0x59c43b, 0x7a4fd0, 0xffd23f, 0xff4f8b, 0x59d0ff], past = (at: number) => this.party < at && t >= at;
    if (past(0.95)) { this.burst(x, y + 0.6, 36, all, 8, 0.15); this.shake = 0.4; }
    for (let q = 0; q < 14; q++) { const at = 1.05 + q * 0.17; if (past(at)) { this.bits.cannon(gx - 5.4, d.y + 0.2, 0.4, 1, 9, all, d.y); this.bits.cannon(gx + 5.4, d.y + 0.2, 0.4, -1, 9, all, d.y); } }
    if (!this.banner.length) this.banner = letters('SMOOSHED!').map((l) => { const m = mesh(l.g, clay({ vertexColors: true, alive: true, scale: 0.35, bump: 0.8 })); m.userData.x = l.x; m.visible = false; this.scene.add(m); return m; });
    this.banner.forEach((m, i) => { // each letter drops in, squashes and settles
      const u = t - 1.15 - i * 0.075, k = Math.floor(t * 12) / 12; m.visible = u > 0; if (u <= 0) return;
      const fall = Math.max(0, 1 - u / 0.22), w = Math.max(0, u - 0.22), q = 1 - Math.sin(w * 22) * Math.exp(-w * 7) * 0.38; if (past(1.15 + i * 0.075 + 0.22)) this.burst(gx + m.userData.x * 0.64, d.y + 4.3, 3, all, 3, 0.07);
      m.position.set(gx + m.userData.x * 0.64, d.y + 4.75 + fall * fall * 5 + Math.sin(k * 3 + i * 0.7) * 0.05 - (1 - q) * 0.4, 0.9); m.scale.set(0.64 / Math.sqrt(q), 0.64 * q, 0.64); m.rotation.z = Math.sin(k * 2.2 + i) * 0.04;
    });
    if (t > 0.95) {
      const order = [s.p.hero, ...[0, 1, 2, 3].filter((h) => h !== s.p.hero && s.heroes & (1 << h))], at = order.length === 4 ? [-0.8, 0.8, -2.35, 2.35] : order.length === 3 ? [0, -1.75, 1.75] : order.length === 2 ? [-0.9, 0.9] : [0], u = Math.min(1, (t - 0.95) / 0.35), out = 1 - (1 - u) ** 3, pop = u < 1 ? out * (1 + Math.sin(u * Math.PI) * 0.35) : 1;
      order.forEach((h, i) => { const g = this.rigs[h]; g.root.visible = true; const lift = cheer(g, t, i); g.root.position.set(x + (gx + at[i] - x) * out, y + lift * u, 0.35); g.root.scale.setScalar(i ? pop : 1); });
      this.rigs[1].arm!.concat(this.rigs[1].fist!).forEach((q) => (q.visible = false));
    }
    this.party = t;
  }

  private dots: THREE.InstancedMesh | null = null; private dotK = 0;
  /** While hanging, a string of clay dots shows where letting go would send Noodle. */
  private preview(s: State, on: boolean) {
    const p = s.p, n = 9; if (!this.dots) { this.dots = new THREE.InstancedMesh(tint(new THREE.SphereGeometry(0.13, 10, 8), 0xffffff), clay({ vertexColors: true, color: 0xfff3dc, glow: 0.35, scale: 0.8 }), n); this.dots.frustumCulled = false; this.scene.add(this.dots); }
    this.dotK += ((on && !p.sling ? 1 : 0) - this.dotK) * 0.25; this.dots.visible = this.dotK > 0.03; if (!on || !this.dots.visible) return;
    const d = this.sim.L.ents[p.swing], [vx, vy, T] = this.sim.aim(p.swing, p.face), up = vy / 42, run = (this.tick % 6) / 6;
    for (let i = 0; i < n; i++) { const t = ((i + 0.7 + run) / (n + 0.4)) * T, f = Math.max(0, t - up), y = d.y - 0.75 + (t < up ? vy * t - 21 * t * t : (vy * vy) / 84 - 26 * f * f), k = this.dotK * (1.1 - (i / n) * 0.45); this.m4.compose(this.v.set(d.x + vx * t, y, 0.1), this.q.identity(), this.sc.setScalar(k)); this.dots.setMatrixAt(i, this.m4); }
    this.dots.instanceMatrix.needsUpdate = true;
  }

  /**
   * Body and elastic arms on a peg. This runs on every frame, not on twos: arms are tied to a fixed point and any lag shows.
   * The body turns around the hands and eases in and out of the turn, so catching and letting go never pop.
   */
  private hanging(s: State, x: number, y: number, dt: number) {
    const p = s.p, g = this.rigs[p.hero], on = p.swing >= 0 && p.hero === 1, H = HEROES[1].h, noodle = this.rigs[1];
    if (on) { const d = this.sim.L.ents[p.swing]; this.peg.set(d.x, d.y, 0.32); this.hangA = Math.atan2(x - d.x, d.y - y - H); }
    this.hang += ((on ? 1 : 0) - this.hang) * (1 - Math.exp(-dt * (on ? 14 : 11))); this.reach = Math.max(0, Math.min(1, this.reach + (on ? dt / 0.07 : -dt / 0.11)));
    if (p.hero !== 1 || p.dead > 0) { this.hang = 0; this.reach = 0; }
    // A thrown Noodle turns one somersault around his middle.
    this.stickA += (p.wall * Math.PI / 2 - this.stickA) * (1 - Math.exp(-dt * 24)); this.spin = p.wall || p.on !== -2 || p.hero !== 3 ? 0 : Math.max(0, this.spin - dt / 0.38);
    const turn = p.hero === 3 ? this.stickA + (this.spin > 0 ? -p.face * Math.PI * 2 * (1 - this.spin) : 0) : p.hero === 1 && p.ball > 0 && !on ? -p.face * Math.PI * 2 * Math.min(1, (0.75 - p.ball) / 0.5) : 0, a = this.hangA * this.hang + (Math.abs(turn) >= 6.28 && p.hero === 1 ? 0 : turn), h = p.hero === 1 ? H * (0.5 + 0.5 * this.hang) : p.hero === 3 ? HEROES[3].h * 0.5 : 0; g.root.rotation.z = a; g.root.position.set(x + Math.sin(a) * h, y + (1 - Math.cos(a)) * h, 0);
    this.preview(s, on);
    const show = this.reach > 0 && noodle.root.visible; noodle.hands.forEach((q) => (q.visible = !show)); noodle.arm!.forEach((q) => (q.visible = show)); noodle.fist!.forEach((q) => (q.visible = show));
    if (!show) return;
    const c = Math.cos(a), sn = Math.sin(a), rx = g.root.position.x, ry = g.root.position.y, sh = 0.98 * g.body.scale.y + g.body.position.y;
    [-1, 1].forEach((side, i) => {
      const lx = side * 0.24, ax = rx + lx * c - sh * sn, ay = ry + lx * sn + sh * c, tx = ax + (this.peg.x + side * 0.17 - ax) * this.reach, ty = ay + (this.peg.y + 0.05 - ay) * this.reach, tz = 0.12 + (this.peg.z - 0.12) * this.reach;
      const m = noodle.arm![i], len = Math.max(0.05, Math.hypot(tx - ax, ty - ay)), thin = Math.min(1.5, 1.35 / Math.sqrt(len + 0.3)); m.position.set(ax, ay, 0.12); m.scale.set(thin, len, thin); m.rotation.set(0, 0, -Math.atan2(tx - ax, ty - ay));
      const f = noodle.fist![i]; f.position.set(tx, ty, tz); f.rotation.z = m.rotation.z;
    });
  }

  /** The three heroes and the title, for the front page. */
  front(on: boolean) {
    if (this.menu) { this.menu.visible = on; return; } if (!on) return;
    const g = (this.menu = new THREE.Group()), t = mesh(title('SMOOSH'), clay({ vertexColors: true, alive: true, scale: 0.35, bump: 0.8 })); t.position.set(0, 3.55, 0.4); t.scale.setScalar(1.12); t.name = 'title'; g.add(t);
    [0, 1, 2].forEach((h) => { const q = hero(h); q.root.position.set([-1.9, 0, 2][h], 0, 0.3); q.root.scale.setScalar(1.35); q.root.name = `h${h}`; q.root.userData.rig = q; g.add(q.root); }); this.scene.add(g);
  }
  private stickA = 0; private spin = 0; // Tack: how far he is turned towards the wall, and his cartwheel
  private near = 0; private happy = 0;
  hooray() { this.happy = 1.6; const y = this.sim.groundTop(9); for (const d of [-1, 1]) this.bits.cannon(9 - d * 4, y, 0.4, d, 34, [0xff7a1f, 0x59c43b, 0x7a4fd0, 0xffd23f, 0xff4f8b, 0x59d0ff], y); }
  /** dressing: come closer and drop the title, so the hat can be seen. */
  frontFrame(t: number, dt: number, mx: number, my: number, x: number, hat: number, dressing = false) {
    this.near += ((dressing ? 1 : 0) - this.near) * (1 - Math.exp(-dt * 6)); this.happy = Math.max(0, this.happy - dt); this.menu!.getObjectByName('title')!.visible = this.near < 0.35;
    const st = Math.floor(t * 12), k = st / 12, g = this.menu!; this.rigs.forEach((q) => { q.root.visible = false; });
    if (st !== this.tick) {
      this.tick = st; boil.value.set((st * 0.37) % 1, (st * 0.71) % 1, (st * 0.53) % 1).multiplyScalar(0.35); boilStep.value = st % 60; const y = this.sim.groundTop(x); g.position.set(x, y, 0); (g.getObjectByName('title') as THREE.Mesh).rotation.z = Math.sin(k * 1.1) * 0.02;
      [0, 1, 2].forEach((h) => { const q = g.getObjectByName(`h${h}`)!, rig = q.userData.rig as Rig; if (q.userData.hat !== hat) { q.userData.hat = hat; rig.hat.clear(); if (hat) rig.hat.add(hatMesh(hat)); q.userData.drop = 1; } const dr = (q.userData.drop = Math.max(0, (q.userData.drop ?? 0) - 0.2)); rig.hat.scale.setScalar(1 + Math.sin(dr * 9) * dr * 0.35); rig.hat.position.y += dr * 0.5 - (q.userData.up ?? 0); q.userData.up = dr * 0.5; const b = Math.sin(k * 5 + h * 2.1), hop = this.happy > 0 ? Math.abs(Math.sin(k * 6 + h)) * 0.7 : dressing ? 0 : Math.max(0, Math.sin(k * 1.3 + h * 2)) ** 12; rig.body.scale.set(1 - b * 0.03, 1 + b * 0.05 + hop * 0.12, 1 - b * 0.03); q.position.y = hop * 0.8; q.position.x = [-1.9, 0, 2][h]; q.rotation.y = mx * 0.5; rig.eyes.forEach((e) => { e.look(mx * 1.4 - (h - 1) * 0.4, my); e.scale.y = Math.sin(k * 0.9 + h * 3) > 0.985 ? 0.15 : 1; }); const sp = rig.hat.getObjectByName('spin'); if (sp) sp.rotation.y += 0.7; });
    }
    const n = this.near, z = (13.5 - 3.3 * n) * Math.max(1, 1.5 / this.aspect), y = this.sim.groundTop(x) - 1.25 * n; this.cam.position.set(x + mx * 0.8, y + 3.6 + my * 0.3, z); this.cam.lookAt(x, y + 2.15, 0); this.focus = z; this.cx = x; this.cy = y + 2; this.sun.target.position.set(x, y, -1); this.sun.position.set(x - 9, y + 17, 13);
    for (const v of this.views) v.o.visible = false; this.beads.count = 0; this.bits.frame(dt);
  }
  hideMenu() { if (this.menu) this.menu.visible = false; this.cz = 17; }
}
