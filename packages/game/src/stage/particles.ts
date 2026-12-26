import * as THREE from 'three';

export interface Puff {
  at: THREE.Vector3; v: THREE.Vector3; life: number; size: [number, number]; color: THREE.Color;
  /** 1 smoke that covers, 0 light that adds. */
  cover: number; alpha: number; gravity?: number; drag?: number; stretch?: number;
}
interface Live extends Puff { age: number; spin: number }

/** Every spark, ember, ash flake and wisp of smoke: one draw call of billboards. */
export class Particles {
  readonly mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private live: Live[] = [];
  private readonly a: THREE.InstancedBufferAttribute;
  private readonly b: THREE.InstancedBufferAttribute;
  private readonly c: THREE.InstancedBufferAttribute;
  constructor(private readonly max: number) {
    const g = new THREE.PlaneGeometry(1, 1);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.c = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    for (const [n, x] of [['pa', this.a], ['pb', this.b], ['pc', this.c]] as const) { x.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, x); }
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 pa, pb, pc; varying vec2 q; varying vec4 col; varying vec2 k;
        void main() { q = position.xy * 2.0; col = pb; k = pc.xy; vec4 v = viewMatrix * vec4(pa.xyz, 1.0); float s = sin(pc.y), c = cos(pc.y); vec2 p = position.xy * vec2(1.0, pc.z); v.xy += mat2(c, s, -s, c) * p * pa.w; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 q; varying vec4 col; varying vec2 k;
        float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
        void main() { float r = length(q); if (r > 1.0) discard; float s = smoothstep(1.0, 0.0, r); float cloud = smoothstep(0.15, 0.85, s * 1.25 * (0.35 + n(q * 2.2 + k.y * 3.0) * 0.6 + n(q * 5.0 - k.y) * 0.35)); float a = mix(s * s, cloud, k.x) * col.a; gl_FragColor = vec4(col.rgb * a, a * k.x); }`,
    });
    this.mesh = new THREE.InstancedMesh(g, m, max); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 5;
  }
  add(p: Puff): void { if (this.live.length < this.max) this.live.push({ ...p, at: p.at.clone(), v: p.v.clone(), age: 0, spin: Math.random() * 6.28 }); }
  clear(): void { this.live = []; }
  update(dt: number): void {
    this.live = this.live.filter((p) => (p.age += dt) < p.life);
    this.live.forEach((p, i) => {
      p.v.y -= (p.gravity ?? 0) * dt; p.v.multiplyScalar(Math.exp(-(p.drag ?? 0) * dt)); p.at.addScaledVector(p.v, dt); if (p.at.y < 0.03 && p.gravity) { p.at.y = 0.03; p.v.set(0, 0, 0); }
      const t = p.age / p.life, fade = Math.min(1, t * 6) * (1 - t * t);
      this.a.setXYZW(i, p.at.x, p.at.y, p.at.z, p.size[0] + (p.size[1] - p.size[0]) * t); this.b.setXYZW(i, p.color.r, p.color.g, p.color.b, p.alpha * fade); this.c.setXYZW(i, p.cover, p.spin + p.age * 0.2 * p.cover, p.stretch ?? 1, 0);
    });
    this.mesh.count = this.live.length; this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true;
  }
}
export const rand = (a: number, b: number): number => a + Math.random() * (b - a);
export const vec = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
