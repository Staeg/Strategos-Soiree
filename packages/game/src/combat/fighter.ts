import * as THREE from 'three';
import { surface, type Surface } from '../stage/surface.ts';

/** Turns in degrees about the model's own axes: x its left, y up, z the way it faces. `at` shifts the whole body. */
export type Pose = Record<string, [number, number, number]>;
/** [seconds, pose, easing into it] */
export type Clip = [number, Pose, ('in' | 'out' | 'both')?][];

/**
 * Moves are tables of poses rather than downloaded animation: every hero
 * shares one skeleton, so a move costs a few hundred bytes and fits them all.
 */
export const MOVES = {
  chop: [
    [0.34, { at: [0, 0.05, 0.25], spine: [-10, 28, 0], chest: [-6, 14, 0], armR: [-128, 0, -18], foreR: [-22, 0, 0], handR: [108, 0, 0], armL: [-10, 0, 30], hem: [6, 0, 0], head: [6, -20, 0] }, 'both'],
    [0.50, { at: [0, -0.06, 1.75], spine: [26, -26, 0], chest: [14, -16, 0], armR: [-62, 0, 6], foreR: [-8, 0, 0], handR: [166, 0, 0], armL: [30, 0, 46], hem: [-16, 0, 0], head: [-14, 16, 0] }, 'in'],
    [0.72, { at: [0, -0.04, 1.7], spine: [28, -28, 0], chest: [14, -16, 0], armR: [-58, 0, 6], handR: [168, 0, 0], armL: [26, 0, 40], hem: [-6, 0, 0], head: [-14, 16, 0] }, 'out'],
    [1.25, {}, 'both'],
  ],
  volley: [
    [0.42, { at: [0, 0, 0.35], prop: [7, 0, 0], spine: [-6, 0, 0], head: [10, 0, 0], hem: [32, 0, 0] }, 'both'],
    [0.48, { at: [0, 0.10, -0.30], prop: [-15, 0, 0], hips: [-9, 0, 0], spine: [14, 0, 0], head: [-12, 0, 0], hem: [-28, 0, 0] }, 'in'],
    [0.80, { at: [0, 0, -0.55], prop: [4, 0, 0], hips: [3, 0, 0], spine: [-4, 0, 0], hem: [-52, 0, 0] }, 'out'],
    [1.35, {}, 'both'],
  ],
  struck: [
    [0.07, { at: [0, 0.02, -0.40], spine: [-22, 18, 0], chest: [-12, 10, 0], head: [22, 14, 0], armL: [-22, 0, 48], armR: [-12, 0, -26], hem: [14, 0, 0], hips: [-4, 0, 0] }, 'in'],
    [0.26, { at: [0, -0.02, -0.60], spine: [12, 6, 0], head: [-10, 4, 0], armL: [8, 0, 14], hem: [-8, 0, 0] }, 'out'],
    [0.75, {}, 'both'],
  ],
} satisfies Record<string, Clip>;
export type Move = keyof typeof MOVES;

const EASE = { in: (t: number) => t * t * t, out: (t: number) => 1 - (1 - t) ** 3, both: (t: number) => t * t * (3 - 2 * t) };
const D = Math.PI / 180;

export class Fighter {
  readonly root = new THREE.Group();
  readonly mat: Surface;
  private readonly bones = new Map<string, { bone: THREE.Bone; rest: THREE.Quaternion; world: THREE.Quaternion; back: THREE.Quaternion }>();
  private move: { clip: Clip; t: number } | null = null;
  private from: Pose = {};
  private now: Pose = {};
  private readonly e = new THREE.Euler(); private readonly q = new THREE.Quaternion();

  constructor(readonly name: string, model: THREE.Group, side: 0 | 1) {
    this.mat = surface(); this.mat.own.uTeam.value = side;
    this.root.add(model); model.updateMatrixWorld(true);
    model.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) { const m = o as THREE.SkinnedMesh; m.material = this.mat; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; }
      if ((o as THREE.Bone).isBone) { const parent = o.parent!.getWorldQuaternion(new THREE.Quaternion()); this.bones.set(o.name, { bone: o as THREE.Bone, rest: o.quaternion.clone(), world: parent, back: parent.clone().invert() }); }
    });
  }
  play(m: Move): void { this.from = this.now; this.move = { clip: MOVES[m], t: 0 }; }
  get idle(): boolean { return !this.move; }

  update(dt: number, time: number): void {
    this.now = this.sample(dt);
    const p = this.now, b = Math.sin(time * 1.7 + this.root.position.x), slow = Math.sin(time * 0.8 + this.root.position.x);
    const life: Pose = { spine: [b * 0.9, slow * 1.6, 0], chest: [b * 0.8, 0, 0], head: [-b * 1.2, slow * 3, slow * 1.2], armL: [b * 1.5, 0, 1.5 * b], armR: [b * 1.2, 0, -1.2 * b], hem: [slow * 1.8, 0, b * 1.4], hips: [0, 0, slow * 0.5] };
    for (const [name, o] of this.bones) {
      const a = p[name], l = life[name]; const wheel = name === 'hem' && this.name === 'reliquary';
      this.e.set(((a?.[0] ?? 0) + (wheel ? 0 : l?.[0] ?? 0)) * D, ((a?.[1] ?? 0) + (wheel ? 0 : l?.[1] ?? 0)) * D, ((a?.[2] ?? 0) + (wheel ? 0 : l?.[2] ?? 0)) * D);
      // The turn is given in the model's axes; carry it into the parent bone's.
      this.q.setFromEuler(this.e); o.bone.quaternion.copy(o.back).multiply(this.q).multiply(o.world).multiply(o.rest);
    }
    const at = p.at ?? [0, 0, 0]; const model = this.root.children[0]!; model.position.set(at[0], at[1], at[2]);
    this.mat.own.uFlash.value *= Math.exp(-dt * 14);
  }

  private sample(dt: number): Pose {
    const m = this.move; if (!m) return {};
    m.t += dt; let t0 = 0, prev = this.from;
    for (const [t, pose, ease] of m.clip) {
      if (m.t < t) { const k = EASE[ease ?? 'both']((m.t - t0) / (t - t0)); const out: Pose = {}; for (const b of new Set([...Object.keys(prev), ...Object.keys(pose)])) { const x = prev[b] ?? [0, 0, 0], y = pose[b] ?? [0, 0, 0]; out[b] = [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k]; } return out; }
      t0 = t; prev = pose;
    }
    this.move = null; return {};
  }
  /** A point on the fighter, in the arena. */
  point(x: number, y: number, z: number): THREE.Vector3 { this.root.updateMatrixWorld(); return this.root.children[0]!.localToWorld(new THREE.Vector3(x, y, z)); }
}
