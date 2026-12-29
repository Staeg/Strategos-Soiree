import type { HeroId } from '@soiree/sim';
import { chain, hinge, shift, size, turn, type Look, type M4 } from './press.ts';
/**
 * How drawings in many pieces are held together, and how they move. Angles are
 * in radians and lengths in the drawings' own units; every hero stands with
 * its feet at the origin and faces right. Whoever does the drawing (the press,
 * or a plain canvas for portraits) hands in a `Rig`.
 */
export interface Rig { put(name: string, m: M4, o?: Look): void }
export type Key = readonly [at: number, v: number];
/** A value that eases from key to key. */
export function key(t: number, ...k: Key[]): number { if (t <= k[0]![0]) return k[0]![1]; for (let i = 1; i < k.length; i++) if (t < k[i]![0]) { const [a, x] = k[i - 1]!, [b, y] = k[i]!; const u = (t - a) / (b - a); return x + (y - x) * u * u * (3 - 2 * u); } return k[k.length - 1]![1]; }

export type Act = 'idle' | 'attack' | 'ability' | 'ult' | 'struck';
/** What somebody is doing, and for how long they have been at it. */
export interface Doing { act: Act; t: number }
/** Every blow keeps the same time: wound up until RELEASE, on its target at LAND, over at DONE. */
export const RELEASE = 0.42, LAND = 0.66, DONE = 1.15;

export interface Pose {
  w: number; d: Doing;
  /** 0 standing, 1 walking. */
  walk?: number;
  /** Which way the target lies, up or down from level. */
  aim?: number;
  look?: Look; gaze?: [number, number]; yaw?: number;
}
/** The three parts of a blow, each 0..1, and the shudder of being hit. */
interface Beat { wind: number; hit: number; act: boolean; big: boolean; hurt: number; t: number; w: number; walk: number; aim: number; L: Look; gaze: [number, number]; yaw: number }
function beat(q: Pose): Beat {
  const { act: a, t } = q.d, act = a === 'attack' || a === 'ability' || a === 'ult';
  return { act, big: a === 'ability' || a === 'ult', t, w: q.w, walk: q.walk ?? 0, aim: q.aim ?? 0, L: q.look ?? {}, gaze: q.gaze ?? [0.6, 0], yaw: q.yaw ?? 0.2, wind: act ? key(t, [0, 0], [0.32, 1], [RELEASE, 1], [0.58, 0]) : 0, hit: act ? key(t, [0, 0], [RELEASE, 0], [0.56, 1], [0.82, 0.85], [DONE, 0]) : 0, hurt: a === 'struck' ? key(t, [0, 0], [0.07, 1], [0.28, 0.7], [0.75, 0]) : 0 };
}
type Draw = (r: Rig, at: M4, b: Beat) => void;
const S = Math.sin;

// ---- the ten -------------------------------------------------------------------------------
const duchess: Draw = (r, at, b) => {
  const { w, t, wind, hit, hurt, L, big } = b, tempo = S(w * 2.1);
  const flap = 0.5 + 0.24 * tempo - 0.55 * wind + 0.75 * hit + 0.7 * hurt, lean = 0.03 * S(w * 1.3) + 0.2 * wind - 0.34 * hit + 0.4 * hurt, bob = 0.14 * tempo + 0.8 * wind - 0.1 * hit + 0.1 * b.walk * Math.abs(S(w * 6));
  const B = chain(at, shift(0, bob), turn(lean * 0.4)), T = chain(B, shift(0, 4.1), turn(lean)), N = chain(T, shift(0, 1.68));
  for (const s of [-1, 1]) r.put('wing', chain(T, shift(s * 0.12, 0.9), size(s, 1), hinge(Math.max(-0.2, flap + s * b.yaw)), turn(0.1 + 0.06 * S(w * 2.1 - 0.7))), L);
  const S0 = chain(T, shift(-0.56, 1.38), turn(-(0.55 + 0.1 * S(w * 1.7) + 1.6 * hurt + 0.9 * wind))), E0 = chain(S0, shift(0, -1.44), turn(-0.75 - 0.15 * S(w * 1.1))); r.put('armLow', E0, L); r.put('armUp', S0, L);
  for (const [i, x] of [-1.15, -0.45, 0.4, 1.1].entries()) r.put(i % 2 ? 'footA' : 'footB', chain(at, shift(x - lean * 0.6, 1 + Math.max(0, bob) * 0.4 + 0.16 * Math.max(0, S(w * (3 + 5 * b.walk) + i * 1.9))), turn((0.18 + 0.2 * b.walk) * S(w * (3 + 5 * b.walk) + i * 1.9))), L);
  r.put('skirt', chain(B, shift(0, 1)), { ...L, wave: [0.1, 1.5, w * 2.4] }); r.put('torso', T, L); r.put('ruff', chain(N, turn(0.04 * S(w * 1.9))), L);
  const nod = -lean * 0.7 + 0.09 * S(w * 0.9), H = chain(N, shift(0, 0.12), turn(nod)); r.put('head', H, L);
  // For the Gutter she throws her own flame, and is dark until it comes back.
  const lit = big && b.act ? key(t, [0, 1], [0.34, 1.7], [RELEASE, 1.5], [0.5, 0.12], [0.95, 0.12], [DONE, 1.1]) : 1 + 0.35 * wind, F = chain(H, shift(0.02, 1.84), turn(-nod - lean * 0.5 + 0.05 * S(w * 5)), size(0.78 * (1 + 0.06 * S(w * 7)) * lit * (1 - 0.6 * hurt)));
  r.put('flame', F, { ...L, wave: [0.13, 2.2, -w * 7] }); const blink = w % 4.3 < 0.13 || hurt > 0.5 ? 0.12 : 1, E = chain(F, shift(0, 0.7), size(1, blink)); r.put('flameEye', E, L); if (blink > 0.5) r.put('iris', chain(E, shift(0.17 * b.gaze[0], 0.04 + 0.05 * b.gaze[1])), L);
  r.put('ruffFront', chain(N, shift(0, 0.12)), L);
  const a1 = 0.95 + 0.06 * S(w * 1.5) + 1.5 * wind + 0.2 * hit - 0.7 * hurt, a2 = 0.75 + 0.5 * wind - 0.6 * hit, pole = 0.02 + 0.03 * S(w * 1.5) + 0.75 * wind - 0.8 * hit + 0.5 * hurt;
  const S1 = chain(T, shift(0.56, 1.38), turn(a1)), E1 = chain(S1, shift(0, -1.44), turn(a2)); r.put('snuffer', chain(E1, shift(0, -1.62), turn(pole - a1 - a2 - lean * 1.4), size(-1.28, 1.28)), L); r.put('armGrip', E1, L); r.put('armUp', S1, L);
};
const reliquary: Draw = (r, at, b) => {
  const { w, t, wind, hit, hurt, L } = b, kick = b.act ? key(t, [0, 0], [0.36, 0.25], [RELEASE + 0.04, -0.9], [DONE, 0]) : -0.95 * hurt, lean = 0.02 * S(w * 1.1) - 0.08 * wind + 0.14 * hit + 0.22 * hurt;
  const open = Math.min(1, 0.62 + 0.04 * S(w * 1.3) + 0.38 * Math.max(wind, hit) - 0.5 * hurt), B = chain(at, shift(kick, 2.1 + 0.05 * S(w * 2.2)), turn(lean));
  for (const x of [-1.25, 1.15]) r.put('wheel', chain(at, shift(x + kick, 1.32, -0.25), turn(-w * 2.4 * b.walk - kick / 1.3 + x)), L);
  r.put('shrine', B, L); r.put('halo', chain(B, shift(0, 2.42, 0.04), turn(w * 0.35 + (b.act ? key(t, [0, 0], [0.5, 3.2], [DONE, 4.2]) : 0)), size(0.8)), L); r.put('saint', chain(B, shift(0, 0.32 + 0.05 * S(w * 1.7), 0.08), size(0.98)), { ...L, wave: [0.03, 1.6, w * 2] });
  for (let i = 0; i < 6; i++) { const a = 0.35 + (i / 5) * (Math.PI - 0.7), ring = S(w * (b.act ? 16 : 2.4) + i * 1.7) * (b.act ? 0.7 : 0.16); r.put(`bell${i % 3}`, chain(B, shift(-Math.cos(a) * 0.96, 1.25 + S(a) * 2.2 - 0.55 * Math.abs(Math.cos(a)), 0.12), turn(ring), shift(0, -0.3), size(0.95)), L); }
  for (const s of [-1, 1]) { const a = -Math.min(2.75, open * 2.55 + (s < 0 ? b.yaw * 2 : 0)); r.put(Math.cos(a) > 0 ? 'doorOut' : 'doorIn', chain(B, shift(s * -1.32, 0.02, 0.16), size(s, 1), hinge(a)), L); }
  const swell = b.act ? key(t, [0, 1], [0.34, 1.35], [RELEASE, 0.86], [0.7, 1.05], [1, 1]) : 1 + 0.02 * S(w * 3), lift = 0.1 + 0.04 * S(w * 1.4) + (b.act ? key(t, [0, 0], [0.25, b.aim], [0.8, b.aim], [DONE, 0]) : 0) + 0.3 * hit - 0.4 * hurt;
  r.put('horn', chain(at, shift(-0.1 + kick, 2, 0.3), turn(lift), size(0.8 / Math.sqrt(swell), 0.8 * swell)), L);
};
const gnomon: Draw = (r, at, b) => {
  const { w, wind, hit, hurt, L } = b, stride = b.walk * S(w * 5), lean = -0.05 + 0.02 * S(w * 1.2) + 0.16 * wind - 0.4 * hit + 0.42 * hurt, drop = 0.5 * hit + 0.05 * S(w * 2);
  const B = chain(at, shift(-0.3 * hurt, 4.3 - drop)); const leg = (x: number, a: number, k: number) => { const H = chain(B, shift(x, 0), turn(a)); r.put('gnThigh', H, L); r.put('gnShin', chain(H, shift(0, -2.05), turn(k)), L); };
  const T = chain(B, turn(lean)), D = chain(T, shift(-0.35, 1.75), turn(-Math.floor(w * 2) * 0.1047 - 6 * (b.act ? b.t : 0)));
  leg(-0.32, -0.12 - 0.35 * stride - 0.5 * hit, 0.02 - 0.3 * Math.max(0, stride) + 0.1 * hit); r.put('gnDial', D, L); r.put('gnFin', chain(T, shift(-0.35, 1.75), turn(0.62 + 0.3 * wind), size(-1, 1)), L);
  const back = chain(T, shift(-0.6, 2.1), turn(-0.35 - 0.8 * hurt - 0.5 * wind)); r.put('gnArmLow', chain(back, shift(0, -1.45), turn(0.5)), L); r.put('gnArmUp', back, L);
  leg(0.3, 0.14 + 0.35 * stride + 0.75 * hit, -0.06 - 0.3 * Math.max(0, -stride) - 0.65 * hit); r.put('gnTorso', T, L); r.put('gnHead', chain(T, shift(0.05, 2.5), turn(-lean * 0.8 + 0.06 * S(w * 0.8) - 0.2 * hurt)), L);
  const a = 0.75 + 0.04 * S(w * 1.4) + 1.9 * wind + 0.55 * hit - 0.8 * hurt, e = 0.9 - 0.5 * wind - 0.7 * hit, A = chain(T, shift(0.62, 2.1), turn(a)), E = chain(A, shift(0, -1.45), turn(e)); r.put('gnSword', chain(E, shift(0.02, -1.55), turn(-a - e - lean + 0.12 + 0.7 * wind - 1.75 * hit)), L); r.put('gnArmLow', E, L); r.put('gnArmUp', A, L);
};
const vespertine: Draw = (r, at, b) => {
  const { w, wind, hit, hurt, L, t } = b, bob = 0.12 * S(w * 1.6), lean = 0.04 * S(w * 0.9) + 0.14 * wind - 0.3 * hit + 0.4 * hurt - 0.1 * b.walk; // she folds shut, and opens somewhere else
  const shut = b.act ? key(t, [0, 1], [0.3, 0.9], [0.4, 0.06], [0.5, 1.1], [0.84, 1.1], [0.92, 0.06], [1.02, 1]) : 1, B = chain(at, shift(0, 3.7 + bob), size(shut, 2 - shut > 1.5 ? 1.15 : 1), turn(lean)), N = chain(B, shift(0, 2.7));
  for (const s of [-1, 1]) r.put('veCloak', chain(N, shift(0, -0.1), size(s * (0.8 + 0.12 * S(w * 1.3 + s) + 0.35 * hit + 0.25 * hurt), 1), turn(-0.04)), { ...L, wave: [0.12, 1.1, w * 2.2 + s] });
  const A0 = chain(B, shift(-0.42, 2.25), turn(-0.5 - 0.1 * S(w * 1.2) - 1.1 * hurt - 0.6 * wind)); r.put('veArm', A0, L); r.put('veBody', B, L); r.put('veHead', chain(N, shift(0.02, 0), turn(-lean + 0.07 * S(w * 0.8))), L);
  const a = 0.95 + 0.06 * S(w * 1.3) + 1.7 * wind - 0.1 * hit - 0.8 * hurt, A = chain(B, shift(0.42, 2.25), turn(a)); r.put('veScythe', chain(A, shift(0, -2.3), turn(-a - lean + 0.05 + 0.9 * wind - 1.5 * hit)), L); r.put('veArm', A, L);
  for (let i = 0; i < 5; i++) { const q = w * 0.7 + i * 1.257; r.put('veStar', chain(B, shift(2.3 * Math.cos(q), 0.9 + 0.9 * S(q) + i * 0.45), turn(q), size(0.6 + 0.35 * S(q * 2))), L); }
};
const abacus: Draw = (r, at, b) => {
  const { w, wind, hit, hurt, L, t } = b, stride = b.walk * S(w * 5), lean = -0.12 + 0.02 * S(w * 1.1) + 0.16 * wind - 0.24 * hit + 0.42 * hurt, B = chain(at, shift(-0.25 * hurt, 3.3 + 0.05 * S(w * 2.2) + 0.25 * wind)), T = chain(B, turn(lean));
  for (const s of [-1, 1]) r.put('caLeg', chain(at, shift(s * 0.42, 2.25), turn(0.06 * s + 0.35 * stride * s)), L);
  const F = chain(T, shift(-0.45, 0.2), turn(0.1)); r.put('caFrame', F, L); for (let i = 0; i < 5; i++) { const rest = 0.66 * (((i * 7) % 5) / 2 - 1) * 0.9, go = b.act ? key(t, [0, 0], [0.1 + i * 0.05, 0], [0.2 + i * 0.05, 1]) : 0.5 + 0.5 * S(w * 0.5 + i * 2.4); r.put('caBeads', chain(F, shift(rest + (0.72 - rest) * go, 2.44 - i * 0.54)), L); }
  const flap = 0.35 + 0.08 * S(w * 1.5) + 1.3 * wind - 0.2 * hit + 0.9 * hurt; r.put('caWing', chain(T, shift(-0.72, 2.3), turn(-flap)), L); r.put('caCoat', T, { ...L, wave: [0.05, 1.2, w * 2] });
  const N = chain(T, shift(0.05, 2.62), turn(-lean * 0.5 + 0.05 * S(w * 0.9) + 0.35 * wind - 0.5 * hit + 0.3 * hurt)); r.put('caNeck', N, L); r.put('caHead', chain(N, shift(0.62, 1.8), turn(0.08 * S(w * 0.7 + 1) - 0.1 * wind + 0.15 * hit)), L);
  r.put('caWing', chain(T, shift(0.72, 2.3), size(-1, 1), turn(-flap - 0.2 - 0.9 * hit)), L);
};
const tenor: Draw = (r, at, b) => {
  const { w, wind, hit, hurt, L } = b, lean = 0.02 * S(w * 1.2) + 0.1 * wind - 0.08 * hit + 0.32 * hurt, puff = 1 + 0.02 * S(w * 2) + 0.12 * wind - 0.05 * hit, open = 0.62 + 0.05 * S(w * 1.4) - 0.2 * wind + 0.5 * hit + 0.2 * hurt;
  const B = chain(at, shift(0, 2.5 + 0.08 * b.walk * Math.abs(S(w * 5)))), T = chain(B, turn(lean)); for (const s of [-1, 1]) r.put('moMantle', chain(T, shift(s * 0.3, 2.75), size(s * open * 1.2, 1), turn(0.05 + 0.25 * hit)), { ...L, wave: [0.05, 0.9, w * 1.8] });
  for (const s of [-1, 1]) r.put('moFoot', chain(at, shift(s * 0.6, 0.5 + 0.25 * b.walk * Math.max(0, S(w * 5 + s * 1.57)))), L);
  const A0 = chain(T, shift(-1.35, 1.7), turn(-0.4 - 0.08 * S(w) - 1.7 * hit - 0.9 * hurt)); r.put('moArm', A0, L); r.put('moBody', chain(T, size(puff, 2 - puff)), L);
  const H = chain(T, shift(0.05, 2.85 + 0.2 * wind), turn(-lean + 0.05 * S(w * 0.9) + 0.16 * Math.max(wind, hit))); for (const s of [-1, 1]) r.put('moAntenna', chain(H, shift(s * 0.36, 1.3), size(s, 1), turn(0.08 * S(w * 2.3 + s) + 0.25 * hit)), L); r.put('moHead', H, L);
  const a = 0.55 + 0.05 * S(w * 1.1) + 1.4 * Math.max(wind, hit) - 0.6 * hurt, A = chain(T, shift(1.35, 1.7), turn(a)); r.put('moLantern', chain(A, shift(0, -2.45), turn(-a - lean + 0.12 * S(w * 1.7))), L); r.put('moArm', A, L);
};
const lacuna: Draw = (r, at, b) => {
  const { w, wind, hit, hurt, L, t } = b, bob = 0.1 * S(w * 1.4), lean = 0.03 * S(w * 0.8) + 0.12 * wind - 0.16 * hit + 0.35 * hurt, B = chain(at, shift(0, 3.4 + bob), turn(lean)), far = 1 + 0.5 * hurt; // hurt, the pieces lose track of each other
  for (const s of [-1, 1]) r.put('laShoe', chain(at, shift(s * 0.62, 0.28 + 0.35 * b.walk * Math.max(0, S(w * 5 + s * 1.57)))), L);
  r.put('laSuit', B, { ...L, wave: [0.04, 1.4, w * 1.6] }); r.put('laGlove', chain(B, shift(-1.85 * far, 0.5 + 0.2 * S(w * 1.2) - 0.4 * hurt), size(-0.95, 0.95), turn(-0.35 + 0.15 * S(w * 1.6) + 0.6 * wind)), L);
  r.put('laCollar', chain(B, shift(0, 2.6 * far)), L); const H = chain(B, shift(0.04, 3.15 * far + 0.06 * S(w * 1.9)), turn(-lean + 0.05 * S(w * 0.7))); r.put('laSquare', chain(H, size(1 + 0.25 * wind)), L); r.put('laHat', chain(H, shift(0.05, 2.2 * far + 0.5 * wind), turn(-0.1 + 0.05 * S(w * 1.1) + 0.6 * hurt)), L);
  if (!(b.act && t > 0.3 && t < 0.98)) r.put(b.act ? 'laFist' : 'laGlove', chain(B, shift(1.85 * far, 0.6 + 0.2 * S(w * 1.2 + 2) + 0.8 * wind), turn(-0.25 + 0.15 * S(w * 1.5) + 0.3 * wind), size(0.95)), L);
};
const halyard: Draw = (r, at, b) => {
  const { w, wind, hit, hurt, L } = b, lean = 0.015 * S(w) + 0.07 * wind - 0.1 * hit + 0.26 * hurt + 0.05 * b.walk * S(w * 4), B = chain(at, shift(0, 0.72 + 0.1 * b.walk * Math.abs(S(w * 4))), turn(lean));
  for (const s of [-1, 1]) r.put('haBoot', chain(at, shift(s * 0.7 - 0.1, 0.3 + 0.25 * b.walk * Math.max(0, S(w * 4 + s * 1.57)))), L); const A0 = chain(B, shift(-1.2, 4.05), turn(-0.35 - 0.05 * S(w * 1.1) - 0.8 * hurt - 0.5 * wind)); r.put('haArm', A0, L); r.put('haBody', B, L);
  const H = chain(B, shift(0, 4.72), turn(-lean * 0.6)); r.put('haLamp', chain(H, size(1 + 0.08 * wind)), L); r.put('haRoof', chain(H, shift(0.02, 1.82 + 0.35 * wind), turn(0.03 * S(w * 1.3) + 0.12 * wind)), L); r.put('haCape', chain(B, shift(0, 4.5)), { ...L, wave: [0.05, 1.4, w * 2] });
  const a = 0.45 + 0.05 * S(w * 1.2) + 0.9 * wind + 0.7 * hit - 0.5 * hurt, A = chain(B, shift(1.2, 4.05), turn(a)); r.put('haArm', A, L); r.put('haBuoy', chain(A, shift(0, -2.6), turn(-a + 0.3 * S(w * 0.7))), L);
};
const ghast: Draw = (r, at, b) => {
  const { w, wind, hit, hurt, L } = b, bob = 0.18 * S(w * 1.5), lean = 0.05 * S(w * 0.8) + 0.22 * wind - 0.3 * hit + 0.4 * hurt - 0.1 * b.walk, B = chain(at, shift(0, 4.25 + bob), turn(lean)); r.put('viTail', chain(at, shift(0.05, 4.05 + bob)), { ...L, wave: [0.22, 1.3, w * 3] });
  const A0 = chain(B, shift(-0.82, 2.2), turn(-2.2 + 0.06 * S(w * 1.4) + 0.3 * hurt)); r.put('viArm', A0, L); r.put('viTray', chain(A0, shift(0, -2.42), turn(2.2 - lean + 0.05 * S(w * 2) + 0.4 * hurt)), L); r.put('viCoat', B, { ...L, wave: [0.05, 1.2, w * 2.2] }); r.put('viHead', chain(B, shift(0, 2.75 + 0.07 * S(w * 1.9)), turn(-lean * 0.6 + 0.1 * S(w * 0.9) + 0.5 * hurt)), L);
  const a = 0.85 + 0.05 * S(w * 1.1) + 1.8 * wind + 0.5 * hit - 0.8 * hurt, A = chain(B, shift(0.82, 2.2), turn(a)); r.put('viCarafe', chain(A, shift(0, -2.35), turn(-a - lean + (b.act ? 0.5 * wind - 2.2 * hit : 0.05 * S(w * 1.7)))), L); r.put('viArm', A, L); r.put('viNapkin', chain(A, shift(0.02, -1.0), turn(-a + 0.12 * S(w * 2.2)), size(0.9)), L);
};
const scrimshander: Draw = (r, at, b) => {
  const { w, wind, hit, hurt, L, t } = b, stride = b.walk * S(w * 4.5), lean = -0.05 + 0.02 * S(w) + 0.22 * wind - 0.28 * hit + 0.32 * hurt, B = chain(at, shift(-0.2 * hurt, 0.95 + 0.06 * Math.abs(stride)), turn(lean));
  for (const s of [-1, 1]) r.put('scBoot', chain(at, shift(s * 0.72 + 0.35 * s * stride, 0.3 + 0.2 * Math.max(0, stride * s))), L); const A0 = chain(B, shift(-1.0, 2.7), turn(-0.3 - 0.05 * S(w * 1.2) - 1.0 * hurt + 1.9 * wind + 0.9 * hit)); r.put('scArm', A0, L); r.put('scCoat', B, L); r.put('scCoil', chain(B, shift(-1.15, 1.1), turn(0.2 + 0.06 * S(w * 1.6))), L);
  const H = chain(B, shift(0.62, 3.55), turn(-lean * 0.7 + 0.05 * S(w * 0.9) + 0.25 * hurt)); r.put('scHead', H, L); r.put('scFish', chain(H, shift(0.22 + 0.28 * S(w * 0.9), 0.62 + 0.08 * S(w * 2.3)), size(S(w * 0.9 + 1.57) > 0 ? 0.8 : -0.8, 0.8)), L); r.put('scHat', chain(H, shift(0.02, 1.5 + 0.2 * hurt), turn(0.04 * S(w * 1.1))), L);
  const a = 0.6 + 0.04 * S(w * 1.2) + 2.0 * wind + 0.7 * hit - 0.5 * hurt, A = chain(B, shift(1.0, 2.75), turn(a)); if (!(b.act && t > RELEASE && t < 1.0)) r.put('scTusk', chain(A, shift(0, -2.65), turn(-a - lean + 0.06 - (1.35 - b.aim) * Math.max(wind, hit))), L); r.put('scArm', A, L);
};

/** `size` evens out how big they were drawn; `tall` is how high the bar over the head goes, `chest` where a blow lands, before that. */
export interface Puppet { draw(r: Rig, at: M4, q: Pose): void; size: number; tall: number; chest: number; /** How far towards the target it carries itself, 0..1, and how high. */ go?(t: number, big: boolean): [along: number, up: number] }
const made = (d: Draw, size: number, tall: number, chest: number, go?: Puppet['go']): Puppet => ({ draw: (r, at, q) => d(r, at, beat(q)), size, tall, chest, ...(go && { go }) });
export const PUPPETS: Record<HeroId, Puppet> = {
  tallowDuchess: made(duchess, 0.94, 10.6, 5, (t, big) => (big ? [0, 0] : [key(t, [0, 0], [0.34, -0.06], [0.58, 0.26], [0.85, 0.24], [DONE, 0]), key(t, [0, 0], [0.4, 0.5], [0.6, 0])])),
  gnomon: made(gnomon, 1.02, 9.6, 5.3, (t) => [key(t, [0, 0], [0.4, -0.04], [0.58, 0.12], [0.85, 0.12], [DONE, 0]), 0]),
  // She is simply there, and then she is not.
  vespertine: made(vespertine, 1.02, 9.7, 5, (t) => [t > 0.4 && t < 0.92 ? 1 : 0, 0]),
  carrionAbacus: made(abacus, 1.04, 9.4, 5.2, (t) => [key(t, [0, 0], [0.36, -0.05], [0.56, 0.14], [0.85, 0.12], [DONE, 0]), key(t, [0, 0], [0.4, 0.4], [0.6, 0])]),
  mothTenor: made(tenor, 1.08, 9.2, 3.8),
  lacuna: made(lacuna, 1.06, 9.4, 4.4),
  saintHalyard: made(halyard, 1.12, 8.9, 4),
  vintnerGhast: made(ghast, 0.96, 10.3, 5.4),
  scrimshander: made(scrimshander, 1.24, 7.2, 3.2),
  brassReliquary: made(reliquary, 1.28, 7.2, 3.4),
};

// ---- the small fry ---------------------------------------------------------------------------
export function minion(r: Rig, at: M4, w: number, i: number, o: Look & { hop?: number } = {}): void { const k = o.hop ?? 1, h = Math.abs(S(w * 7 + i * 1.3)) * k; r.put(`minion${i % 3}`, chain(at, shift(0, h * 0.3), turn(0.14 * k * S(w * 7 + i * 1.3))), o); }
export function tower(r: Rig, at: M4, w: number, look: [number, number], i: number, o: Look = {}): void {
  const sway = 0.03 * S(w * 0.9 + i), O = chain(at, shift(S(sway) * 2, 4.35), turn(sway * 1.5)); r.put('stalk', at, { ...o, curl: sway }); r.put('orb', O, o); r.put('orbIris', chain(O, shift(look[0] * 0.36, look[1] * 0.26)), o);
  const b = (w + i * 1.7) % 5.2 < 0.16 ? 0 : 0.62; r.put('orbLid', chain(O, shift(0, b * 0.5), size(1.02, 1 - b * 0.55)), o);
}
