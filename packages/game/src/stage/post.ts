import * as THREE from 'three';

/** How a place is graded; the dive blends one into the other. */
export interface Grade {
  exposure: number; saturation: number; contrast: number; bloom: number; vignette: number; grain: number;
  /** Miniature blur towards the top and bottom of the screen. */
  tilt: number;
  shadows: THREE.Color; lights: THREE.Color;
}
export const lerpGrade = (a: Grade, b: Grade, t: number): Grade => ({
  ...Object.fromEntries((['exposure', 'saturation', 'contrast', 'bloom', 'vignette', 'grain', 'tilt'] as const).map((k) => [k, a[k] + (b[k] - a[k]) * t])),
  shadows: a.shadows.clone().lerp(b.shadows, t), lights: a.lights.clone().lerp(b.lights, t),
} as Grade);

const VERT = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const LEVELS = 5;

/** One bright-pass chain for bloom (and the miniature blur), then everything else in a single pass. */
export class Post {
  readonly scene: THREE.WebGLRenderTarget;
  private readonly chain: THREE.WebGLRenderTarget[] = [];
  private readonly up: THREE.WebGLRenderTarget[] = [];
  private readonly soft: THREE.WebGLRenderTarget;
  private readonly tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
  private readonly cam = new THREE.Camera();
  private readonly down: THREE.ShaderMaterial;
  private readonly rise: THREE.ShaderMaterial;
  readonly final: THREE.ShaderMaterial;

  constructor(private readonly r: THREE.WebGLRenderer, samples: number) {
    const rt = (s = 0, depthBuffer = false) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: s, depthBuffer });
    this.scene = rt(samples, true);
    for (let i = 0; i < LEVELS; i++) { this.chain.push(rt()); this.up.push(rt()); }
    this.soft = rt();
    this.tri.frustumCulled = false;
    const mat = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false });
    this.down = mat({ t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }, `
      varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 s(vec2 o) { vec3 c = clamp(texture2D(t, vUv + o * px).rgb, vec3(0.0), vec3(24.0)); if (first > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.75, 1.9, l); c /= 1.0 + l * 0.08; } return c; }
      void main() { gl_FragColor = vec4(s(vec2(0.0)) * 0.2 + (s(vec2(-1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0)) + s(vec2(1.0))) * 0.125 + (s(vec2(-2.0, 0.0)) + s(vec2(2.0, 0.0)) + s(vec2(0.0, -2.0)) + s(vec2(0.0, 2.0))) * 0.075, 1.0); }`);
    this.rise = mat({ t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, `
      varying vec2 vUv; uniform sampler2D t, b; uniform vec2 px; uniform float k;
      void main() { vec3 c = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(t, vUv + vec2(x, y) * px).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0) / 16.0; gl_FragColor = vec4(c * k + texture2D(b, vUv).rgb, 1.0); }`);
    this.final = mat({
      t: { value: null }, bl: { value: null }, sf: { value: null }, time: { value: 0 }, aspect: { value: 1 }, smoke: { value: 0 }, focus: { value: new THREE.Vector2(0.5, 0.5) }, fade: { value: 0 }, punch: { value: 0 },
      exposure: { value: 1 }, saturation: { value: 1 }, contrast: { value: 1 }, bloom: { value: 1 }, vignette: { value: 0 }, grain: { value: 0 }, tilt: { value: 0 }, shadows: { value: new THREE.Color() }, lights: { value: new THREE.Color() }, smokeTint: { value: new THREE.Color(0.62, 0.44, 0.28) },
    }, `
      varying vec2 vUv; uniform sampler2D t, bl, sf; uniform float time, aspect, smoke, fade, punch, exposure, saturation, contrast, bloom, vignette, grain, tilt; uniform vec2 focus; uniform vec3 shadows, lights, smokeTint;
      float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
      float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
      vec3 aces(vec3 v) { v = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * v; vec3 a = v * (v + 0.0245786) - 0.000090537, b = v * (0.983729 * v + 0.4329510) + 0.238081; return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * (a / b), 0.0, 1.0); }
      void main() {
        vec2 d = vUv - 0.5; vec2 uv = vUv + d * dot(d, d) * punch * -0.35;
        vec3 c = texture2D(t, uv).rgb;
        if (punch > 0.001) { c.r = texture2D(t, uv - d * punch * 0.02).r; c.b = texture2D(t, uv + d * punch * 0.02).b; }
        float far = smoothstep(0.16, 0.52, abs(vUv.y - focus.y)) * tilt; c = mix(c, texture2D(sf, uv).rgb, far);
        c += texture2D(bl, uv).rgb * bloom;
        c *= exposure;
        if (smoke > 0.001) { // soot closes in from the edges and opens from the middle
          vec2 p = vec2((vUv.x - focus.x) * aspect, vUv.y - focus.y); float r = length(p);
          float q = fbm(p * (3.2 - smoke * 0.8) + vec2(time * 0.10, -time * 0.45)); float q2 = fbm(p * 6.0 + q * 2.0 + time * 0.2);
          float k = smoothstep(0.0, 0.55, smoke * 1.75 - 0.45 + (r - 0.45) * 0.9 * (1.0 - smoke) + (q - 0.5) * 1.3 * (1.0 - smoke * 0.55));
          c = mix(c, smokeTint * (0.10 + 0.55 * q * q2 + 0.25 * q), k);
        }
        c *= 1.0 - vignette * smoothstep(0.25, 0.95, length(d * vec2(1.15, 1.0)) * 1.35);
        c = aces(c);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        // Drain the middling colours; leave the vivid ones (fire, team, signature) alone.
        float vivid = smoothstep(0.35, 0.8, (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))) / (max(c.r, max(c.g, c.b)) + 0.02));
        c = mix(vec3(l), c, mix(saturation, max(1.0, saturation), vivid));
        c = (c - 0.18) * contrast + 0.18; c = max(c, 0.0);
        c = c * mix(shadows, lights, smoothstep(0.0, 0.65, l)) ;
        c = mix(c, vec3(0.0), fade);
        c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        c += (h(vUv * 719.0 + fract(time) * 17.0) - 0.5) * grain;
        gl_FragColor = vec4(c, 1.0);
      }`);
  }

  /** Starts compiling every pass; the driver does them side by side. */
  compile(): void {
    for (const [m, to] of [[this.down, this.soft], [this.rise, this.soft], [this.final, null]] as const) { this.tri.material = m; this.r.setRenderTarget(to); this.r.compile(this.tri, this.cam); }
  }

  resize(w: number, h: number): void {
    this.scene.setSize(w, h);
    let [a, b] = [w >> 1, h >> 1];
    this.soft.setSize(a, b);
    for (let i = 0; i < LEVELS; i++) { this.chain[i]!.setSize(Math.max(a, 2), Math.max(b, 2)); this.up[i]!.setSize(Math.max(a, 2), Math.max(b, 2)); a >>= 1; b >>= 1; }
    this.final.uniforms.aspect!.value = w / h;
  }

  grade(g: Grade): void {
    for (const [k, v] of Object.entries(g)) this.final.uniforms[k]!.value = v;
  }

  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null): void {
    this.tri.material = m; this.r.setRenderTarget(to); this.r.render(this.tri as unknown as THREE.Scene, this.cam);
  }

  /** The scene must already be in `this.scene`. */
  render(time: number): void {
    const auto = this.r.autoClear; this.r.autoClear = false;
    const px = (m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget) => (m.uniforms.px!.value as THREE.Vector2).set(1 / t.width, 1 / t.height);
    if (this.final.uniforms.tilt!.value > 0.01) { this.down.uniforms.t!.value = this.scene.texture; this.down.uniforms.first!.value = 0; (this.down.uniforms.px!.value as THREE.Vector2).set(1.6 / this.scene.width, 1.6 / this.scene.height); this.pass(this.down, this.soft); }
    for (let i = 0; i < LEVELS; i++) { const from = i ? this.chain[i - 1]! : this.scene; this.down.uniforms.t!.value = from.texture; this.down.uniforms.first!.value = i ? 0 : 1; px(this.down, from); this.pass(this.down, this.chain[i]!); }
    for (let i = LEVELS - 2; i >= 0; i--) { const from = i === LEVELS - 2 ? this.chain[LEVELS - 1]! : this.up[i + 1]!; this.rise.uniforms.t!.value = from.texture; this.rise.uniforms.b!.value = this.chain[i]!.texture; this.rise.uniforms.k!.value = 0.85; px(this.rise, from); this.pass(this.rise, this.up[i]!); }
    const u = this.final.uniforms; u.t!.value = this.scene.texture; u.bl!.value = this.up[0]!.texture; u.sf!.value = this.soft.texture; u.time!.value = time;
    this.pass(this.final, null);
    this.r.autoClear = auto;
  }
}
