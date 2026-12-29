import type { HeroId, Side } from '@soiree/sim';
import { chain, hinge, shift, size, tip, turn, type Look, type M4 } from './press.ts';
import { DONE, key, LAND, PUPPETS, RELEASE, type Doing, type Rig } from './puppets.ts';
/**
 * What every blow looks like. Whoever is hit is marked before it lands, the
 * same way for everybody; how it gets to them is each hero's own.
 */
export interface Actor {
  uid: number; id: HeroId; side: Side; hp: number; max: number; shield: number;
  /** Where it stands, how big, and where it has carried itself to in the middle of a blow. */
  x: number; z: number; size: number; dx: number; dy: number;
  d: Doing; walk: number; /** Which way it faces: 1 rightwards. */ face: number; /** 1 there .. 0 gone. */ here: number; fallen: number; flash: number; aim: number; dark: number;
}
export type V3 = readonly [number, number, number];
export interface Target { a: Actor; amount: number; shield: number; help: boolean }
export type Kind = 'attack' | 'ability' | 'ult' | 'pins';
export interface Blow { from: Actor; as: HeroId; kind: Kind; to: Target[]; t: number; rate: number; landed: boolean; falls: Actor[]; heals: Target[]; origin: V3; /** On the board, in miniature. */ small: boolean }

const S = Math.sin, FLOOR = tip(Math.PI / 2), H = Math.PI / 2;
export const high = (a: Actor): number => PUPPETS[a.id].tall * PUPPETS[a.id].size * a.size;
export const feet = (a: Actor): V3 => [a.x + a.dx, 0, a.z];
export const chest = (a: Actor): V3 => [a.x + a.dx, a.dy + PUPPETS[a.id].chest * PUPPETS[a.id].size * a.size, a.z + 0.05];
const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (t: number): number => Math.min(1, Math.max(0, t));

/** One frame of one blow. The floor is drawn before anybody stands on it, everything else over them. */
class Frame {
  readonly t: number; readonly w: number; /** Which way it goes: 1 rightwards. */ readonly dir: number; /** How big things are. */ readonly k: number;
  /** On its way: 0 let go, 1 there. */ readonly fly: number; /** Since it landed: 0..1. */ readonly after: number; readonly on: boolean;
  constructor(readonly r: Rig, readonly b: Blow, w: number, readonly floor: boolean) { this.t = b.t; this.w = w; const T = b.to[0]?.a ?? b.from; this.dir = T.x >= b.origin[0] ? 1 : -1; this.k = b.from.size / 0.44; this.fly = clamp((b.t - RELEASE) / (LAND - RELEASE)); this.after = clamp((b.t - LAND) / (DONE - LAND)); this.on = b.t >= LAND; }
  put(name: string, at: V3, s: number, o: Look & { turn?: number; flip?: number; tall?: number } = {}): void { if (!this.floor && s > 0.01) this.r.put(name, chain(shift(...at), turn(o.turn ?? 0), size(s * this.k * (o.flip ?? 1), s * this.k * (o.tall ?? 1))), o); }
  lie(name: string, at: V3, s: number, o: Look & { turn?: number } = {}): void { if (this.floor && s > 0.01) this.r.put(name, chain(shift(at[0], 0.03, at[2]), FLOOR, turn(o.turn ?? 0), size(s * this.k)), { cut: 0, ...o }); }
  /** Something four units long, stretched from one point to another, as far as `u`. */
  span(name: string, a: V3, b: V3, u: number, thick: number, o: Look & { from?: number; lie?: boolean } = {}): void {
    if (u <= 0.01 || !!o.lie !== this.floor) return; const p = lerp(a, b, o.from ?? 0), q = lerp(a, b, u), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], flat = Math.hypot(dx, dz), l = Math.hypot(flat, dy); if (l < 0.05) return; const m: M4 = o.lie ? chain(shift(p[0], 0.035, p[2]), FLOOR, turn(Math.atan2(-dz, dx)), size(flat / 4, thick * this.k)) : chain(shift(...p), hinge(Math.atan2(-dz, dx)), turn(Math.atan2(dy, flat)), size(l / 4, thick * this.k * (dx < 0 ? -1 : 1))); this.r.put(name, m, o);
  }
  arc(a: V3, b: V3, u: number, h: number): V3 { return up(lerp(a, b, u), h * this.k * 4 * u * (1 - u)); }
  /** The way it is going to go, in dots. */
  dots(a: V3, b: V3, h: number, u: number, gone = 0): void { for (let i = 1; i < 12; i++) { const q = i / 12; if (q < u && q > gone) this.put('drop', this.arc(a, b, q, h), 0.85, { cut: 5 }); } }
}
type Move = (f: Frame, A: Actor, to: Target[]) => void;
/** Coming down hard, squashed as it lands. */
const drop = (f: Frame): [y: number, tall: number] => [(1 - f.fly ** 2) * 4.2, f.on ? 1 - 0.22 * Math.max(0, 1 - f.after * 6) : 1.06];

// ---- each hero's own -----------------------------------------------------------------------
const MOVES: Record<HeroId, Record<'attack' | 'ability', Move> & { ult?: Move }> = {
  tallowDuchess: {
    // Candles light one after another up to whoever is to be put out, and then the snuffer comes down on them.
    attack(f, A, to) { for (const { a } of to) { const p = feet(A), q = feet(a), n = 7; for (let i = 1; i <= n; i++) { const u = i / (n + 0.6), born = clamp((f.t - 0.03 - i * 0.042) / 0.09), out = f.on ? clamp(f.after * 5 - i * 0.12) : 0; f.put('fxCandle', lerp(p, q, u), 0.62 * born * (1 - out), { tall: born + 0.4 * S(born * Math.PI) }); } const c = f.t > 0.26 ? clamp((f.t - 0.26) / 0.1) : 0, [y, s] = drop(f), lift = Math.max(0, f.after - 0.55) * 6, T = high(a) / f.k; f.put('fxSnuffer', up(q, (y + lift + 0.05) * f.k), (T / 3.5) * c, { tall: s, turn: f.on ? 0 : 0.12 * S(f.w * 9), fade: 1 - clamp(f.after * 4 - 3) }); } },
    // She throws her own flame, and it brings somebody's life back with it.
    ability(f, A, to) { const h = up(feet(A), high(A) * 0.8); for (const { a } of to) { const c = chest(a); f.dots(h, c, 0.8, clamp(f.t / 0.36), f.fly); if (f.t > RELEASE - 0.06 && !f.on) { const p = f.arc(h, c, f.fly, 0.8); for (let i = 3; i > 0; i--) f.put('drop', f.arc(h, c, Math.max(0, f.fly - i * 0.09), 0.8), 1.8 - i * 0.3); f.put('fxComet', p, 1.25, { flip: f.dir, turn: f.dir * (0.6 - 1.2 * f.fly) }); } if (f.on) { f.put('flame', up(c, -0.7 * f.k), 1.15 * (1 - f.after), { wave: [0.13, 2.2, -f.w * 9] }); for (let i = 0; i < 6; i++) { const u = clamp(f.after * 1.7 - i * 0.1); if (u > 0 && u < 1) f.put(i % 2 ? 'fxPlus' : 'drop', f.arc(c, h, u, 0.5 + 0.12 * i), i % 2 ? 1 : 1.5, { turn: f.w * 5 }); } } } },
    ult(f, A) { const u = clamp(f.t / 0.35), e = 1 - f.after; for (let i = 0; i < 5; i++) f.put('flame', [A.x + (i - 2) * 0.62 * f.k, 0, A.z + 0.1 + 0.05 * i], (1.1 + 0.5 * S(i * 2 + f.w * 6)) * u * (0.3 + e), { wave: [0.16, 2.2, -f.w * 9 + i] }); },
  },
  gnomon: {
    // The hand of a clock sweeps across the floor until it points at somebody.
    attack(f, A, to) { for (const { a } of to) { const p = feet(A), q = feet(a), u = clamp(f.t / 0.36); f.span('fxShadow', p, [q[0], 0, p[2] + (q[2] - p[2]) * u + (1 - u) * 2.4], 0.25 + 0.75 * u, 1.05, { lie: true, cut: 0, fade: 1 - clamp(f.after * 3 - 2) }); if (f.t > RELEASE) { const h = f.on ? 1 - clamp(f.after * 3 - 1.9) : f.fly ** 2; f.put('fxSpike', [q[0], 0, q[2] + 0.12], (high(a) / f.k / 4.6) * 1.05, { tall: h, turn: -0.08 * f.dir }); } } },
    ability(f, A, to) { for (const { a } of to) { const q = feet(a), T = high(a), u = key(f.t, [0, 0], [0.36, 1]); f.lie('fxSun', q, 0.9 * u, { turn: f.w * 0.6 }); const y = T * (1.55 - 1.0 * f.fly ** 2); f.put('fxSun', [q[0], y, q[2] - 0.3 * (1 - f.fly)], (0.72 + 0.35 * f.fly) * u * (1 - clamp(f.after * 3 - 1.7)), { turn: f.on ? 0 : f.w * 2 }); if (f.t > RELEASE) for (const s of [-1, 1]) f.put('gnSword', [q[0] + s * (1.5 - 1.2 * f.fly) * f.k, y * 0.55, q[2] + 0.2], 0.62 * (1 - clamp(f.after * 3 - 1.7)), { turn: s * (1.9 - 0.9 * f.fly) }); f.span('fxShadow', feet(A), q, u, 0.6, { lie: true, cut: 0 }); } },
  },
  vespertine: {
    // A line between two stars; and then she is at the other end of it.
    attack(f, _, to) { const A = f.b.origin; for (const { a } of to) { const c = chest(a), u = clamp(f.t / 0.34); star(f, A, c, u); if (f.t > RELEASE + 0.1) f.put('fxSlash', c, 0.95 * clamp((f.t - RELEASE - 0.1) / 0.12) * (1 - clamp(f.after * 3 - 1.6)), { turn: f.dir * (0.9 - 1.5 * f.fly), flip: f.dir }); } },
    ability(f, _, to) { const A = f.b.origin; for (const { a } of to) { const c = chest(a), u = clamp(f.t / 0.34); star(f, A, c, u); for (let i = 0; i < 3; i++) { const v = clamp((f.t - 0.5 - i * 0.08) / 0.09); f.put('fxSlash', up(c, (i - 1) * 0.3 * f.k), (0.85 + 0.2 * i) * v * (1 - clamp(f.after * 3 - 1.8)), { turn: (i - 1) * 1.05 + 0.2, flip: i % 2 ? -f.dir : f.dir }); } } },
  },
  carrionAbacus: {
    // A wire goes taut, and the beads run down it, one, two, three, four, five.
    attack(f, A, to) { for (const { a } of to) { const p = chest(A), c = chest(a), u = clamp(f.t / 0.3); f.span('fxWire', p, c, u, 1, { fade: 1 - clamp(f.after * 3 - 1.8) }); for (let i = 0; i < 5; i++) { const v = clamp((f.t - 0.3 - i * 0.045) / 0.18), q = lerp(p, c, v * (1 - i * 0.05)); f.put('fxBead', q, 0.85 * (f.t > 0.1 ? 1 : 0) * (1 - clamp(f.after * 3 - 1.8)), { turn: v < 1 ? f.w * 10 : 0 }); } } },
    // The whole abacus, from a great height.
    ability(f, A, to) { for (const { a } of to) { const q = feet(a), [y, s] = drop(f), u = clamp(f.t / 0.3), lift = Math.max(0, f.after - 0.6) * 5; f.span('fxWire', chest(A), up(q, high(a) + 1.5 * f.k), u * (f.on ? 1 - f.after : 1), 0.8); const at: V3 = [q[0], (y + lift) * f.k, q[2] + 0.2], z = (high(a) / f.k / 2.5) * 0.76; f.put('caFrame', at, z * u, { tall: s }); for (let i = 0; i < 5; i++) f.put('caBeads', up([at[0] + (i % 2 ? 0.4 : -0.4) * f.fly * z * f.k, at[1], at[2] + 0.02], (2.44 - i * 0.54) * z * f.k * s), z * u); } },
    ult(f, A) { const c = chest(A), u = clamp(f.t / 0.5); for (let i = 0; i < 9; i++) { const a = i * 0.7 + f.w * 1.5, r = (3 - 2.4 * u) * f.k; f.put('fxBead', [c[0] + Math.cos(a) * r, c[1] + S(a) * r * 0.8, c[2] + 0.2], 0.9 * (1 - f.after)); } },
  },
  mothTenor: {
    // He sings, and it arrives as sheet music.
    attack(f, A, to) { for (const { a } of to) { const p = up(chest(A), 0.8 * f.k), c = chest(a), u = clamp((f.t - 0.12) / 0.44); f.span('fxStaff', p, c, u, 0.95, { fade: 1 - clamp(f.after * 3 - 1.7), wave: [0, 0, 0] }); for (let i = 0; i < 4; i++) { const v = clamp((f.t - 0.24 - i * 0.05) / 0.36); if (v > 0 && v <= 1) f.put(i % 2 ? 'fxNote1' : 'fxNote0', up(lerp(p, c, v), 0.22 * f.k * S(v * 9 + i)), 0.85 * (1 - clamp(f.after * 3 - 1)), { turn: 0.25 * S(f.w * 8 + i) }); } } },
    ability(f, A, to) { for (const { a } of to) { const p = up(chest(A), 0.8 * f.k), q = up(feet(a), high(a) * 0.86), u = clamp(f.t / 0.4); for (let i = 0; i < 6; i++) { const v = clamp(u * 1.5 - i * 0.1), e = lerp(p, q, v), r = v * 1.35 * f.k, g = f.w * 3.4 + i * 1.05; f.put('fxMoth', [e[0] + Math.cos(g) * r, e[1] + S(g) * r * 0.55, e[2] + 0.15], 0.72 * (v > 0 ? 1 : 0) * (1 - clamp(f.after * 3 - 2)), { turn: 0.5 * S(g * 2), tall: 0.55 + 0.45 * Math.abs(S(f.w * 14 + i)) }); } if (f.t > RELEASE) f.put('fxSpiral', q, 0.95 * f.fly * (1 - clamp(f.after * 3 - 2)), { turn: -f.w * 7 }); } },
  },
  lacuna: {
    // Along the dotted line; a piece of the page is taken out, with somebody in it.
    attack(f, A, to) { for (const { a } of to) { const p = chest(A), c = chest(a); f.span('fxDash', p, c, clamp(f.t / 0.34), 1.1, { fade: 1 - clamp(f.after * 3 - 1.8), from: f.t > RELEASE ? f.fly * 0.9 : 0 }); if (f.t > 0.3 && f.t < 0.98) { const v = f.on ? 1 - clamp((f.t - 0.74) / 0.24) : f.fly; f.put('laFist', lerp(p, c, v), 1.35, { turn: -f.dir * 1.45, flip: f.dir }); } f.put('fxVoid', [c[0], c[1], c[2] + (f.on ? 0.1 : -0.3)], key(f.t, [0, 0], [0.3, 1.7], [LAND, 0.72], [0.74, 0.95], [1, 0.95], [DONE, 0]), { turn: 0.06 * f.dir }); } },
    // It reaches in and takes away what they were about to do.
    ability(f, A, to) { for (const { a } of to) { const p = chest(A), c = chest(a), v = f.on ? clamp(f.after * 1.5) : 0; f.span('fxDash', c, p, clamp(f.t / 0.4), 1, { fade: 1 - clamp(f.after * 3 - 2) }); f.put('fxVoid', c, key(f.t, [0, 0], [0.4, 0.95], [LAND, 1.1], [0.9, 0]), { turn: f.w * 2.4 }); if (f.on) { const q = f.arc(c, p, v, 0.8); f.put('fxVoid', q, 0.5 * (1 - v * 0.6), { turn: -f.w * 5 }); f.put('laFist', q, 1.15 * (1 - v * 0.3), { turn: f.dir * 1.2, flip: -f.dir }); } } },
  },
  saintHalyard: {
    // The lamp comes round, and stops.
    attack(f, A, to) { const l = up(feet(A), high(A) * 0.7); for (const { a } of to) { const c = chest(a), u = clamp(f.t / LAND), e = u * u * (3 - 2 * u), q: V3 = [c[0], c[1] + (1 - e) * 4.6 * f.k, c[2]]; f.span('fxBeam', l, q, 1, 0.42 + (f.on ? 0.3 : 0), { cut: 0, fade: 1 - clamp(f.after * 3 - 1.8) }); if (f.on) f.put('fxSun', c, 0.62 * (1 - f.after), { turn: f.w * 3 }); } },
    // The ring goes over an ally's head, and there is a lamp room round them.
    ability(f, A, to) { const p = up(chest(A), 0.6 * f.k); for (const { a } of to) { const q = up(feet(a), high(a) * 1.05), T = high(a) / f.k; if (!f.on) { f.dots(p, q, 0.9, clamp(f.t / 0.36), f.fly); if (f.t > 0.3) f.put('haBuoy', f.arc(p, q, f.fly, 0.9), 1, { turn: f.w * 6 }); } else { f.put('fxCage', [a.x + a.dx, 0, a.z + 0.2], (T / 4.0) * 1.12, { tall: clamp(f.after * 5) * (1 + 0.2 * S(clamp(f.after * 5) * Math.PI)), fade: 1 - clamp(f.after * 5 - 4) }); f.put('haBuoy', [a.x + a.dx, T * f.k * (1.05 - 0.6 * clamp(f.after * 4)), a.z + 0.25], 1); } } },
  },
  vintnerGhast: {
    // A bottle, end over end.
    attack(f, A, to) { const p = up(chest(A), 1.2 * f.k); for (const { a } of to) { const c = chest(a); f.dots(p, c, 1.35, clamp(f.t / 0.36), f.fly); if (f.t > 0.34 && !f.on) f.put('viCarafe', f.arc(p, c, f.fly, 1.35), 1.15, { turn: -f.dir * f.fly * 11 }); if (f.on) f.put('fxSplash', up(c, -0.4 * f.k), 0.95 * clamp(f.after * 9) * (1 - clamp(f.after * 3 - 1.7))); } },
    // Always happy to top somebody up.
    ability(f, A, to) { const p = up(chest(A), 1.0 * f.k); for (const { a } of to) { const T = high(a), q: V3 = [a.x + a.dx - 0.5 * f.k, T + 0.75 * f.k, a.z + 0.2], u = clamp((f.t - 0.12) / 0.34), e = 1 - clamp(f.after * 4 - 3); f.dots(p, q, 0.5, clamp(f.t / 0.3), u); f.put('viCarafe', f.arc(p, q, u, 0.5), 1.15 * e * (f.t > 0.1 ? 1 : 0), { turn: -2.2 * clamp((f.t - 0.42) / 0.16) }); if (f.fly > 0.3) f.put('fxPour', [a.x + a.dx + 0.32 * f.k, T + 0.5 * f.k, a.z + 0.18], 0.5 * e, { tall: clamp(f.fly * 1.2) * (T / f.k / 2.2) }); } },
    // To your very good health.
    ult(f, A) { const to = f.b.heals.length ? f.b.heals.map((h) => h.a) : [A]; for (const a of to) { const T = high(a), u = clamp(f.t / 0.3), g = key(f.t, [0, 1.7], [0.45, 0.42], [0.55, 0.6], [1, 0.6]) * f.k; for (const s of [-1, 1]) f.put('fxGlass', [a.x + s * g, T * 0.72, a.z + 0.25], 0.95 * u * (1 - clamp(f.after * 3 - 2)), { turn: -s * 0.35 * clamp(f.t / 0.5) }); if (f.t > 0.45) f.put('burst', [a.x, T * 1.05, a.z + 0.2], 0.35 * (1 - f.after)); } },
  },
  scrimshander: {
    // One harpoon, one rope, one of you.
    attack(f, A, to) { const p = up(chest(A), 0.5 * f.k); for (const { a } of to) { const c = chest(a), an = Math.atan2(c[1] - p[1], c[0] - p[0]), v = f.on ? 1 : f.fly; if (f.t < RELEASE) f.dots(p, c, 0.05, clamp(f.t / 0.36)); else if (f.t < 1.06) { const e = lerp(p, c, v), slack = clamp(f.after * 3 - 1.6); f.span('fxRope', p, c, v * (1 - slack), 0.9); f.put('scTusk', [e[0] - Math.cos(an) * 1.7 * f.k + (c[0] > p[0] ? -1 : 1) * slack * 1.5, e[1] - S(an) * 1.7 * f.k, e[2] + 0.1], 0.95, { turn: an - H + (f.on ? 0.05 * S(f.w * 40) * (1 - f.after) : 0) }); } } },
    // Something very large turns over underneath them.
    ability(f, _, to) { for (const { a } of to) { const q = feet(a), T = high(a) / f.k, r = key(f.t, [0.1, 0], [0.4, 1.12]), side = f.dir * (1.7 - 0.6 * f.fly) * f.k, down = f.on ? clamp(f.after * 2 - 1) : 0; f.put('fxTail', [q[0] + side, -0.2 - down * 3.4 * f.k, q[2] - 0.1], (T / 3.3) * 0.9, { tall: r, turn: f.dir * (0.12 + 1.0 * f.fly ** 2) * (1 - down * 0.6) }); f.put('fxWave', [q[0] + 0.3 * f.dir, 0, q[2] + 0.3], (0.85 + 0.3 * (f.on ? 1 : 0)) * clamp(f.t / 0.3), { tall: (f.on ? 1.6 - f.after : 0.6 + 0.2 * S(f.w * 9)), fade: 1 - clamp(f.after * 4 - 3) }); } },
  },
  brassReliquary: { attack: shells, ability: shells },
};
/** One shell for each of them, each on its own arc, all from the one great noise. */
function shells(f: Frame, A: Actor, to: Target[]): void {
  const p: V3 = [A.x + A.dx + f.dir * 1.9 * f.k, 1.55 * f.k, A.z + 0.2]; if (f.t > RELEASE && f.t < 0.72) for (let i = 0; i < 2; i++) f.put('fxBlast', [p[0] + f.dir * i * 0.7 * f.fly * f.k, p[1], p[2]], 0.8 + 0.7 * f.fly, { flip: f.dir, turn: f.dir * 0.2, fade: 1 });
  to.forEach(({ a }, i) => { const c = chest(a), h = 0.9 + 0.35 * i; f.dots(p, c, h, clamp((f.t - 0.04 * i) / 0.36), f.fly); if (f.t > RELEASE && !f.on) f.put('fxShell', f.arc(p, c, f.fly, h), 0.95, { turn: -f.dir * f.fly * 7 }); if (f.on) f.put('burst', c, (0.32 + 0.4 * f.after) * (1 - clamp(f.after * 3 - 1.2)), { turn: Math.floor(f.w * 12) }); });
}
function star(f: Frame, A: V3, c: V3, u: number): void { const e = 1 - clamp(f.after * 3 - 1.5); f.span('fxThread', A, c, u, 1, { fade: e }); for (let i = 0; i <= 4; i++) if (u >= i / 4) f.put('veStar', up(lerp(A, c, i / 4), 0.12 * f.k * S(i * 2.4)), (1.1 + 0.3 * S(f.w * 8 + i)) * e); }
/** The small fry all let go at once. */
const pins: Move = (f, _, to) => { to.forEach(({ a }, i) => { const p: V3 = [f.b.origin[0], 0.7 * f.k, f.b.origin[2] + 0.12 * (i % 5)], c = chest(a); f.dots(p, c, 0.5 + 0.08 * (i % 5), clamp((f.t - 0.03 * i) / 0.36), f.fly); if (!f.on && f.t > RELEASE) f.put('fxNote0', f.arc(p, c, f.fly, 0.5 + 0.08 * (i % 5)), 0.3); }); };

/** Draws a blow: `floor` first, then, when everybody has been drawn, the rest. */
export function strike(r: Rig, b: Blow, w: number, floor: boolean): void {
  const f = new Frame(r, b, w, floor), seen = new Set<Actor>(); const m = b.kind === 'pins' ? pins : b.kind === 'ult' ? MOVES[b.as].ult : MOVES[b.as][b.kind]; if (b.to.length || b.kind === 'ult') m?.(f, b.from, b.to);
  // The signs that mean the same whoever is hitting whom.
  for (const { a, help } of [...b.to, ...(b.kind === 'ult' ? b.heals : [])]) { if (seen.has(a)) continue; seen.add(a); const u = key(b.t, [0, 0], [0.12, 1.25], [0.2, 1]) * (1 - clamp(f.after * 3 - 1.4)); f.lie(help ? 'fxAid' : 'fxMark', feet(a), (1.12 + (f.on ? 0.35 * f.after : 0.07 * S(w * 12))) * u, { turn: (help ? -1 : 1) * b.t * 2.2 }); if (!f.on) f.put(help ? 'fxHelp' : 'fxPoint', [a.x + a.dx, high(a) + a.dy + (0.62 + 0.14 * S(w * 11)) * f.k, a.z + 0.3], 0.6 * u); }
}
/** Everything a hero's blows are drawn with, so that it is ready before the first of them. */
export const TOOLS: Record<HeroId, string[]> = { tallowDuchess: ['fxCandle', 'fxSnuffer', 'fxComet', 'fxPlus'], gnomon: ['fxShadow', 'fxSpike', 'fxSun'], vespertine: ['fxThread', 'fxSlash'], carrionAbacus: ['fxWire', 'fxBead'], mothTenor: ['fxStaff', 'fxNote0', 'fxNote1', 'fxMoth', 'fxSpiral'], lacuna: ['fxDash', 'fxVoid', 'laFist'], saintHalyard: ['fxBeam', 'fxCage', 'fxSun'], vintnerGhast: ['fxSplash', 'fxPour', 'fxGlass'], scrimshander: ['fxRope', 'fxTail', 'fxWave'], brassReliquary: ['fxShell', 'fxBlast'] };
export const SIGNS = ['fxMark', 'fxAid', 'fxPoint', 'fxHelp', 'drop', 'burst', 'splat0', 'smoke0', 'smoke1', 'feather', 'fxPlus'];
