/** Miniature photography: depth of field that keeps the path sharp, a soft bloom, vignette and film grain. */
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const COC = `uniform sampler2D tDepth; uniform float near, far, focus, range;
float coc(vec2 uv){ float d = texture2D(tDepth, uv).x; float z = near * far / (far - d * (far - near)); return smoothstep(range, range * 5.0, abs(z - focus)); }`;

export class Post {
  private rt: THREE.WebGLRenderTarget; private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget;
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private scene = new THREE.Scene();
  private down: THREE.ShaderMaterial; private blur: THREE.ShaderMaterial; private out: THREE.ShaderMaterial;
  dof = true;
  private r: THREE.WebGLRenderer;
  constructor(r: THREE.WebGLRenderer) {
    this.r = r;
    const o = { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { ...o, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.a = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false }); this.b = this.a.clone();
    const mk = (fs: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    const dep = { tDepth: { value: this.rt.depthTexture }, near: { value: 1 }, far: { value: 100 }, focus: { value: 18 }, range: { value: 3 } };
    // Blurred pixels carry their own weight, so sharp things in front leave no halo.
    this.down = mk(`${COC} uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
      void main(){ vec4 s = vec4(0.0); for (int i = 0; i < 4; i++) { vec2 o = vUv + px * vec2(float(i & 1) * 2.0 - 1.0, float(i >> 1) * 2.0 - 1.0); float c = coc(o) + 0.004; s += vec4(min(texture2D(t, o).rgb, vec3(6.0)) * c, c); } gl_FragColor = s * 0.25; }`, { t: { value: this.rt.texture }, px: { value: new THREE.Vector2() }, ...dep });
    this.blur = mk(`uniform sampler2D t; uniform vec2 d; varying vec2 vUv;
      void main(){ vec4 s = texture2D(t, vUv) * 0.16; float w[6] = float[6](0.15, 0.12, 0.08, 0.045, 0.018, 0.007); for (int i = 0; i < 6; i++) { vec2 o = d * (float(i) + 1.0) * 1.35; s += (texture2D(t, vUv + o) + texture2D(t, vUv - o)) * w[i]; } gl_FragColor = s; }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.out = mk(`${COC} uniform sampler2D t, tb; uniform float time, dof, exposure; varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      void main(){ vec3 c = texture2D(t, vUv).rgb; if (dof > 0.5) { vec4 b = texture2D(tb, vUv); c = mix(c, b.rgb / max(b.a, 1e-4), coc(vUv)); }
        c *= exposure * 0.72; c = aces(c); c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.03);
        c = pow(c, vec3(1.0 / 2.2)); vec2 v = vUv - 0.5; c *= 1.0 - dot(v, v) * 0.5;
        c += (fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.028; gl_FragColor = vec4(c, 1.0); }`, { t: { value: this.rt.texture }, tb: { value: this.a.texture }, time: { value: 0 }, dof: { value: 1 }, exposure: { value: 1 }, ...dep });
    this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  size(w: number, h: number) { this.rt.setSize(w, h); const q = [Math.max(2, w >> 2), Math.max(2, h >> 2)]; this.a.setSize(q[0], q[1]); this.b.setSize(q[0], q[1]); this.down.uniforms.px.value.set(1 / w, 1 / h); }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, focus: number, range: number, exposure: number, tick: number) {
    const r = this.r, pass = (m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget | null) => { this.quad.material = m; r.setRenderTarget(t); r.render(this.scene, this.cam); };
    r.setRenderTarget(this.rt); r.render(scene, cam);
    for (const m of [this.down, this.out]) { m.uniforms.near.value = cam.near; m.uniforms.far.value = cam.far; m.uniforms.focus.value = focus; m.uniforms.range.value = range; }
    if (this.dof) {
      pass(this.down, this.a);
      this.blur.uniforms.t.value = this.a.texture; this.blur.uniforms.d.value.set(1 / this.a.width, 0); pass(this.blur, this.b);
      this.blur.uniforms.t.value = this.b.texture; this.blur.uniforms.d.value.set(0, 1 / this.a.height); pass(this.blur, this.a);
    }
    this.out.uniforms.time.value = tick % 97; this.out.uniforms.dof.value = this.dof ? 1 : 0; this.out.uniforms.exposure.value = exposure; pass(this.out, null);
  }
}
