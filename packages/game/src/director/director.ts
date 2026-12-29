import * as THREE from 'three';
import type { Arena } from '../combat/arena.ts';
import type { Fighter } from '../combat/fighter.ts';
import { BATTLE, type Board, type Pick } from '../overworld/board.ts';
import { rand, vec } from '../stage/particles.ts';
import { lerpGrade } from '../stage/post.ts';
import type { Stage } from '../stage/stage.ts';
import { ui } from '../ui/hud.tsx';

interface Shot { eye: THREE.Vector3; look: THREE.Vector3; fov: number }
const shot = (eye: THREE.Vector3, look: THREE.Vector3, fov: number): Shot => ({ eye, look, fov });
const mix = (a: Shot, b: Shot, t: number): Shot => shot(a.eye.clone().lerp(b.eye, t), a.look.clone().lerp(b.look, t), a.fov + (b.fov - a.fov) * t);
const smooth = (t: number) => t * t * (3 - 2 * t);
const DIVE = 2.3, RISE = 1.7;

/** Where the board gives way to the hall: the same view of the fight's hex, in each place's own units. */
const GATE = { eye: vec(4.2, 8.2, 10.2), look: vec(0, 1.2, 0) };
const FIGHT = shot(vec(0.7, 1.35, 7.7), vec(0.05, 1.50, -0.6), 35);

type Beat = [at: number, run: () => void];

/**
 * Runs the camera and the timing. In the finished game it turns the sim's
 * events into beats and holds the next step until the current one has been
 * seen; the sample plays one scripted exchange through the same beats.
 */
export class Director {
  private mode: 'board' | 'dive' | 'fight' | 'rise' = 'board';
  private t = 0;
  private arena: Arena | null = null;
  private beats: Beat[] = [];
  private clock = 0;
  private shake = 0; private punch = 0;
  private stop = 0;
  private aim = vec(1.5, 0, -5.5); private dist = 60;
  private intro = 1;
  private angle: Shot = FIGHT; private angleTo: Shot = FIGHT;
  constructor(private readonly stage: Stage, readonly board: Board) {}

  get onBoard(): boolean { return this.mode === 'board'; }
  home(): void { this.apply(this.over()); this.stage.post.grade(this.board.grade); }
  arrive(): void { this.intro = 0; }
  /** Draws the hall once, unseen, so its first real frame costs nothing. */
  rehearse(a: Arena): void {
    const s = this.stage; const was = s.place; const keep = this.now(); this.apply(FIGHT); a.before?.(s.r, s.cam); s.r.setRenderTarget(s.post.scene); s.r.render(a.scene, s.cam); s.r.setRenderTarget(null); s.place = was; this.apply(keep); this.arena = a;
  }
  select(p: Pick): void { this.board.selected = p; ui.setSelected(p); }
  pan(dx: number, dy: number): void { const k = this.dist * 0.0011; this.aim.x = THREE.MathUtils.clamp(this.aim.x - dx * k, -26, 30); this.aim.z = THREE.MathUtils.clamp(this.aim.z - dy * k * 1.3, -30, 24); }
  zoom(d: number): void { this.dist = THREE.MathUtils.clamp(this.dist * Math.exp(d * 0.0011), 26, 84); }

  private over(): Shot {
    const k = this.dist, lean = THREE.MathUtils.mapLinear(k, 26, 84, 0.62, 0.92), i = 1 - (1 - this.intro) ** 3; const d = k * (1.35 - 0.35 * i);
    return shot(this.aim.clone().add(vec(-0.10 * d, Math.sin(lean) * d, Math.cos(lean) * d)), this.aim.clone(), 32);
  }
  private now(): Shot { const c = this.stage.cam; const f = vec(0, 0, -1).applyQuaternion(c.quaternion); return shot(c.position.clone(), c.position.clone().addScaledVector(f, 10), c.fov); }
  private apply(s: Shot): void {
    const c = this.stage.cam; c.position.copy(s.eye); c.fov = s.fov; c.lookAt(s.look);
    if (this.shake > 0.001) { c.position.add(vec(rand(-1, 1), rand(-1, 1), 0).multiplyScalar(this.shake * 0.12)); c.rotateZ(rand(-1, 1) * this.shake * 0.012); }
    c.updateProjectionMatrix();
  }

  dive(): void {
    if (this.mode !== 'board') return;
    if (!this.arena) { this.select(null); this.skirmish(); return; }
    // An open hero page fades with the rest and is closed out of sight, on the way back up.
    this.board.selected = null; this.mode = 'dive'; this.t = 0; ui.setView('between'); performance.mark('dive');
  }
  rise(): void { if (this.mode === 'fight' && !this.beats.length) { this.mode = 'rise'; this.t = 0; this.select(null); ui.setView('between'); } }

  update(real: number): void {
    // A heavy blow holds the world still for a moment.
    this.stop = Math.max(0, this.stop - real); const dt = this.stop > 0 ? 0 : real;
    this.shake *= Math.exp(-real * 9); this.punch *= Math.exp(-real * 7); this.intro = Math.min(1, this.intro + real / 1.8);
    this.clock += dt; while (this.beats.length && this.beats[0]![0] <= this.clock) this.beats.shift()![1]();
    const u = this.stage.post.final.uniforms; u.punch!.value = this.punch;
    if (this.mode === 'board') { this.apply(this.over()); this.stage.place = this.board; u.smoke!.value = 0; return; }
    const arena = this.arena!;
    if (this.mode === 'fight') { this.angle = mix(this.angle, this.angleTo, 1 - Math.exp(-real * 4.5)); const w = this.stage.time; this.apply(shot(this.angle.eye.clone().add(vec(Math.sin(w * 0.31) * 0.22, Math.sin(w * 0.43) * 0.06, 0)), this.angle.look, this.angle.fov)); return; }

    this.t += real / (this.mode === 'dive' ? DIVE : RISE);
    const t = Math.min(1, this.mode === 'dive' ? this.t : 1 - this.t);
    const HALF = 0.5; const inside = t >= HALF;
    if (!inside) {
      const k = (t / HALF); const e = k * k * (1.6 - 0.6 * k);
      this.apply(mix(this.over(), shot(BATTLE.clone().add(GATE.eye), BATTLE.clone().add(GATE.look), 34), e)); this.stage.place = this.board;
    } else {
      const k = (t - HALF) / (1 - HALF); this.angle = this.angleTo = FIGHT;
      this.apply(mix(shot(GATE.eye, GATE.look, 34), FIGHT, 1 - (1 - k) ** 2.6)); this.stage.place = arena;
    }
    u.smoke!.value = THREE.MathUtils.clamp(1.25 - Math.abs(t - HALF) / 0.17, 0, 1); u.punch!.value = 0.8 * Math.max(0, 1 - Math.abs(t - HALF) / 0.4);
    this.stage.post.grade(lerpGrade(this.board.grade, arena.grade, smooth(THREE.MathUtils.clamp((t - 0.3) / 0.4, 0, 1))));
    if (this.t >= 1) {
      u.smoke!.value = 0;
      if (this.mode === 'dive') { this.mode = 'fight'; ui.setView('fight'); performance.mark('landed'); this.meet(); }
      else { this.mode = 'board'; this.stage.post.grade(this.board.grade); ui.setView('board'); }
    }
  }

  private script(beats: Beat[]): void { this.clock = 0; this.beats = beats; }
  private at(p: THREE.Vector3): { x: number; y: number } { const q = p.clone().project(this.stage.cam); return { x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight }; }
  private hurt(who: 'left' | 'right', amount: number, p: THREE.Vector3): void { ui.hit(who, amount, this.at(p)); }

  /** Each of them, close to, before anybody is hit. */
  private meet(): void {
    const a = this.arena!; const near = (f: Fighter, eye: [number, number, number], look: [number, number, number], fov: number) => shot(f.point(...eye), f.point(...look), fov);
    const cut = (s: Shot, to: Shot) => () => { this.angle = s; this.angleTo = to; };
    ui.setBusy(true);
    this.script([
      [0.25, cut(near(a.left, [1.25, 1.55, 2.1], [0, 1.72, 0], 30), near(a.left, [0.55, 1.95, 1.75], [0, 1.95, 0], 27))],
      [2.05, cut(near(a.right, [-1.5, 1.5, 2.3], [0, 1.75, 0.2], 34), near(a.right, [-0.6, 2.0, 2.0], [0, 2.02, 0.3], 28))],
      [3.85, () => { this.angle = this.angleTo = FIGHT; this.beats = []; this.exchange(0.6); }],
    ]);
  }

  /** The Duchess strikes, the Reliquary answers. */
  exchange(d = 0): void {
    const a = this.arena; if (!a || this.mode !== 'fight' || this.beats.length) return;
    ui.setBusy(true);
    const cut = (s: Shot) => () => { this.angleTo = s; };
    this.script([
      [d, () => { a.left.play('chop'); ui.say('Gutter'); }], [d + 0.02, cut(shot(vec(-0.4, 1.2, 6.6), vec(0.5, 1.5, -0.4), 35))],
      [d + 0.49, () => { const p = a.right.point(-0.1, 1.25, 0.75); a.right.play('struck'); a.sparks(p, 1, 80); a.flash.position.copy(p).add(vec(0, 0.4, 0.8)); a.flash.intensity = 60; a.right.mat.own.uFlash.value = 0.55; this.stop = 0.085; this.shake = 1; this.punch = 0.7; this.hurt('right', 173, p.add(vec(0, 0.7, 0))); }],
      [d + 1.5, cut(shot(vec(2.2, 1.35, 6.6), vec(-0.2, 1.45, -0.2), 36))],
      [d + 1.85, () => { a.right.play('volley'); ui.say('Grapeshot'); }],
      [d + 2.27, () => {
        const m = a.right.point(0, 1.42, 0.62), to = a.left.point(0, 1.3, 0); const dir = to.clone().sub(m).normalize(); a.smoke(m, dir); a.sparks(m, Math.sign(dir.x), 60);
        for (let i = 0; i < 16; i++) a.puffs.add({ at: m, v: dir.clone().multiplyScalar(26).add(vec(rand(-2, 2), rand(-1.5, 1.5), rand(-2, 2))), life: 0.14, size: [0.10, 0.08], color: new THREE.Color(8, 4, 1.4), cover: 0, alpha: 1 });
        a.flash.position.copy(m).add(vec(-0.3, 0.3, 0.8)); a.flash.intensity = 220; this.shake = 1.5; this.punch = 0.9;
      }],
      [d + 2.36, () => { const p = a.left.point(0, 1.35, 0.2); a.left.play('struck'); a.sparks(p, -1, 90, false); a.left.mat.own.uFlash.value = 0.5; this.stop = 0.06; this.hurt('left', 81, p.add(vec(0, 0.9, 0))); }],
      [d + 3.3, cut(FIGHT)], [d + 4.0, () => { ui.setBusy(false); }],
    ]);
  }

  /** A fight that starts before the hall has loaded is simply fought on the board. */
  private skirmish(): void {
    const { duchess: a, reliquary: b } = this.board.heroes; const [pa, pb] = [a.position.clone(), b.position.clone()]; const top = vec(0, 5, 0); ui.setBusy(true);
    this.script([[0.1, () => { a.position.lerp(pb, 0.45); }], [0.25, () => { this.shake = 2; this.hurt('right', 173, pb.clone().add(top)); }], [0.5, () => { a.position.copy(pa); }], [1.1, () => { this.shake = 3; this.hurt('left', 81, pa.clone().add(top)); }], [1.7, () => ui.setBusy(false)]]);
  }
}
