/** Plasticine: one tiling texture of dents and fingerprints, projected from three sides, plus a small SDF sculptor. */
import * as THREE from 'three';

export function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function clayTexture(): THREE.DataTexture {
  const n = 512, h = new Float32Array(n * n), r = rng(7);
  // Soft lumps: tiling value noise in a few octaves.
  for (const [cells, amp] of [[6, 1], [14, 0.5], [40, 0.16], [110, 0.07]] as const) {
    const g = Float32Array.from({ length: cells * cells }, r);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const fx = (x / n) * cells, fy = (y / n) * cells, ix = fx | 0, iy = fy | 0, u = fx - ix, v = fy - iy, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
      const a = g[iy * cells + ix], b = g[iy * cells + ((ix + 1) % cells)], c = g[((iy + 1) % cells) * cells + ix], d = g[((iy + 1) % cells) * cells + ((ix + 1) % cells)];
      h[y * n + x] += amp * (a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv);
    }
  }
  // Fingerprints: pressed ovals with whorled ridges.
  for (let i = 0; i < 17; i++) {
    const cx = r() * n, cy = r() * n, rad = 24 + r() * 16, ang = r() * 6.28, ph = r() * 6, ca = Math.cos(ang), sa = Math.sin(ang), sharp = 0.5 + r() * 0.5;
    for (let dy = -60; dy <= 60; dy++) for (let dx = -60; dx <= 60; dx++) {
      const px = (dx * ca + dy * sa) / rad, py = (-dx * sa + dy * ca) / (rad * 1.4), q = px * px + py * py;
      if (q > 1) continue;
      const fade = Math.min(1, (1 - q) * 2.2), ridge = Math.sin(Math.hypot(px * 1.1, py + 0.35 + 0.12 * Math.sin(px * 5 + ph)) * rad * 1.05 + Math.sin(py * 4 + ph) * 0.8);
      h[((Math.round(cy + dy) + n) % n) * n + ((Math.round(cx + dx) + n) % n)] += fade * (ridge * 0.085 * sharp - 0.16);
    }
  }
  // A few tool scratches.
  for (let i = 0; i < 16; i++) {
    let x = r() * n, y = r() * n, a = r() * 6.28; const len = 30 + r() * 90, bend = (r() - 0.5) * 0.03;
    for (let k = 0; k < len; k++) { x += Math.cos(a); y += Math.sin(a); a += bend; for (const [ox, oy, w] of [[0, 0, 0.16], [1, 0, 0.08], [0, 1, 0.08]]) h[((Math.round(y + oy) % n + n) % n) * n + ((Math.round(x + ox) % n + n) % n)] -= w * Math.sin((k / len) * Math.PI); }
  }
  const out = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, dx = h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)], dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x];
    out[i * 4] = 127.5 + Math.max(-1, Math.min(1, -dx * 4)) * 127; out[i * 4 + 1] = 127.5 + Math.max(-1, Math.min(1, -dy * 4)) * 127;
    out[i * 4 + 2] = Math.max(0, Math.min(255, h[i] * 150)); out[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
let tex: THREE.DataTexture | null = null;

/** Steps at 12 frames a second: figures get "re-touched by the animator" between frames. */
export const boil = { value: new THREE.Vector3() };
export const boilStep = { value: 0 };

export interface ClayOpts { color?: THREE.ColorRepresentation; vertexColors?: boolean; scale?: number; bump?: number; rough?: number; alive?: boolean; rim?: number; glow?: number }
export function clay(o: ClayOpts = {}): THREE.MeshStandardMaterial {
  tex ??= clayTexture();
  const m = new THREE.MeshStandardMaterial({ color: o.color ?? 0xffffff, vertexColors: o.vertexColors ?? false, roughness: o.rough ?? 0.58, metalness: 0 });
  const u = { uClay: { value: tex }, uScale: { value: o.scale ?? 0.25 }, uBump: { value: o.bump ?? 0.75 }, uRim: { value: o.rim ?? 0.22 }, uGlow: { value: o.glow ?? 0 }, uBoil: boil, uStep: boilStep };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCP; varying vec3 vCN; uniform float uStep;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCP = position; vCN = normal;\n${o.alive ? 'transformed += normal * 0.012 * sin(position.x * 9.0 + position.y * 7.0 + uStep * 2.4);' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCP; varying vec3 vCN; uniform sampler2D uClay; uniform float uScale, uBump, uRim, uGlow; uniform vec3 uBoil; uniform mat3 normalMatrix;')
      .replace('#include <normal_fragment_maps>', `
        vec3 cw = pow(abs(normalize(vCN)), vec3(4.0)); cw /= cw.x + cw.y + cw.z;
        vec3 cq = vCP * uScale${o.alive ? ' + uBoil' : ''};
        vec3 tx = texture2D(uClay, cq.zy).xyz, ty = texture2D(uClay, cq.xz).xyz, tz = texture2D(uClay, cq.xy).xyz;
        vec2 ax = tx.xy * 2.0 - 1.0, ay = ty.xy * 2.0 - 1.0, az = tz.xy * 2.0 - 1.0;
        vec3 cd = vec3(0.0, ax.y, ax.x) * cw.x + vec3(ay.x, 0.0, ay.y) * cw.y + vec3(az.x, az.y, 0.0) * cw.z;
        float ch = dot(vec3(tx.z, ty.z, tz.z), cw);
        normal = normalize(normal + normalMatrix * cd * uBump);
        diffuseColor.rgb *= 0.8 + 0.34 * ch;`)
      .replace('#include <opaque_fragment>', `
        float cr = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
        outgoingLight += diffuseColor.rgb * (uRim * cr * cr + uGlow);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (o.alive ? 'clayA' : 'clay');
  return m;
}

// ---------------------------------------------------------------- sculptor
type V = [number, number, number];
export type Prim =
  | { t: 'e'; p: V; r: V | number; c: number; k?: number; rz?: number; rx?: number; neg?: boolean }
  | { t: 'c'; a: V; b: V; r: number; r2?: number; c: number; k?: number; neg?: boolean }
  | { t: 'b'; p: V; s: V; r: number; c: number; k?: number; rz?: number; rx?: number; neg?: boolean };

function dist(q: Prim, x: number, y: number, z: number): number {
  if (q.t === 'c') {
    const [ax, ay, az] = q.a, bx = q.b[0] - ax, by = q.b[1] - ay, bz = q.b[2] - az, px = x - ax, py = y - ay, pz = z - az;
    const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1e-9)));
    return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (q.r + ((q.r2 ?? q.r) - q.r) * h);
  }
  let px = x - q.p[0], py = y - q.p[1], pz = z - q.p[2];
  if (q.rz) { const c = Math.cos(-q.rz), s = Math.sin(-q.rz), t = px * c - py * s; py = px * s + py * c; px = t; }
  if (q.rx) { const c = Math.cos(-q.rx), s = Math.sin(-q.rx), t = py * c - pz * s; pz = py * s + pz * c; py = t; }
  if (q.t === 'e') {
    const [rx, ry, rz] = typeof q.r === 'number' ? [q.r, q.r, q.r] : q.r;
    const k0 = Math.hypot(px / rx, py / ry, pz / rz), k1 = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
    return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  }
  const dx = Math.abs(px) - q.s[0] + q.r, dy = Math.abs(py) - q.s[1] + q.r, dz = Math.abs(pz) - q.s[2] + q.r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0) - q.r;
}

/** Presses primitives together with soft seams and meshes the result (surface nets). */
export function sculpt(prims: Prim[], cell = 0.05): THREE.BufferGeometry {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const q of prims) {
    if (q.neg) continue;
    const pts: [V, number][] = q.t === 'c' ? [[q.a, q.r], [q.b, q.r2 ?? q.r]] : [[q.p, q.t === 'e' ? (typeof q.r === 'number' ? q.r : Math.max(...q.r)) : Math.hypot(...q.s)]];
    for (const [p, r] of pts) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - r); hi[i] = Math.max(hi[i], p[i] + r); }
  }
  const n = lo.map((l, i) => { lo[i] = l - cell * 3; return Math.ceil((hi[i] + cell * 3 - lo[i]) / cell) + 1; });
  const cols = prims.map((q) => new THREE.Color(q.c)), rgb = [0, 0, 0];
  const every = prims.map((_, i) => i); let near = every; // parts worth measuring around the current block
  const f = (x: number, y: number, z: number, color = false) => {
    let d = 1e9;
    for (const i of near) {
      const q = prims[i];
      const e = dist(q, x, y, z), k = q.k ?? 0.08, c = cols[i];
      if (q.neg) { const h = Math.max(0, Math.min(1, 0.5 - (0.5 * (d + e)) / k)); d = d + (-e - d) * h + k * h * (1 - h); if (color && h > 0.02) { const m = Math.min(1, h * 1.6); rgb[0] += (c.r - rgb[0]) * m; rgb[1] += (c.g - rgb[1]) * m; rgb[2] += (c.b - rgb[2]) * m; } continue; }
      const h = d > 1e8 ? 1 : Math.max(0, Math.min(1, 0.5 + (0.5 * (d - e)) / k));
      d = d > 1e8 ? e : d + (e - d) * h - k * h * (1 - h);
      if (color) { const m = h * h * h * (h * (h * 6 - 15) + 10); rgb[0] += (c.r - rgb[0]) * m; rgb[1] += (c.g - rgb[1]) * m; rgb[2] += (c.b - rgb[2]) * m; }
    }
    return d;
  };
  const [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  // Measure coarse blocks first and only look closely where the surface can be: most of the box is empty air or solid clay.
  const B = 5, bx = Math.ceil(nx / B), by = Math.ceil(ny / B), lists: number[][] = [], slack = cell * B * 0.87 * 1.9 + Math.max(...prims.map((q) => q.k ?? 0.08));
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const h = (B - 1) / 2, x = lo[0] + (i + h) * cell, y = lo[1] + (j + h) * cell, z = lo[2] + (k + h) * cell; near = every;
    const d = f(x, y, z), skip = Math.abs(d) > slack;
    if (!skip) near = every.filter((q) => dist(prims[q], x, y, z) < Math.abs(d) + slack * 2.2);
    lists[i / B + bx * (j / B + by * (k / B))] = near;
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) val[at(a, b, c)] = skip ? d : f(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell);
  }
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c: number[] = []; let mask = 0;
    for (let q = 0; q < 8; q++) { const v = val[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; c.push(v); if (v < 0) mask |= 1 << q; }
    if (!mask || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [a, b] of E) {
      if (c[a] < 0 === c[b] < 0) continue;
      const t = c[a] / (c[a] - c[b]);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++;
    }
    near = lists[((i / B) | 0) + bx * (((j / B) | 0) + by * ((k / B) | 0))];
    const x = lo[0] + (i + sx / m) * cell, y = lo[1] + (j + sy / m) * cell, z = lo[2] + (k + sz / m) * cell, h = cell * 0.4;
    const gx = f(x + h, y, z) - f(x - h, y, z), gyy = f(x, y + h, z) - f(x, y - h, z), gz = f(x, y, z + h) - f(x, y, z - h), l = Math.hypot(gx, gyy, gz) || 1;
    rgb[0] = cols[0].r; rgb[1] = cols[0].g; rgb[2] = cols[0].b; f(x, y, z, true);
    id[at(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(gx / l, gyy / l, gz / l); col.push(...rgb);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = val[at(i, j, k)] < 0;
    if (s !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

/** Paints a plain geometry one colour so it can be merged with sculpted ones. */
export function tint(g: THREE.BufferGeometry, c: THREE.ColorRepresentation): THREE.BufferGeometry {
  const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  if (!g.index) { const ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
  return g;
}
