import { size, chain, shift, turn, PRINT, view, type Camera, type Press } from './press.ts';
import type { Studio } from './studio.ts';
import { key } from './puppets.ts';
import { bite, Estate, Hall, LENS, SEATS, type Who } from './world.ts';
import { hash } from './pen.ts';

type Mode = 'title' | 'board' | 'fall' | 'hall' | 'rise';
type V3 = [number, number, number];
const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cut = (a: Camera, b: Camera, t: number): Camera => ({ eye: lerp(a.eye, b.eye, t), look: lerp(a.look, b.look, t), fov: a.fov + (b.fov - a.fov) * t, roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * t });
const HOUSE: Camera = { eye: [0, 2.55, 11.2], look: [0, 2.42, 0], fov: 35 };
export interface Page { mode(m: 'title' | 'board' | 'between' | 'hall'): void; pick(w: Who | null): void; busy(b: boolean): void; hurt(w: Who, n: number): void }
interface Word { s: string; h: number; at: V3; t: number; life: number; tilt: number; jump: number }

export class Director {
  mode: Mode = 'title'; private t = 0; private clock = 0; private beats: [number, () => void][] = []; readonly estate: Estate; readonly hall: Hall; picked: Who | null = null;
  private aim: V3 = [0.2, 0, -1.0]; private dist = 22; private cam: Camera = HOUSE; private to: Camera = HOUSE; private shake = 0; private freeze = 0; private neg = 0; private words: Word[] = []; readonly mouse = { x: 0.5, y: 0.45, seen: false }; readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches; private leaving = -1; ready = false;
  constructor(private readonly p: Press, private readonly s: Studio, private readonly page: Page) { this.estate = new Estate(p, s); this.hall = new Hall(p, s); }

  private over(): Camera { const a = 0.66, d = this.dist; return { eye: [this.aim[0], Math.sin(a) * d, this.aim[2] + Math.cos(a) * d], look: this.aim, fov: 34 }; }
  pan(dx: number, dy: number): void { const k = this.dist * 0.0011; this.aim = [Math.min(8, Math.max(-8, this.aim[0] - dx * k)), 0, Math.min(5, Math.max(-6, this.aim[2] - dy * k * 1.35))]; }
  zoom(d: number): void { this.dist = Math.min(24, Math.max(9, this.dist * Math.exp(d * 0.0011))); }
  /** The point on the ground under the pointer. */
  private ground(c: Camera): [number, number] { const n = [c.look[0] - c.eye[0], c.look[1] - c.eye[1], c.look[2] - c.eye[2]] as V3, l = Math.hypot(...n), f = n.map((x) => x / l) as V3, k = Math.tan((c.fov * Math.PI) / 360), u = (this.mouse.x * 2 - 1) * k * (innerWidth / innerHeight), v = (1 - this.mouse.y * 2) * k; const up: V3 = [0, -f[2], f[1]]; const d: V3 = [f[0] + u, f[1] + up[1] * v, f[2] + up[2] * v]; const t = -c.eye[1] / Math.min(-0.05, d[1]); return [c.eye[0] + d[0] * t, c.eye[2] + d[2] * t]; }
  hits(): Who | null { for (const w of ['duchess', 'reliquary'] as const) { const [x, z] = SEATS[w]; const [ax, ay] = this.p.project(x, 0, z), [, by] = this.p.project(x, w === 'duchess' ? 3.7 : 3.2, z - 1.2); const dy = this.mouse.y * innerHeight, dx = Math.abs(this.mouse.x * innerWidth - ax); if (dy < ay + 12 && dy > by - 8 && dx < (ay - by) * 0.42) return w; } return null; }
  click(now: number): void { if (this.mode !== 'board') return; const w = this.hits(); if (w) { this.select(w); return; } const [x, z] = this.ground(this.over()); const c = this.estate.under(x, z); if (c && this.estate.reveal(c, now)) return; this.select(null); }
  select(w: Who | null): void { this.picked = w; this.page.pick(w); }
  /** Half way through the doors: nothing else should want the machine just then. */
  get busy(): boolean { return this.mode === 'title' && this.leaving >= 0; }
  enter(): void { if (this.mode === 'title' && this.leaving < 0) { this.leaving = 0; this.page.mode('between'); } }
  dive(): void { if (this.mode === 'board') { this.mode = 'fall'; this.t = 0; this.select(null); this.page.mode('between'); performance.mark('dive'); } }
  rise(): void { if (this.mode === 'hall' && !this.beats.length) { this.mode = 'rise'; this.t = 0; this.page.mode('between'); } }
  private say(s: string, h: number, at: V3, tilt = 0, life = 1.1, jump = 0): void { this.words.push({ s, h, at, t: 0, life, tilt, jump }); }

  /** Curtain up: a look at each of them, then to business. */
  private meet(): void {
    this.page.busy(true); const L = Hall.DUCHESS[0], R = Hall.RELIQUARY[0]; const c = (a: Camera, b: Camera) => () => { this.cam = a; this.to = b; }; this.script([
      [0.35, c({ eye: [L + 0.5, 3.2, 4.9], look: [L + 0.1, 3.35, 0], fov: 33, roll: 0.05 }, { eye: [L - 0.1, 3.7, 4.2], look: [L, 3.75, 0], fov: 30, roll: -0.03 })], 
      [2.2, c({ eye: [R - 0.5, 2.6, 5.4], look: [R, 2.5, 0], fov: 34, roll: -0.05 }, { eye: [R + 0.1, 2.9, 4.7], look: [R, 2.85, 0], fov: 32, roll: 0.03 })],
      [4.05, () => { this.cam = this.to = HOUSE; this.beats = []; this.exchange(0.55); }],
    ]);
  }
  private script(b: [number, () => void][]): void { this.clock = 0; this.beats = b; }
  /** The Duchess strikes, the Reliquary answers. */
  exchange(d = 0): void {
    if (this.mode !== 'hall' || this.beats.length) return; this.page.busy(true); const h = this.hall, L = Hall.DUCHESS, R = Hall.RELIQUARY; const go = (c: Partial<Camera>) => () => { this.to = { ...HOUSE, ...c }; };
    this.script([
      [d, () => { h.left = { act: 'strike', t: 0 }; }], [d, go({ eye: [-0.9, 2.7, 9.8], look: [-0.5, 2.6, 0], roll: 0.03 })],
      [d + 0.36, go({ eye: [0.9, 2.5, 9.2], look: [1.2, 2.5, 0], roll: -0.05 })],
      [d + 0.5, () => { h.right = { act: 'struck', t: 0 }; h.burst = { x: R[0] - 0.4, y: 3.2, t: 0 }; h.startle = 1; h.spray(['blob', 'drop', 'crumb', 'drop', 'splat1'], R[0] - 0.4, 3.2, 28, 1, { speed: 7, wide: 5.5, s: 0.7 }); this.slam(0.16, 1); this.say('Gutter', 66, [-0.95, 3.5, 2.0], 0.13, 1.0); this.say('173', 96, [R[0] - 0.1, 2.5, 2.6], -0.12, 1.15, 1); this.page.hurt('reliquary', 173); }],
      [d + 1.5, go({ eye: [0.9, 2.5, 10.4], look: [0.5, 2.5, 0], roll: 0.03 })], [d + 1.8, () => { h.right = { act: 'answer', t: 0 }; }],
      [d + 2.21, () => { const x = R[0] - 2.2, y = 1.95; h.spray(['smoke0', 'smoke1'], x, y, 9, -1, { speed: 5, wide: 1.1, fall: -1, vy: 0.3, s: 0.62, grow: 0.9, life: 1.0 }); h.spray(['crumb'], x, y, 24, -1, { speed: 22, wide: 0.42, fall: 3, vy: 2.0, s: 1.4, life: 0.55 }); h.burst = { x: x - 0.3, y, t: 0 }; this.shake = 1; h.startle = 1; this.say('Grapeshot', 72, [0.1, 3.55, 1.6], -0.07, 1.0); this.neg = 0.07; }],
      [d + 2.38, () => { h.left = { act: 'struck', t: 0 }; h.spray(['splat1', 'drop', 'crumb'], L[0] + 0.3, 2.7, 24, -1, { speed: 7, wide: 4.5, s: 0.8 }); this.slam(0.12, 0.8); this.say('81', 96, [L[0] + 0.1, 2.5, 2.6], 0.12, 1.15, 1); this.page.hurt('duchess', 81); }],
      [d + 3.3, go({})], [d + 4.1, () => this.page.busy(false)],
    ]);
  }
  private slam(stop: number, k: number): void { this.freeze = stop; this.shake = 1.2 * k; this.neg = 0.13; }

  frame(now: number, real: number): void {
    const p = this.p; p.resize(); const w0 = Math.floor(now * 12) / 12; const fps = this.still ? 0.4 : 8; p.tick = Math.floor(now * fps) % 24; this.freeze = Math.max(0, this.freeze - real); const dt = this.freeze > 0 ? 0 : real; this.clock += dt; while (this.beats.length && this.beats[0]![0] <= this.clock) this.beats.shift()![1]();
    this.shake *= Math.exp(-real * 7); this.neg = Math.max(0, this.neg - real); for (const w of this.words) w.t += real; this.words = this.words.filter((w) => w.t < w.life);
    let open = 1.7, shut = 0, ink: V3 = [0, 0, 0]; let c: Camera = this.over(); let hall = false;
    if (this.mode === 'title') { if (this.leaving >= 0) { this.leaving += real / 1.0; if (this.leaving > 0.5 && !this.ready) this.leaving = 0.5; if (this.leaving >= 1) { this.mode = 'board'; this.estate.wake(now); this.page.mode('board'); performance.mark('playable'); } } const l = Math.max(0, this.leaving); open = l < 0.5 ? 1.7 * (1 - (l * 2) ** 2) : 0; if (l < 0.5) { this.wall(w0, now, open); p.print({ ...PRINT, shut: 0 }); return; } }
    else if (this.mode === 'fall' || this.mode === 'rise') {
      this.t += real / (this.mode === 'fall' ? 1.9 : 1.5); const k = this.mode === 'fall' ? this.t : 1 - this.t; hall = k >= 0.5; open = Math.min(1.7, Math.abs(k - 0.5) < 0.05 ? 0 : (Math.abs(k - 0.5) - 0.05) * 5.2);
      if (!hall) { const e = Math.min(1, k * 2) ** 2.2; c = cut(this.over(), { eye: [0, 1.7, -4.2], look: [0, 2.2, -11], fov: 46, roll: 0.12 }, e); } else { const e = 1 - (1 - Math.min(1, (k - 0.5) * 2)) ** 3; c = cut({ ...HOUSE, eye: [0, 2.3, 16], fov: 50, roll: -0.10 }, HOUSE, e); open = Math.min(1.1, open); }
      if (this.t >= 1) { if (this.mode === 'fall') { this.mode = 'hall'; this.cam = this.to = HOUSE; this.page.mode('hall'); performance.mark('landed'); this.meet(); } else { this.mode = 'board'; this.page.mode('board'); } }
    } else if (this.mode === 'board') { open = Math.min(1.7, (now - this.boardAt(now)) * 2.4); }
    if (this.mode === 'hall') { hall = true; open = 1.1; this.cam = cut(this.cam, this.to, 1 - Math.exp(-real * 4.2)); c = { ...this.cam, eye: [this.cam.eye[0] + (this.mouse.x - 0.5) * 0.5, this.cam.eye[1] - (this.mouse.y - 0.5) * 0.2, this.cam.eye[2]] }; }
    if (this.shake > 0.01 && !this.still) { const n = (i: number) => (hash(Math.floor(now * 24), i) - 0.5) * this.shake; c = { ...c, eye: [c.eye[0] + n(1) * 0.5, c.eye[1] + n(2) * 0.4, c.eye[2]], roll: (c.roll ?? 0) + n(3) * 0.06 }; }
    if (hall) ink = [1, 0, 0]; p.begin(c, ink);
    if (hall) { this.hall.step(dt); this.hall.draw(w0); this.hand(); } else { if (this.mode === 'board' || this.mode === 'title') { const [x, z] = this.mouse.seen ? this.ground(c) : [0, 2]; this.estate.pointer.x += (x - this.estate.pointer.x) * 0.2; this.estate.pointer.z += (z - this.estate.pointer.z) * 0.2; } this.estate.draw(w0, now, real, this.picked, c); this.hand(); }
    p.VP = view(LENS, innerWidth / innerHeight); p.cut = 0; bite(p, this.s, open, w0); p.print({ ...PRINT, negative: this.neg > 0 && !this.still ? 1 : 0, vignette: hall ? 0.55 : 0.0, slip: 1 + this.shake * 2.4, shut });
  }
  private opened = -1; private boardAt(now: number): number { if (this.opened < 0) this.opened = now; return this.opened; }

  /** Things the page shouts, in its own hand. */
  private hand(): void { for (const w of this.words) { const pop = key(w.t, [0, 1.7], [0.10, 0.92], [0.18, 1]), out = w.life - w.t < 0.14 ? 0 : 1; if (!out) continue; const m = chain(shift(w.at[0], w.at[1] + w.jump * Math.min(1, w.t * 2.4) * 0.55, w.at[2]), turn(w.tilt + 0.02 * Math.sin(Math.floor(now12(w.t)) * 3)), size(pop)); const face = this.s.word(w.s, w.h), back = this.s.word(w.s, w.h, 'rgba(0,0,0,1)'); for (const [x, y] of [[-0.06, 0.05], [0.06, 0.05], [0.06, -0.06], [-0.06, -0.06], [0, 0.08], [0, -0.08], [0.085, 0], [-0.085, 0]] as const) this.p.draw(back, chain(m, shift(x, y))); if (w.jump) this.p.draw(this.s.word(w.s, w.h, 'rgba(0,255,0,1)'), chain(m, shift(0.04, -0.05))); this.p.draw(face, m); } }

  /** The title: a wall of people pretending to be asleep. */
  private wall(w: number, now: number, open: number): void {
    const p = this.p, a = innerWidth / innerHeight; p.begin({ eye: [0, 0, 20], look: [0, 0, 0], fov: 40 }, [0, 0, 0]); const hh = 20 * Math.tan((20 * Math.PI) / 180), hw = hh * a, mx = this.mouse.seen ? (this.mouse.x * 2 - 1) * hw : Math.sin(w * 0.7) * hw * 0.7, my = this.mouse.seen ? (1 - this.mouse.y * 2) * hh : Math.cos(w * 0.5) * hh * 0.8; const press = this.leaving >= 0;
    const n = Math.ceil(hw / 2.94) + 1; for (let r = -4; r <= 4; r++) for (let q = -n; q <= n; q++) { const x = (q + (r & 1 ? 0.5 : 0)) * 2.944, y = r * 2.55, d = Math.hypot(x - mx, y - my); const o = press ? 3 : d < 1.9 ? 3 : d < 3.6 ? 2 : d < 5.2 ? 1 : hash(q + Math.floor(w / 3 + hash(q, r)), r) > 0.94 ? 1 : 0; const at = shift(x, y); if (o) { p.draw(this.s.get('ball'), at); const l = Math.max(2, d) * 1.9; p.draw(this.s.get('pupil'), chain(at, shift(((mx - x) / l) * 0.95, ((my - y) / l) * 0.5), size(0.86))); } p.draw(this.s.get(`lid${o}`), at); }
    p.VP = view(LENS, a); if (this.s.has('teethUp') && this.s.has('teethLow')) bite(p, this.s, open, w); void now;
  }
}
const now12 = (t: number): number => t * 12;
