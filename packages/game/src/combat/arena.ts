import * as THREE from 'three';
import { environment } from '../stage/env.ts';
import { meshIn, pack } from '../stage/packs.ts';
import { Particles, rand, vec } from '../stage/particles.ts';
import type { Grade } from '../stage/post.ts';
import type { Place } from '../stage/stage.ts';
import { shared, surface } from '../stage/surface.ts';
import { Fighter } from './fighter.ts';

const DARK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); DARK.needsUpdate = true;
const FLAME = new THREE.Color(1, 0.48, 0.14);

export class Arena implements Place {
  readonly scene = new THREE.Scene();
  readonly grade: Grade = { exposure: 1.0, saturation: 0.62, contrast: 1.16, bloom: 0.15, vignette: 0.62, grain: 0.045, tilt: 0, shadows: new THREE.Color(0.86, 1.0, 1.06), lights: new THREE.Color(1.07, 0.985, 0.92) };
  readonly left: Fighter; readonly right: Fighter;
  readonly puffs = new Particles(700);
  private readonly mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  private readonly candle = new THREE.PointLight(0xff8a3c, 5, 9, 1.8);
  readonly flash = new THREE.PointLight(0xffb060, 0, 16, 1.6);

  static async load(r: THREE.WebGLRenderer, shadow: number, mirror: () => number): Promise<Arena> {
    const [env, a, d, b] = await Promise.all([environment(r, 'arena', 'low'), pack('arena.glb', 'low'), pack('duchess.glb', 'low'), pack('reliquary.glb', 'low')]);
    return new Arena(env, shadow, mirror, meshIn(a.scene), d.scene, b.scene);
  }
  private constructor(env: THREE.Texture, shadow: number, private readonly mirrorScale: () => number, hall: THREE.Mesh, d: THREE.Group, b: THREE.Group) {
    const s = this.scene; s.background = new THREE.Color(0.006, 0.011, 0.013); s.fog = new THREE.FogExp2(new THREE.Color(0.030, 0.050, 0.052), 0.026);
    s.environment = env; s.environmentIntensity = 0.75;
    const mat = surface({ baked: 0.8, mirror: true }); hall.material = mat; hall.receiveShadow = true; s.add(hall);
    const key = new THREE.SpotLight(0xffd2a0, 150, 34, 0.42, 0.7, 1.7); key.position.set(-5, 11, 8); key.target.position.set(0, 0.8, 0); key.castShadow = true; key.shadow.mapSize.setScalar(shadow); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.camera.near = 4; key.shadow.camera.far = 24;
    const rimA = new THREE.DirectionalLight(0x5fc6d8, 2.4); rimA.position.set(-7, 5, -8); const rimB = new THREE.DirectionalLight(0xff9a50, 1.7); rimB.position.set(6, 6, -9);
    s.add(key, key.target, rimA, rimB, new THREE.HemisphereLight(0x4a6c78, 0x1c120c, 0.30), this.candle, this.flash);
    this.left = new Fighter('duchess', d, 0); this.right = new Fighter('reliquary', b, 1);
    this.left.root.position.set(-2.25, 0, 0.25); this.left.root.rotation.y = 1.12; this.right.root.position.set(2.35, 0, -0.35); this.right.root.rotation.y = -1.05; this.right.root.scale.setScalar(1.06);
    s.add(this.left.root, this.right.root, this.shafts(), this.puffs.mesh);
    for (let i = 0; i < 90; i++) this.update(0.1, i * 0.1 - 9);
  }

  private shafts(): THREE.Mesh {
    const pos: number[] = [], uv: number[] = [];
    const slab = (a: number, w: number, len: number, col: number) => { const c = Math.cos(a), n = Math.sin(a); for (let k = 0; k < 3; k++) { const o = (k - 1) * 1.15; const p = (u: number, v: number) => { const R = 13.9 - v * len; pos.push(c * R - n * (u * w + o) * (1 + v * 0.35), 7.2 - v * 7.0, -(n * R + c * (u * w + o) * (1 + v * 0.35))); uv.push(u + 0.5, v + col * 2); }; p(-0.5, 0); p(0.5, 0); p(0.5, 1); p(-0.5, 0); p(0.5, 1); p(-0.5, 1); } };
    for (const [d, w, l] of [[42, 1.0, 8], [66, 0.9, 8], [114, 0.9, 8], [138, 1.0, 8]] as const) slab(d * Math.PI / 180, w, l, 0); slab(Math.PI / 2, 2.6, 9.5, 1);
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime },
      vertexShader: 'varying vec2 q; varying vec3 w; void main() { q = uv; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 q; varying vec3 w; uniform float uTime; void main() { float warm = step(1.5, q.y); float v = q.y - warm * 2.0; float a = smoothstep(0.0, 0.4, q.x) * smoothstep(1.0, 0.6, q.x) * smoothstep(0.0, 0.06, v) * pow(max(0.0, 1.0 - v), 1.4); a *= 0.75 + 0.25 * sin(w.x * 1.7 + w.y * 0.6 + uTime * 0.35); gl_FragColor = vec4(mix(vec3(0.05, 0.24, 0.29), vec3(0.34, 0.16, 0.05), warm) * a * 0.9, 1.0); }' }));
    m.frustumCulled = false; return m;
  }

  private ash = 0;
  update(dt: number, time: number): void {
    this.left.update(dt, time); this.right.update(dt, time);
    const f = this.left.point(0, 2.25, 0); this.candle.position.copy(f).add(vec(0, 0.15, 0.7)); this.candle.intensity = 4.6 + Math.sin(time * 13) * 0.6 + Math.sin(time * 31) * 0.4;
    this.flash.intensity *= Math.exp(-dt * 11);
    this.ash += dt * 26;
    while (this.ash > 1) {
      this.ash--;
      this.puffs.add({ at: vec(rand(-9, 9), rand(0, 7), rand(-8, 6)), v: vec(rand(-0.25, 0.1), rand(-0.28, -0.06), rand(-0.1, 0.1)), life: rand(4, 8), size: [0.030, 0.022], color: new THREE.Color(0.62, 0.60, 0.54), cover: 0.8, alpha: 0.75, stretch: 1.6 });
      if (Math.random() < 0.35) this.puffs.add({ at: f.clone().add(vec(rand(-0.06, 0.06), rand(0, 0.3), 0)), v: vec(rand(-0.1, 0.1), rand(0.5, 1.1), rand(-0.1, 0.1)), life: rand(0.7, 1.6), size: [0.028, 0.006], color: new THREE.Color(3, 1.1, 0.25), cover: 0, alpha: 1 });
      if (Math.random() < 0.30) this.puffs.add({ at: this.right.point(0, 1.42, 0.62), v: vec(rand(-0.08, 0.08), rand(0.25, 0.5), rand(-0.05, 0.05)), life: rand(1.8, 3), size: [0.10, 0.7], color: new THREE.Color(0.30, 0.30, 0.28), cover: 1, alpha: 0.16 });
    }
    this.puffs.update(dt);
  }

  /** The hall upside down, seen from the same camera, is exactly what the wet floor shows. */
  before(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera): void {
    const k = this.mirrorScale(); if (!k) { shared.uMirror.value = DARK; return; }
    const w = Math.max(4, Math.floor(shared.uScreen.value.x * k)), h = Math.max(4, Math.floor(shared.uScreen.value.y * k)); if (this.mirror.width !== w || this.mirror.height !== h) this.mirror.setSize(w, h);
    const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; shared.uMirror.value = DARK; shared.uFlip.value = 1; this.scene.scale.y = -1; this.scene.updateMatrixWorld(true);
    r.setRenderTarget(this.mirror); r.clear(); r.render(this.scene, cam);
    this.scene.scale.y = 1; this.scene.updateMatrixWorld(true); shared.uFlip.value = 0; shared.uMirror.value = this.mirror.texture; r.shadowMap.autoUpdate = auto;
  }

  sparks(at: THREE.Vector3, dir: number, n: number, hot = true): void {
    for (let i = 0; i < n; i++) this.puffs.add({ at, v: vec(dir * rand(0.5, 6) + rand(-1.5, 1.5), rand(0.5, 5.5), rand(-2.5, 3)), life: rand(0.35, 1.0), size: [hot ? 0.055 : 0.09, 0.012], color: hot ? new THREE.Color(5, 2.2, 0.6) : new THREE.Color(0.85, 0.74, 0.52), cover: hot ? 0 : 1, alpha: 1, gravity: 9, drag: 1.4 });
    this.puffs.add({ at, v: vec(0, 0, 0), life: 0.16, size: [0.6, 2.6], color: FLAME.clone().multiplyScalar(4), cover: 0, alpha: 0.8 });
  }
  smoke(at: THREE.Vector3, dir: THREE.Vector3): void {
    for (let i = 0; i < 26; i++) { const g = rand(0.10, 0.28); this.puffs.add({ at, v: dir.clone().multiplyScalar(rand(0.5, 5)).add(vec(rand(-0.7, 0.7), rand(-0.4, 0.9), rand(-0.7, 0.7))), life: rand(0.9, 2.4), size: [0.3, rand(1.2, 2.4)], color: new THREE.Color(g * 1.1, g, g * 0.88), cover: 1, alpha: 0.5, drag: 3 }); }
  }
}
