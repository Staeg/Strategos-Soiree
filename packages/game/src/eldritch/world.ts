import { hash } from './pen.ts';
import { chain, shift, size, tip, turn, type Camera, type M4, type Press } from './press.ts';
import { Puppets, type Doing } from './puppets.ts';
import type { Studio } from './studio.ts';

const TAU = Math.PI * 2, FLAT = tip(Math.PI / 2), COLS = 7, W = 2.944, H = 2.55, LEAN = 0.34;
type Land = 'shut' | 'whorl' | 'lawn' | 'molars';
interface Cell { x: number; z: number; c: number; r: number; land: Land; /** 0 asleep, 1 staring, 2 gone: the ground shows. */ open: number; want: number; at: number }
interface Prop { name: string; x: number; z: number; s: number; cell: Cell; flip: number }
export type Who = 'duchess' | 'reliquary';
export const SEATS: Record<Who, [number, number]> = { duchess: [-3.4, 3.6], reliquary: [4.0, -1.3] };
export interface Bit { name: string; x: number; y: number; z: number; vx: number; vy: number; spin: number; s: number; age: number; life: number; fall: number; grow: number }

/** The estate, from above; most of it asleep. */
export class Estate {
  readonly cells: Cell[] = []; readonly props: Prop[] = []; readonly pointer = { x: 0, z: 40 }; private puppets: Puppets; private woken = false;
  constructor(private readonly p: Press, private readonly s: Studio) {
    this.puppets = new Puppets(p, s);
    for (let r = -6; r <= 4; r++) for (let c = -COLS; c <= COLS; c++) {
      const x = (c + (r & 1 ? 0.5 : 0)) * W, z = r * H; const d = Math.hypot(x - SEATS.duchess[0], (z - SEATS.duchess[1]) * 1.1), e = Math.hypot(x - SEATS.reliquary[0], z - SEATS.reliquary[1]); const land: Land = Math.abs(x) < 1.5 ? 'lawn' : d < 7.4 || e < 3.4 || (Math.abs(x) < 3.2 && r > -4) ? (x < -5.6 && z > -2 ? 'molars' : hash(c, r + 40) > 0.42 ? 'whorl' : 'lawn') : 'shut';
      this.cells.push({ x, z, c, r, land, open: 0, want: 0, at: 0 });
    }
    const near = (x: number, z: number) => Object.values(SEATS).some(([a, b]) => Math.hypot(x - a, z - b) < 2.2); for (const q of this.cells) {
      if (q.land === 'shut' || Math.abs(q.x) < 1.9 || near(q.x, q.z)) continue; const h = (k: number) => hash(q.c * 3 + k, q.r + 9); const put = (name: string, dx: number, dz: number, s: number) => this.props.push({ name, x: q.x + dx, z: q.z + dz, s, cell: q, flip: h(name.length) > 0.5 ? -1 : 1 });
      if (q.land === 'molars') { put(`house${Math.floor(h(1) * 3)}`, -0.55, -0.45, 0.82); if (h(2) > 0.3) put(`house${Math.floor(h(3) * 3)}`, 0.72, 0.35, 0.72); }
      else if (Math.abs(q.x) > 3) { const n = q.land === 'whorl' ? 2 : 1; for (let i = 0; i < n; i++) put(h(i + 4) > 0.24 ? `tree${Math.floor(h(i + 7) * 2)}` : 'ear', (h(i + 11) - 0.5) * 1.7, (h(i + 14) - 0.5) * 1.5, 0.62 + 0.3 * h(i + 17)); }
    }
  }
  /** What the scene needs drawn before it can be shown, and what can follow. */
  static readonly NEED = ['lid0', 'lid1', 'lid2', 'lid3', 'ball', 'pupil', 'whorl', 'lawn', 'molars', 'house0', 'house1', 'house2', 'tree0', 'tree1', 'ear', 'tongue', 'maw', 'minion0', 'minion1', 'minion2', 'stalk', 'orb', 'orbIris', 'orbLid', 'shade'];
  static readonly CAST = ['wing', 'armLow', 'armUp', 'footA', 'footB', 'skirt', 'torso', 'ruff', 'head', 'flame', 'flameEye', 'iris', 'ruffFront', 'snuffer', 'armGrip', 'wheel', 'shrine', 'halo', 'saint', 'sing0', 'sing1', 'sing2', 'doorOut', 'doorIn', 'throat'];

  /** Opens the estate outwards from the Duchess. */
  wake(now: number): void { if (this.woken) return; this.woken = true; for (const c of this.cells) if (c.land !== 'shut') { c.at = now + 0.12 * Math.hypot(c.x - SEATS.duchess[0], c.z - SEATS.duchess[1]) + 0.1 * hash(c.c, c.r); c.want = 2; } }
  under(x: number, z: number): Cell | null { let b: Cell | null = null, m = 1.6; for (const c of this.cells) { const d = Math.hypot(c.x - x, c.z - z); if (d < m) { m = d; b = c; } } return b; }
  /** Somebody looks at an eye long enough and it gives up its ground. */
  reveal(c: Cell, now: number): boolean { if (c.land !== 'shut') return false; c.land = hash(c.c, c.r + 40) > 0.5 ? 'whorl' : 'lawn'; c.want = 2; c.at = now; for (let i = 0; i < 2; i++) this.props.push({ name: `tree${i}`, x: c.x + (i ? 0.7 : -0.6), z: c.z + (i ? 0.3 : -0.3), s: 0.7, cell: c, flip: 1 }); return true; }

  draw(w: number, now: number, dt: number, picked: Who | null, cam: Camera): void {
    const { p, s } = this, m = this.pointer; const put = (n: string, x: number, z: number, k: M4, o = {}) => p.draw(s.get(n), chain(shift(x, 0, z), k), o);
    for (const c of this.cells) {
      const d = Math.hypot(c.x - m.x, c.z - m.z); if (c.land === 'shut') c.want = this.woken ? (d < 1.7 ? 1 : d < 4.4 ? 0.62 : hash(c.c + Math.floor(w / 5 + hash(c.c, c.r)), c.r) > 0.95 ? 0.4 : 0) : 0;
      if (now >= c.at) c.open += Math.sign(c.want - c.open) * Math.min(Math.abs(c.want - c.open), dt * (c.want === 2 ? 2.6 : 5));
      if (c.open > 1.02) { const g = (c.open - 1); if (g < 1) { put('ball', c.x, c.z, FLAT); put('pupil', c.x, c.z, chain(FLAT, size(1 + g * 1.0))); } put(c.land === 'shut' ? 'lawn' : c.land, c.x, c.z, chain(FLAT, size(Math.min(1, g * 1.05), Math.min(1, g * 1.05)))); }
      else { if (c.open > 0.05) { put('ball', c.x, c.z, FLAT); const l = Math.max(1.2, d) * 1.9; put('pupil', c.x, c.z, chain(FLAT, shift(((m.x - c.x) / l) * 0.9, (-(m.z - c.z) / l) * 0.42), size(0.84))); } put(`lid${Math.min(3, Math.round(c.open * 3))}`, c.x, c.z, FLAT); }
    }
    p.cut = 0; put('tongue', 0, 4.5, FLAT, { wave: [0.10, 0.9, -w * 1.6] });
    const things: [number, () => void][] = [[-10.4, () => p.draw(s.get('maw'), chain(shift(0, 1.75 + 0.08 * Math.sin(w * 1.3), -10.4), tip(LEAN * 0.6), size(1.34, 1.34 * (1 + 0.04 * Math.sin(w * 1.3))))) ]];
    for (const q of this.props) { const g = Math.min(1, Math.max(0, (q.cell.open - 1.25) / 0.75)); if (g <= 0) continue; const e = g * (1 + 0.5 * Math.sin(g * Math.PI)); things.push([q.z, () => p.draw(s.get(q.name), chain(shift(q.x, 0, q.z), tip(LEAN), size(q.s * q.flip * (0.5 + 0.5 * g), q.s * e)), { curl: 0.05 * Math.sin(w * 1.4 + q.x) * (q.name[0] === 'h' ? 0.35 : 1) })]); }
    for (const [i, [x, z, side]] of ([[-2.3, 1.7, 0], [2.3, 7.4, 0], [2.35, -5.6, 1], [-2.4, -8.0, 1]] as const).entries()) { const d = [m.x - x, m.z - z] as const, l = Math.max(2.5, Math.hypot(...d)); things.push([z, () => { put('shade', x, z, chain(FLAT, size(0.5, 0.9)), { cut: 0 }); this.puppets.tower(chain(shift(x, 0, z), tip(LEAN), size(0.62)), w, [d[0] / l, -d[1] / l], side, i); }]); }
    for (let i = 0; i < 9; i++) for (const side of [0, 1] as const) { const u = ((w * 0.30 + i * 1.05) % 9.45); const z = side ? -10.2 + u : 9.6 - u; const x = 0.35 * Math.sin(i * 2.3) + (side ? 0.25 : -0.25); things.push([z, () => this.puppets.minion(chain(shift(x, 0, z), tip(LEAN), size((side ? -1 : 1) * 0.74, 0.74)), w, i, side)]); }
    for (const who of ['duchess', 'reliquary'] as const) { const [x, z] = SEATS[who]; things.push([z, () => { if (picked === who) p.draw(s.get('ring'), chain(shift(x, 0, z), FLAT, turn(w * 0.4), size(2.1)), { cut: 0 }); put('shade', x, z + 0.1, chain(FLAT, size(1.05, 1.5)), { cut: 0 }); const at = chain(shift(x, 0, z), tip(LEAN)); if (who === 'duchess') this.puppets.duchess(chain(at, size(0.47)), w, { act: 'idle', t: 0 }, { look: this.gaze(x, z), yaw: 0.16 }); else this.puppets.reliquary(chain(at, size(-0.62, 0.62)), w, { act: 'idle', t: 0 }, { yaw: 0.2 }); }]); }
    p.cut = 8; things.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f()); p.cut = 0; void cam;
  }
  private gaze(x: number, z: number): [number, number] { const a = this.pointer.x - x, b = this.pointer.z - z, l = Math.max(3, Math.hypot(a, b)); return [a / l, -b / l]; }
}

/** The hall. You are in the third row. */
export class Hall {
  readonly bits: Bit[] = []; left: Doing = { act: 'idle', t: 0 }; right: Doing = { act: 'idle', t: 0 }; burst = { x: 0, y: 0, t: 9 }; private puppets: Puppets; startle = 0;
  static readonly NEED = ['gullet', 'uvula', 'sideTeeth', 'stage', 'drape', 'patron0', 'patron1', 'patron2', 'stare', 'stareDot', 'splat0', 'splat1', 'smoke0', 'smoke1', 'drop', 'blob', 'burst', 'crumb', 'teethUp', 'teethLow'];
  constructor(private readonly p: Press, private readonly s: Studio) { this.puppets = new Puppets(p, s); }
  static readonly DUCHESS: [number, number] = [-3.05, 0.42]; static readonly RELIQUARY: [number, number] = [3.05, 0.60];
  spray(names: string[], x: number, y: number, n: number, dir: number, o: Partial<Bit> & { speed?: number; wide?: number } = {}): void { for (let i = 0; i < n; i++) { const a = (Math.random() - 0.5) * (o.wide ?? 1.6), v = (o.speed ?? 8) * (0.4 + Math.random()); this.bits.push({ name: names[i % names.length]!, x, y, z: 0.6 + Math.random() * 0.8, vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v + (o.vy ?? 2), spin: (Math.random() - 0.5) * 12, s: (o.s ?? 1) * (0.5 + Math.random()), age: 0, life: o.life ?? 0.9, fall: o.fall ?? 14, grow: o.grow ?? 0 }); } }
  step(dt: number): void { for (const d of [this.left, this.right]) { d.t += dt; if (d.t > 2.1) d.act = 'idle'; } this.burst.t += dt; this.startle = Math.max(0, this.startle - dt * 0.8); for (const b of this.bits) { b.age += dt; b.vy -= b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < 0.05 && b.fall > 0) { b.y = 0.05; b.vx *= 0.3; b.vy *= -0.3; b.spin *= 0.4; } } let j = 0; for (const b of this.bits) if (b.age < b.life) this.bits[j++] = b; this.bits.length = j; }
  draw(w: number): void {
    const { p, s } = this; const put = (n: string, m: M4, o = {}) => p.draw(s.get(n), m, o); const breathe = Math.sin(w * 0.8);
    put('gullet', chain(shift(0, 2.7, -9.5), turn(0.015 * breathe), size(1.55 + 0.02 * breathe)), { boil: 1.6 }); for (const d of [-1, 1]) put('sideTeeth', chain(shift(d * 8.6, 2.6, -3.6), size(-d, 1)));
    put('stage', chain(shift(0, 0, 0.2), FLAT, size(0.80, 1.15)), { wave: [0, 0, 0] }); put('uvula', chain(shift(0, 6.55, -2.4), turn(0.05 * Math.sin(w * 0.9) + this.startle * 0.18 * Math.sin(w * 14))), { curl: 0.03 * Math.sin(w * 0.9 + 1) });
    if (this.burst.t < 0.34) { const k = 0.55 + this.burst.t * 2.2; put('burst', chain(shift(this.burst.x, this.burst.y, -0.6), turn(Math.floor(w * 12)), size(k))); }
    const L = Hall.DUCHESS, R = Hall.RELIQUARY; const hitL = this.left.act === 'strike', dash = hitL ? dashOf(this.left.t) : 0; const near = hitL && this.left.t < 1.4;
    p.cut = 5; const duchess = () => { put('shade', chain(shift(L[0] + dash, 0.01, L[1]), FLAT, size(1.2, 1.5)), { cut: 0 }); this.puppets.duchess(chain(shift(L[0] + dash, 0, L[1]), size(0.47)), w, this.left, { look: [1, 0], yaw: 0.24, pale: this.left.act === 'struck' && this.left.t < 0.12 ? 0.9 : 0 }); }, reliquary = () => { put('shade', chain(shift(R[0], 0.01, R[1]), FLAT, size(1.35, 1.5)), { cut: 0 }); this.puppets.reliquary(chain(shift(R[0], 0, R[1]), size(-0.62, 0.62)), w, this.right, { open: 0.72, yaw: 0.26, pale: this.right.act === 'struck' && this.right.t < 0.12 ? 0.9 : 0 }); };
    if (near) { reliquary(); duchess(); } else { duchess(); reliquary(); }
    for (const b of this.bits) { const q = b.age / b.life; put(b.name, chain(shift(b.x, b.y, b.z), turn(b.spin * b.age), size(b.s * (1 + b.grow * q) * (q > 0.75 ? 1 - (q - 0.75) * 3 : 1))), b.name[0] === 'c' ? {} : { cut: 0 }); }
    p.cut = 0; for (const d of [-1, 1]) put('drape', chain(shift(d * 6.15, 2.9, 2.2), size(-d, 1)), { curl: 0.012 * Math.sin(w * 0.7 + d) });
    for (let i = 0; i < 9; i++) { // some of them are not watching the fight
      const x = (i - 4) * 1.32 + 0.3 * hash(i), turned = i === 1 || i === 6 || (i === 4 && (w % 9) > 6.5), y = 0.34 - 0.28 * Math.abs(i % 2) + 0.05 * Math.sin(w * 1.2 + i) + this.startle * 0.25 * Math.abs(Math.sin(w * 11 + i)); const at = chain(shift(x, y, 4.0), size(0.62)); put(`patron${i % 3}`, at); if (turned && (w + i) % 3.7 > 0.14) for (const e of [-1, 1]) { put('stare', chain(at, shift(e * 0.15 + 0.01, 0.92), size(0.42))); put('stareDot', chain(at, shift(e * 0.15 + 0.03 * Math.sin(w * 0.8 + i), 0.93), size(0.42))); }
    }
  }
}
export const dashOf = (t: number): number => { const e = (a: number, b: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); }; return -0.7 * e(0, 0.34) + 3.35 * e(0.36, 0.5) - 2.65 * e(0.95, 1.5); };
/** Both rows of teeth, held in front of the eye. 0 shut, 1 the width of a stage, 1.6 out of sight. */
export function bite(p: Press, s: Studio, open: number, w: number): void { if (open >= 1.6) return; const k = 0.5 * Math.max(1, innerWidth / innerHeight / 1.6), b = 0.03 * Math.sin(w * 0.8); p.draw(s.get('teethUp'), chain(shift(0, 0.42 + open * 2.12 + b, 0), size(k))); p.draw(s.get('teethLow'), chain(shift(0, -0.62 - open * 2.02 - b, 0), size(k))); }
export const LENS: Camera = { eye: [0, 0, 7.5], look: [0, 0, 0], fov: 41 };
export { TAU };
