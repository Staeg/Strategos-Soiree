import { hash } from './pen.ts';
import { chain, PRINT, shift, size, turn, view, type Camera, type Press } from './press.ts';
import { key } from './puppets.ts';
import type { Studio } from './studio.ts';
import { centre, HOME, morph, WALL, wall, type Who, World } from './world.ts';

type Mode = 'title' | 'board' | 'fall' | 'hall' | 'rise';
type V3 = [number, number, number];
const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const between = (a: Camera, b: Camera, t: number): Camera => ({ eye: lerp(a.eye, b.eye, t), look: lerp(a.look, b.look, t), fov: a.fov + (b.fov - a.fov) * t, roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * t });
/** Where the fight is watched from. */
const HOUSE: Camera = { eye: [0, 2.7, 10.6], look: [0, 2.2, 0], fov: 35 };
const ZOOM = 2.6, BACK = 2.0, SKY: Camera = { eye: [0, 0, 20], look: [0, 0, 0], fov: 40 };
export interface Page { mode(m: 'title' | 'board' | 'between' | 'hall'): void; pick(w: Who | null): void; tell(s: string): void; busy(b: boolean): void; hurt(w: Who, n: number): void }
interface Word { s: string; h: number; at: V3; t: number; life: number; tilt: number; jump: number }

export class Director {
  mode: Mode = 'title'; readonly world: World; picked: Who | null = null; ready = false; readonly mouse = { x: 0.5, y: 0.45, seen: false }; readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** 0 the map, 1 the fight. */
  k = 0; private leaving = -1; private clock = 0; private beats: [number, () => void][] = []; private aim: V3 = [0, 0, 1.0]; private dist = 32.5; private cam: Camera = HOUSE; private to: Camera = HOUSE; private shake = 0; private freeze = 0; private neg = 0; private words: Word[] = [];
  constructor(private readonly p: Press, private readonly s: Studio, private readonly page: Page) { this.world = new World(p, s); }

  private over(): Camera { const a = 0.80, d = this.dist; return { eye: [this.aim[0], Math.sin(a) * d, this.aim[2] + Math.cos(a) * d], look: this.aim, fov: 34 }; }
  pan(dx: number, dy: number): void { const k = this.dist * 0.0009; this.aim = [Math.min(10, Math.max(-10, this.aim[0] - dx * k)), 0, Math.min(10, Math.max(-9, this.aim[2] - dy * k * 1.35))]; }
  zoom(d: number): void { this.dist = Math.min(36, Math.max(11, this.dist * Math.exp(d * 0.0011))); }
  /** The point on the ground under the pointer. */
  private ground(c: Camera): [number, number] { const n = [c.look[0] - c.eye[0], c.look[1] - c.eye[1], c.look[2] - c.eye[2]] as V3, l = Math.hypot(...n), f = n.map((x) => x / l) as V3, k = Math.tan((c.fov * Math.PI) / 360), u = (this.mouse.x * 2 - 1) * k * (innerWidth / innerHeight), v = (1 - this.mouse.y * 2) * k; const up: V3 = [0, -f[2], f[1]]; const d: V3 = [f[0] + u, f[1] + up[1] * v, f[2] + up[2] * v]; const t = -c.eye[1] / Math.min(-0.05, d[1]); return [c.eye[0] + d[0] * t, c.eye[2] + d[2] * t]; }
  /** Heroes are taller than their cells, so they can be clicked by the body too. */
  private hero(): Who | null { for (const w of ['reliquary', 'duchess'] as const) { const [x, z] = centre(HOME[w]), [ax, ay] = this.p.project(x, 0, z + 0.4), [, by] = this.p.project(x, 3, z - 0.8); const y = this.mouse.y * innerHeight; if (y < ay + 6 && y > by && Math.abs(this.mouse.x * innerWidth - ax) < (ay - by) * 0.4) return w; } return null; }
  private cell(): number { const h = this.hero(); if (h) return HOME[h]; return this.world.under(...this.ground(this.over()))?.c ?? -1; }
  click(now: number): void { if (this.mode !== 'board') return; const c = this.cell(); if (c >= 0 && this.world.reveal(this.world.cells[c]!, now)) { this.page.tell(this.world.describe(c)); return; } this.select(c === HOME.duchess ? 'duchess' : c === HOME.reliquary ? 'reliquary' : null); }
  select(w: Who | null): void { this.picked = w; this.page.pick(w); }
  /** Something is moving that should not be interrupted by drawing. */
  get busy(): boolean { return this.mode === 'fall' || this.mode === 'rise' || (this.mode === 'title' && this.leaving >= 0); }
  enter(): void { if (this.mode === 'title' && this.leaving < 0) { this.leaving = 0; this.page.mode('between'); } }
  dive(): void { if (this.mode === 'board') { this.mode = 'fall'; this.select(null); this.world.pointer.c = -1; this.page.mode('between'); performance.mark('dive'); } }
  rise(): void { if (this.mode === 'hall' && !this.beats.length) { this.mode = 'rise'; this.page.mode('between'); } }
  private say(s: string, h: number, at: V3, tilt = 0, life = 1.1, jump = 0): void { this.words.push({ s, h, at, t: 0, life, tilt, jump }); }

  private script(b: [number, () => void][]): void { this.clock = 0; this.beats = b; }
  /** The Duchess strikes, the Reliquary answers. */
  exchange(d = 0.1): void {
    if (this.mode !== 'hall' || this.beats.length) return; this.page.busy(true); const h = this.world, L = World.DUCHESS, R = World.RELIQUARY; const go = (c: Partial<Camera>) => () => { this.to = { ...HOUSE, ...c }; };
    this.script([
      [d, () => { h.left = { act: 'strike', t: 0 }; }], [d, go({ eye: [-0.9, 2.7, 9.2], look: [-0.5, 2.4, 0], roll: 0.03 })],
      [d + 0.36, go({ eye: [0.9, 2.5, 8.6], look: [1.1, 2.3, 0], roll: -0.05 })],
      [d + 0.5, () => { h.right = { act: 'struck', t: 0 }; h.burst = { x: R[0] - 0.4, y: 3.0, t: 0 }; h.startle = 1; h.spray(['shot1', 'drop', 'shot0', 'feather', 'splat0', 'drop'], R[0] - 0.4, 3.0, 28, 1, { speed: 7, wide: 5.5, s: 0.8 }); this.slam(0.16, 1); this.say('Gutter', 50, [-0.5, 3.5, 2.0], 0.10, 1.0); this.say('173', 96, [R[0] - 0.1, 2.5, 2.4], -0.12, 1.15, 1); this.page.hurt('reliquary', 173); }],
      [d + 1.5, go({ eye: [0.8, 2.6, 9.8], look: [0.4, 2.3, 0], roll: 0.03 })], [d + 1.8, () => { h.right = { act: 'answer', t: 0 }; }],
      [d + 2.21, () => { const x = R[0] - 2.3, y = 1.9; h.spray(['smoke0', 'smoke1'], x, y, 9, -1, { speed: 5, wide: 1.1, fall: -1, vy: 0.3, s: 0.62, grow: 0.9, life: 1.0 }); h.spray(['shot0', 'shot1', 'shot2'], x, y, 24, -1, { speed: 20, wide: 0.42, fall: 3, vy: 1.6, s: 1.25, life: 0.55 }); h.burst = { x: x - 0.3, y, t: 0 }; this.shake = 1; h.startle = 1; this.say('Grapeshot', 48, [0.4, 3.6, 1.6], -0.06, 1.0); this.neg = 0.07; }],
      [d + 2.38, () => { h.left = { act: 'struck', t: 0 }; h.spray(['splat0', 'drop', 'feather'], L[0] + 0.3, 2.7, 22, -1, { speed: 7, wide: 4.5, s: 0.9 }); this.slam(0.12, 0.8); this.say('81', 96, [L[0] + 0.1, 2.5, 2.4], 0.12, 1.15, 1); this.page.hurt('duchess', 81); }],
      [d + 3.3, go({})], [d + 4.1, () => this.page.busy(false)],
    ]);
  }
  private slam(stop: number, k: number): void { this.freeze = stop; this.shake = 1.2 * k; this.neg = 0.13; }

  frame(now: number, real: number): void {
    const p = this.p, wd = this.world; p.resize(); const w0 = Math.floor(now * 12) / 12; p.tick = Math.floor(now * (this.still ? 0.4 : 8)) % 24; this.freeze = Math.max(0, this.freeze - real); const dt = this.freeze > 0 ? 0 : real; this.clock += dt; while (this.beats.length && this.beats[0]![0] <= this.clock) this.beats.shift()![1]();
    this.shake *= Math.exp(-real * 7); this.neg = Math.max(0, this.neg - real); for (const w of this.words) w.t += real; this.words = this.words.filter((w) => w.t < w.life);
    if (this.mode === 'title') { if (this.leaving >= 0 && this.ready) { this.leaving += real / 0.95; wd.wake(now); if (this.leaving >= 0.55) { this.mode = 'board'; this.page.mode('board'); performance.mark('playable'); } } if (this.leaving <= 0) { p.bend = null; p.cut = 0; p.begin(WALL, [0, 0, 0]); wall(p, this.s, w0, this.mouse, 0); p.print(PRINT); return; } }
    else if (this.leaving < 1) this.leaving += real / 0.95;
    if (this.mode === 'fall') { this.k = this.still ? 1 : Math.min(1, this.k + real / ZOOM); if (this.k >= 1) { this.mode = 'hall'; this.cam = this.to = HOUSE; this.page.mode('hall'); performance.mark('landed'); this.exchange(0.55); } } else if (this.mode === 'rise') { this.k = this.still ? 0 : Math.max(0, this.k - real / BACK); if (this.k <= 0) { this.mode = 'board'; this.page.mode('board'); } }
    let c: Camera = this.over();
    if (this.mode === 'hall') { this.cam = between(this.cam, this.to, 1 - Math.exp(-real * 4.2)); c = { ...this.cam, eye: [this.cam.eye[0] + (this.mouse.x - 0.5) * 0.5, this.cam.eye[1] - (this.mouse.y - 0.5) * 0.2, this.cam.eye[2]] }; } else if (this.k > 0) c = this.swoop(this.k);
    if (this.shake > 0.01 && !this.still) { const n = (i: number) => (hash(Math.floor(now * 24), i) - 0.5) * this.shake; c = { ...c, eye: [c.eye[0] + n(1) * 0.5, c.eye[1] + n(2) * 0.4, c.eye[2]], roll: (c.roll ?? 0) + n(3) * 0.06 }; }
    if (this.k === 0) { const [x, z] = this.mouse.seen ? this.ground(c) : [0, 3], q = wd.pointer; q.x += (x - q.x) * 0.2; q.z += (z - q.z) * 0.2; }
    p.begin(SKY, [1, 0, 0]); this.sky(w0); p.VP = view(c, innerWidth / innerHeight); if (this.mode === 'board') { const o = this.mouse.seen ? this.cell() : -1; if (o !== wd.pointer.c) { wd.pointer.c = o; if (o >= 0) this.page.tell(wd.describe(o)); } }
    wd.step(dt); wd.draw(w0, now, real, this.picked, morph(this.k)); this.hand(); if (this.leaving < 1) { p.VP = view(WALL, innerWidth / innerHeight); wall(p, this.s, w0, this.mouse, this.leaving); }
    p.print({ ...PRINT, negative: this.neg > 0 && !this.still ? 1 : 0, vignette: 0.45 * this.k, slip: 1 + this.shake * 2.4, shut: 0 });
  }
  /** One unbroken move, from above the map to a seat in front of the contested cell. The eye drops late, so the ground is seen to swell first. */
  private swoop(k: number): Camera { const a = this.over(), e = k * k * (3 - 2 * k), late = e ** 1.5; const c = between(a, HOUSE, e); const pitch = (q: Camera) => Math.atan2(q.eye[1] - q.look[1], q.eye[2] - q.look[2]), far = (q: Camera) => Math.hypot(q.eye[1] - q.look[1], q.eye[2] - q.look[2]); const t = pitch(a) + (pitch(HOUSE) - pitch(a)) * late, d = far(a) * (far(HOUSE) / far(a)) ** e; return { ...c, eye: [c.eye[0], c.look[1] + Math.sin(t) * d, c.look[2] + Math.cos(t) * d], roll: 0.05 * Math.sin(k * Math.PI) }; }
  /** What the estate is adrift in. */
  private sky(w: number): void { const p = this.p, z = 1 + 0.5 * this.k; p.cut = 0; p.bend = null; p.draw(this.s.get('orrery'), chain(turn(w * 0.012 + this.k * 0.5), size(0.98 * z)), { boil: 0.6 }); p.draw(this.s.get('moon'), chain(shift(9.6 * z, 4.5 * z), turn(0.03 * Math.sin(w * 0.5) - w * 0.02), size(0.56))); }

  /** Things the page shouts, in its own hand. */
  private hand(): void { for (const w of this.words) { const pop = key(w.t, [0, 1.7], [0.10, 0.92], [0.18, 1]); if (w.life - w.t < 0.14) continue; const m = chain(shift(w.at[0], w.at[1] + w.jump * Math.min(1, w.t * 2.4) * 0.55, w.at[2]), turn(w.tilt + 0.02 * Math.sin(Math.floor(w.t * 12) * 3)), size(pop)); const face = this.s.word(w.s, w.h), back = this.s.word(w.s, w.h, 'rgba(0,0,0,1)'); for (const [x, y] of [[-0.06, 0.05], [0.06, 0.05], [0.06, -0.06], [-0.06, -0.06], [0, 0.08], [0, -0.08], [0.085, 0], [-0.085, 0]] as const) this.p.draw(back, chain(m, shift(x, y))); if (w.jump) this.p.draw(this.s.word(w.s, w.h, 'rgba(0,255,0,1)'), chain(m, shift(0.04, -0.05))); this.p.draw(face, m); } }
}
