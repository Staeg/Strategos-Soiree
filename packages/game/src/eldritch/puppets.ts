import { chain, hinge, shift, size, turn, type Look, type M4, type Press } from './press.ts';
import type { Studio } from './studio.ts';
/** How a drawing in many pieces is held together, and how it moves. All angles in radians, all times in seconds. */
export type Key = readonly [at: number, v: number];
/** A value that eases from key to key. */
export function key(t: number, ...k: Key[]): number { if (t <= k[0]![0]) return k[0]![1]; for (let i = 1; i < k.length; i++) if (t < k[i]![0]) { const [a, x] = k[i - 1]!, [b, y] = k[i]!; const u = (t - a) / (b - a); return x + (y - x) * u * u * (3 - 2 * u); } return k[k.length - 1]![1]; }
export type Act = 'idle' | 'strike' | 'answer' | 'struck';
export interface Doing { act: Act; t: number }

export class Puppets {
  constructor(private readonly p: Press, private readonly s: Studio) {}
  private put(name: string, m: M4, o?: Look): void { this.p.draw(this.s.get(name), m, o); }

  /** The Duchess, about ten units tall, feet at the origin, facing right. */
  duchess(at: M4, w: number, d: Doing, o: { look?: [number, number]; pale?: number; awake?: number; yaw?: number } = {}): void {
    const t = d.t, hit = d.act === 'strike', hurt = d.act === 'struck'; const beat = Math.sin(w * 2.1);
    const flap = 0.50 + 0.24 * beat + (hit ? key(t, [0, 0], [0.34, -0.55], [0.5, 0.75], [1.3, 0]) : 0) + (hurt ? key(t, [0, 0], [0.08, 0.7], [0.9, 0]) : 0);
    const lean = 0.03 * Math.sin(w * 1.3) + (hit ? key(t, [0, 0], [0.34, 0.20], [0.5, -0.36], [0.95, -0.28], [1.4, 0]) : 0) + (hurt ? key(t, [0, 0], [0.07, 0.42], [0.35, 0.30], [0.95, 0]) : 0);
    const bob = 0.14 * beat + (hit ? key(t, [0, 0], [0.34, 0.7], [0.5, -0.1], [1.4, 0]) : 0); const L = { pale: o.pale ?? 0 };
    const B = chain(at, shift(0, bob), turn(lean * 0.4)); const T = chain(B, shift(0, 4.1), turn(lean), shift(0, 0)), N = chain(T, shift(0, 1.68));
    for (const s of [-1, 1]) this.put('wing', chain(T, shift(s * 0.12, 0.9), size(s, 1), hinge(Math.max(-0.2, flap + s * (o.yaw ?? 0))), turn(0.10 + 0.06 * Math.sin(w * 2.1 - 0.7))), L);
    const back = 0.55 + 0.1 * Math.sin(w * 1.7) + (hurt ? key(t, [0, 0], [0.1, 1.7], [1, 0]) : 0) + (hit ? key(t, [0, 0], [0.34, 0.9], [0.55, 0.2], [1.4, 0]) : 0); const S0 = chain(T, shift(-0.56, 1.38), turn(-back)), E0 = chain(S0, shift(0, -1.44), turn(-0.75 - 0.15 * Math.sin(w * 1.1)));
    this.put('armLow', E0, L); this.put('armUp', S0, L);
    for (const [i, x] of [-1.15, -0.45, 0.4, 1.1].entries()) this.put(i % 2 ? 'footA' : 'footB', chain(at, shift(x + lean * -0.6, 1.0 + Math.max(0, bob) * 0.4 + 0.16 * Math.max(0, Math.sin(w * 3 + i * 1.9))), turn(0.18 * Math.sin(w * 3 + i * 1.9))), L);
    this.put('skirt', chain(B, shift(0, 1.0)), { ...L, wave: [0.10, 1.5, w * 2.4] }); this.put('torso', T, L); this.put('ruff', chain(N, turn(0.04 * Math.sin(w * 1.9))), L);
    const nod = -lean * 0.7 + 0.09 * Math.sin(w * 0.9); const H = chain(N, shift(0, 0.12), turn(nod)); this.put('head', H, L);
    const fl = 0.78 * (1 + 0.06 * Math.sin(w * 7)) * (o.awake ?? 1) * (hurt ? key(t, [0, 1], [0.08, 0.35], [0.9, 1]) : 1) * (hit ? key(t, [0, 1], [0.34, 1.35], [0.6, 1.1], [1.3, 1]) : 1); const F = chain(H, shift(0.02, 1.84), turn(-nod - lean * 0.5 + 0.05 * Math.sin(w * 5)), size(fl));
    this.put('flame', F, { ...L, wave: [0.13, 2.2, -w * 7] }); const g = o.look ?? [0.6, 0]; const blink = (w % 4.3) < 0.13 || (hurt && t < 0.35) ? 0.12 : 1; const E = chain(F, shift(0, 0.7), size(1, blink)); this.put('flameEye', E, L); if (blink > 0.5) this.put('iris', chain(E, shift(0.17 * g[0], 0.04 + 0.05 * g[1])), L);
    this.put('ruffFront', chain(N, shift(0, 0.12)), L);
    // The snuffer comes over the top and down.
    const a1 = 0.95 + 0.06 * Math.sin(w * 1.5) + (hit ? key(t, [0, 0], [0.34, 1.5], [0.5, 0.95], [0.95, 0.9], [1.4, 0]) : 0) + (hurt ? key(t, [0, 0], [0.08, -0.7], [0.9, 0]) : 0), a2 = 0.75 + (hit ? key(t, [0, 0], [0.34, 0.5], [0.5, -0.6], [0.95, -0.6], [1.4, 0]) : 0); const pole = 0.02 + 0.03 * Math.sin(w * 1.5) + (hit ? key(t, [0, 0], [0.34, 0.75], [0.5, -0.86], [0.95, -0.80], [1.4, 0]) : 0) + (hurt ? key(t, [0, 0], [0.08, 0.5], [0.9, 0]) : 0);
    const S1 = chain(T, shift(0.56, 1.38), turn(a1)), E1 = chain(S1, shift(0, -1.44), turn(a2)); this.put('snuffer', chain(E1, shift(0, -1.62), turn(pole - a1 - a2 - lean * 1.4), size(-1.28, 1.28)), L); this.put('armGrip', E1, L); this.put('armUp', S1, L);
  }

  /** The Reliquary, about seven units tall, facing right until told otherwise. */
  reliquary(at: M4, w: number, d: Doing, o: { open?: number; pale?: number; roll?: number; yaw?: number } = {}): void {
    const t = d.t, fire = d.act === 'answer', hurt = d.act === 'struck'; const L = { pale: o.pale ?? 0 };
    const kick = fire ? key(t, [0, 0], [0.36, 0.25], [0.42, -0.9], [1.2, 0]) : hurt ? key(t, [0, 0], [0.07, -0.95], [0.9, 0]) : 0; const lean = 0.02 * Math.sin(w * 1.1) + (fire ? key(t, [0, 0], [0.36, -0.08], [0.43, 0.16], [1.1, 0]) : 0) + (hurt ? key(t, [0, 0], [0.07, 0.24], [0.4, -0.08], [0.8, 0]) : 0);
    const open = Math.min(1, (o.open ?? 0.62) + 0.04 * Math.sin(w * 1.3) + (fire ? key(t, [0, 0], [0.3, 0.38], [1.4, 0.38], [2, 0]) : 0) - (hurt ? key(t, [0, 0], [0.06, 0.5], [0.9, 0]) : 0)); const roll = (o.roll ?? 0) - kick;
    const B = chain(at, shift(kick, 2.1 + 0.05 * Math.sin(w * 2.2)), turn(lean)); for (const x of [-1.25, 1.15]) this.put('wheel', chain(at, shift(x + kick, 1.32, -0.25), turn(-roll / 1.3 + x)), L);
    this.put('shrine', B, L); if (open > 0.03) {
      this.put('halo', chain(B, shift(0, 2.42, 0.04), turn(w * 0.35 + (fire ? key(t, [0, 0], [0.5, 3.2], [1.6, 4.2]) : 0)), size(0.80)), L); this.put('saint', chain(B, shift(0, 0.32 + 0.05 * Math.sin(w * 1.7), 0.08), size(0.98)), { ...L, wave: [0.03, 1.6, w * 2] });
      const sing = fire ? key(t, [0, 0.3], [0.2, 1.25], [1.2, 1.2], [1.8, 0.3]) : 0.35 + 0.2 * Math.sin(w * 2.6); for (let i = 0; i < 6; i++) { const a = 0.35 + (i / 5) * (Math.PI - 0.7); this.put(`sing${i % 3}`, chain(B, shift(-Math.cos(a) * 0.96, 1.05 + Math.sin(a) * 2.25 - 0.55 * Math.abs(Math.cos(a)), 0.12), turn((a - Math.PI / 2) * -0.4), size(0.86, 0.86 * Math.max(0.16, sing + 0.3 * Math.sin(w * 9 + i * 1.7) * (fire ? 1 : 0.35)))), L); }
    }
    for (const s of [-1, 1]) { const a = -Math.min(2.75, open * 2.55 + (s < 0 ? (o.yaw ?? 0) * 2 : 0)), c = Math.cos(a); this.put(c > 0 ? 'doorOut' : 'doorIn', chain(B, shift(s * -1.32, 0.02, 0.16), size(s, 1), hinge(a)), L); }
    const swell = fire ? key(t, [0, 1], [0.34, 1.35], [0.43, 0.86], [0.7, 1.05], [1, 1]) : 1 + 0.02 * Math.sin(w * 3); const lift = 0.10 + 0.04 * Math.sin(w * 1.4) + (fire ? key(t, [0, 0], [0.34, 0.12], [0.43, 0.42], [1.2, 0]) : 0) + (hurt ? key(t, [0, 0], [0.08, -0.4], [0.8, 0]) : 0);
    this.put('throat', chain(at, shift(-0.1 + kick, 2.0, 0.3), turn(lift), size(0.84 / Math.sqrt(swell), 0.84 * swell)), { ...L, wave: [0, 0, 0] });
  }

  minion(at: M4, w: number, i: number, swap: number): void { const h = Math.abs(Math.sin(w * 5 + i * 1.3)); this.put(`minion${i % 3}`, chain(at, shift(0, h * 0.16), turn(0.12 * Math.sin(w * 5 + i * 1.3))), { swap }); }
  tower(at: M4, w: number, look: [number, number], swap: number, i: number): void {
    const sway = 0.03 * Math.sin(w * 0.9 + i); this.put('stalk', at, { swap, curl: sway }); const O = chain(at, shift(Math.sin(sway) * 2, 4.35), turn(sway * 1.5)); this.put('orb', O, { swap }); this.put('orbIris', chain(O, shift(look[0] * 0.36, look[1] * 0.26)), { swap });
    const b = (w + i * 1.7) % 5.2 < 0.16 ? 0.0 : 0.62; this.put('orbLid', chain(O, shift(0, b * 0.5), size(1.02, 1 - b * 0.55)), { swap });
  }
}
