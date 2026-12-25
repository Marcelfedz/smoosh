/** Crumbs and confetti: small clay balls that fly, fall and flatten. */
import * as THREE from 'three';
import { clay, rng, tint } from './clay.ts';

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number; life: number; c: THREE.Color; floor: number; g: number }
const MAX = 420, r = rng(99);

export class Bits {
  mesh: THREE.InstancedMesh; private list: Bit[] = []; private n = 0;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private sc = new THREE.Vector3();
  constructor() {
    this.mesh = new THREE.InstancedMesh(tint(new THREE.IcosahedronGeometry(1, 2), 0xffffff), clay({ vertexColors: true, scale: 0.6 }), MAX);
    this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));
  }
  clear() { this.list = []; }
  private add(b: Bit) { if (this.list.length < MAX) this.list.push(b); else this.list[this.n++ % MAX] = b; }
  burst(x: number, y: number, z: number, n: number, colors: number[], speed: number, size: number, floor: number) {
    for (let i = 0; i < n; i++) { const a = r() * 6.28, v = speed * (0.4 + r() * 0.8); this.add({ x, y, z: z + (r() - 0.3) * 0.8, vx: Math.cos(a) * v, vy: Math.abs(Math.sin(a)) * v + 2, vz: (r() - 0.4) * 3, s: size * (0.5 + r()), life: 0.7 + r() * 0.8, c: new THREE.Color(colors[(r() * colors.length) | 0]), floor, g: 26 }); }
  }
  /** A confetti cannon: a narrow jet that hangs in the air and settles on the floor. */
  cannon(x: number, y: number, z: number, dir: number, n: number, colors: number[], floor: number) {
    for (let i = 0; i < n; i++) this.add({ x, y, z: z + (r() - 0.5) * 0.6, vx: dir * (2 + r() * 4.5), vy: 9 + r() * 5, vz: (r() - 0.4) * 2.4, s: 0.06 + r() * 0.08, life: 2.2 + r() * 1.4, c: new THREE.Color(colors[(r() * colors.length) | 0]), floor, g: 13 });
  }
  /** ground: height of the floor at x, for confetti that lands far from where it was fired. Past the front edge it keeps falling. */
  frame(dt: number, ground?: (x: number) => number) {
    let n = 0; this.list = this.list.filter((b) => (b.life -= dt) > 0);
    for (const b of this.list) {
      b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.z > 1.2) b.floor = -1e9; else if (ground && b.g < 20 && b.vy < 0) b.floor = Math.max(ground(b.x), -1e9);
      if (b.y < b.floor + b.s * 0.5 && b.vy < 0) { b.y = b.floor + b.s * 0.5; b.vy = 0; b.vx *= 0.7; b.vz *= 0.7; }
      const k = b.s * Math.min(1, b.life * 4), flat = b.vy === 0 ? 0.5 : 1; this.m.compose(this.p.set(b.x, b.y, b.z), this.q.identity(), this.sc.set(k * (2 - flat), k * flat, k)); this.mesh.setMatrixAt(n, this.m); this.mesh.setColorAt(n++, b.c);
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
