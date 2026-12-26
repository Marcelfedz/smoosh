/** Builds the still part of a level: ground, shelves, backdrop and dressing, merged into a few meshes per stretch. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { gy, type Ground, type Level } from '../sim/sim.ts';
import { clay, rng, tint } from './clay.ts';
import { prop } from './models.ts';

export interface Look {
  sky: [number, number]; body: number; strata: number[]; top: number; topDark: number; box: number; box2: number; shelf: number; hills: [number, number, number];
  key: number; keyI: number; fill: [number, number, number]; exposure: number; bead: number; dress: [string, number][]; back: [string, number][];
  /** What hangs from the studio ceiling, the big disc in the sky, a tiled wall behind it all, and the light a hero carries in the dark. */
  hang?: { p: string; every: number; color?: number }; disc?: 'sun' | 'moon'; wall?: [number, number, string[]]; lamp?: number;
  /** What drifts through the air. */
  fall?: { color: number; size: number; speed: number };
}
export const LOOKS: Look[] = [
  { sky: [0x57c8ec, 0xd9f3e6], body: 0x9a5a38, strata: [0xc27a4a, 0x7d452b, 0xe0a466], top: 0x7cbf52, topDark: 0x5da344, box: 0xe9a24f, box2: 0xd4803a, shelf: 0xf4c95d, hills: [0x74b765, 0x62ab8e, 0x86c4c0], key: 0xfff0d6, keyI: 3.3, fill: [0xbfe8ff, 0x9a7a4a, 1.15], exposure: 1, bead: 0xffd23f, dress: [['flower', 0.5], ['bush', 0.24], ['tree', 0.26]], back: [['tree', 1.5], ['bush', 2]], hang: { p: 'cloud', every: 10 }, disc: 'sun' },
  { sky: [0x3fa9a5, 0xbfe6d2], body: 0xe8b56e, strata: [0xfff0d2, 0xd98f4a, 0xfff0d2], top: 0xff86a8, topDark: 0xf0608c, box: 0x8a4a2c, box2: 0x6b3520, shelf: 0xfff0d8, hills: [0xf6d9a8, 0xe59a7a, 0x6fc0b4], key: 0xffe6c0, keyI: 3.3, fill: [0xd8fff2, 0xc98a6a, 1.1], exposure: 1, bead: 0x59d0ff, dress: [['cherry', 0.35], ['candy', 0.35], ['cookie', 0.3]], back: [['jar', 1.5], ['mug', 1.4], ['spoon', 1.6]], wall: [0x8fd4c6, 0xdff3e4, ['jar', 'mug', 'jar', 'cookie']] },
  { sky: [0x1a1b4b, 0x5a3f8f], body: 0x3b3478, strata: [0x524a9c, 0x2b2560, 0x6a5cc0], top: 0x8f7af0, topDark: 0x6a55cc, box: 0x2f8f9f, box2: 0x23707f, shelf: 0xffd76b, hills: [0x3f3a88, 0x34307a, 0x2a2866], key: 0xcfd8ff, keyI: 2.7, fill: [0x8f9cff, 0x5a3a80, 1.35], exposure: 1.1, bead: 0xffe27a, dress: [['shroom', 0.45], ['crystal', 0.4], ['flower', 0.15]], back: [['crystal', 2], ['shroom', 2.4]], hang: { p: 'star', every: 3.2 }, disc: 'moon', lamp: 26 },
  { sky: [0x8f2f3f, 0xf7a55a], body: 0x4a2a3a, strata: [0x6b3a48, 0x38202c, 0x8a4a4a], top: 0xffb347, topDark: 0xe88a2a, box: 0x2f7f8f, box2: 0x245f70, shelf: 0xfff0d8, hills: [0xa8484a, 0x8a3a4a, 0xc9604a], key: 0xffd0a0, keyI: 3.4, fill: [0xffc0a0, 0x6a3050, 1.1], exposure: 1, bead: 0x7af0d0, dress: [['cookie', 0.35], ['candy', 0.3], ['cherry', 0.35]], back: [['spoon', 2], ['mug', 1.8], ['jar', 1.8]], hang: { p: 'cloud', every: 10, color: 0xffd9a8 }, disc: 'sun' },
  // Map 2: dunes in the morning, then inside the tomb.
  { sky: [0x259fe6, 0xffe2a0], body: 0xd99a55, strata: [0xf0c988, 0xb8743a, 0xe8b468], top: 0xf4cf86, topDark: 0xe0b060, box: 0xd98a4e, box2: 0xc0703a, shelf: 0x4fb0a8, hills: [0xefc47a, 0xe6ae78, 0xd9a0a0], key: 0xfff0cc, keyI: 3.6, fill: [0xcfeaff, 0xd99a55, 1.1], exposure: 0.95, bead: 0x3fc4e8, dress: [['cactus', 0.4], ['rock', 0.25], ['bones', 0.12], ['palm', 0.23]], back: [['palm', 1.6], ['pyramid', 1], ['cactus', 1.9], ['obelisk', 1.5]], hang: { p: 'cloud', every: 17, color: 0xfff3dc }, disc: 'sun' },
  { sky: [0x2a2348, 0x6a4a58], body: 0x7a5a58, strata: [0xa07a62, 0x5a4048, 0xc99a62], top: 0xc9a05e, topDark: 0xa88048, box: 0x3f7f98, box2: 0x2f6480, shelf: 0xffc95d, hills: [0x8a6458, 0x6e5058, 0x584458], key: 0xffd9a0, keyI: 2.6, fill: [0xb0a0e0, 0x8a5a40, 1.3], exposure: 1.12, bead: 0x5fe0d0, dress: [['urn', 0.42], ['torch', 0.3], ['bones', 0.16], ['rock', 0.12]], back: [['obelisk', 1.7], ['urn', 2.2], ['torch', 2]], wall: [0x6a5058, 0x7d6060, ['urn', 'bones', 'urn']], hang: { p: 'chain', every: 13 }, lamp: 22 },
  // Map 3: the jungle floor, then the ruins at sunset.
  { sky: [0x2fa890, 0xe6f2b0], body: 0x6e4a34, strata: [0x8a6244, 0x563826, 0x9a7a4a], top: 0x4fa04c, topDark: 0x3a8440, box: 0x9a6a3c, box2: 0x7e5430, shelf: 0xffb84f, hills: [0x3f8f5a, 0x4f9f7a, 0x7fbf9a], key: 0xfff2c8, keyI: 3.3, fill: [0xc8ffe0, 0x5a7a3a, 1.2], exposure: 1.02, bead: 0xffd23f, dress: [['fern', 0.36], ['bigflower', 0.26], ['jungletree', 0.26], ['bush', 0.12]], back: [['jungletree', 1.6], ['jungletree', 1.9], ['fern', 2.6]], hang: { p: 'vine', every: 8 } },
  { sky: [0x4a3f96, 0xffa07a], body: 0x7d867c, strata: [0x98a192, 0x656e68, 0xa8b09c], top: 0x79b04e, topDark: 0x5f943c, box: 0x8f988a, box2: 0x747e76, shelf: 0xff9a6a, hills: [0x6a5a96, 0x7f6aa6, 0xb07fae], key: 0xffc890, keyI: 3.3, fill: [0xc0a8ff, 0x5a6a4a, 1.25], exposure: 1.05, bead: 0x7af0d8, dress: [['ruin', 0.32], ['idol', 0.2], ['fern', 0.3], ['bigflower', 0.18]], back: [['idol', 2.4], ['ruin', 2.4], ['jungletree', 1.6]], hang: { p: 'vine', every: 13, color: 0x5a6a8a }, disc: 'sun', lamp: 8 },
  // Map 4: snowy slopes, then the cave under the ice.
  { sky: [0x4f9fe6, 0xe4f1ff], body: 0x7f9fc8, strata: [0xa8c4e4, 0x6482b0, 0xc4d8f0], top: 0xe9f0fb, topDark: 0xc4d4ec, box: 0x6fa0d4, box2: 0x5a88bc, shelf: 0xffb45f, hills: [0xd8e6f8, 0xb4cdec, 0x9ab8e0], key: 0xfff4e0, keyI: 2.9, fill: [0xcfe4ff, 0x8fa4c8, 1.05], exposure: 0.9, bead: 0xff9a3f, dress: [['pine', 0.4], ['snowman', 0.16], ['rock', 0.14], ['iceshard', 0.3]], back: [['pine', 1.7], ['pine', 2.1], ['iceshard', 2]], hang: { p: 'cloud', every: 11 }, disc: 'sun', fall: { color: 0xffffff, size: 0.075, speed: 1.3 } },
  { sky: [0x142a5a, 0x3f9fa8], body: 0x35568f, strata: [0x4a72b0, 0x284478, 0x6a94cc], top: 0x8fcdea, topDark: 0x68a8d0, box: 0x5a6fc0, box2: 0x475aa6, shelf: 0xffd76b, hills: [0x2f5a98, 0x3a5fa8, 0x2f4a88], key: 0xd0ecff, keyI: 2.6, fill: [0x9fe0ff, 0x4a4a9a, 1.35], exposure: 1.05, bead: 0xffe27a, dress: [['iceshard', 0.55], ['crystal', 0.3], ['snowman', 0.15]], back: [['iceshard', 2.8], ['crystal', 2.4]], hang: { p: 'icehang', every: 7 }, lamp: 20, fall: { color: 0xbff4ff, size: 0.05, speed: 0.5 } },
  // Map 5: the toy factory by day, then the foundry at night.
  { sky: [0x6fc4d0, 0xfff0d0], body: 0xc85a48, strata: [0xf0d0a0, 0xa04438, 0xffc860], top: 0x4fb4aa, topDark: 0x3a968e, box: 0xe8a84a, box2: 0xcf8c36, shelf: 0xfff0d8, hills: [0xf2cf9a, 0xe8b088, 0x9ccfca], key: 0xfff0d8, keyI: 3.1, fill: [0xe0f8ff, 0xc08a6a, 1.15], exposure: 0.98, bead: 0xff5a8a, dress: [['gear', 0.26], ['blocks', 0.26], ['crate', 0.2], ['spintop', 0.28]], back: [['pipe', 2], ['gear', 2.4], ['blocks', 2]], wall: [0xf6dfa8, 0xfff2d2, ['blocks', 'spintop', 'gear', 'crate']], hang: { p: 'lampshade', every: 11 } },
  { sky: [0x24162e, 0xb0482f], body: 0x4c4860, strata: [0x6a6684, 0x34304a, 0x8a5a4a], top: 0x8c90ac, topDark: 0x6c7090, box: 0xa85a42, box2: 0x8a4634, shelf: 0xffb84a, hills: [0x5a3a50, 0x48304a, 0x6a3a48], key: 0xffc8a0, keyI: 2.8, fill: [0xb0a0ff, 0xb05a3a, 1.3], exposure: 1.1, bead: 0x7af0ff, dress: [['pipe', 0.34], ['gear', 0.34], ['crate', 0.32]], back: [['pipe', 2.6], ['gear', 3]], hang: { p: 'chain', every: 9 }, lamp: 16, fall: { color: 0xffa040, size: 0.05, speed: -1.1 } },
];

const FRONT = 1.15, BACK = -2.9;

function extrude(pts: [number, number][], z0: number, z1: number, bevel: number, c: number): THREE.BufferGeometry {
  const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 1 });
  g.translate(0, 0, z0 + bevel); return smooth(g, c);
}
/** Welds an extrusion and softens it so edges look pressed by a thumb. */
function smooth(g: THREE.BufferGeometry, c: number): THREE.BufferGeometry {
  const p = g.attributes.position, map = new Map<number, number>(), pos: number[] = [], idx: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const k = ((Math.round(p.getX(i) * 500) + 1e6) * 4194304 + Math.round(p.getY(i) * 500) + 1e6) * 65536 + Math.round(p.getZ(i) * 500) + 32768; let j = map.get(k);
    if (j === undefined) { j = pos.length / 3; map.set(k, j); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(j);
  }
  const out: number[] = []; for (let i = 0; i < idx.length; i += 3) if (idx[i] !== idx[i + 1] && idx[i + 1] !== idx[i + 2] && idx[i] !== idx[i + 2]) out.push(idx[i], idx[i + 1], idx[i + 2]);
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(out); o.computeVertexNormals();
  return tint(o, c);
}
export function slab(x: number, y: number, w: number, h: number, z0: number, z1: number, bevel: number, c: number, wob = 0.03, seed = 1): THREE.BufferGeometry {
  const r = rng(seed * 977 + Math.round(x * 13 + y * 7)), pts: [number, number][] = [], R = Math.min(0.3, w / 2.2, h / 2.2), step = 0.7;
  const side = (ax: number, ay: number, bx: number, by: number) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step)); for (let i = 1; i < n; i++) pts.push([ax + ((bx - ax) * i) / n + (r() - 0.5) * wob, ay + ((by - ay) * i) / n + (r() - 0.5) * wob]); };
  const turn = (cx: number, cy: number, a: number) => { for (let i = 0; i <= 5; i++) { const t = a + (i / 5) * Math.PI / 2; pts.push([cx + Math.cos(t) * R, cy + Math.sin(t) * R]); } };
  side(x + R, y, x + w - R, y); turn(x + w - R, y + R, -Math.PI / 2); side(x + w, y + R, x + w, y + h - R); turn(x + w - R, y + h - R, 0); side(x + w - R, y + h, x + R, y + h); turn(x + R, y + h - R, Math.PI / 2); side(x, y + h - R, x, y + R); turn(x + R, y + R, Math.PI);
  return extrude(pts, z0, z1, bevel, c);
}

export class World {
  group = new THREE.Group(); look: Look;
  private bins = new Map<string, THREE.BufferGeometry[]>();
  constructor(L: Level) {
    const K = (this.look = LOOKS[L.world]), r = rng(L.name.length * 131 + L.end);
    const put = (g: THREE.BufferGeometry, x: number, layer = 'a') => { let k = `${layer}${Math.floor(x / 26)}`; if (L.free) { g.computeBoundingBox(); k += `,${Math.floor((g.boundingBox!.min.y + g.boundingBox!.max.y) / 2 / 15)}`; } /* towers are cut by height too */ (this.bins.get(k) ?? this.bins.set(k, []).get(k)!).push(g); };
    const place = (name: string, x: number, y: number, z: number, s: number, yaw = 0, layer = 'a', color?: number) => {
      const g = prop(name).clone(); if (color !== undefined) tint(g, color);
      g.scale(s, s, s).rotateY(yaw).translate(x, y, z); put(g, x, layer);
    };

    // Pieces that meet at the same height are one lump of clay.
    const runs: Ground[][] = [];
    for (const g of [...L.grounds].sort((a, b) => a.x0 - b.x0)) { const last = runs[runs.length - 1]?.at(-1); if (last && Math.abs(last.x1 - g.x0) < 0.01 && Math.abs(last.ys.at(-1)! - g.ys[0]) < 0.01) runs[runs.length - 1].push(g); else runs.push([g]); }
    runs.forEach((run, ri) => {
      const x0 = run[0].x0, x1 = run.at(-1)!.x1, floor = Math.min(...run.flatMap((g) => g.ys)) - 11;
      // Long runs are cut into stretches so far ones can be skipped.
      const top = (x: number) => { const g = run.find((q) => x <= q.x1 + 1e-6) ?? run.at(-1)!; let y = gy(g, x); for (const u of [x - x0, x1 - x]) if (u < 0.4) y -= 0.4 - Math.sqrt(Math.max(0, 0.16 - (0.4 - u) ** 2)); return y; };
      const n = Math.max(1, Math.round((x1 - x0) / 24));
      for (let s = 0; s < n; s++) {
        const a = x0 + ((x1 - x0) * s) / n, b = x0 + ((x1 - x0) * (s + 1)) / n, ia = s ? -0.2 : 0.14, ib = s < n - 1 ? -0.2 : 0.14, m = Math.max(2, Math.round((b - a) / 0.42));
        const up: [number, number][] = [], ice: [number, number][] = [], drip: [number, number][] = [];
        const xs = Array.from({ length: m + 1 }, (_, i) => a + ((b - a) * i) / m); if (!s) xs.splice(1, 0, a + 0.02, a + 0.06, a + 0.13, a + 0.24); if (s === n - 1) xs.splice(xs.length - 1, 0, b - 0.24, b - 0.13, b - 0.06, b - 0.02);
        for (const x of xs) { ice.push([x, top(x)]); if (x === a || x === b || (x > a + 0.3 && x < b - 0.3)) up.push([Math.min(b - ib, Math.max(a + ia, x)), top(x) - 0.2]); }
        // The icing hangs over the edge in fat drops.
        const at = (x: number) => top(Math.min(x1 - 0.4, Math.max(x0 + 0.4, x)));
        for (let x = a; x < b - 0.05;) { const w = Math.min(b - x, 0.5 + r() * 0.75), deep = 0.1 + r() * r() * 0.75, last = b - x - w < 0.35, ww = last ? b - x : w; for (let i = 0; i < 6; i++) { const q = x + (ww * i) / 6; drip.push([q, at(q) - 0.4 - deep * Math.sin((i / 6) * Math.PI) ** 0.6]); } x += ww; if (last) break; }
        drip.push([b, at(b) - 0.4]);
        const wall: [number, number][] = [[a + ia, floor]]; for (let q = 1; q < 7; q++) wall.push([a + ia + (r() - 0.5) * (s ? 0 : 0.16), floor + ((up[0][1] - floor) * q) / 7]);
        const wall2: [number, number][] = []; for (let q = 6; q > 0; q--) wall2.push([b - ib + (r() - 0.5) * (s < n - 1 ? 0 : 0.16), floor + ((up.at(-1)![1] - floor) * q) / 7]);
        if (s) { ice.unshift([a - 0.22, top(a - 0.22)]); drip.unshift([a - 0.22, at(a - 0.22) - 0.4]); }
        const mid = (a + b) / 2;
        put(extrude([...wall, ...up, ...wall2, [b - ib, floor]].reverse() as [number, number][], BACK, FRONT, 0.2, K.body), mid);
        put(extrude([...ice, ...drip.reverse()].reverse() as [number, number][], BACK - 0.12, FRONT + 0.2, 0.17, K.top), mid);
        // Strata: rolled sausages pressed into the front.
        for (let q = 0; q < 4; q++) {
          const dy = 1.5 + q * 1.35 + r() * 0.3, pts: THREE.Vector3[] = []; for (let i = 0; i <= 8; i++) { const x = a + ia + 0.15 + ((b - a - ia - ib - 0.3) * i) / 8; pts.push(new THREE.Vector3(x, top(Math.min(x1, Math.max(x0, x))) * 0.75 + run[0].ys[0] * 0.25 - dy + Math.sin(x * 0.9 + q * 2 + ri) * 0.16, FRONT - 0.02)); }
          put(tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.round((b - a) * 1.4), 0.1 + r() * 0.09, 6), K.strata[q % 3]), mid);
        }
        for (let q = 0; q < (b - a) * 0.7; q++) { const x = a + 0.4 + r() * (b - a - 0.8), s2 = 0.08 + r() * 0.16; put(tint(new THREE.SphereGeometry(s2, 8, 6).scale(1.2, 0.9, 0.6).translate(x, top(x) - 1.1 - r() * 5, FRONT), K.strata[(r() * 3) | 0]), mid); }
      }
      // Dressing sits behind or in front of the path, never on it.
      for (let x = x0 + 0.8; x < x1 - 0.8; x += 0.9 + r() * 1.7) {
        let u = r(), name = K.dress[0][0]; for (const [q, w] of K.dress) { if (u < w) { name = q; break; } u -= w; }
        const big = ['tree', 'palm', 'jungletree', 'pine', 'snowman'].includes(name), // tall things stay behind the path
           near = !big && r() < 0.26 && !L.ents.some((e) => e.k === 'goal' && Math.abs(e.x + 0.6 - x) < 5), // keep the winners in view
           z = near ? 0.95 : -1.5 - r() * 0.9, s = (near ? 0.62 : 1) * (big ? 0.85 + r() * 0.5 : 0.75 + r() * 0.6);
        if (L.boxes.some((b) => !b.one && x > b.x - 1 && x < b.x + b.w + 1)) continue;
        place(name, x, top(x) - 0.05, z, s, (r() - 0.5) * 0.7, 'a', undefined);
      }
    });

    L.boxes.forEach((b, i) => {
      if (b.one) { put(slab(b.x - 0.1, b.y, b.w + 0.2, b.h, -1.5, 1, 0.2, K.shelf, 0.04, i), b.x); put(slab(b.x + b.w / 2 - 0.2, b.y - 0.1, 0.4, 0.3, -14, -1.4, 0.1, K.box2, 0, i), b.x); return; }
      // Solid blocks are stacked from fat bricks.
      const rows = Math.max(1, Math.round(b.h / 1.1)), bh = b.h / rows;
      for (let q = 0; q < rows; q++) { const cols = Math.max(1, Math.round(b.w / 2.1)), off = q % 2 && cols > 1 ? 0.5 : 0; let x = b.x; for (let c = 0; c < cols + (off ? 1 : 0) && x < b.x + b.w - 0.05; c++) { const w = Math.min(b.x + b.w - x, (b.w / cols) * (c === 0 && off ? 0.5 : 1)); put(slab(x + 0.01, b.y + q * bh + 0.01, w - 0.02, bh - 0.02, -2.2, 0.95, 0.13, (q + c) % 2 ? K.box : K.box2, 0.05, i * 31 + q * 7 + c), b.x); x += w; } }
    });

    // Rolling hills behind, three depths, following the height of the path.
    const base = (x: number) => { let s = 0, w = 0; for (const g of L.grounds) { const d = Math.abs((g.x0 + g.x1) / 2 - x), k = Math.exp(-(d * d) / 320); s += (g.ys.reduce((a, b) => a + b, 0) / g.ys.length) * k; w += k; } return w > 1e-6 ? s / w : 0; };
    [[-7.5, -2.2, 1.5, 0.21], [-14, -0.6, 2.3, 0.13], [-23, 1.4, 3.6, 0.075]].forEach(([z, dy, amp, fr], li) => {
      const hill = (x: number) => base(x) + dy + amp * (Math.sin(x * fr + li * 2) * 0.6 + Math.sin(x * fr * 2.3 + li) * 0.4);
      for (let a = -26 - li * 10; a < L.end + 26 + li * 10; a += 26) {
        const pts: [number, number][] = [[a - 0.3, base(a) - 22]]; for (let i = 0; i <= 26; i++) { const x = a - 0.3 + (26.6 * i) / 26; pts.push([x, hill(x)]); } pts.push([a + 26.3, base(a + 26) - 22]);
        put(extrude(pts.reverse() as [number, number][], z - 2.5, z, 0.5, K.hills[li]), a + 13, 'b');
        for (let q = 0; q < 6 - li * 1.5; q++) { const x = a + r() * 26, [name, s] = K.back[(r() * K.back.length) | 0]; place(name, x, hill(x) - 0.25, z - 1.2, s * (0.8 + r() * 0.6) * (1 + li * 0.35), (r() - 0.5) * 0.6, 'b'); }
      }
    });
    // Hung from the studio ceiling.
    const night = K.disc === 'moon', H = K.hang;
    const top = Math.max(0, ...L.boxes.map((b) => b.y + b.h - base(b.x))); // towers need sky all the way up
    if (H) for (let up = 0; up < Math.max(1, top - 4); up += 11) for (let x = -10; x < L.end + 20; x += H.every) place(H.p, x + r() * 4, up + base(x) + (night ? 5 + r() * 9 : 7.5 + r() * 5), -17 - r() * 9, night ? 0.6 + r() * 0.7 : 0.8 + r() * 0.6, 0, 'b', H.color);
    if (K.wall) { // indoors: a tiled wall with shelves
      const [t1, t2, things] = K.wall;
      for (let x = -30; x < L.end + 30; x += 4.4) for (let q = 0; q < 6 + Math.ceil(top / 4.4); q++) { const y = base(x) - 3 + q * 4.4; put(slab(x + 0.08, y + 0.08, 4.24, 4.24, -31, -30, 0.16, (Math.round(x / 4.4) + q) % 2 ? t1 : t2, 0.05, q), x, 'b'); }
      for (let x = -20; x < L.end + 20; x += 13) { const y = base(x + 5) + 8.4; put(slab(x, y, 9.5, 0.5, -28, -24, 0.18, 0xc98a4b, 0.05), x, 'b'); for (let q = 0; q < 4; q++) place(things[(r() * things.length) | 0], x + 1.3 + q * 2.3, y + 0.45, -26, 1.2 + r() * 0.3, (r() - 0.5) * 0.5, 'b'); }
    }
    for (let x = night ? 26 : 22; x < L.end + 30; x += 95) if (K.disc) place(night ? 'moon' : 'sun', x, base(x) + 9.5, -30, night ? 1.2 : 1.1, 0, 'b', undefined);

    const mat = clay({ vertexColors: true }), matB = clay({ vertexColors: true, scale: 0.13, bump: 0.55, glow: 0.1 });
    for (const [k, list] of this.bins) {
      const g = mergeGeometries(list.map((q) => { const c = q.index ? q : tint(q, 0xffffff); for (const n of Object.keys(c.attributes)) if (!['position', 'normal', 'color'].includes(n)) c.deleteAttribute(n); return c; }))!;
      const m = new THREE.Mesh(g, k[0] === 'a' ? mat : matB); m.castShadow = k[0] === 'a'; g.computeBoundingSphere(); m.receiveShadow = true; this.group.add(m); list.forEach((q) => q.dispose());
    }
    this.bins.clear();
    // Backdrop: a painted sheet.
    const h = 90 + top * 2, w = L.end + 160, bg = new THREE.PlaneGeometry(w, h, 2, 24), col = new Float32Array(bg.attributes.position.count * 3), A = new THREE.Color(K.sky[0]), B2 = new THREE.Color(K.sky[1]), c = new THREE.Color();
    for (let i = 0; i < bg.attributes.position.count; i++) { const t = Math.min(1, Math.max(0, bg.attributes.position.getY(i) / 34 + 0.35)); c.copy(B2).lerp(A, t); col.set([c.r, c.g, c.b], i * 3); }
    bg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const sheet = new THREE.Mesh(bg, clay({ vertexColors: true, scale: 0.06, bump: 0.35, glow: 0.35 })); sheet.position.set(L.end / 2, base(L.end / 2) + 2, -38); this.group.add(sheet);
  }
  dispose() { this.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); this.group.removeFromParent(); }
}
