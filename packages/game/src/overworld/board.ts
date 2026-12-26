import * as THREE from 'three';
import { environment } from '../stage/env.ts';
import { meshIn, pack, type Pack } from '../stage/packs.ts';
import { Particles, rand, vec } from '../stage/particles.ts';
import { FOG_N, shared, surface, type Surface } from '../stage/surface.ts';
import type { Place } from '../stage/stage.ts';
import type { Grade } from '../stage/post.ts';

export const cellAt = (q: number, r: number): THREE.Vector3 => vec(17.3205 * (q + r / 2), 0, 15 * r);
/** The contested cell just past our tower, where the sample fight breaks out. */
export const BATTLE = cellAt(1, -1);
const ALONG = vec(0.5, 0, -0.8660254);
const ACROSS = vec(0.8660254, 0, 0.5);
const LIVERY = [new THREE.Color(0.05, 0.50, 0.46), new THREE.Color(0.75, 0.065, 0.12)] as const;

export type Pick = 'duchess' | 'reliquary' | null;

export class Board implements Place {
  readonly scene = new THREE.Scene();
  readonly grade: Grade = { exposure: 1.02, saturation: 1.0, contrast: 1.16, bloom: 0.10, vignette: 0.42, grain: 0.018, tilt: 0.85, shadows: new THREE.Color(0.93, 0.97, 1.10), lights: new THREE.Color(1.05, 1.0, 0.92) };
  readonly heroes: Record<'duchess' | 'reliquary', THREE.Object3D> = { duchess: new THREE.Group(), reliquary: new THREE.Group() };
  selected: Pick = null;
  private readonly seen = new Float32Array(FOG_N * FOG_N);
  private readonly want = new Float32Array(FOG_N * FOG_N);
  private readonly fog = new THREE.DataTexture(this.seen, FOG_N, FOG_N, THREE.RedFormat, THREE.FloatType);
  private readonly puffs = new Particles(420);
  private readonly chimneys: THREE.Vector3[] = [];
  private minions!: THREE.InstancedMesh;
  private readonly tram: THREE.Mesh;
  private readonly halo: THREE.Mesh;
  private readonly mat: Surface = surface({ mapped: true });

  static async load(r: THREE.WebGLRenderer, shadow: number): Promise<Board> {
    const [env, board, d, b] = await Promise.all([environment(r, 'board'), pack('board.glb'), pack('duchess-small.glb'), pack('reliquary-small.glb')]);
    performance.mark('board-parsed');
    return new Board(env, shadow, board, d, b);
  }

  private constructor(env: THREE.Texture, shadow: number, p: Pack, d: Pack, b: Pack) {
    const s = this.scene; s.background = new THREE.Color(0.055, 0.045, 0.04); s.fog = new THREE.Fog(new THREE.Color(0.20, 0.13, 0.085), 95, 190);
    s.environment = env; s.environmentIntensity = 0.55;
    const sun = new THREE.DirectionalLight(0xffa552, 5.2); sun.position.set(48, 38, -26); sun.target.position.set(4, 0, -8); sun.castShadow = true;
    sun.shadow.mapSize.setScalar(shadow); Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 46, bottom: -46, near: 5, far: 140 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.12; sun.shadow.radius = 3;
    s.add(sun, sun.target, new THREE.HemisphereLight(0x7f9ce0, 0x4a2a14, 0.95));

    this.fog.minFilter = this.fog.magFilter = THREE.NearestFilter; shared.uSeen.value = this.fog;
    // Single things are drawn as crowds of one, so they share the crowds' shaders.
    const one = (name: string) => { const m = new THREE.InstancedMesh(p.get(name).geometry, this.mat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.frustumCulled = false; return m; };
    const ground = one('board'); ground.receiveShadow = ground.castShadow = true; s.add(ground);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = vec(0, 1, 0);
    const near = (c: number[]) => Math.hypot(c[0]!, c[1]!) < 44;
    for (const [name, all] of Object.entries(p.notes as Record<string, number[][]>)) for (const list of [all.filter(near), all.filter((c) => !near(c))]) {
      if (!list.length) continue;
      const m = new THREE.InstancedMesh(p.get(name).geometry, this.mat, list.length); m.castShadow = m.receiveShadow = near(list[0]!);
      list.forEach(([x, y, z, turn, k, r1, g1, b1], i) => { m.setMatrixAt(i, M.compose(vec(x!, z!, -y!), Q.setFromAxisAngle(up, turn!), vec(k!, k!, k!))); m.setColorAt(i, new THREE.Color(r1!, g1!, b1!)); if (name.startsWith('house') && Math.abs(x!) < 40 && Math.abs(y!) < 34 && i % 2 === 0) this.chimneys.push(vec(x!, 6.4 * k!, -y!)); });
      s.add(m);
    }
    this.minions = new THREE.InstancedMesh(p.get('minion').geometry, this.mat, 26); this.minions.castShadow = true; this.minions.frustumCulled = false; s.add(this.minions);
    for (let i = 0; i < 26; i++) this.minions.setColorAt(i, new THREE.Color().copy(LIVERY[i < 14 ? 0 : 1]).convertLinearToSRGB());
    this.tram = one('tram'); this.tram.castShadow = true; s.add(this.tram);
    for (const [k, g, side] of [['duchess', d, 0], ['reliquary', b, 1]] as const) {
      const m = meshIn(g.scene) as THREE.SkinnedMesh; const mat = surface({ mapped: true }); mat.own.uTeam.value = side; m.material = mat; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
      const h = this.heroes[k]; h.add(g.scene); h.scale.setScalar(2.15); h.position.copy(BATTLE).addScaledVector(ACROSS, side ? 2.6 : -2.2).addScaledVector(ALONG, side ? 3.4 : -3.2); h.position.y = 0.12; h.rotation.y = side ? 0.05 : 0.75; s.add(h);
    }
    this.halo = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.45, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.9, 0.7), transparent: true, opacity: 0, depthWrite: false })); s.add(this.halo);
    s.add(this.puffs.mesh);
    for (const [q, rr] of [[-2, 2], [-1, 1], [0, 0], [1, -1], [-1, 0], [0, 1], [0, -1], [1, 0], [-2, 1], [-1, 2], [-1, -1], [1, 1], [0, 2], [-2, 0]] as const) this.see(q, rr, 1);
    this.seen.set(this.want); this.fog.needsUpdate = true;
    for (let i = 0; i < 40; i++) this.update(0.2, i * 0.2 - 8);
    performance.mark('board-built');
  }

  see(q: number, r: number, k: number): void { this.want[(r + 8) * FOG_N + q + 8] = k; }
  seenNow(q: number, r: number): boolean { return this.want[(r + 8) * FOG_N + q + 8]! > 0.5; }

  private spit = 0;
  private readonly m4 = new THREE.Matrix4();
  private readonly qt = new THREE.Quaternion();
  update(dt: number, time: number): void {
    let moved = false;
    for (let i = 0; i < this.seen.length; i++) if (this.seen[i] !== this.want[i]) { const d = this.want[i]! - this.seen[i]!; this.seen[i] = Math.abs(d) < 0.01 ? this.want[i]! : this.seen[i]! + Math.sign(d) * Math.min(Math.abs(d), dt * 0.8); moved = true; }
    if (moved) this.fog.needsUpdate = true;
    // The two waves meet on the contested cell, and jostle.
    for (let i = 0; i < 26; i++) {
      const side = i < 14 ? 0 : 1, k = side ? i - 14 : i, file = (k % 4) - 1.5, rank = Math.floor(k / 4); const step = Math.sin(time * 7 + i * 1.7);
      const p = BATTLE.clone().addScaledVector(ALONG, side ? 1.2 + rank * 1.25 : -0.7 - rank * 1.25).addScaledVector(ACROSS, file * 1.15 + (side ? -0.6 : 0.5));
      if (rank === 0) p.addScaledVector(ALONG, (side ? -1 : 1) * 0.22 * Math.max(0, Math.sin(time * 5 + i * 2.1)));
      p.y = 0.12 + Math.abs(step) * 0.10; this.qt.setFromEuler(new THREE.Euler(0, side ? -0.5236 : Math.PI - 0.5236, step * 0.08));
      this.minions.setMatrixAt(i, this.m4.compose(p, this.qt, vec(1.25, 1.25, 1.25)));
    }
    this.minions.instanceMatrix.needsUpdate = true;
    const run = ((time * 0.045) % 1 + 1) % 1; this.tram.position.copy(cellAt(-2, 2)).addScaledVector(ALONG, -7 + run * 23).addScaledVector(ACROSS, -1.75); this.tram.position.y = 0.16; this.tram.rotation.y = Math.PI / 3; this.tram.scale.setScalar(Math.min(1, run * 14, (1 - run) * 14) * 1.05 + 0.001);
    this.spit += dt * 14;
    while (this.spit > 1) {
      this.spit--; const c = this.chimneys[Math.floor(Math.random() * this.chimneys.length)]!; const g = rand(0.16, 0.26);
      this.puffs.add({ at: c, v: vec(rand(0.5, 0.9), rand(0.9, 1.4), rand(-0.2, 0.2)), life: rand(4, 7), size: [0.5, 3.4], color: new THREE.Color(g * 1.25, g, g * 0.86), cover: 1, alpha: 0.34 });
    }
    this.puffs.update(dt);
    this.heroes.duchess.position.y = 0.12 + Math.sin(time * 1.6) * 0.05; this.heroes.duchess.rotation.z = Math.sin(time * 0.9) * 0.02;
    const h = this.selected && this.heroes[this.selected]; const mat = this.halo.material as THREE.MeshBasicMaterial; mat.opacity += ((h ? 0.9 : 0) - mat.opacity) * Math.min(1, dt * 10); if (h) this.halo.position.set(h.position.x, 0.32, h.position.z);
  }

  pick(ray: THREE.Raycaster): Pick {
    let best: Pick = null, near = 2.4;
    for (const k of ['duchess', 'reliquary'] as const) { const d = ray.ray.distanceToPoint(this.heroes[k].position.clone().setY(2.6)); if (d < near) { near = d; best = k; } }
    return best;
  }
}
