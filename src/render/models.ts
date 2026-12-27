/** Every figure in the game. Models face +z (the camera); the view turns them towards where they are going. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOSSES } from '../sim/sim.ts';
import { clay, sculpt, tint, rng, type Prim } from './clay.ts';

const INK = 0x2a1a24, WHITE = 0xfff6e6;
let live: THREE.MeshStandardMaterial, shiny: THREE.MeshStandardMaterial;
const mats = () => { live ??= clay({ vertexColors: true, alive: true, scale: 0.5, bump: 0.6 }); shiny ??= clay({ vertexColors: true, alive: false, scale: 0.5, bump: 0.12, rough: 0.12 }); return { live, shiny }; };
export function mesh(g: THREE.BufferGeometry, mat = mats().live) { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }
const memo = new Map<string, THREE.BufferGeometry>();
const once = (k: string, f: () => THREE.BufferGeometry) => { let g = memo.get(k); if (!g) { memo.set(k, (g = f())); g.userData.shared = true; } return g; };
/** Gives back everything under o that was made for it alone. Shared models stay. */
export function release(o: THREE.Object3D) {
  o.traverse((q) => {
    if (q instanceof THREE.InstancedMesh) q.dispose(); if (q instanceof THREE.DirectionalLight) q.dispose();
    if (!(q instanceof THREE.Mesh)) return; if (!q.geometry.userData.shared) q.geometry.dispose(); if (q.material !== live && q.material !== shiny) (q.material as THREE.Material).dispose();
  });
}

/** A soap bubble: clear in the middle, bright at the rim. */
export function bubble(color: number): THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) }, k: { value: 1 } },
    vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 n, v; uniform vec3 c; uniform float k; void main(){ float f = pow(1.0 - abs(dot(normalize(n), normalize(v))), 2.2), s = pow(max(0.0, dot(normalize(n), normalize(vec3(-0.45, 0.6, 0.7)))), 60.0); gl_FragColor = vec4(mix(c, vec3(1.0), 0.35 * f) * 1.5 + s * 2.0, (0.1 + 0.85 * f + s) * k); }' });
  return new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m);
}

export class Eye extends THREE.Group {
  pupil: THREE.Mesh; r: number;
  constructor(r: number, lid?: number) {
    super(); this.r = r;
    this.add(mesh(once(`ball${r}`, () => tint(new THREE.SphereGeometry(r, 18, 14), WHITE)), mats().shiny));
    this.pupil = mesh(once(`pupil${r}`, () => { const g = new THREE.SphereGeometry(r * 0.56, 14, 10); g.scale(1, 1, 0.45); return tint(g, INK); }), mats().shiny); this.pupil.position.z = r * 0.82; this.add(this.pupil);
    if (lid !== undefined) { const l = mesh(once(`lid${r}${lid}`, () => { const g = new THREE.SphereGeometry(r * 1.1, 16, 8, 0, 6.3, 0, 1.25); return tint(g, lid); })); l.rotation.x = -0.5; this.add(l); }
  }
  look(x: number, y: number) { const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.pupil.position.set(x * this.r * 0.5, y * this.r * 0.5, this.r * (0.86 - 0.16 * Math.min(1, l))); }
}

/** A smile cut from its own bits of clay, so its edges stay crisp. */
function grin(to: THREE.Object3D, w: number, y: number, z: number, teeth = false) {
  const m = mesh(once(`grin${w}${teeth}`, () => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.quadraticCurveTo(0, -w * 0.3, w, 0); s.quadraticCurveTo(w * 0.75, -w * 1.15, 0, -w * 1.2); s.quadraticCurveTo(-w * 0.75, -w * 1.15, -w, 0); const o = [tint(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 }), INK), tint(new THREE.SphereGeometry(w * 0.45, 12, 8).scale(1.1, 0.55, 0.3).translate(0, -w * 0.85, 0.03), 0xff5a6a)]; if (teeth) for (const q of [-0.5, 0.5]) o.push(tint(new THREE.SphereGeometry(w * 0.22, 10, 8).scale(1, 1.3, 0.5).translate(q * w, -w * 0.28, 0.035), WHITE)); return mergeGeometries(o)!; }));
  m.position.set(0, y, z + 0.03); m.rotation.x = -0.12; to.add(m);
}
export interface Rig { root: THREE.Group; body: THREE.Group; eyes: Eye[]; feet: THREE.Mesh[]; hands: THREE.Mesh[]; hat: THREE.Group; height: number; arm?: THREE.Mesh[]; fist?: THREE.Mesh[] }

export function hero(h: number): Rig {
  const root = new THREE.Group(), body = new THREE.Group(), hat = new THREE.Group(); root.add(body);
  const eyes: Eye[] = [], feet: THREE.Mesh[] = [], hands: THREE.Mesh[] = [];
  const foot = (c: number, s: number, x: number) => { const m = mesh(once(`foot${c}`, () => sculpt([{ t: 'e', p: [0, 0.09, 0.06], r: [0.15, 0.11, 0.22], c }, { t: 'e', p: [0, 0.03, 0.06], r: [0.16, 0.05, 0.24], c: WHITE, k: 0.02 }], 0.03))); m.scale.setScalar(s); m.position.x = x; root.add(m); feet.push(m); };
  const hand = (c: number, s: number, x: number, y: number) => { const m = mesh(once(`hand${c}`, () => sculpt([{ t: 'e', p: [0, 0, 0], r: [0.12, 0.13, 0.1], c }, { t: 'e', p: [0.09, 0.05, 0.04], r: 0.05, c, k: 0.05 }], 0.026))); m.scale.set(x < 0 ? -s : s, s, s); m.position.set(x, y, 0.1); body.add(m); hands.push(m); };
  const eye = (r: number, x: number, y: number, z: number, lid?: number) => { const e = new Eye(r, lid); e.position.set(x, y, z); body.add(e); eyes.push(e); };
  if (h === 0) {
    const O = 0xff7a1f, P = 0xffc27a;
    body.add(mesh(once('bop', () => sculpt([
      { t: 'e', p: [0, 0.47, 0], r: [0.44, 0.41, 0.4], c: O }, { t: 'e', p: [0, 0.36, 0.2], r: [0.29, 0.26, 0.22], c: P, k: 0.05 },
      { t: 'c', a: [0, 0.84, 0], b: [-0.05, 1.02, -0.02], r: 0.07, r2: 0.035, c: O, k: 0.07 }, { t: 'c', a: [0.08, 0.83, 0], b: [0.15, 0.96, -0.02], r: 0.055, r2: 0.03, c: O, k: 0.06 }, { t: 'c', a: [-0.09, 0.82, 0], b: [-0.2, 0.93, -0.02], r: 0.055, r2: 0.03, c: O, k: 0.06 },
      { t: 'e', p: [-0.29, 0.45, 0.29], r: [0.07, 0.05, 0.05], c: 0xff5a6a, k: 0.03 }, { t: 'e', p: [0.29, 0.45, 0.29], r: [0.07, 0.05, 0.05], c: 0xff5a6a, k: 0.03 },
          ], 0.034)))); grin(body, 0.15, 0.44, 0.415);
    eye(0.155, -0.15, 0.62, 0.3, O); eye(0.155, 0.15, 0.62, 0.3, O); foot(0x1fb5a8, 1, -0.19); foot(0x1fb5a8, 1, 0.19); hand(O, 0.85, -0.5, 0.42); hand(O, 0.85, 0.5, 0.42); hat.position.set(0, 0.84, 0);
  } else if (h === 1) {
    const G = 0x59c43b, L = 0xb9ec7a, S = 0xff4f8b;
    body.add(mesh(once('noodle', () => sculpt([
      { t: 'c', a: [0, 0.32, 0], b: [0, 1.16, 0], r: 0.3, r2: 0.27, c: G }, { t: 'e', p: [0, 0.42, 0.15], r: [0.2, 0.3, 0.18], c: L, k: 0.05 },
      { t: 'c', a: [-0.12, 1.3, 0], b: [-0.14, 1.44, 0.05], r: 0.08, c: G, k: 0.08 }, { t: 'c', a: [0.12, 1.3, 0], b: [0.14, 1.44, 0.05], r: 0.08, c: G, k: 0.08 },
      { t: 'e', p: [0, 0.86, 0.01], r: [0.33, 0.08, 0.33], c: S, k: 0.02 }, { t: 'c', a: [0.16, 0.82, 0.26], b: [0.24, 0.55, 0.32], r: 0.075, r2: 0.09, c: S, k: 0.04 },
          ], 0.036)))); grin(body, 0.11, 1.12, 0.285);
    eye(0.15, -0.15, 1.42, 0.12, G); eye(0.15, 0.15, 1.42, 0.12, G); foot(0xffc531, 0.9, -0.15); foot(0xffc531, 0.9, 0.15); hand(G, 0.8, -0.42, 0.62); hand(G, 0.8, 0.42, 0.62); hat.position.set(0, 1.44, -0.02);
  } else if (h === 3) {
    const R = 0xff5f8f, L = 0xffb3c7, arm = (a: number, l: number) => ({ t: 'c' as const, a: [0, 0.5, 0] as [number, number, number], b: [Math.sin(a) * l, 0.5 + Math.cos(a) * l, 0] as [number, number, number], r: 0.25, r2: 0.11, c: R, k: 0.09 });
    body.add(mesh(once('tack', () => sculpt([
      arm(0, 0.56), arm(1.26, 0.52), arm(-1.26, 0.52), arm(2.5, 0.42), arm(-2.5, 0.42), { t: 'e', p: [0, 0.5, 0.05], r: [0.32, 0.31, 0.27], c: R, k: 0.06 }, { t: 'e', p: [0, 0.4, 0.2], r: [0.21, 0.17, 0.14], c: L, k: 0.05 },
      ...[0, 1.26, -1.26].flatMap((a) => [0.34, 0.47].map((l, i) => ({ t: 'e' as const, p: [Math.sin(a) * l, 0.5 + Math.cos(a) * l, 0.17 - i * 0.05] as [number, number, number], r: 0.05 - i * 0.012, c: L, k: 0.02 }))),
    ], 0.034)))); grin(body, 0.12, 0.45, 0.33);
    eye(0.135, -0.13, 0.62, 0.27, R); eye(0.135, 0.13, 0.62, 0.27, R); foot(0x2f9fd8, 0.85, -0.2); foot(0x2f9fd8, 0.85, 0.2); hand(R, 0.75, -0.56, 0.62); hand(R, 0.75, 0.56, 0.62); hat.position.set(0, 1.0, 0);
  } else {
    const V = 0x7a4fd0, D = 0xa98af0, Y = 0xffc531;
    body.add(mesh(once('thud', () => sculpt([
      { t: 'b', p: [0, 0.58, 0], s: [0.58, 0.48, 0.44], r: 0.26, c: V }, { t: 'e', p: [0, 0.42, 0.3], r: [0.38, 0.26, 0.2], c: D, k: 0.06 },
      { t: 'c', a: [-0.42, 0.98, 0], b: [-0.58, 1.2, 0], r: 0.11, r2: 0.045, c: Y, k: 0.03 }, { t: 'c', a: [0.42, 0.98, 0], b: [0.58, 1.2, 0], r: 0.11, r2: 0.045, c: Y, k: 0.03 },
      { t: 'c', a: [-0.32, 0.92, 0.42], b: [-0.08, 0.92, 0.45], r: 0.055, c: 0x4b2c93, k: 0.03 }, { t: 'c', a: [0.32, 0.92, 0.42], b: [0.08, 0.92, 0.45], r: 0.055, c: 0x4b2c93, k: 0.03 },
          ], 0.042)))); grin(body, 0.17, 0.56, 0.475, true);
    eye(0.12, -0.19, 0.74, 0.4); eye(0.12, 0.19, 0.74, 0.4); foot(0x4b2c93, 1.35, -0.3); foot(0x4b2c93, 1.35, 0.3); hand(V, 1.7, -0.76, 0.42); hand(V, 1.7, 0.76, 0.42); hat.position.set(0, 1.03, 0);
  }
  body.add(hat);
  const rig: Rig = { root, body, eyes, feet, hands, hat, height: [0.9, 1.5, 1.15, 0.95][h] };
  if (h === 1) rig.arm = [0, 1].map(() => { const m = mesh(once('arm', () => tint(new THREE.CylinderGeometry(0.06, 0.075, 1, 10, 3).translate(0, 0.5, 0), 0x59c43b))); m.visible = false; return m; });
  if (h === 1) rig.fist = [0, 1].map(() => { const m = mesh(once('fist', () => sculpt([{ t: 'e', p: [0, 0, 0], r: [0.15, 0.13, 0.13], c: 0x59c43b }, { t: 'c', a: [-0.08, 0.06, 0.08], b: [0.08, 0.06, 0.08], r: 0.05, c: 0x59c43b, k: 0.04 }], 0.03))); m.visible = false; return m; });
  return rig;
}

export const HATS = [
  { name: 'No hat', cost: 0 }, { name: 'Party cone', cost: 60 }, { name: 'Mushroom', cost: 120 }, { name: 'Propeller', cost: 200 }, { name: 'Top hat', cost: 300 }, { name: 'Crown', cost: 500 },
];
export function hatMesh(i: number): THREE.Group {
  const g = new THREE.Group(), P: Record<number, Prim[]> = {
    1: [{ t: 'c', a: [0, 0, 0], b: [0, 0.4, 0], r: 0.19, r2: 0.03, c: 0x2f9bff }, { t: 'e', p: [0, 0.45, 0], r: 0.08, c: 0xffc531, k: 0.02 }, { t: 'e', p: [0, 0.14, 0.15], r: 0.05, c: 0xff4f8b, k: 0.01 }, { t: 'e', p: [0.12, 0.05, 0.12], r: 0.05, c: 0xffc531, k: 0.01 }],
    2: [{ t: 'e', p: [0, 0.12, 0], r: [0.36, 0.2, 0.36], c: 0xe5342b }, { t: 'e', p: [0, 0.27, 0.16], r: [0.09, 0.06, 0.08], c: WHITE, k: 0.01 }, { t: 'e', p: [0.23, 0.18, 0.12], r: [0.07, 0.07, 0.07], c: WHITE, k: 0.01 }, { t: 'e', p: [-0.23, 0.18, 0.12], r: 0.07, c: WHITE, k: 0.01 }],
    3: [{ t: 'e', p: [0, 0.02, 0], r: [0.26, 0.2, 0.26], c: 0xffc531 }, { t: 'e', p: [0, 0.02, 0.14], r: [0.1, 0.19, 0.17], c: 0xe5342b, k: 0.01 }, { t: 'c', a: [0, 0.18, 0], b: [0, 0.32, 0], r: 0.03, c: INK, k: 0.01 }],
    4: [{ t: 'e', p: [0, 0.02, 0], r: [0.36, 0.05, 0.36], c: 0x33303f }, { t: 'b', p: [0, 0.25, 0], s: [0.21, 0.24, 0.21], r: 0.1, c: 0x33303f, k: 0.03 }, { t: 'e', p: [0, 0.1, 0], r: [0.25, 0.05, 0.25], c: 0xe5342b, k: 0.01 }],
    5: [{ t: 'e', p: [0, 0.05, 0], r: [0.28, 0.09, 0.28], c: 0xffb81c }, ...[0, 1, 2, 3, 4].flatMap((k): Prim[] => { const a = k * 1.257 + 1.57, x = Math.cos(a) * 0.23, z = Math.sin(a) * 0.23; return [{ t: 'c', a: [x, 0.08, z], b: [x * 1.15, 0.28, z * 1.15], r: 0.06, r2: 0.02, c: 0xffb81c, k: 0.03 }, { t: 'e', p: [x * 1.15, 0.31, z * 1.15], r: 0.045, c: 0xe5342b, k: 0.005 }]; })],
  };
  if (P[i]) g.add(mesh(once(`hat${i}`, () => sculpt(P[i], 0.026))));
  if (i === 3) { const b = mesh(once('blade', () => sculpt([{ t: 'e', p: [0.2, 0, 0], r: [0.2, 0.025, 0.06], c: 0x2f9bff }, { t: 'e', p: [-0.2, 0, 0], r: [0.2, 0.025, 0.06], c: 0xff4f8b, k: 0.02 }], 0.024))); b.position.y = 0.33; b.name = 'spin'; g.add(b); }
  return g;
}

export interface Figure { root: THREE.Group; eyes: Eye[]; parts: Record<string, THREE.Object3D> }
export function figure(k: string): Figure {
  const root = new THREE.Group(), eyes: Eye[] = [], parts: Record<string, THREE.Object3D> = {};
  const add = (name: string, prims: () => Prim[], cell = 0.04) => { const m = mesh(once(`${k}.${name}`, () => sculpt(prims(), cell))); root.add(m); parts[name] = m; return m; };
  const eye = (r: number, x: number, y: number, z: number, lid?: number) => { const e = new Eye(r, lid); e.position.set(x, y, z); root.add(e); eyes.push(e); };
  switch (k) {
    case 'slug': {
      const P = 0xff6fa5, S = 0x8f4fd6;
      add('body', () => [{ t: 'c', a: [0, 0.16, -0.5], b: [0, 0.18, 0.3], r: 0.12, r2: 0.19, c: P }, { t: 'c', a: [0, 0.2, 0.32], b: [0, 0.5, 0.45], r: 0.17, r2: 0.15, c: P, k: 0.12 }, { t: 'e', p: [0, 0.42, -0.12], r: [0.25, 0.31, 0.33], c: S, k: 0.04 }, { t: 'e', p: [0.2, 0.44, -0.12], r: [0.1, 0.17, 0.18], c: 0xffc531, k: 0.02 }, { t: 'e', p: [-0.2, 0.44, -0.12], r: [0.1, 0.17, 0.18], c: 0xffc531, k: 0.02 }, { t: 'c', a: [-0.08, 0.6, 0.45], b: [-0.12, 0.74, 0.48], r: 0.045, c: P, k: 0.05 }, { t: 'c', a: [0.08, 0.6, 0.45], b: [0.12, 0.74, 0.48], r: 0.045, c: P, k: 0.05 }]);
      eye(0.1, -0.12, 0.8, 0.5, P); eye(0.1, 0.12, 0.8, 0.5, P); break;
    }
    case 'egg':
      add('body', () => [{ t: 'e', p: [0, 0.52, 0], r: [0.36, 0.43, 0.36], c: 0xfff0d8 }, { t: 'e', p: [0, 0.42, 0.3], r: [0.17, 0.11, 0.12], c: 0xffb81c, k: 0.03 }, { t: 'c', a: [-0.25, 0.74, 0.27], b: [-0.06, 0.66, 0.36], r: 0.035, c: INK, k: 0.01 }, { t: 'c', a: [0.25, 0.74, 0.27], b: [0.06, 0.66, 0.36], r: 0.035, c: INK, k: 0.01 }, { t: 'e', p: [-0.15, 0.06, 0.05], r: [0.11, 0.07, 0.17], c: 0xff7a1f, k: 0.03 }, { t: 'e', p: [0.15, 0.06, 0.05], r: [0.11, 0.07, 0.17], c: 0xff7a1f, k: 0.03 }]);
      eye(0.085, -0.13, 0.58, 0.31); eye(0.085, 0.13, 0.58, 0.31); break;
    case 'buzz':
      add('body', () => [{ t: 'e', p: [0, 0.38, 0], r: [0.32, 0.3, 0.44], c: 0xffc531 }, { t: 'e', p: [0, 0.38, -0.02], r: [0.335, 0.315, 0.07], c: INK, k: 0.01 }, { t: 'e', p: [0, 0.38, -0.24], r: [0.29, 0.27, 0.06], c: INK, k: 0.01 }, { t: 'c', a: [0, 0.36, -0.42], b: [0, 0.34, -0.62], r: 0.07, r2: 0.015, c: INK, k: 0.03 }, { t: 'c', a: [-0.1, 0.62, 0.25], b: [-0.18, 0.8, 0.36], r: 0.03, c: INK, k: 0.02 }, { t: 'c', a: [0.1, 0.62, 0.25], b: [0.18, 0.8, 0.36], r: 0.03, c: INK, k: 0.02 }]);
      for (const s of [-1, 1]) { const w = add(`wing${s}`, () => [{ t: 'e', p: [s * 0.3, 0.05, -0.03], r: [0.32, 0.035, 0.18], c: 0xdff4ff }], 0.03); w.position.set(s * 0.12, 0.64, 0); }
      eye(0.12, -0.14, 0.46, 0.34); eye(0.12, 0.14, 0.46, 0.34); break;
    case 'urchin': {
      const r = rng(5);
      add('body', () => [{ t: 'e', p: [0, 0.42, 0], r: 0.33, c: 0x3a2b52 }, ...Array.from({ length: 24 }, (_, i): Prim => { const y = 1 - ((i + 0.5) / 24) * 1.75, q = Math.sqrt(1 - y * y), a = i * 2.4 + r() * 0.2, d: [number, number, number] = [Math.cos(a) * q, y, Math.sin(a) * q]; return { t: 'c', a: [d[0] * 0.28, 0.42 + d[1] * 0.28, d[2] * 0.28], b: [d[0] * 0.58, 0.42 + d[1] * 0.52, d[2] * 0.58], r: 0.075, r2: 0.015, c: d[1] > -2 ? 0xe5342b : 0, k: 0.03 }; })], 0.036);
      eye(0.12, -0.13, 0.5, 0.3, 0x3a2b52); eye(0.12, 0.13, 0.5, 0.3, 0x3a2b52); break;
    }
    case 'moth':
      add('body', () => [{ t: 'c', a: [0, 0.2, -0.08], b: [0, 0.55, 0.05], r: 0.14, r2: 0.2, c: 0xcdbfe8 }, { t: 'e', p: [0, 0.4, 0.02], r: [0.22, 0.1, 0.2], c: 0xfff0d8, k: 0.05 }, { t: 'c', a: [-0.07, 0.72, 0.08], b: [-0.2, 0.95, 0.1], r: 0.03, r2: 0.05, c: 0x8c78c4, k: 0.02 }, { t: 'c', a: [0.07, 0.72, 0.08], b: [0.2, 0.95, 0.1], r: 0.03, r2: 0.05, c: 0x8c78c4, k: 0.02 }]);
      for (const s of [-1, 1]) { const w = add(`wing${s}`, () => [{ t: 'e', p: [s * 0.36, 0.12, 0], r: [0.36, 0.28, 0.05], c: 0x8c78c4 }, { t: 'e', p: [s * 0.26, -0.2, 0], r: [0.24, 0.18, 0.05], c: 0xa78fe0, k: 0.04 }, { t: 'e', p: [s * 0.42, 0.14, 0.04], r: [0.13, 0.13, 0.03], c: 0xffd76b, k: 0.01 }], 0.034); w.position.set(s * 0.1, 0.45, -0.05); }
      eye(0.12, -0.12, 0.6, 0.2); eye(0.12, 0.12, 0.6, 0.2); break;
    case 'penguin': {
      const K = 0x2f3f66, O = 0xffa02f;
      add('body', () => [{ t: 'e', p: [0, 0.44, 0], r: [0.34, 0.42, 0.32], c: K }, { t: 'e', p: [0, 0.38, 0.14], r: [0.25, 0.33, 0.22], c: 0xf2f4ff, k: 0.04 }, { t: 'e', p: [0, 0.74, 0.04], r: [0.27, 0.22, 0.25], c: K, k: 0.05 }, { t: 'c', a: [0, 0.68, 0.24], b: [0, 0.63, 0.44], r: 0.08, r2: 0.025, c: O, k: 0.02 }, ...[-1, 1].flatMap((s): Prim[] => [{ t: 'c', a: [s * 0.3, 0.58, 0], b: [s * 0.45, 0.26, 0.02], r: 0.08, r2: 0.05, c: K, k: 0.04 }, { t: 'e', p: [s * 0.15, 0.04, 0.12], r: [0.13, 0.05, 0.19], c: O, k: 0.02 }]), { t: 'e', p: [0, 0.58, 0.02], r: [0.31, 0.06, 0.3], c: 0xe5342b, k: 0.01 }], 0.034);
      eye(0.085, -0.11, 0.79, 0.24); eye(0.085, 0.11, 0.79, 0.24); break;
    }
    case 'snowball': { const r = rng(23); add('body', () => [{ t: 'e', p: [0, 0, 0], r: 0.95, c: 0xeef4ff }, ...Array.from({ length: 9 }, (_, i): Prim => { const a = r() * 6.28, y = r() * 1.7 - 0.85, q = Math.sqrt(Math.max(0, 1 - y * y)); return { t: 'e', p: [Math.cos(a) * q * 0.86, y * 0.86, Math.sin(a) * q * 0.86], r: 0.2 + r() * 0.14, c: i % 3 ? 0xd3e2f6 : 0xffffff, k: 0.12 }; }), { t: 'c', a: [0.3, 0.75, 0.4], b: [0.5, 1.2, 0.5], r: 0.05, c: 0x7a5236, k: 0.02 }], 0.08); break; }
    case 'avalanche': { // the mountain's own hunter
      const roll = new THREE.Group(), face = new THREE.Group(), r = rng(31); root.add(roll, face); parts.roll = roll; parts.face = face;
      roll.add(mesh(once('avalanche.roll', () => sculpt([{ t: 'e', p: [0, 0, 0], r: 1.18, c: 0xe9f0fb }, ...Array.from({ length: 13 }, (_, i): Prim => { const a = r() * 6.28, y = r() * 1.6 - 0.8, q = Math.sqrt(Math.max(0, 1 - y * y)); return { t: 'e', p: [Math.cos(a) * q * 1.08, y * 1.08, Math.sin(a) * q * 1.08], r: 0.24 + r() * 0.2, c: i % 4 ? 0xcfe0f6 : 0x7a5236, k: 0.1 }; }), { t: 'c', a: [0.7, 0.8, 0.2], b: [1.1, 1.3, 0.2], r: 0.09, c: 0x2f7f6a, k: 0.03 }], 0.09))));
      face.add(mesh(once('avalanche.face', () => sculpt([{ t: 'e', p: [0, 0, 0.98], r: [0.74, 0.66, 0.38], c: 0x7fb8ec }, { t: 'e', p: [0, -0.28, 1.34], r: [0.36, 0.2, 0.14], c: INK, k: 0.03, neg: true }, { t: 'c', a: [-0.52, 0.42, 1.2], b: [-0.12, 0.24, 1.34], r: 0.08, c: 0xffffff, k: 0.02 }, { t: 'c', a: [0.52, 0.42, 1.2], b: [0.12, 0.24, 1.34], r: 0.08, c: 0xffffff, k: 0.02 }], 0.055))));
      for (const x of [-0.25, 0.25]) { const e = new Eye(0.17); e.position.set(x, 0.08, 1.28); face.add(e); eyes.push(e); } root.children.forEach((c) => (c.position.y = 1.2)); break;
    }
    case 'wisp': {
      const g = new THREE.Group(); root.add(g); parts.ghost = g; const m = new THREE.Mesh(once('wisp.body', () => sculpt([{ t: 'e', p: [0, 0.55, 0], r: [0.38, 0.4, 0.32], c: 0x9ff4ff }, { t: 'c', a: [-0.2, 0.4, 0], b: [-0.3, 0.02, 0], r: 0.14, r2: 0.04, c: 0x7fe0ff, k: 0.1 }, { t: 'c', a: [0.02, 0.35, 0], b: [0, -0.08, 0], r: 0.15, r2: 0.04, c: 0x7fe0ff, k: 0.1 }, { t: 'c', a: [0.22, 0.4, 0], b: [0.32, 0.02, 0], r: 0.14, r2: 0.04, c: 0x7fe0ff, k: 0.1 }, { t: 'c', a: [0, 0.88, 0], b: [0.12, 1.15, 0], r: 0.13, r2: 0.03, c: 0xd0fbff, k: 0.08 }], 0.036)), clay({ vertexColors: true, alive: true, glow: 0.55, scale: 0.5 })); g.add(m); parts.skin = m;
      for (const x of [-0.13, 0.13]) { const e = new Eye(0.1); e.position.set(x, 0.62, 0.27); g.add(e); eyes.push(e); } break;
    }
    case 'icicle': add('body', () => [{ t: 'c', a: [0, 2.2, 0], b: [0, 0.05, 0], r: 0.3, r2: 0.02, c: 0x9fe0f8 }, { t: 'c', a: [0.2, 2.2, 0.05], b: [0.24, 1.2, 0.05], r: 0.16, r2: 0.02, c: 0xc8f0ff, k: 0.05 }, { t: 'c', a: [-0.2, 2.2, -0.05], b: [-0.23, 1.45, -0.05], r: 0.15, r2: 0.02, c: 0x7fc8ec, k: 0.05 }, { t: 'e', p: [0, 2.25, 0], r: [0.48, 0.16, 0.3], c: 0xeef6ff, k: 0.05 }], 0.045); eye(0.1, -0.11, 1.7, 0.24); eye(0.1, 0.11, 1.7, 0.24); break;
    case 'shard': add('body', () => [{ t: 'c', a: [0, 0.75, 0], b: [0, -0.1, 0], r: 0.22, r2: 0.02, c: 0x9fe0f8 }, { t: 'e', p: [0, 0.8, 0], r: [0.28, 0.14, 0.24], c: 0xe0f6ff, k: 0.05 }], 0.036); break;
    case 'roller': add('body', () => [{ t: 'e', p: [0, 0.42, 0], r: 0.45, c: 0xeef4ff }, { t: 'e', p: [0.25, 0.6, 0.25], r: 0.16, c: 0xcfe0f6, k: 0.08 }, { t: 'e', p: [-0.2, 0.25, 0.3], r: 0.15, c: 0xffffff, k: 0.08 }], 0.05); break;
    case 'yeti': {
      const F = 0xdfeaff, S = 0x6fa8e0, r = rng(9);
      add('body', () => [{ t: 'e', p: [0, 1.25, 0], r: [1.3, 1.2, 0.95], c: F }, { t: 'e', p: [0, 1.75, 0.5], r: [0.72, 0.58, 0.5], c: S, k: 0.08 }, { t: 'e', p: [0, 1.35, 0.98], r: [0.42, 0.17, 0.2], c: INK, k: 0.04, neg: true }, ...Array.from({ length: 16 }, (_, i): Prim => { const a = i * 0.785, y = 0.5 + (i % 4) * 0.55, q = 1.22 - Math.abs(y - 1.2) * 0.35; return { t: 'c', a: [Math.cos(a) * q * 0.85, y + 0.15, Math.sin(a) * q * 0.55 - 0.15], b: [Math.cos(a) * q * 1.08, y - 0.12 - r() * 0.15, Math.sin(a) * q * 0.75 - 0.15], r: 0.24, r2: 0.05, c: i % 2 ? 0xf4f8ff : 0xc9dcf8, k: 0.08 }; }), ...[-1, 1].flatMap((s): Prim[] => [{ t: 'c', a: [s * 1.1, 1.6, 0.1], b: [s * 1.5, 0.65, 0.45], r: 0.36, r2: 0.42, c: F, k: 0.15 }, { t: 'e', p: [s * 1.52, 0.42, 0.5], r: 0.34, c: S, k: 0.08 }, { t: 'e', p: [s * 0.55, 0.14, 0.35], r: [0.42, 0.18, 0.58], c: S, k: 0.08 }, { t: 'c', a: [s * 0.6, 2.25, 0.1], b: [s * 0.95, 2.72, 0.05], r: 0.17, r2: 0.04, c: 0xffd9a0, k: 0.05 }]), { t: 'c', a: [-0.5, 2.12, 0.9], b: [-0.1, 2, 1], r: 0.09, c: F, k: 0.02 }, { t: 'c', a: [0.5, 2.12, 0.9], b: [0.1, 2, 1], r: 0.09, c: F, k: 0.02 }], 0.09);
      root.add(mesh(once('yeti.teeth', () => mergeGeometries([-0.24, 0.24].map((x) => tint(new THREE.ConeGeometry(0.09, 0.26, 8).translate(x, 1.3, 0.96), WHITE)))!), mats().shiny)); eye(0.2, -0.3, 1.86, 0.88); eye(0.2, 0.3, 1.86, 0.88); break;
    }
    case 'walrus': {
      const B = 0x9a6a5a, P = 0xe8b8a0;
      add('body', () => [{ t: 'e', p: [0, 0.95, -0.2], r: [1.5, 0.95, 1.25], c: B }, { t: 'e', p: [0, 1.35, 0.75], r: [0.85, 0.72, 0.6], c: B, k: 0.2 }, ...[-1, 1].flatMap((s): Prim[] => [{ t: 'e', p: [s * 0.28, 1.1, 1.28], r: [0.36, 0.28, 0.24], c: P, k: 0.05 }, { t: 'e', p: [s * 1.35, 0.25, 0.5], r: [0.55, 0.17, 0.42], c: 0x7a5044, k: 0.12 }, { t: 'e', p: [s * 0.4, 0.2, -1.35], r: [0.4, 0.15, 0.45], c: 0x7a5044, k: 0.12 }]), { t: 'e', p: [0, 1.3, 1.42], r: [0.17, 0.12, 0.12], c: INK, k: 0.02 }, { t: 'e', p: [0, 2.02, 0.6], r: [0.52, 0.2, 0.45], c: 0x3f6fc0, k: 0.03 }, { t: 'e', p: [0.35, 2.28, 0.5], r: 0.17, c: 0xffffff, k: 0.02 }, { t: 'c', a: [0, 2.1, 0.55], b: [0.32, 2.25, 0.5], r: 0.17, r2: 0.1, c: 0x3f6fc0, k: 0.04 }], 0.09);
      root.add(mesh(once('walrus.tusks', () => mergeGeometries([-0.24, 0.24].map((x) => tint(new THREE.ConeGeometry(0.13, 0.85, 10).rotateX(Math.PI).translate(x, 0.62, 1.36), WHITE)))!), mats().shiny)); eye(0.17, -0.38, 1.68, 1.12, B); eye(0.17, 0.38, 1.68, 1.12, B); break;
    }
    case 'drone': {
      const C = 0x3fb0c8, Y = 0xffc531;
      add('body', () => [{ t: 'e', p: [0, 0.38, 0], r: [0.5, 0.3, 0.38], c: C }, { t: 'e', p: [0, 0.3, 0.2], r: [0.36, 0.2, 0.24], c: 0xfff0d8, k: 0.04 }, { t: 'c', a: [0, 0.62, 0], b: [0, 0.82, 0], r: 0.05, c: INK, k: 0.02 }, { t: 'c', a: [-0.12, 0.08, 0], b: [-0.16, -0.12, 0], r: 0.05, c: Y, k: 0.02 }, { t: 'c', a: [0.12, 0.08, 0], b: [0.16, -0.12, 0], r: 0.05, c: Y, k: 0.02 }, { t: 'e', p: [-0.48, 0.38, 0], r: 0.12, c: Y, k: 0.03 }, { t: 'e', p: [0.48, 0.38, 0], r: 0.12, c: Y, k: 0.03 }], 0.036);
      const r = add('rotor', () => [{ t: 'e', p: [0.34, 0, 0], r: [0.36, 0.03, 0.1], c: Y }, { t: 'e', p: [-0.34, 0, 0], r: [0.36, 0.03, 0.1], c: Y, k: 0.03 }], 0.026); r.position.y = 0.84; eye(0.11, -0.15, 0.44, 0.34); eye(0.11, 0.15, 0.44, 0.34); break;
    }
    case 'mouse': {
      const G = 0xb9b4d0;
      add('body', () => [{ t: 'e', p: [0, 0.26, -0.05], r: [0.3, 0.26, 0.48], c: G }, { t: 'c', a: [0, 0.24, 0.35], b: [0, 0.2, 0.6], r: 0.16, r2: 0.05, c: G, k: 0.06 }, { t: 'e', p: [0, 0.2, 0.64], r: 0.06, c: 0xff6f8f, k: 0.01 }, { t: 'e', p: [-0.2, 0.52, 0.16], r: [0.16, 0.17, 0.06], c: 0xff9fb4, k: 0.03 }, { t: 'e', p: [0.2, 0.52, 0.16], r: [0.16, 0.17, 0.06], c: 0xff9fb4, k: 0.03 }, { t: 'c', a: [0, 0.2, -0.5], b: [0.05, 0.42, -0.85], r: 0.035, c: 0xff9fb4, k: 0.02 }], 0.034);
      const key = add('key', () => [{ t: 'c', a: [0, 0, 0], b: [0, 0.24, 0], r: 0.04, c: 0xffc531 }, { t: 'e', p: [-0.12, 0.34, 0], r: [0.13, 0.12, 0.05], c: 0xffc531, k: 0.03 }, { t: 'e', p: [0.12, 0.34, 0], r: [0.13, 0.12, 0.05], c: 0xffc531, k: 0.03 }], 0.026); key.position.set(0, 0.48, -0.12); eye(0.08, -0.12, 0.38, 0.36); eye(0.08, 0.12, 0.38, 0.36); break;
    }
    case 'bolt': root.add(mesh(once('bolt.body', () => mergeGeometries([tint(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 6).translate(0, 0.62, 0), 0xc4d0de), tint(new THREE.CylinderGeometry(0.13, 0.13, 0.6, 12).translate(0, 0.25, 0), 0x9aa6b6)])!), mats().shiny)); break;
    case 'cogroll': root.add(mesh(once('cogroll.body', () => cog(0.48, 8, 0.4, 0xffc531, 0xe5583a).translate(0, 0.46, 0)))); break;
    case 'claw': add('body', () => [{ t: 'c', a: [0, 0.9, 0], b: [0, 2.3, 0], r: 0.1, r2: 0.13, c: 0x8a94a8 }, { t: 'e', p: [0, 0.85, 0], r: [0.34, 0.2, 0.22], c: 0xffc531, k: 0.05 }, { t: 'c', a: [-0.22, 0.75, 0], b: [-0.36, 0.38, 0], r: 0.08, c: 0x8a94a8, k: 0.03 }, { t: 'c', a: [-0.36, 0.38, 0], b: [-0.08, 0.05, 0], r: 0.08, r2: 0.03, c: 0x8a94a8, k: 0.03 }, { t: 'c', a: [0.22, 0.75, 0], b: [0.36, 0.38, 0], r: 0.08, c: 0x8a94a8, k: 0.03 }, { t: 'c', a: [0.36, 0.38, 0], b: [0.08, 0.05, 0], r: 0.08, r2: 0.03, c: 0x8a94a8, k: 0.03 }], 0.045); eye(0.09, -0.12, 0.88, 0.2); eye(0.09, 0.12, 0.88, 0.2); break;
    case 'cuckoo': {
      const R = 0x9a5a34, G = 0x3f9a6a, Y = 0xffc531;
      add('body', () => [{ t: 'b', p: [0, 1.3, 0], s: [1.1, 1.05, 0.6], r: 0.22, c: R }, { t: 'c', a: [-1.35, 2.3, 0], b: [0, 3, 0], r: 0.27, c: G, k: 0.05 }, { t: 'c', a: [1.35, 2.3, 0], b: [0, 3, 0], r: 0.27, c: G, k: 0.05 }, { t: 'b', p: [0, 2.45, -0.05], s: [0.8, 0.35, 0.5], r: 0.2, c: R, k: 0.1 }, { t: 'e', p: [0, 1.35, 0.55], r: [0.82, 0.82, 0.16], c: 0xfff0d8, k: 0.03 }, { t: 'e', p: [0, 0.95, 0.7], r: [0.34, 0.15, 0.13], c: INK, k: 0.03, neg: true }, { t: 'e', p: [0, 2.35, 0.5], r: [0.32, 0.3, 0.22], c: 0x3a2130, k: 0.04, neg: true }, { t: 'e', p: [-0.6, 0.14, 0.2], r: [0.4, 0.17, 0.5], c: Y, k: 0.05 }, { t: 'e', p: [0.6, 0.14, 0.2], r: [0.4, 0.17, 0.5], c: Y, k: 0.05 }, { t: 'c', a: [-0.5, 1.95, 0.68], b: [-0.15, 1.82, 0.72], r: 0.07, c: R, k: 0.02 }, { t: 'c', a: [0.5, 1.95, 0.68], b: [0.15, 1.82, 0.72], r: 0.07, c: R, k: 0.02 }], 0.08);
      const bird = add('bird', () => [{ t: 'e', p: [0, 0, 0], r: [0.22, 0.22, 0.26], c: 0x59b8ff }, { t: 'c', a: [0, 0, 0.22], b: [0, -0.02, 0.45], r: 0.09, r2: 0.02, c: Y, k: 0.02 }, { t: 'c', a: [0, 0.2, 0], b: [0, 0.38, -0.05], r: 0.06, r2: 0.02, c: 0xe5342b, k: 0.03 }], 0.034); bird.position.set(0, 2.35, 0.45);
      const pend = add('pendulum', () => [{ t: 'c', a: [0, 0, 0], b: [0, -0.7, 0], r: 0.04, c: Y }, { t: 'e', p: [0, -0.8, 0], r: [0.2, 0.2, 0.08], c: Y, k: 0.02 }], 0.034); pend.position.set(0, 0.95, 0.74); eye(0.21, -0.32, 1.55, 0.66); eye(0.21, 0.32, 1.55, 0.66); break;
    }
    case 'robot': {
      const R = 0xe5483a, C = 0xc4d0de, Y = 0xffc531;
      add('body', () => [{ t: 'b', p: [0, 1.15, 0], s: [1.15, 0.72, 0.8], r: 0.24, c: R }, { t: 'b', p: [0, 2.4, 0.05], s: [0.95, 0.6, 0.7], r: 0.22, c: C, k: 0.04 }, { t: 'c', a: [0, 1.75, 0], b: [0, 1.95, 0], r: 0.4, c: 0x6a7488, k: 0.03 }, { t: 'b', p: [0, 2.08, 0.72], s: [0.55, 0.13, 0.12], r: 0.05, c: INK, k: 0.03, neg: true }, { t: 'c', a: [0, 2.95, 0], b: [0, 3.35, 0], r: 0.06, c: 0x6a7488, k: 0.03 }, { t: 'e', p: [0, 3.42, 0], r: 0.17, c: Y, k: 0.02 }, ...[-1, 1].flatMap((s): Prim[] => [{ t: 'e', p: [s * 1.02, 2.4, 0.05], r: [0.17, 0.26, 0.26], c: Y, k: 0.03 }, { t: 'c', a: [s * 1.2, 1.45, 0], b: [s * 1.62, 0.95, 0.35], r: 0.2, c: C, k: 0.05 }, { t: 'e', p: [s * 1.68, 0.72, 0.45], r: [0.3, 0.32, 0.32], c: Y, k: 0.05 }, { t: 'b', p: [s * 0.55, 0.2, 0.15], s: [0.42, 0.22, 0.62], r: 0.12, c: 0x6a7488, k: 0.04 }]), { t: 'c', a: [-0.62, 2.78, 0.68], b: [-0.18, 2.66, 0.76], r: 0.075, c: R, k: 0.02 }, { t: 'c', a: [0.62, 2.78, 0.68], b: [0.18, 2.66, 0.76], r: 0.075, c: R, k: 0.02 }], 0.085);
      root.add(mesh(once('robot.teeth', () => mergeGeometries([-0.36, -0.12, 0.12, 0.36].map((x) => tint(new THREE.BoxGeometry(0.16, 0.14, 0.08).translate(x, 2.12, 0.72), WHITE)))!), mats().shiny)); const g = mesh(once('robot.cog', () => cog(0.46, 8, 0.16, 0xffc531, 0x6a7488))); g.position.set(0, 1.15, 0.86); root.add(g); parts.cog = g; eye(0.22, -0.38, 2.45, 0.74); eye(0.22, 0.38, 2.45, 0.74); break;
    }
    case 'frog': {
      const G = 0xff8f2f, B = 0xffe0a0, S = 0x2f7fd0;
      add('body', () => [{ t: 'e', p: [0, 0.32, 0], r: [0.42, 0.3, 0.42], c: G }, { t: 'e', p: [0, 0.26, 0.2], r: [0.32, 0.2, 0.26], c: B, k: 0.05 }, ...[-1, 1].flatMap((s): Prim[] => [{ t: 'e', p: [s * 0.2, 0.62, 0.14], r: 0.15, c: G, k: 0.06 }, { t: 'e', p: [s * 0.42, 0.16, -0.14], r: [0.17, 0.16, 0.28], c: S, k: 0.05 }, { t: 'e', p: [s * 0.42, 0.05, 0.2], r: [0.15, 0.06, 0.2], c: S, k: 0.05 }]), { t: 'c', a: [-0.2, 0.34, 0.42], b: [0.2, 0.34, 0.42], r: 0.025, c: INK, k: 0.01 }, { t: 'e', p: [0.12, 0.56, -0.2], r: 0.08, c: S, k: 0.02 }, { t: 'e', p: [-0.16, 0.5, -0.26], r: 0.09, c: S, k: 0.02 }], 0.036);
      eye(0.12, -0.2, 0.67, 0.22); eye(0.12, 0.2, 0.67, 0.22); break;
    }
    case 'monkey': {
      const F = 0x8a5230, P = 0xf2c48f;
      add('body', () => [{ t: 'e', p: [0, 0.32, 0], r: [0.3, 0.32, 0.27], c: F }, { t: 'e', p: [0, 0.3, 0.16], r: [0.2, 0.22, 0.16], c: P, k: 0.04 }, { t: 'e', p: [0, 0.78, 0.04], r: [0.3, 0.27, 0.27], c: F, k: 0.05 }, { t: 'e', p: [0, 0.72, 0.2], r: [0.24, 0.19, 0.15], c: P, k: 0.03 }, ...[-1, 1].flatMap((s): Prim[] => [{ t: 'e', p: [s * 0.33, 0.8, 0], r: [0.12, 0.13, 0.07], c: P, k: 0.03 }, { t: 'e', p: [s * 0.17, 0.05, 0.14], r: [0.12, 0.07, 0.19], c: F, k: 0.04 }]), { t: 'c', a: [0, 0.2, -0.24], b: [0.3, 0.42, -0.42], r: 0.05, c: F, k: 0.04 }, { t: 'c', a: [0.3, 0.42, -0.42], b: [0.2, 0.7, -0.4], r: 0.05, c: F, k: 0.04 }, { t: 'c', a: [-0.09, 0.62, 0.34], b: [0.09, 0.62, 0.34], r: 0.022, c: INK, k: 0.01 }], 0.036);
      const arm = new THREE.Group(); arm.position.set(0.3, 0.5, 0.05); root.add(arm); parts.arm = arm; arm.add(mesh(once('monkey.arm', () => sculpt([{ t: 'c', a: [0, 0, 0], b: [0.16, 0.38, 0.05], r: 0.075, c: F }, { t: 'e', p: [0.18, 0.44, 0.06], r: 0.1, c: P, k: 0.03 }, { t: 'c', a: [0.08, 0.52, 0.1], b: [0.34, 0.6, 0.1], r: 0.06, r2: 0.03, c: 0xffd23f, k: 0.01 }], 0.03))));
      eye(0.08, -0.1, 0.84, 0.29); eye(0.08, 0.1, 0.84, 0.29); break;
    }
    case 'snapper': {
      add('base', () => [{ t: 'e', p: [0, 0.1, 0], r: [0.42, 0.16, 0.36], c: 0x2f8f4a }, ...[0, 1, 2, 3, 4].map((i): Prim => ({ t: 'c', a: [0, 0.12, 0], b: [Math.cos(i * 1.256) * 0.62, 0.3, Math.sin(i * 1.256) * 0.5], r: 0.13, r2: 0.03, c: 0x57bd4c, k: 0.05 }))], 0.045);
      const neck = mesh(once('snapper.neck', () => tint(new THREE.CylinderGeometry(0.09, 0.13, 1, 10, 4).translate(0, 0.5, 0), 0x57bd4c))); root.add(neck); parts.neck = neck;
      const head = new THREE.Group(); root.add(head); parts.head = head; const C = 0xd83a7a, jaw = (n: string, s: number) => { const g = new THREE.Group(); g.add(mesh(once(`snapper.${n}`, () => mergeGeometries([sculpt([{ t: 'e', p: [0.2, s * 0.12, 0], r: [0.46, 0.2, 0.36], c: C }, { t: 'e', p: [0.22, s * -0.02, 0], r: [0.36, 0.11, 0.27], c: 0xffc0a0, k: 0.03 }, { t: 'e', p: [0.05, s * 0.26, 0.18], r: 0.08, c: WHITE, k: 0.01 }, { t: 'e', p: [0.35, s * 0.24, 0.1], r: 0.07, c: WHITE, k: 0.01 }], 0.036), ...[-0.24, 0, 0.24].map((z) => tint(new THREE.ConeGeometry(0.05, 0.17, 7).rotateX(s > 0 ? Math.PI : 0).translate(0.5 - Math.abs(z) * 0.5, s * 0.02, z), WHITE))])!))); head.add(g); parts[n] = g; }; jaw('top', 1); jaw('low', -1); break;
    }
    case 'piranha':
      add('body', () => [{ t: 'e', p: [0, 0.4, 0], r: [0.24, 0.44, 0.34], c: 0x2f7fd0 }, { t: 'e', p: [0, 0.42, 0.14], r: [0.2, 0.34, 0.24], c: 0xff7a5a, k: 0.05 }, { t: 'c', a: [0, 0.05, 0], b: [0, -0.22, -0.06], r: 0.1, r2: 0.2, c: 0x1f5fa8, k: 0.05 }, { t: 'e', p: [0, 0.76, 0.22], r: [0.17, 0.1, 0.17], c: 0x5a1230, k: 0.03, neg: true }, { t: 'e', p: [0, 0.45, -0.34], r: [0.05, 0.2, 0.15], c: 0x1f5fa8, k: 0.04 }, ...[-1, 1].map((s): Prim => ({ t: 'e', p: [s * 0.28, 0.4, 0.05], r: [0.14, 0.09, 0.05], c: 0x1f5fa8, k: 0.03 }))], 0.036);
      root.add(mesh(once('piranha.teeth', () => mergeGeometries([-0.1, 0, 0.1].map((x) => tint(new THREE.ConeGeometry(0.035, 0.13, 6).translate(x, 0.76, 0.32), WHITE)))!), mats().shiny)); eye(0.1, -0.14, 0.62, 0.28); eye(0.1, 0.14, 0.62, 0.28); break;
    case 'banana': add('body', () => [{ t: 'c', a: [-0.3, 0.42, 0], b: [0, 0.28, 0], r: 0.06, r2: 0.12, c: 0xffd23f }, { t: 'c', a: [0, 0.28, 0], b: [0.3, 0.42, 0], r: 0.12, r2: 0.06, c: 0xffd23f, k: 0.05 }, { t: 'e', p: [-0.35, 0.47, 0], r: 0.055, c: 0x6a4a2a, k: 0.02 }, { t: 'e', p: [0.34, 0.46, 0], r: 0.05, c: 0x6a4a2a, k: 0.02 }], 0.034); break;
    case 'toad': {
      const G = 0x7a9a3a, B = 0xe8dc9a, D = 0x567028;
      add('body', () => [{ t: 'e', p: [0, 0.95, 0], r: [1.55, 0.92, 1.15], c: G }, { t: 'e', p: [0, 0.72, 0.55], r: [1.15, 0.62, 0.7], c: B, k: 0.12 }, ...[-1, 1].flatMap((s): Prim[] => [{ t: 'e', p: [s * 0.72, 1.72, 0.3], r: 0.42, c: G, k: 0.15 }, { t: 'e', p: [s * 1.32, 0.42, -0.2], r: [0.52, 0.44, 0.8], c: D, k: 0.15 }, { t: 'e', p: [s * 1.2, 0.13, 0.7], r: [0.45, 0.16, 0.5], c: G, k: 0.12 }]), { t: 'c', a: [-0.85, 1.24, 0.98], b: [0, 1.12, 1.24], r: 0.055, c: INK, k: 0.01 }, { t: 'c', a: [0, 1.12, 1.24], b: [0.85, 1.24, 0.98], r: 0.055, c: INK, k: 0.01 }, ...[[0.4, 1.78, -0.35], [-0.5, 1.7, -0.45], [1.05, 1.35, -0.4], [-1.15, 1.25, -0.3], [0, 1.85, -0.1]].map((p): Prim => ({ t: 'e', p: p as [number, number, number], r: 0.17, c: 0xc9604a, k: 0.05 }))], 0.09);
      const chin = mesh(once('toad.chin', () => tint(new THREE.SphereGeometry(0.62, 18, 14).scale(1.25, 0.8, 0.8), 0xf6e8b0))); chin.position.set(0, 0.62, 0.95); root.add(chin); parts.chin = chin; eye(0.32, -0.72, 1.82, 0.5, G); eye(0.32, 0.72, 1.82, 0.5, G); break;
    }
    case 'totem': { // three carved heads; the lowest one is lost first
      [[0xe5583a, 0xffd23f, 0x2f8fb0], [0x2f9f8a, 0xfff0d8, 0xe5583a], [0xffb347, 0x7a4fd0, 0x2f9f8a]].forEach(([c, a, b], n) => {
        const g = new THREE.Group(); root.add(g); parts[`head${n}`] = g; g.add(mesh(once(`totem.${n}`, () => sculpt([{ t: 'b', p: [0, 0.62, 0], s: [1, 0.6, 0.72], r: 0.24, c }, { t: 'e', p: [0, 0.5, 0.74], r: [0.17, 0.2, 0.17], c: a, k: 0.05 }, { t: 'b', p: [0, 0.22, 0.76], s: [0.46, 0.1, 0.14], r: 0.05, c: INK, k: 0.03, neg: true }, { t: 'c', a: [-0.62, 0.98, 0.7], b: [-0.18, 0.88, 0.78], r: 0.085, c: b, k: 0.03 }, { t: 'c', a: [0.62, 0.98, 0.7], b: [0.18, 0.88, 0.78], r: 0.085, c: b, k: 0.03 }, ...[-1, 1].map((s): Prim => (n === 2 ? { t: 'c', a: [s * 0.8, 1.05, 0], b: [s * 1.15, 1.6, 0], r: 0.2, r2: 0.06, c: a, k: 0.06 } : { t: 'b', p: [s * 1.12, 0.65, 0], s: [0.2, 0.32, 0.3], r: 0.1, c: a, k: 0.05 }))], 0.065))), mesh(once('totem.teeth', () => mergeGeometries([-0.3, -0.1, 0.1, 0.3].map((x) => tint(new THREE.BoxGeometry(0.13, 0.12, 0.08).translate(x, 0.28, 0.72), WHITE)))!)));
        for (const x of [-0.38, 0.38]) { const e = new Eye(0.17); e.position.set(x, 0.72, 0.7); g.add(e); eyes.push(e); }
      }); break;
    }
    case 'scorpion': {
      const C = 0x2f8f8a, L = 0x5fc4b0;
      add('body', () => [{ t: 'e', p: [0, 0.3, 0.1], r: [0.34, 0.22, 0.5], c: C }, { t: 'e', p: [0, 0.34, 0.45], r: [0.28, 0.2, 0.24], c: L, k: 0.08 }, ...[-1, 1].flatMap((s): Prim[] => [{ t: 'c', a: [s * 0.25, 0.26, 0.45], b: [s * 0.52, 0.24, 0.8], r: 0.07, c: C, k: 0.04 }, { t: 'e', p: [s * 0.52, 0.28, 0.95], r: [0.15, 0.12, 0.2], c: L, k: 0.03 }, ...[0.2, -0.05, -0.3].map((z): Prim => ({ t: 'c', a: [s * 0.25, 0.25, z], b: [s * 0.55, 0.03, z - 0.05], r: 0.05, r2: 0.035, c: C, k: 0.03 }))])]);
      const tail = new THREE.Group(); tail.position.set(0, 0.35, -0.35); root.add(tail); parts.tail = tail;
      tail.add(mesh(once('scorpion.tail', () => sculpt([{ t: 'c', a: [0, 0, 0], b: [0, 0.32, -0.32], r: 0.14, r2: 0.12, c: C }, { t: 'c', a: [0, 0.32, -0.32], b: [0, 0.72, -0.28], r: 0.12, r2: 0.1, c: L, k: 0.04 }, { t: 'c', a: [0, 0.72, -0.28], b: [0, 0.95, 0.02], r: 0.1, r2: 0.09, c: C, k: 0.04 }, { t: 'e', p: [0, 0.96, 0.12], r: 0.13, c: 0xe5342b, k: 0.03 }, { t: 'c', a: [0, 0.94, 0.18], b: [0, 0.8, 0.36], r: 0.06, r2: 0.012, c: 0xe5342b, k: 0.03 }], 0.035))));
      eye(0.1, -0.12, 0.55, 0.52, C); eye(0.1, 0.12, 0.55, 0.52, C); break;
    }
    case 'tumble': {
      const r = rng(11), ball = new THREE.Group(); ball.position.y = 0.55; root.add(ball); parts.ball = ball;
      ball.add(mesh(once('tumble.ball', () => sculpt(Array.from({ length: 16 }, (_, i): Prim => { const p = (): [number, number, number] => { const a = r() * 6.28, b = Math.acos(2 * r() - 1); return [Math.sin(b) * Math.cos(a) * 0.46, Math.cos(b) * 0.46, Math.sin(b) * Math.sin(a) * 0.46]; }; return { t: 'c', a: p(), b: p(), r: 0.055, r2: 0.045, c: i % 3 ? 0xb98a4a : 0x8f6a34, k: 0.04 }; }), 0.036))));
      eye(0.12, -0.13, 0.6, 0.42); eye(0.12, 0.13, 0.6, 0.42); break;
    }
    case 'vulture':
      add('body', () => [{ t: 'e', p: [0, 0.35, -0.08], r: [0.3, 0.32, 0.4], c: 0x6a4a6a }, { t: 'e', p: [0, 0.52, 0.22], r: [0.24, 0.13, 0.2], c: 0xfff0d8, k: 0.05 }, { t: 'c', a: [0, 0.5, 0.25], b: [0, 0.75, 0.42], r: 0.1, c: 0xf29a9a, k: 0.04 }, { t: 'e', p: [0, 0.82, 0.45], r: [0.17, 0.16, 0.18], c: 0xf29a9a, k: 0.05 }, { t: 'c', a: [0, 0.8, 0.58], b: [0, 0.68, 0.8], r: 0.075, r2: 0.02, c: 0xffb81c, k: 0.02 }, { t: 'c', a: [0, 0.3, -0.4], b: [0, 0.3, -0.7], r: 0.14, r2: 0.18, c: 0x4a3350, k: 0.08 }]);
      for (const s of [-1, 1]) { const w = add(`wing${s}`, () => [{ t: 'e', p: [s * 0.45, 0, -0.05], r: [0.5, 0.06, 0.27], c: 0x6a4a6a }, ...[0, 1, 2].map((q): Prim => ({ t: 'c', a: [s * 0.7, 0, -0.1 + q * 0.12], b: [s * (1.08 - q * 0.06), 0, -0.28 + q * 0.2], r: 0.07, r2: 0.04, c: 0x4a3350, k: 0.05 }))], 0.036); w.position.set(s * 0.2, 0.5, -0.05); }
      eye(0.09, -0.1, 0.9, 0.55, 0xf29a9a); eye(0.09, 0.1, 0.9, 0.55, 0xf29a9a); break;
    case 'scarab': add('body', () => [{ t: 'e', p: [0, 0.32, 0], r: [0.3, 0.24, 0.38], c: 0x1f8fb0 }, { t: 'c', a: [0, 0.57, -0.3], b: [0, 0.57, 0.25], r: 0.025, c: 0x0f4a66, k: 0.01 }, { t: 'e', p: [0, 0.3, 0.38], r: [0.2, 0.15, 0.14], c: 0xffc531, k: 0.03 }, ...[-1, 1].flatMap((s) => [-0.2, 0, 0.2].map((z): Prim => ({ t: 'c', a: [s * 0.25, 0.28, z], b: [s * 0.45, 0.12, z], r: 0.04, c: 0x0f4a66, k: 0.02 })))], 0.04); break;
    case 'worm': {
      const P = 0xe07a5a, D = 0xb8503f, B = 0xf6c08a;
      const head = new THREE.Group(); head.position.y = 0.85; root.add(head); parts.head = head;
      head.add(mesh(once('worm.head', () => sculpt([{ t: 'e', p: [0, 0, 0], r: [1.2, 1.05, 1.1], c: P }, { t: 'e', p: [0, -0.35, 0.35], r: [0.85, 0.6, 0.75], c: B, k: 0.12 }, { t: 'e', p: [0, -0.12, 1.02], r: [0.62, 0.34, 0.42], c: 0x5a1230, k: 0.06, neg: true }, { t: 'c', a: [-0.3, 0.95, -0.1], b: [-0.45, 1.35, -0.2], r: 0.13, r2: 0.05, c: D, k: 0.06 }, { t: 'c', a: [0.3, 0.95, -0.1], b: [0.45, 1.35, -0.2], r: 0.13, r2: 0.05, c: D, k: 0.06 }], 0.08))));
      head.add(mesh(once('worm.teeth', () => mergeGeometries([-0.36, -0.12, 0.12, 0.36].flatMap((x) => [tint(new THREE.ConeGeometry(0.1, 0.26, 8).rotateX(Math.PI).translate(x, 0.1, 0.9), WHITE), tint(new THREE.ConeGeometry(0.09, 0.2, 8).translate(x * 0.9, -0.36, 0.92), WHITE)]))!), mats().shiny));
      for (const x of [-0.42, 0.42]) { const e = new Eye(0.24, P); e.position.set(x, 0.5, 0.8); head.add(e); eyes.push(e); }
      for (let q = 0; q < 6; q++) { const m = mesh(once(`worm.seg${q % 2}`, () => tint(new THREE.SphereGeometry(1, 20, 14).scale(1, 0.86, 1), q % 2 ? D : P))); m.name = 'seg'; m.scale.setScalar(0.98 - q * 0.1); root.add(m); parts[`seg${q}`] = m; }
      const mound = mesh(once('worm.mound', () => sculpt([{ t: 'e', p: [0, 0, 0], r: [1.5, 0.6, 1], c: 0xf0cf8a }, { t: 'e', p: [0.7, 0.1, 0.5], r: [0.5, 0.4, 0.4], c: 0xe0b468, k: 0.15 }, { t: 'e', p: [-0.7, 0.1, 0.4], r: [0.5, 0.35, 0.4], c: 0xe0b468, k: 0.15 }], 0.1))); root.add(mound); parts.mound = mound; break;
    }
    case 'sphinx': {
      const S = 0xe0b468, G = 0xffb81c, B = 0x2f6fc0;
      add('body', () => [{ t: 'b', p: [0, 0.85, -0.7], s: [1.05, 0.8, 1.1], r: 0.4, c: S }, { t: 'b', p: [0, 1.95, 0.25], s: [0.85, 0.8, 0.65], r: 0.38, c: S, k: 0.2 }, { t: 'c', a: [-0.62, 0.3, 0.2], b: [-0.62, 0.26, 1.25], r: 0.33, r2: 0.36, c: S, k: 0.1 }, { t: 'c', a: [0.62, 0.3, 0.2], b: [0.62, 0.26, 1.25], r: 0.33, r2: 0.36, c: S, k: 0.1 }, { t: 'e', p: [0, 1.4, 0.75], r: [0.6, 0.5, 0.3], c: 0xf6dc9a, k: 0.1 }, { t: 'e', p: [0, 1.62, 0.98], r: [0.34, 0.16, 0.16], c: 0x5a2a20, k: 0.05, neg: true }, { t: 'c', a: [0, 1.45, 0.85], b: [0, 0.95, 0.98], r: 0.12, r2: 0.08, c: B, k: 0.03 }, { t: 'c', a: [0, 0.8, -1.7], b: [0.5, 1.7, -2], r: 0.13, r2: 0.18, c: S, k: 0.08 }], 0.09);
      const nemes = mesh(once('sphinx.nemes', () => sculpt([{ t: 'e', p: [0, 2.35, 0.08], r: [1.02, 0.62, 0.72], c: B }, { t: 'c', a: [-0.9, 2.2, 0.15], b: [-1.05, 1.25, 0.4], r: 0.28, r2: 0.2, c: B, k: 0.12 }, { t: 'c', a: [0.9, 2.2, 0.15], b: [1.05, 1.25, 0.4], r: 0.28, r2: 0.2, c: B, k: 0.12 }, { t: 'c', a: [-0.8, 2.38, 0.62], b: [0.8, 2.38, 0.62], r: 0.11, c: G, k: 0.02 }, { t: 'e', p: [0, 2.6, 0.72], r: [0.14, 0.26, 0.14], c: G, k: 0.03 }, ...[-0.55, 0, 0.55].map((x): Prim => ({ t: 'c', a: [x, 2.95 - Math.abs(x) * 0.3, 0.15], b: [x * 1.25, 2.5, -0.55], r: 0.07, c: G, k: 0.02 }))], 0.08))); root.add(nemes); parts.nemes = nemes;
      eye(0.22, -0.36, 2.02, 0.82, S); eye(0.22, 0.36, 2.02, 0.82, S); break;
    }
    case 'fork':
      add('body', () => [{ t: 'c', a: [0, 1.0, 0], b: [0, 2.3, 0], r: 0.09, r2: 0.13, c: 0xb9c4d2 }, { t: 'b', p: [0, 0.82, 0], s: [0.3, 0.2, 0.09], r: 0.08, c: 0xb9c4d2, k: 0.1 }, ...[-0.22, 0, 0.22].map((x): Prim => ({ t: 'c', a: [x, 0.75, 0], b: [x, 0.08, 0], r: 0.07, r2: 0.04, c: 0xb9c4d2, k: 0.03 }))], 0.045);
      eye(0.09, -0.11, 0.88, 0.1); eye(0.09, 0.11, 0.88, 0.1); break;
    case 'gulpo': {
      const G = 0x3fae5a, Y = 0xffb81c;
      add('body', () => [{ t: 'c', a: [0, 0.6, -1.3], b: [0, 0.75, 0.3], r: 0.45, r2: 0.8, c: G }, { t: 'e', p: [0, 1.15, 0.45], r: [0.95, 0.95, 0.85], c: G, k: 0.35 }, { t: 'e', p: [0, 0.7, 0.75], r: [0.72, 0.55, 0.55], c: 0xc6f08a, k: 0.12 }, { t: 'e', p: [0, 0.98, 1.3], r: [0.55, 0.2, 0.4], c: 0x5a1230, k: 0.08, neg: true }, ...[-0.3, 0, 0.3].map((x): Prim => ({ t: 'e', p: [x, 1.12, 1.12], r: [0.1, 0.13, 0.08], c: WHITE, k: 0.02 })), { t: 'e', p: [0.6, 1.6, -0.1], r: 0.2, c: 0x2c7d43, k: 0.06 }, { t: 'e', p: [-0.55, 1.3, -0.5], r: 0.24, c: 0x2c7d43, k: 0.06 }, { t: 'e', p: [0.3, 1.2, -0.9], r: 0.2, c: 0x2c7d43, k: 0.06 }], 0.09);
      const c = add('crown', () => [{ t: 'e', p: [0, 0.05, 0], r: [0.5, 0.16, 0.5], c: Y }, ...[0, 1, 2, 3, 4].flatMap((q): Prim[] => { const a = q * 1.257 + 1.57, x = Math.cos(a) * 0.42, z = Math.sin(a) * 0.42; return [{ t: 'c', a: [x, 0.1, z], b: [x * 1.15, 0.5, z * 1.15], r: 0.11, r2: 0.04, c: Y, k: 0.05 }, { t: 'e', p: [x * 1.15, 0.55, z * 1.15], r: 0.09, c: 0xe5342b, k: 0.01 }]; })], 0.055); c.position.set(0, 2.05, 0.35);
      eye(0.28, -0.4, 1.75, 0.95, G); eye(0.28, 0.4, 1.75, 0.95, G); break;
    }
    case 'toaster': {
      const R = 0xe8473f, C = 0xd9e2ec;
      add('body', () => [{ t: 'b', p: [0, 1.4, 0], s: [1.65, 1.2, 0.95], r: 0.45, c: R }, { t: 'b', p: [0, 0.22, 0], s: [1.7, 0.22, 1], r: 0.18, c: C, k: 0.04 }, { t: 'b', p: [0, 2.6, 0.32], s: [1.15, 0.35, 0.16], r: 0.1, c: 0x3a1420, k: 0.05, neg: true }, { t: 'b', p: [0, 2.6, -0.32], s: [1.15, 0.35, 0.16], r: 0.1, c: 0x3a1420, k: 0.05, neg: true }, { t: 'e', p: [0, 0.95, 1.02], r: [0.7, 0.24, 0.25], c: 0x3a1420, k: 0.06, neg: true }, ...[-0.42, -0.14, 0.14, 0.42].map((x): Prim => ({ t: 'b', p: [x, 1.12, 0.9], s: [0.11, 0.12, 0.08], r: 0.04, c: WHITE, k: 0.01 })), { t: 'c', a: [-0.95, 2.0, 0.96], b: [-0.25, 1.82, 1], r: 0.1, c: 0x8d1f27, k: 0.04 }, { t: 'c', a: [0.95, 2.0, 0.96], b: [0.25, 1.82, 1], r: 0.1, c: 0x8d1f27, k: 0.04 }], 0.085);
      const l = add('lever', () => [{ t: 'e', p: [0, 0, 0], r: [0.3, 0.13, 0.2], c: 0xffc531 }], 0.06); l.position.set(1.82, 1.7, 0);
      eye(0.26, -0.5, 1.55, 0.92); eye(0.26, 0.5, 1.55, 0.92); break;
    }
    case 'toast': add('body', () => [{ t: 'b', p: [0, 0.32, 0], s: [0.42, 0.34, 0.12], r: 0.1, c: 0xc9803a }, { t: 'e', p: [0, 0.6, 0], r: [0.46, 0.16, 0.13], c: 0xc9803a, k: 0.05 }, { t: 'b', p: [0, 0.34, 0.09], s: [0.32, 0.27, 0.07], r: 0.05, c: 0xffdf9e, k: 0.02 }], 0.045); break;
    case 'pin': { // axis along z: the round end faces the camera and wears the face
      const W = 0xe0a05a, D = 0xb86f35;
      const roll = new THREE.Group(); root.add(roll); parts.roll = roll;
      const m = mesh(once('pin.roll', () => sculpt([{ t: 'c', a: [0, 0, -1.6], b: [0, 0, 0.35], r: 1.18, c: W, k: 0.1 }, { t: 'e', p: [0, 0, 1.45], r: [1.3, 1.3, 0.55], c: D, k: 0.05, neg: true }, { t: 'e', p: [0.72, 0.72, 0.9], r: 0.16, c: D, k: 0.05 }, { t: 'e', p: [-0.8, -0.6, 0.9], r: 0.13, c: D, k: 0.05 }, ...[0, 1, 2, 3].map((q): Prim => { const a = q * 1.571 + 0.4; return { t: 'e', p: [Math.cos(a) * 1.16, Math.sin(a) * 1.16, -0.5], r: [0.12, 0.12, 0.7], c: 0xffe2b0, k: 0.03 }; })], 0.095)));
      roll.add(m);
      const face = new THREE.Group(); root.add(face); parts.face = face;
      face.add(mesh(once('pin.face', () => sculpt([{ t: 'e', p: [0, -0.02, 0.92], r: [0.82, 0.8, 0.2], c: 0xe5342b }, { t: 'e', p: [0, -0.36, 1.12], r: [0.42, 0.17, 0.14], c: INK, k: 0.04, neg: true }, { t: 'c', a: [-0.55, 0.46, 1.07], b: [-0.12, 0.26, 1.16], r: 0.075, c: 0x7a1218, k: 0.03 }, { t: 'c', a: [0.55, 0.46, 1.07], b: [0.12, 0.26, 1.16], r: 0.075, c: 0x7a1218, k: 0.03 }], 0.06))));
      for (const x of [-0.27, 0.27]) { const e = new Eye(0.2); e.position.set(x, 0.08, 1.06); face.add(e); eyes.push(e); }
      root.children.forEach((c) => (c.position.y = 1.2)); break;
    }
    case 'boulder': { // the tomb's own hunter: a stone ball with a carved scowl
      const S = 0xb09a86, D = 0x7d6a60, roll = new THREE.Group(), face = new THREE.Group(); root.add(roll, face); parts.roll = roll; parts.face = face; const r = rng(17);
      roll.add(mesh(once('boulder.roll', () => sculpt([{ t: 'e', p: [0, 0, 0], r: 1.2, c: S }, ...Array.from({ length: 12 }, (_, i): Prim => { const a = r() * 6.28, y = r() * 1.6 - 0.8, q = Math.sqrt(Math.max(0, 1 - y * y)); return { t: 'e', p: [Math.cos(a) * q * 1.15, y * 1.15, Math.sin(a) * q * 1.15], r: 0.2 + r() * 0.18, c: i % 2 ? D : 0xc9b49c, k: 0.08 }; })], 0.09))));
      face.add(mesh(once('boulder.face', () => sculpt([{ t: 'e', p: [0, 0, 0.98], r: [0.72, 0.68, 0.36], c: 0x5fb0a0 }, { t: 'b', p: [0, -0.32, 1.32], s: [0.34, 0.12, 0.12], r: 0.05, c: INK, k: 0.03, neg: true }, { t: 'c', a: [-0.52, 0.42, 1.18], b: [-0.12, 0.24, 1.32], r: 0.075, c: 0x2f6f68, k: 0.03 }, { t: 'c', a: [0.52, 0.42, 1.18], b: [0.12, 0.24, 1.32], r: 0.075, c: 0x2f6f68, k: 0.03 }], 0.055))));
      for (const x of [-0.25, 0.25]) { const e = new Eye(0.17); e.position.set(x, 0.06, 1.26); face.add(e); eyes.push(e); } root.children.forEach((c) => (c.position.y = 1.2)); break;
    }
    case 'wave': add('body', () => [{ t: 'e', p: [0, 0.2, 0], r: [0.4, 0.3, 1], c: 0xffc531 }, { t: 'e', p: [0.1, 0.5, 0], r: [0.2, 0.3, 0.8], c: 0xfff0b8, k: 0.15 }], 0.07); break;
  }
  return { root, eyes, parts };
}

/** Small round details stay separate balls: painting them on would blur them. */
const dots = (at: number[][], c: number, prims: Prim[], cell: number) => mergeGeometries([sculpt(prims, cell), ...at.map(([x, y, z, q]) => tint(new THREE.SphereGeometry(q, 10, 8).translate(x, y, z), c))])!;

/** A cog: teeth, hub and a hole pattern pressed into it. */
function cog(r: number, teeth: number, depth: number, c: number, c2: number): THREE.BufferGeometry {
  const s = new THREE.Shape(), n = teeth * 4; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, q = i % 4 === 1 || i % 4 === 2 ? r : r * 0.8; if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  const o = [tint(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: r * 0.05, bevelThickness: r * 0.05, bevelSegments: 1 }).translate(0, 0, -depth / 2), c), tint(new THREE.CylinderGeometry(r * 0.32, r * 0.32, depth * 1.7, 14).rotateX(Math.PI / 2), c2)];
  for (let i = 0; i < 5; i++) o.push(tint(new THREE.SphereGeometry(r * 0.11, 8, 5).scale(1, 1, 0.5).translate(Math.cos(i * 1.2566) * r * 0.56, Math.sin(i * 1.2566) * r * 0.56, depth / 2 + r * 0.04), c2)); return mergeGeometries(o)!;
}

/** Level furniture, one geometry each. */
export function prop(k: string): THREE.BufferGeometry {
  return once(`prop.${k}`, () => {
    switch (k) {
      case 'bead': return tint(new THREE.SphereGeometry(0.2, 14, 10).scale(1, 1, 0.8), 0xffffff);
      case 'peg': return sculpt([{ t: 'c', a: [0, 0, -2.6], b: [0, 0, 0.25], r: 0.12, c: 0xc98a4b }, { t: 'e', p: [0, 0, 0.3], r: [0.32, 0.32, 0.2], c: 0xff4f8b, k: 0.05 }, { t: 'e', p: [0, 0, 0.5], r: [0.13, 0.13, 0.07], c: 0xffd76b, k: 0.02 }], 0.05);
      case 'mushroom': return sculpt([{ t: 'c', a: [0, 0, 0], b: [0, 0.35, 0], r: 0.32, r2: 0.25, c: 0xfff0d8 }, { t: 'e', p: [0, 0.48, 0], r: [0.92, 0.3, 0.8], c: 0xe5342b, k: 0.06 }, { t: 'e', p: [0.05, 0.75, 0.2], r: [0.2, 0.07, 0.17], c: WHITE, k: 0.01 }, { t: 'e', p: [-0.5, 0.63, 0.25], r: [0.15, 0.1, 0.15], c: WHITE, k: 0.01 }, { t: 'e', p: [0.55, 0.58, 0.35], r: [0.14, 0.1, 0.12], c: WHITE, k: 0.01 }], 0.055);
      case 'cutter': { // star-shaped cookie cutter
        const s = new THREE.Shape(), h = new THREE.Path(); for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.52 : 0.88; if (i) { s.lineTo(Math.cos(a) * r, Math.sin(a) * r); h.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); } else { s.moveTo(Math.cos(a) * r, Math.sin(a) * r); h.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); } }
        s.holes.push(h); return tint(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 2 }).translate(0, 0, -0.25), 0xc4d0de);
      }
      case 'spike': return sculpt([{ t: 'c', a: [0, -0.05, 0], b: [0, 0.6, 0], r: 0.2, r2: 0.015, c: 0xe5342b }, { t: 'e', p: [0, 0, 0], r: [0.27, 0.1, 0.27], c: 0x8d1f27, k: 0.05 }], 0.045);
      case 'burner': return sculpt([{ t: 'e', p: [0, 0.03, 0], r: [0.62, 0.13, 0.62], c: 0x33303f }, { t: 'e', p: [0, 0.14, 0], r: [0.4, 0.08, 0.4], c: 0x9aa6b6, k: 0.03 }], 0.05);
      case 'flame': return sculpt([{ t: 'c', a: [0, 0.2, 0], b: [0, 1.5, 0], r: 0.36, r2: 0.05, c: 0xff5a1f }, { t: 'c', a: [0.24, 0.2, 0], b: [0.33, 0.85, 0], r: 0.18, r2: 0.03, c: 0xff5a1f, k: 0.08 }, { t: 'c', a: [-0.22, 0.2, 0], b: [-0.32, 1.05, 0], r: 0.18, r2: 0.03, c: 0xff5a1f, k: 0.08 }, { t: 'c', a: [0, 0.2, 0.18], b: [0, 0.85, 0.16], r: 0.23, r2: 0.04, c: 0xffe066, k: 0.03 }], 0.05);
      case 'button': return sculpt([{ t: 'e', p: [0, 0.05, 0], r: [0.8, 0.2, 0.8], c: 0xffffff }], 0.06);
      case 'buttonBase': return sculpt([{ t: 'e', p: [0, 0, 0], r: [1, 0.13, 1], c: 0x5b4a55 }], 0.07);
      case 'pole': return sculpt([{ t: 'c', a: [0, 0, 0], b: [0, 2.5, 0], r: 0.09, r2: 0.07, c: 0xfff0d8 }, { t: 'e', p: [0, 2.6, 0], r: 0.15, c: 0xffc531, k: 0.02 }, { t: 'e', p: [0, 0.03, 0], r: [0.36, 0.14, 0.36], c: 0xc98a4b, k: 0.05 }], 0.045);
      case 'flag': return sculpt([{ t: 'c', a: [0.12, 0, 0], b: [1.0, -0.05, 0], r: 0.36, r2: 0.08, c: 0xffffff }], 0.05).scale(1, 1, 0.3);
      case 'sign': return sculpt([{ t: 'c', a: [0, 0, 0], b: [0.03, 0.8, 0], r: 0.09, c: 0xa8693a }, { t: 'b', p: [0.02, 1.15, 0.03], s: [0.6, 0.38, 0.11], r: 0.09, c: 0xe0a05a, k: 0.03 }, { t: 'c', a: [-0.3, 1.27, 0.14], b: [0.3, 1.25, 0.14], r: 0.04, c: 0x7a4a26, k: 0.01 }, { t: 'c', a: [-0.3, 1.1, 0.14], b: [0.18, 1.09, 0.14], r: 0.04, c: 0x7a4a26, k: 0.01 }], 0.04);
      case 'goal': { // a chunky arch with a star on top
        const p: Prim[] = [{ t: 'c', a: [-1.5, 0, 0], b: [-1.5, 2.3, 0], r: 0.38, c: 0x2fb8d9 }, { t: 'c', a: [1.5, 0, 0], b: [1.5, 2.3, 0], r: 0.38, c: 0xff4f8b }];
        const cs = [0x2fb8d9, 0x59c43b, 0xffc531, 0xff7a1f, 0xff4f8b]; for (let i = 0; i < 5; i++) { const a = Math.PI - (i / 5) * Math.PI, b = a - Math.PI / 5; p.push({ t: 'c', a: [Math.cos(a) * 1.5, 2.3 + Math.sin(a) * 1.3, 0], b: [Math.cos(b) * 1.5, 2.3 + Math.sin(b) * 1.3, 0], r: 0.38, c: cs[i], k: 0.04 }); }
        return sculpt(p, 0.085);
      }
      case 'key': return sculpt([{ t: 'c', a: [0, 0.05, 0], b: [0, -0.5, 0], r: 0.085, c: 0xffc531 }, { t: 'c', a: [0, -0.44, 0], b: [0.22, -0.44, 0], r: 0.07, c: 0xffc531, k: 0.03 }, { t: 'c', a: [0, -0.24, 0], b: [0.17, -0.24, 0], r: 0.065, c: 0xffc531, k: 0.03 }, { t: 'e', p: [0, 0.26, 0], r: [0.27, 0.27, 0.11], c: 0xffc531, k: 0.05 }, { t: 'e', p: [0, 0.28, 0], r: [0.12, 0.12, 0.3], c: 0xffc531, k: 0.03, neg: true }], 0.028);
      case 'goalStar': return sculpt([0, 1, 2, 3, 4].map((i): Prim => { const a = Math.PI / 2 + i * 1.2566; return { t: 'c', a: [0, 0, 0], b: [Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0], r: 0.3, r2: 0.09, c: 0xffd23f, k: 0.08 }; }), 0.06);
      case 'power2': return sculpt([{ t: 'c', a: [0.02, 0.2, 0], b: [0.06, -0.1, 0.02], r: 0.17, r2: 0.13, c: 0xe5342b }, { t: 'c', a: [0.06, -0.1, 0.02], b: [-0.14, -0.4, 0], r: 0.13, r2: 0.025, c: 0xe5342b, k: 0.1 }, { t: 'e', p: [0.02, 0.32, 0], r: [0.15, 0.06, 0.15], c: 0x3f9a35, k: 0.02 }, { t: 'c', a: [0.02, 0.34, 0], b: [0.12, 0.5, 0], r: 0.04, c: 0x3f9a35, k: 0.03 }], 0.026);
      case 'pellet': return sculpt([{ t: 'e', p: [0, 0, 0], r: [0.24, 0.17, 0.17], c: 0xff5a1f }, { t: 'c', a: [-0.1, 0, 0], b: [-0.38, 0.02, 0], r: 0.12, r2: 0.03, c: 0xffc531, k: 0.06 }], 0.03);
      case 'power1': return sculpt([...Array.from({ length: 26 }, (_, i): Prim => { const f = (q: number): [number, number, number] => [Math.cos(q * 0.72) * 0.24, -0.3 + q * 0.0225, Math.sin(q * 0.72) * 0.24]; return { t: 'c', a: f(i), b: f(i + 1), r: 0.055, c: 0xc4d0de, k: 0.01 }; }), { t: 'e', p: [0, 0.34, 0], r: [0.32, 0.08, 0.32], c: 0xff4f8b, k: 0.01 }, { t: 'e', p: [0, -0.36, 0], r: [0.32, 0.08, 0.32], c: 0xff4f8b, k: 0.01 }], 0.026);
      case 'power0': { // a badge: rim, face and a star
        const plate = (k: number, d: number, z: number, c: number) => { const p = new THREE.Shape(); p.moveTo(0, 0.42 * k); p.quadraticCurveTo(0.2 * k, 0.32 * k, 0.4 * k, 0.32 * k); p.quadraticCurveTo(0.44 * k, -0.18 * k, 0, -0.46 * k); p.quadraticCurveTo(-0.44 * k, -0.18 * k, -0.4 * k, 0.32 * k); p.quadraticCurveTo(-0.2 * k, 0.32 * k, 0, 0.42 * k); return tint(new THREE.ExtrudeGeometry(p, { depth: d, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, z), c); };
        const star = (z: number, turn: number) => sculpt([0, 1, 2, 3, 4].map((i): Prim => { const q = Math.PI / 2 + i * 1.2566; return { t: 'c', a: [0, 0, 0], b: [Math.cos(q) * 0.17, Math.sin(q) * 0.17, 0], r: 0.07, r2: 0.02, c: 0xffd23f, k: 0.03 }; }), 0.022).rotateY(turn).translate(0, 0.02, z);
        return mergeGeometries([plate(1, 0.1, -0.05, 0xfff6e6), plate(0.74, 0.17, -0.085, 0x2f8bff), star(0.13, 0), star(-0.13, Math.PI)])!;
      }
      case 'tree': return dots([[0.2, 2.75, 0.82, 0.13], [-0.45, 2.35, 0.78, 0.13], [0.62, 2.15, 0.7, 0.13], [-0.75, 1.9, 0.72, 0.12], [0.1, 2.05, 0.85, 0.11]], 0xe5342b, [{ t: 'c', a: [0, 0, 0], b: [0.08, 1.7, 0], r: 0.22, r2: 0.16, c: 0x8a5230 }, { t: 'e', p: [0.05, 2.4, 0], r: [0.95, 0.9, 0.85], c: 0x3fa548, k: 0.08 }, { t: 'e', p: [-0.6, 2.0, 0.2], r: 0.55, c: 0x57bd4c, k: 0.12 }, { t: 'e', p: [0.7, 2.1, 0.15], r: 0.55, c: 0x348f44, k: 0.12 }], 0.1);
      case 'flower': return sculpt([{ t: 'c', a: [0, 0, 0], b: [0.05, 0.6, 0], r: 0.045, c: 0x3fa548 }, ...[0, 1, 2, 3, 4].map((q): Prim => ({ t: 'e', p: [0.05 + Math.cos(q * 1.257) * 0.17, 0.7 + Math.sin(q * 1.257) * 0.17, 0], r: [0.12, 0.12, 0.06], c: 0xffffff, k: 0.02 })), { t: 'e', p: [0.05, 0.7, 0.05], r: 0.1, c: 0xffc531, k: 0.01 }], 0.04);
      case 'bush': return sculpt([{ t: 'e', p: [0, 0.2, 0], r: [0.6, 0.45, 0.4], c: 0x57bd4c }, { t: 'e', p: [0.5, 0.12, 0.05], r: [0.4, 0.32, 0.35], c: 0x3fa548, k: 0.1 }, { t: 'e', p: [-0.5, 0.1, 0.05], r: [0.38, 0.3, 0.33], c: 0x79d15f, k: 0.1 }], 0.075);
      case 'cloud': return sculpt([{ t: 'e', p: [0, 0, 0], r: [1.5, 0.8, 0.6], c: 0xfffaf0 }, { t: 'e', p: [1.3, -0.15, 0.1], r: [0.95, 0.55, 0.5], c: 0xfffaf0, k: 0.25 }, { t: 'e', p: [-1.3, -0.2, 0.1], r: [0.9, 0.5, 0.5], c: 0xfffaf0, k: 0.25 }, { t: 'e', p: [0.5, 0.55, 0], r: [0.75, 0.6, 0.5], c: 0xfffaf0, k: 0.25 }, { t: 'c', a: [0, 0.8, -0.1], b: [0, 14, -0.1], r: 0.025, c: 0xfffaf0, k: 0.01 }], 0.17);
      case 'cherry': return sculpt([{ t: 'e', p: [0, 0.32, 0], r: [0.36, 0.33, 0.34], c: 0xd81f35 }, { t: 'c', a: [0, 0.6, 0], b: [0.25, 1.15, 0], r: 0.035, c: 0x57893a, k: 0.02 }], 0.05);
      case 'jar': return dots([[-0.27, 0.9, 0.63, 0.12], [0, 0.9, 0.64, 0.12], [0.27, 0.9, 0.63, 0.12]], 0x7a4fd0, [{ t: 'b', p: [0, 0.9, 0], s: [0.7, 0.9, 0.6], r: 0.3, c: 0xff9b54 }, { t: 'b', p: [0, 1.95, 0], s: [0.6, 0.18, 0.52], r: 0.1, c: 0xfff0d8, k: 0.03 }, { t: 'b', p: [0, 0.9, 0.55], s: [0.45, 0.35, 0.1], r: 0.06, c: 0xfff6e6, k: 0.02 }], 0.1);
      case 'mug': return sculpt([{ t: 'b', p: [0, 0.6, 0], s: [0.55, 0.6, 0.5], r: 0.2, c: 0x2fb8d9 }, { t: 'e', p: [0, 1.25, 0], r: [0.42, 0.25, 0.38], c: 0x5a2d1a, k: 0.04, neg: true }, { t: 'c', a: [0.55, 0.9, 0], b: [0.9, 0.75, 0], r: 0.09, c: 0x2fb8d9, k: 0.04 }, { t: 'c', a: [0.9, 0.75, 0], b: [0.55, 0.3, 0], r: 0.09, c: 0x2fb8d9, k: 0.04 }], 0.08);
      case 'spoon': return sculpt([{ t: 'c', a: [0, 0.2, 0], b: [0, 2.2, 0], r: 0.09, r2: 0.12, c: 0xc98a4b }, { t: 'e', p: [0, -0.2, 0], r: [0.42, 0.55, 0.16], c: 0xc98a4b, k: 0.1 }], 0.08);
      case 'candy': return sculpt([{ t: 'c', a: [0, 0, 0], b: [0, 1.1, 0], r: 0.05, c: 0xfff6e6 }, { t: 'e', p: [0, 1.4, 0], r: [0.45, 0.45, 0.16], c: 0xff4f8b, k: 0.01 }, { t: 'e', p: [0, 1.4, 0.08], r: [0.3, 0.3, 0.13], c: 0xfff6e6, k: 0.01 }, { t: 'e', p: [0, 1.4, 0.13], r: [0.16, 0.16, 0.12], c: 0xff4f8b, k: 0.01 }], 0.055);
      case 'crystal': return sculpt([{ t: 'c', a: [0, 0, 0], b: [0.1, 1.3, 0], r: 0.22, r2: 0.05, c: 0x59e0d2 }, { t: 'c', a: [0.25, 0, 0.1], b: [0.6, 0.8, 0.1], r: 0.16, r2: 0.04, c: 0x8af0e0, k: 0.05 }, { t: 'c', a: [-0.25, 0, 0.05], b: [-0.5, 0.9, 0], r: 0.17, r2: 0.04, c: 0x3fb8d0, k: 0.05 }], 0.07);
      case 'shroom': return sculpt([{ t: 'c', a: [0, 0, 0], b: [0.06, 0.8, 0], r: 0.1, c: 0xcdbfe8 }, { t: 'e', p: [0.06, 0.9, 0], r: [0.42, 0.24, 0.38], c: 0x59e0d2, k: 0.04 }, { t: 'c', a: [0.4, 0, 0.1], b: [0.45, 0.4, 0.1], r: 0.07, c: 0xcdbfe8 }, { t: 'e', p: [0.45, 0.48, 0.1], r: [0.26, 0.16, 0.24], c: 0xff7ac0, k: 0.04 }], 0.055);
      case 'star': return sculpt([0, 1, 2, 3, 4].map((i): Prim => { const a = Math.PI / 2 + i * 1.2566; return { t: 'c', a: [0, 0, 0], b: [Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0], r: 0.22, r2: 0.05, c: 0xffe27a, k: 0.06 }; }).concat([{ t: 'c', a: [0, 0.5, -0.05], b: [0, 16, -0.05], r: 0.02, c: 0xcdbfe8, k: 0.01 }]), 0.075);
      case 'moon': return sculpt([{ t: 'e', p: [0, 0, 0], r: [3, 3, 0.9], c: 0xffeeb8 }, { t: 'e', p: [1.0, 0.9, 0.9], r: [0.6, 0.6, 0.3], c: 0xe8cf8c, k: 0.15, neg: true }, { t: 'e', p: [-1.1, -0.2, 0.9], r: [0.8, 0.8, 0.35], c: 0xe8cf8c, k: 0.15, neg: true }, { t: 'e', p: [0.5, -1.4, 0.85], r: [0.5, 0.5, 0.3], c: 0xe8cf8c, k: 0.15, neg: true }], 0.22);
      case 'sun': return sculpt([{ t: 'e', p: [0, 0, 0], r: [2, 2, 0.8], c: 0xffc531 }, ...Array.from({ length: 10 }, (_, i): Prim => { const a = i * 0.628; return { t: 'c', a: [Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0], b: [Math.cos(a) * 3.3, Math.sin(a) * 3.3, 0], r: 0.26, r2: 0.12, c: 0xff9b2f, k: 0.01 }; })], 0.2);
      case 'pine': return sculpt([{ t: 'c', a: [0, 0, 0], b: [0, 0.8, 0], r: 0.2, c: 0x7a5236 }, { t: 'c', a: [0, 0.75, 0], b: [0, 1.75, 0], r: 0.92, r2: 0.3, c: 0x2f7f6a, k: 0.03 }, { t: 'c', a: [0, 1.5, 0], b: [0, 2.4, 0], r: 0.7, r2: 0.2, c: 0x38907a, k: 0.03 }, { t: 'c', a: [0, 2.2, 0], b: [0, 3.05, 0], r: 0.46, r2: 0.04, c: 0x43a088, k: 0.03 }, { t: 'e', p: [0.15, 1.5, 0.5], r: [0.5, 0.16, 0.3], c: 0xf0f5ff, k: 0.06 }, { t: 'e', p: [-0.15, 2.2, 0.38], r: [0.38, 0.13, 0.24], c: 0xf0f5ff, k: 0.06 }, { t: 'e', p: [0, 2.95, 0.05], r: [0.2, 0.16, 0.2], c: 0xf0f5ff, k: 0.05 }], 0.14);
      case 'snowman': return dots([[-0.14, 1.72, 0.3, 0.05], [0.12, 1.72, 0.3, 0.05], [0, 1.15, 0.42, 0.06], [0, 0.95, 0.46, 0.06]], INK, [{ t: 'e', p: [0, 0.42, 0], r: [0.56, 0.48, 0.52], c: 0xf0f5ff }, { t: 'e', p: [0, 1.08, 0], r: [0.42, 0.38, 0.4], c: 0xf0f5ff, k: 0.04 }, { t: 'e', p: [0, 1.62, 0], r: 0.32, c: 0xf0f5ff, k: 0.04 }, { t: 'c', a: [0, 1.62, 0.3], b: [0.05, 1.58, 0.62], r: 0.07, r2: 0.015, c: 0xff8a2f, k: 0.01 }, { t: 'e', p: [0, 1.36, 0.02], r: [0.36, 0.08, 0.34], c: 0xe5342b, k: 0.01 }, { t: 'c', a: [0.4, 1.15, 0], b: [0.85, 1.5, 0], r: 0.04, c: 0x7a5236, k: 0.01 }, { t: 'c', a: [-0.4, 1.15, 0], b: [-0.85, 1.4, 0], r: 0.04, c: 0x7a5236, k: 0.01 }], 0.065);
      case 'iceshard': return sculpt([{ t: 'c', a: [0, 0, 0], b: [0.12, 1.7, 0], r: 0.3, r2: 0.04, c: 0x8fd4f4 }, { t: 'c', a: [0.3, 0, 0.1], b: [0.85, 1, 0.1], r: 0.22, r2: 0.03, c: 0xc0ecff, k: 0.05 }, { t: 'c', a: [-0.28, 0, 0.05], b: [-0.75, 1.2, 0], r: 0.22, r2: 0.03, c: 0x6fb8e4, k: 0.05 }], 0.1);
      case 'icehang': return sculpt([{ t: 'e', p: [0, 0, 0], r: [1.5, 0.4, 0.6], c: 0x5f9ad0 }, ...[-1.05, -0.5, 0.05, 0.6, 1.1].map((x, i): Prim => ({ t: 'c', a: [x, -0.1, 0], b: [x + 0.04, -1.2 - (i % 3) * 0.8, 0], r: 0.24, r2: 0.02, c: i % 2 ? 0x8fd4f4 : 0xb8e8ff, k: 0.06 })), { t: 'c', a: [0, 0.2, 0], b: [0, 14, 0], r: 0.5, r2: 0.9, c: 0x4a80b8, k: 0.2 }], 0.15);
      case 'flake': return sculpt([0, 1, 2].flatMap((i): Prim[] => { const a = i * 1.0472, x = Math.cos(a), y = Math.sin(a); return [{ t: 'c', a: [-x * 0.6, -y * 0.6, 0], b: [x * 0.6, y * 0.6, 0], r: 0.07, c: 0xffffff, k: 0.03 }, { t: 'e', p: [x * 0.62, y * 0.62, 0], r: 0.12, c: 0xffffff, k: 0.02 }, { t: 'e', p: [-x * 0.62, -y * 0.62, 0], r: 0.12, c: 0xffffff, k: 0.02 }]; }).concat([{ t: 'c', a: [0, 0.6, -0.04], b: [0, 14, -0.04], r: 0.02, c: 0xdfeaff, k: 0.01 }]), 0.075);
      case 'gear': return cog(0.85, 10, 0.3, 0xffb84a, 0xe5583a).translate(0, 0.75, 0);
      case 'bigcog': return cog(1, 14, 0.24, 0xc4d0de, 0xffc531);
      case 'blocks': return mergeGeometries([[-0.42, 0.36, 0xe5583a, 0.1], [0.42, 0.36, 0x3f9ac8, -0.15], [0.02, 1.08, 0xffc531, 0.25]].map(([x, y, c, a]) => sculpt([{ t: 'b', p: [0, 0, 0], s: [0.37, 0.36, 0.35], r: 0.09, c }, { t: 'e', p: [0, 0, 0.34], r: [0.17, 0.17, 0.05], c: 0xfff0d8, k: 0.01 }], 0.09).rotateY(a).translate(x, y, 0)))!;
      case 'crate': return sculpt([{ t: 'b', p: [0, 0.55, 0], s: [0.6, 0.55, 0.5], r: 0.08, c: 0xc98a4b }, { t: 'c', a: [-0.5, 0.1, 0.5], b: [0.5, 1, 0.5], r: 0.075, c: 0xa8693a, k: 0.02 }, { t: 'c', a: [-0.55, 0.08, 0.5], b: [0.55, 0.08, 0.5], r: 0.08, c: 0xa8693a, k: 0.02 }, { t: 'c', a: [-0.55, 1.03, 0.5], b: [0.55, 1.03, 0.5], r: 0.08, c: 0xa8693a, k: 0.02 }], 0.09);
      case 'pipe': return sculpt([{ t: 'c', a: [0, 0, 0], b: [0, 1.7, 0], r: 0.24, c: 0x5fb0a8 }, { t: 'c', a: [0, 1.7, 0], b: [0.75, 2.2, 0], r: 0.24, c: 0x5fb0a8, k: 0.06 }, { t: 'e', p: [0, 0.75, 0], r: [0.33, 0.1, 0.33], c: 0xffc531, k: 0.02 }, { t: 'e', p: [0.8, 2.24, 0], r: [0.36, 0.36, 0.34], c: 0xffc531, k: 0.03 }, { t: 'e', p: [0, 1.25, 0.26], r: [0.17, 0.17, 0.07], c: 0xe5583a, k: 0.02 }], 0.1);
      case 'spintop': return sculpt([{ t: 'c', a: [0, 0, 0], b: [0, 0.35, 0], r: 0.05, r2: 0.35, c: 0xe5583a }, { t: 'e', p: [0, 0.6, 0], r: [0.58, 0.26, 0.55], c: 0x3f9ac8, k: 0.04 }, { t: 'e', p: [0, 0.6, 0], r: [0.6, 0.08, 0.57], c: 0xffc531, k: 0.01 }, { t: 'c', a: [0, 0.8, 0], b: [0, 1.15, 0], r: 0.07, c: 0xfff0d8, k: 0.03 }, { t: 'e', p: [0, 1.2, 0], r: 0.12, c: 0xe5583a, k: 0.01 }], 0.08);
      case 'lampshade': return sculpt([{ t: 'c', a: [0, 0.5, 0], b: [0, 0, 0], r: 0.2, r2: 0.85, c: 0x3f9a8a }, { t: 'e', p: [0, -0.5, 0], r: [0.42, 0.42, 0.4], c: 0xfff0a0, k: 0.03 }, { t: 'c', a: [0, 0.6, 0], b: [0, 14, 0], r: 0.04, c: 0x5a4a55, k: 0.01 }], 0.12);
      case 'croc': return sculpt([{ t: 'b', p: [0, 0.18, 0], s: [1.2, 0.2, 0.75], r: 0.18, c: 0x4f9a4a }, { t: 'c', a: [1.1, 0.16, 0], b: [1.7, 0.14, 0], r: 0.24, r2: 0.18, c: 0x5fae55, k: 0.12 }, { t: 'c', a: [-1.1, 0.15, 0], b: [-1.8, 0.05, -0.2], r: 0.24, r2: 0.05, c: 0x4f9a4a, k: 0.12 }, ...[-0.8, -0.35, 0.1, 0.55].flatMap((x) => [-0.32, 0.32].map((z): Prim => ({ t: 'c', a: [x, 0.3, z], b: [x - 0.05, 0.47, z], r: 0.1, r2: 0.03, c: 0x3f8040, k: 0.04 }))), { t: 'e', p: [1.05, 0.44, 0.24], r: 0.15, c: 0x5fae55, k: 0.05 }, { t: 'e', p: [1.05, 0.44, -0.24], r: 0.15, c: 0x5fae55, k: 0.05 }], 0.06);
      case 'fern': return sculpt([0, 1, 2, 3, 4, 5].flatMap((i): Prim[] => { const a = i * 1.05 + 0.3, x = Math.cos(a), z = Math.sin(a) * 0.55; return [{ t: 'c', a: [0, 0, 0], b: [x * 0.5, 0.7, z * 0.5], r: 0.06, r2: 0.13, c: 0x3fa04a, k: 0.04 }, { t: 'c', a: [x * 0.5, 0.7, z * 0.5], b: [x * 1.05, 0.42, z * 1.05], r: 0.13, r2: 0.03, c: 0x57bd55, k: 0.05 }]; }), 0.075);
      case 'jungletree': return dots([[-0.6, 3.5, 0.75, 0.14], [0.7, 3.7, 0.7, 0.14], [0.1, 3.2, 0.95, 0.13]], 0xff4f8b, [{ t: 'c', a: [0, 0, 0], b: [0.1, 2.9, 0], r: 0.38, r2: 0.24, c: 0x7a5236 }, { t: 'c', a: [0, 0.4, 0], b: [-0.7, 0, 0.2], r: 0.18, r2: 0.08, c: 0x7a5236, k: 0.12 }, { t: 'c', a: [0, 0.4, 0], b: [0.7, 0, 0.15], r: 0.18, r2: 0.08, c: 0x7a5236, k: 0.12 }, { t: 'e', p: [0.05, 3.5, 0], r: [1.5, 0.62, 0.95], c: 0x2f8f4a, k: 0.1 }, { t: 'e', p: [-0.9, 3.15, 0.1], r: [0.75, 0.42, 0.65], c: 0x3fa555, k: 0.14 }, { t: 'e', p: [1.05, 3.2, 0.1], r: [0.75, 0.42, 0.65], c: 0x3fa555, k: 0.14 }, { t: 'c', a: [-0.9, 3, 0.45], b: [-0.95, 1.7, 0.5], r: 0.05, c: 0x57bd4c, k: 0.03 }, { t: 'c', a: [0.95, 3, 0.45], b: [1, 2.1, 0.5], r: 0.05, c: 0x57bd4c, k: 0.03 }], 0.14);
      case 'bigflower': return dots([[0.05, 1.02, 0.16, 0.17]], 0xffd23f, [{ t: 'c', a: [0, 0, 0], b: [0.05, 0.95, 0], r: 0.07, c: 0x3fa04a }, ...[0, 1, 2, 3, 4, 5].map((q): Prim => ({ t: 'e', p: [0.05 + Math.cos(q * 1.047) * 0.3, 1.02 + Math.sin(q * 1.047) * 0.3, 0], r: [0.22, 0.22, 0.09], c: q % 2 ? 0xff5a8a : 0xff8ab0, k: 0.03 })), { t: 'c', a: [0.02, 0.4, 0], b: [0.4, 0.62, 0.05], r: 0.13, r2: 0.03, c: 0x57bd4c, k: 0.04 }], 0.062);
      case 'vine': return sculpt([{ t: 'e', p: [0, 0, 0], r: [1.3, 0.55, 0.5], c: 0x3f9a55 }, { t: 'e', p: [0.9, 0.2, 0], r: [0.8, 0.45, 0.45], c: 0x57b565, k: 0.15 }, ...[-0.8, -0.2, 0.5, 1.1].map((x, i): Prim => ({ t: 'c', a: [x, -0.2, 0.2], b: [x + 0.08, -1.4 - (i % 2) * 0.9, 0.2], r: 0.07, r2: 0.11, c: 0x57b565, k: 0.05 })), { t: 'c', a: [0, 0.4, -0.1], b: [0, 14, -0.1], r: 0.06, c: 0x3f8048, k: 0.03 }], 0.13);
      case 'ruin': return sculpt([{ t: 'b', p: [0, 0.4, 0], s: [0.6, 0.42, 0.45], r: 0.1, c: 0x9aa392 }, { t: 'b', p: [0.08, 1.15, 0], s: [0.5, 0.36, 0.4], r: 0.1, c: 0x8a9484, k: 0.02, rz: 0.08 }, { t: 'e', p: [0.05, 1.55, 0.1], r: [0.52, 0.13, 0.38], c: 0x6fae4a, k: 0.05 }, { t: 'e', p: [-0.35, 0.86, 0.38], r: [0.2, 0.1, 0.1], c: 0x6fae4a, k: 0.04 }, { t: 'e', p: [0, 0.45, 0.45], r: [0.2, 0.2, 0.06], c: 0x5f7a80, k: 0.02 }], 0.085);
      case 'idol': return sculpt([{ t: 'b', p: [0, 0.18, 0], s: [0.55, 0.2, 0.45], r: 0.08, c: 0x8a9484 }, { t: 'b', p: [0, 1.1, 0], s: [0.45, 0.8, 0.38], r: 0.16, c: 0xa8b09c, k: 0.05 }, { t: 'e', p: [-0.17, 1.38, 0.4], r: [0.1, 0.12, 0.06], c: 0x2f4a50, k: 0.02 }, { t: 'e', p: [0.17, 1.38, 0.4], r: [0.1, 0.12, 0.06], c: 0x2f4a50, k: 0.02 }, { t: 'c', a: [0, 1.25, 0.38], b: [0, 1.0, 0.44], r: 0.08, c: 0x98a18e, k: 0.04 }, { t: 'c', a: [-0.18, 0.78, 0.4], b: [0.18, 0.78, 0.4], r: 0.05, c: 0x2f4a50, k: 0.02 }, { t: 'e', p: [0, 1.92, 0], r: [0.46, 0.14, 0.4], c: 0x6fae4a, k: 0.05 }], 0.08);
      case 'cactus': return dots([[-0.05, 2.12, 0.05, 0.16], [0.62, 1.62, 0.05, 0.12]], 0xff4f8b, [{ t: 'c', a: [0, 0, 0], b: [-0.03, 1.8, 0], r: 0.33, r2: 0.29, c: 0x4f9a55 }, { t: 'c', a: [0.1, 0.8, 0], b: [0.6, 0.95, 0], r: 0.17, c: 0x4f9a55, k: 0.08 }, { t: 'c', a: [0.6, 0.95, 0], b: [0.62, 1.4, 0], r: 0.17, r2: 0.15, c: 0x5fae60, k: 0.08 }, { t: 'c', a: [-0.1, 0.55, 0], b: [-0.55, 0.7, 0], r: 0.15, c: 0x4f9a55, k: 0.08 }, { t: 'c', a: [-0.55, 0.7, 0], b: [-0.58, 1.1, 0], r: 0.15, r2: 0.13, c: 0x5fae60, k: 0.08 }, ...[-0.16, 0.02, 0.2].map((x): Prim => ({ t: 'c', a: [x, 0.2, 0.3], b: [x, 1.75, 0.27], r: 0.035, c: 0x2f7a42, k: 0.02 }))], 0.06);
      case 'palm': return dots([[-0.05, 3.0, 0.28, 0.15], [0.35, 2.95, 0.22, 0.15], [0.15, 2.85, 0.32, 0.14]], 0x8a5230, [{ t: 'c', a: [0, 0, 0], b: [0.12, 1.6, 0], r: 0.24, r2: 0.18, c: 0xc98a4b }, { t: 'c', a: [0.12, 1.6, 0], b: [0.18, 3.1, 0], r: 0.18, r2: 0.14, c: 0xb87a3c, k: 0.05 }, ...Array.from({ length: 7 }, (_, i): Prim[] => { const a = i * 0.9 + 0.2, x = Math.cos(a), z = Math.sin(a) * 0.7; return [{ t: 'c', a: [0.18, 3.15, 0], b: [0.18 + x * 0.85, 3.42, z * 0.85], r: 0.14, r2: 0.17, c: 0x4fa84a, k: 0.05 }, { t: 'c', a: [0.18 + x * 0.85, 3.42, z * 0.85], b: [0.18 + x * 1.6, 2.85, z * 1.6], r: 0.17, r2: 0.04, c: 0x3f9440, k: 0.05 }]; }).flat()], 0.09);
      case 'rock': return sculpt([{ t: 'b', p: [0, 0.3, 0], s: [0.6, 0.4, 0.45], r: 0.25, c: 0xc99a62, rz: 0.1 }, { t: 'b', p: [0.55, 0.15, 0.1], s: [0.35, 0.28, 0.3], r: 0.16, c: 0xb0834e, k: 0.06, rz: -0.2 }], 0.07);
      case 'bones': return sculpt([{ t: 'e', p: [0, 0.38, 0], r: [0.42, 0.36, 0.38], c: 0xfff3dc }, { t: 'b', p: [0, 0.14, 0.18], s: [0.24, 0.14, 0.2], r: 0.08, c: 0xfff3dc, k: 0.06 }, { t: 'e', p: [-0.16, 0.4, 0.36], r: [0.11, 0.12, 0.12], c: 0x5a3a2a, k: 0.02, neg: true }, { t: 'e', p: [0.16, 0.4, 0.36], r: [0.11, 0.12, 0.12], c: 0x5a3a2a, k: 0.02, neg: true }, { t: 'c', a: [0.6, 0.09, 0], b: [1.2, 0.09, 0.2], r: 0.07, c: 0xfff3dc, k: 0.01 }, { t: 'e', p: [1.26, 0.13, 0.2], r: 0.11, c: 0xfff3dc, k: 0.02 }], 0.045);
      case 'urn': return sculpt([{ t: 'e', p: [0, 0.6, 0], r: [0.48, 0.56, 0.45], c: 0xd0673a }, { t: 'c', a: [0, 1.05, 0], b: [0, 1.3, 0], r: 0.2, r2: 0.27, c: 0xd0673a, k: 0.08 }, { t: 'e', p: [0, 1.42, 0], r: [0.18, 0.1, 0.18], c: 0x5a2a20, k: 0.03, neg: true }, { t: 'e', p: [0, 0.62, 0], r: [0.495, 0.09, 0.465], c: 0x2f8fb0, k: 0.01 }, { t: 'e', p: [0, 0.86, 0], r: [0.45, 0.05, 0.42], c: 0xffd76b, k: 0.01 }], 0.055);
      case 'pyramid': { const s = new THREE.ConeGeometry(4, 4.6, 4, 1).rotateY(Math.PI / 4).translate(0, 2.2, 0), o = [tint(s, 0xe8bd70)]; for (let i = 0; i < 5; i++) o.push(tint(new THREE.BoxGeometry(5.5 * (1 - i * 0.19), 0.12, 5.5 * (1 - i * 0.19)).translate(0, 0.45 + i * 0.85, 0), 0xcf9a4e)); return mergeGeometries(o.map((g) => { g.deleteAttribute('uv'); return g; }))!; }
      case 'obelisk': return sculpt([{ t: 'b', p: [0, 0.2, 0], s: [0.6, 0.22, 0.5], r: 0.08, c: 0xb0834e }, { t: 'c', a: [0, 0.3, 0], b: [0, 3.2, 0], r: 0.4, r2: 0.26, c: 0xe0b468, k: 0.05 }, { t: 'c', a: [0, 3.2, 0], b: [0, 3.75, 0], r: 0.27, r2: 0.03, c: 0xffc531, k: 0.02 }, ...[0.9, 1.6, 2.3].map((y): Prim => ({ t: 'e', p: [0, y, 0.38 - y * 0.035], r: [0.14, 0.14, 0.06], c: 0x2f8fb0, k: 0.01 }))], 0.075);
      case 'torch': return sculpt([{ t: 'c', a: [0, 0, 0], b: [0, 1.3, 0], r: 0.1, r2: 0.15, c: 0x8a5230 }, { t: 'e', p: [0, 1.35, 0], r: [0.28, 0.13, 0.28], c: 0xffb81c, k: 0.03 }, { t: 'c', a: [0, 1.45, 0], b: [0.04, 2.05, 0], r: 0.22, r2: 0.03, c: 0xff7a1f, k: 0.02 }, { t: 'c', a: [0, 1.45, 0.1], b: [0, 1.75, 0.08], r: 0.13, r2: 0.03, c: 0xffe066, k: 0.02 }], 0.045);
      case 'chain': return sculpt([{ t: 'e', p: [0, 0, 0], r: [0.7, 0.28, 0.5], c: 0xffb81c }, { t: 'c', a: [0, 0.2, 0], b: [0.05, 0.85, 0], r: 0.3, r2: 0.05, c: 0xff8a2f, k: 0.03 }, { t: 'c', a: [0, 0.2, 0.15], b: [0, 0.55, 0.12], r: 0.18, r2: 0.04, c: 0xffe066, k: 0.02 }, { t: 'c', a: [-0.6, 0.1, 0], b: [0, 1.6, -0.1], r: 0.035, c: 0x8a5230, k: 0.01 }, { t: 'c', a: [0.6, 0.1, 0], b: [0, 1.6, -0.1], r: 0.035, c: 0x8a5230, k: 0.01 }, { t: 'c', a: [0, 1.6, -0.1], b: [0, 14, -0.1], r: 0.03, c: 0x8a5230, k: 0.01 }], 0.11);
      case 'cookie': return dots([[0.3, 1.1, 0.17, 0.12], [-0.35, 1.05, 0.17, 0.12], [0.05, 0.6, 0.18, 0.12], [-0.4, 0.5, 0.16, 0.11], [0.45, 0.55, 0.16, 0.11]], 0x5a2d1a, [{ t: 'e', p: [0, 0.8, 0], r: [0.85, 0.85, 0.2], c: 0xd99a4e }], 0.08);
    }
    throw new Error(`no prop ${k}`);
  });
}

/** Words rolled out of clay sausages, one mesh per letter so each can move. x is the centre of the letter, the word is centred on 0. */
export function letters(text: string, colors = [0xff7a1f, 0x59c43b, 0xffc531, 0xff4f8b, 0x2fb8d9, 0x7a4fd0]): { g: THREE.BufferGeometry; x: number }[] {
  type S = [number, number][]; const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 9): S => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
  const F: Record<string, S[]> = { S: [[...arc(0.5, 1.1, 0.42, 0.38, 40, 270), ...arc(0.5, 0.36, 0.45, 0.38, 90, -140)]], M: [[[0, 0], [0.1, 1.45], [0.6, 0.55], [1.1, 1.45], [1.2, 0]]], O: [arc(0.55, 0.72, 0.52, 0.72, 0, 360, 16)], H: [[[0.05, 0], [0.05, 1.45]], [[0.9, 0], [0.9, 1.45]], [[0.05, 0.72], [0.9, 0.72]]],
    E: [[[0.85, 0], [0.08, 0], [0.08, 1.45], [0.85, 1.45]], [[0.08, 0.74], [0.7, 0.74]]], D: [[[0.08, 0], [0.08, 1.45], ...arc(0.3, 0.72, 0.62, 0.73, 80, -80), [0.08, 0]]], '!': [[[0.05, 0.62], [0.05, 1.5]], [[0.05, 0], [0.05, 0.02]]],
    0: [arc(0.5, 0.72, 0.42, 0.72, 0, 360, 16)], 1: [[[0.12, 1.12], [0.48, 1.45], [0.48, 0]]], 2: [[...arc(0.5, 1.03, 0.4, 0.42, 160, -35), [0.1, 0], [0.95, 0]]], 3: [[...arc(0.45, 1.08, 0.38, 0.36, 140, -90), ...arc(0.45, 0.36, 0.42, 0.37, 90, -140)]], 4: [[[0.7, 0], [0.7, 1.45], [0.05, 0.45], [0.98, 0.45]]],
    5: [[[0.9, 1.45], [0.2, 1.45], [0.15, 0.85], ...arc(0.45, 0.45, 0.45, 0.45, 110, -140)]], 6: [[[0.7, 1.45], [0.25, 0.95], ...arc(0.5, 0.44, 0.43, 0.44, 170, 530, 14)]], 7: [[[0.05, 1.45], [0.95, 1.45], [0.4, 0]]], 8: [arc(0.5, 1.08, 0.34, 0.35, 270, 630, 12), arc(0.5, 0.37, 0.42, 0.37, 90, 450, 12)], 9: [[...arc(0.5, 1, 0.42, 0.43, -10, 350, 14), [0.85, 0.5], [0.6, 0]]] };
  const W: Record<string, number> = { S: 1.0, M: 1.2, O: 1.1, H: 0.95, E: 0.9, D: 1.0, '!': 0.1, 0: 1, 1: 0.6, 2: 1, 3: 0.9, 4: 1, 5: 0.95, 6: 1, 7: 1, 8: 1, 9: 1 }, out: { g: THREE.BufferGeometry; x: number }[] = [], r = rng(3);
  let x = 0;
  [...text].forEach((ch, i) => {
    const c = colors[i % colors.length], tilt = (r() - 0.5) * 0.22, lift = (r() - 0.5) * 0.18;
    const g = once(`letter${ch}${c}${i}`, () => { const p: Prim[] = []; for (const s of F[ch]) for (let j = 0; j + 1 < s.length; j++) p.push({ t: 'c', a: [s[j][0], s[j][1], 0], b: [s[j + 1][0], s[j + 1][1], 0], r: 0.24, c, k: 0.03 }); return sculpt(p, 0.06).translate(-W[ch] / 2, -0.7, 0).rotateZ(tilt).translate(0, lift, 0); });
    out.push({ g, x: x + W[ch] / 2 }); x += W[ch] + 0.62;
  });
  for (const o of out) o.x -= (x - 0.62) / 2;
  return out;
}
export function title(text: string): THREE.BufferGeometry { return mergeGeometries(letters(text).map((l) => l.g.clone().translate(l.x, 0, 0)))!; }

export function padlock(): THREE.Group { const g = new THREE.Group(); g.add(mesh(once('padlock', () => sculpt([{ t: 'c', a: [-0.27, 0.5, 0], b: [-0.27, 0.85, 0], r: 0.085, c: 0xc4d0de }, { t: 'c', a: [0.27, 0.5, 0], b: [0.27, 0.85, 0], r: 0.085, c: 0xc4d0de }, { t: 'c', a: [-0.27, 0.85, 0], b: [0, 1.08, 0], r: 0.085, c: 0xc4d0de, k: 0.06 }, { t: 'c', a: [0.27, 0.85, 0], b: [0, 1.08, 0], r: 0.085, c: 0xc4d0de, k: 0.06 }, { t: 'b', p: [0, 0.32, 0], s: [0.46, 0.34, 0.2], r: 0.12, c: 0xffb81c, k: 0.02 }, { t: 'e', p: [0, 0.38, 0.2], r: [0.09, 0.09, 0.06], c: 0x3a2130, k: 0.01 }, { t: 'c', a: [0, 0.36, 0.2], b: [0, 0.2, 0.2], r: 0.035, c: 0x3a2130, k: 0.02 }], 0.04)))); return g; }

/** Small pieces of modelling work the road will need, to be done one by one while nothing is moving fast. */
export function chores(): (() => void)[] {
  return [...['bush', 'button', 'buttonBase', 'tree', 'flower', 'cherry', 'candy', 'cookie', 'jar', 'mug', 'spoon', 'shroom', 'crystal', 'cactus', 'palm', 'rock', 'bones', 'urn', 'pyramid', 'obelisk', 'torch', 'fern', 'jungletree', 'bigflower', 'ruin', 'idol', 'pine', 'snowman', 'iceshard', 'gear', 'blocks', 'crate', 'pipe', 'spintop'].map((n) => () => { prop(n); }), ...Object.keys(BOSSES).map((n) => () => { figure(n); }), ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((n) => () => { letters(n, [0xfff6e6]); }), () => { letters('SMOOSHED!'); }];
}

/** A dance for winners. t in seconds, i sets who jumps when. Returns how high the figure is off the ground. */
export function cheer(g: Rig, t: number, i: number): number {
  const k = Math.floor(t * 12) / 12, beat = k * 1.9 + i * 0.36, j = Math.abs(Math.sin(beat * Math.PI)), sy = 0.86 + j * 0.24, spin = Math.max(0, (((k + i * 0.55) % 3.3) - 2.6) / 0.7);
  const b = g.height < 1 ? [0.5, 0.42] : g.height > 1.3 ? [0.42, 0.62] : [0.76, 0.42];
  g.body.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); g.body.rotation.set(0, 0, Math.sin(beat * Math.PI) * 0.14); g.body.position.y = 0; g.root.rotation.set(0, Math.sin(k * 2 + i) * 0.35 + spin * Math.PI * 2, 0);
  g.hands.forEach((q, n) => { const s = n ? 1 : -1; q.visible = true; q.position.set(s * (b[0] + 0.06), b[1] + 0.5 + j * 0.22 + (n ? 0.1 : 0) * Math.sin(k * 9), 0.12); });
  g.feet.forEach((f, n) => { f.position.y = j > 0.3 ? -0.05 + n * 0.06 : 0; f.position.z = j > 0.3 ? (n ? 0.12 : -0.1) : 0; f.rotation.x = j * 0.4; });
  g.eyes.forEach((e) => { e.look(Math.sin(k * 2 + i) * 0.4, 0.35); e.scale.y = j < 0.12 ? 0.3 : 1.08; });
  return j * 0.62;
}
