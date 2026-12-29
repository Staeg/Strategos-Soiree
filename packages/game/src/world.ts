import { CAMPS, CELLS, cellAt, createMatch, distance, LANES, LANES_AT, NEIGHBOURS, STRUCTURE_SITES, territory, type LaneId, type Side } from '@soiree/sim';
import { type Art, HEX, type Land, roadPoint, type Shut, SHUT, tile } from './land.ts';
import { hash, mix } from './pen.ts';
import { chain, hinge, shift, size, tip, turn, type Bend, type Camera, type Look, type M4, type Press } from './press.ts';
import { type Doing, Puppets } from './puppets.ts';
import type { Studio } from './studio.ts';
/**
 * The estate and the battlefield, which are the same place. Every cell here is
 * a cell of the sim's own board, and everything stands on one. In a fight the
 * contested cell swells until it holds the fighters, and the rest of the
 * estate sits up behind it to watch.
 */
export type Who = 'duchess' | 'reliquary';
export const HOME: Record<Who, number> = { duchess: cellAt(-1, 0), reliquary: cellAt(1, 0) };
/** The cell being fought over. */
export const ARENA = cellAt(0, 0);
const R = HEX / 100, W = R * Math.sqrt(3), H = R * 1.5, FLAT = tip(Math.PI / 2), LEAN = 0.34;
export const centre = (c: number): [number, number] => [(CELLS[c]!.q + CELLS[c]!.r / 2) * W, CELLS[c]!.r * H];
const smooth = (a: number, b: number, t: number): number => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

/** How far the board has turned into a battlefield, taken apart: 0 the map, 1 the fight. */
export interface Morph { k: number; grow: number; bend: number }
const SPREAD = 2.7;
export const morph = (k: number): Morph => ({ k, grow: mix(1, SPREAD, smooth(0.05, 0.85, k)), bend: smooth(0.22, 1, k) });
const BACK = 1.15, FRONT = 1.25, ROLL = 5;
export const bendOf = (m: Morph): Bend => ({ back: -3.4, front: 3.7, radius: ROLL, up: BACK * m.bend, down: FRONT * m.bend });

// ---- the ground, cell by cell -----------------------------------------------------------
const way = (l: LaneId, i: number): [number, number] => { const p = LANES[l], n = NEIGHBOURS[p[i]!]!; return [i ? n.indexOf(p[i - 1]!) : -1, i < p.length - 1 ? n.indexOf(p[i + 1]!) : -1]; };
/** A point on a lane, in the world; the whole part of `u` counts cells, so `i + 0.5` is the middle of one. */
export function along(l: LaneId, u: number): [number, number] { const p = LANES[l], i = Math.min(p.length - 1, Math.max(0, Math.floor(u))), [a, b] = way(l, i), [x, z] = centre(p[i]!), [dx, dz] = roadPoint(a, b, u - i); return [x + dx / 100, z + dz / 100]; }
/** Room to stand on a cell without standing on its road. */
function beside(c: number): [number, number] { const l = LANES_AT[c]!; if (l.length !== 1) return [0, 0]; const [a, b] = way(l[0]!, LANES[l[0]!].indexOf(c)); const m = roadPoint(a, b, 0.5), n = Math.hypot(...m); if (n > 20) return [(-m[0] / n) * 0.62, (-m[1] / n) * 0.62]; const p = roadPoint(a, b, 1), q = roadPoint(a, b, 0), d = Math.hypot(p[0] - q[0], p[1] - q[1]); let [x, z] = [-(p[1] - q[1]) / d, (p[0] - q[0]) / d]; if (z > 0) [x, z] = [-x, -z]; return [x * 0.86, z * 0.86]; }

interface Thing { name: string; c: number; dx: number; dz: number; s: number; flip: number; side: Side; kind: 'prop' | 'tower' }
interface Cell { c: number; x: number; z: number; shut: Shut | null; tile: string; art: () => Art; open: number; want: number; at: number }
const MATCH = createMatch(8), WILD: readonly Land[] = ['maze', 'spores', 'water', 'sky', 'lawn', 'dial'], LANE: Record<LaneId, Land> = { 0: 'lawn', 1: 'chess', 2: 'leaves' };
const FIT: Record<string, number> = { wallflowers: 0.66, cloakroom: 0.92, topiary: 0.98, chandelier: 0.86, wyrm: 0.98, umbrellas: 0.92, mushroom: 1.0, handtree: 0.86, knight: 0.92, lamp: 0.8, door: 0.95, teahouse: 0.98, snailhouse: 0.98, opera: 0.74, heron: 0.62, stalk: 0.48 };
export interface Bit { name: string; x: number; y: number; z: number; vx: number; vy: number; spin: number; s: number; age: number; life: number; fall: number; grow: number }

export class World {
  readonly cells: Cell[]; readonly things: Thing[] = []; readonly pointer = { x: 0, z: 40, c: -1 }; private readonly puppets: Puppets; private woken = false;
  // the fight
  readonly bits: Bit[] = []; left: Doing = { act: 'idle', t: 0 }; right: Doing = { act: 'idle', t: 0 }; burst = { x: 0, y: 0, t: 9 }; startle = 0;
  static readonly DUCHESS: [number, number] = [-2.62, 0.25]; static readonly RELIQUARY: [number, number] = [2.62, 0.4];

  constructor(private readonly p: Press, private readonly s: Studio) {
    this.puppets = new Puppets(p, s); const near = (c: number) => Object.values(HOME).some((h) => distance(h, c) <= 1); const camps = new Map(MATCH.camps.map((k) => [k.cell, k]));
    this.cells = CELLS.map((_, c) => {
      const [x, z] = centre(c), h = (k: number) => hash(c * 3 + k, 17); const lanes = LANES_AT[c]!, wild = !lanes.length; const mine = territory(c) === 0 || near(c); const shut = wild && !mine ? SHUT[Math.floor(h(1) * SHUT.length)]! : null;
      const land: Land = c === ARENA ? 'chess' : c === HOME.duchess || c === HOME.reliquary ? 'dais' : lanes.length > 1 ? 'dial' : lanes.length ? LANE[lanes[0]!] : camps.get(c)?.kind === 'wyrm' || camps.get(c)?.kind === 'cloakroom' ? 'maze' : camps.get(c)?.kind === 'chandelier' ? 'dial' : camps.has(c) ? 'lawn' : WILD[Math.floor(h(2) * WILD.length)]!;
      const roads = lanes.map((l) => { const [a, b] = way(l, LANES[l].indexOf(c)); return `${l},${a},${b}`; }), seed = 1 + (c % 2); const name = `${land}|${roads.join('|')}|${seed}`;
      if (wild) { const k = camps.get(c); if (k) { if (k.kind === 'wallflowers') for (const [dx, dz] of [[-0.62, -0.5], [0.05, -0.75], [0.66, -0.42], [-0.35, 0.35], [0.4, 0.5]] as const) this.put(k.kind, c, dx, dz); else if (k.kind === 'topiary') { this.put(k.kind, c, -0.32, -0.45, 0.8); this.put(k.kind, c, 0.3, 0.5, 0.8, -1); } else if (k.kind === 'cloakroom') for (const [dx, dz] of [[-0.55, -0.4], [0.55, -0.35], [0.02, 0.42]] as const) this.put(k.kind, c, dx, dz, 0.72); else this.put(k.kind, c, 0, 0.3); } else if (!near(c) && land !== 'water') this.put(['umbrellas', 'mushroom', 'handtree', 'knight', 'teahouse', 'snailhouse', 'door', 'lamp'][(c * 5 + 3) % 8]!, c, 0, 0.25, 1, h(3) > 0.5 ? -1 : 1); }
      return { c, x, z, shut, tile: name, art: () => tile(land, roads, seed), open: 0, want: 0, at: 0 };
    });
    for (const s of STRUCTURE_SITES) { const [dx, dz] = beside(s.cell); this.things.push({ name: s.kind === 'core' ? 'opera' : s.kind === 'inner' ? 'heron' : 'stalk', c: s.cell, dx, dz: s.kind === 'core' ? 0.75 : dz, s: 1, flip: s.side ? -1 : 1, side: s.side, kind: s.kind === 'outer' ? 'tower' : 'prop' }); }
  }
  private put(name: string, c: number, dx: number, dz: number, s = 1, flip = 1): void { this.things.push({ name, c, dx, dz, s, flip, side: 0, kind: 'prop' }); }
  /** What has to be drawn before the estate can be shown. */
  need(): (string | readonly [string, () => Art])[] { return [...new Set(this.things.map((t) => t.name)), 'orb', 'orbIris', 'orbLid', 'minion0', 'minion1', 'minion2', 'shade', 'hover', 'crust', 'moon', 'orrery', ...this.cells.filter((c, i, a) => a.findIndex((d) => d.tile === c.tile) === i).map((c) => [c.tile, c.art] as const)]; }
  static readonly WALL = [...SHUT.map((s) => `${s}0`), 'ball', 'pupil', ...SHUT.flatMap((s) => [`${s}1`, `${s}2`])];
  static readonly CAST = ['wing', 'armLow', 'armUp', 'footA', 'footB', 'skirt', 'torso', 'ruff', 'head', 'flame', 'flameEye', 'iris', 'ruffFront', 'snuffer', 'armGrip', 'wheel', 'shrine', 'halo', 'saint', 'bell0', 'bell1', 'bell2', 'doorOut', 'doorIn', 'horn'];
  static readonly FIGHT = ['mark', 'splat0', 'smoke0', 'smoke1', 'drop', 'burst', 'shot0', 'shot1', 'shot2', 'feather'];
  /** The contested cell again, drawn at the size it swells to. */
  static readonly STAGE = ['stage', () => { const [a, b] = way(1, LANES[1].indexOf(ARENA)); return tile('chess', [`1,${a},${b}`], 2, 2); }] as const;

  /** Shows the player's side of the estate, outwards from the Duchess. */
  wake(now: number): void { if (this.woken) return; this.woken = true; const [x, z] = centre(HOME.duchess); for (const c of this.cells) if (!c.shut) { c.at = now + 0.05 * Math.hypot(c.x - x, c.z - z); c.want = 2; } }
  under(x: number, z: number): Cell | null { let b: Cell | null = null, m = R; for (const c of this.cells) { const d = Math.hypot(c.x - x, c.z - z); if (d < m) { m = d; b = c; } } return b; }
  reveal(c: Cell, now: number): boolean { if (!c.shut) return false; c.shut = null; c.want = 2; c.at = now; return true; }
  /** What a cell is and what stands on it, in words. */
  describe(c: number): string {
    const q = this.cells[c]!; if (q.shut) return 'Unseen. Click to look.'; const who = c === HOME.duchess ? 'The Tallow Duchess stands here.' : c === HOME.reliquary ? 'The Brass Reliquary stands here.' : ''; if (who) return who; if (c === ARENA) return 'Middle lane, contested. Whoever fights, fights here.';
    const s = STRUCTURE_SITES.find((x) => x.cell === c); if (s) return `${s.side ? 'Their' : 'Your'} ${s.kind === 'core' ? 'core' : `${s.kind} ${['top', 'middle', 'bottom'][s.lane]} tower`}.`; const k = MATCH.camps.find((x) => x.cell === c); if (k) return `${CAMPS[k.kind].name}. ${CAMPS[k.kind].text}`;
    const l = LANES_AT[c]!; return l.length ? `${['Top', 'Middle', 'Bottom'][l[0]!]} lane.` : 'Jungle.';
  }

  draw(w: number, now: number, dt: number, picked: Who | null, m: Morph): void {
    const { p, s } = this, at = this.pointer, g = m.grow, b = bendOf(m), night = m.bend; p.bend = b;
    const lie = (n: string, x: number, z: number, k: M4 | null, o: Look = {}) => p.draw(s.get(n), k ? chain(shift(x, 0, z), FLAT, k) : chain(shift(x, 0, z), FLAT), o); const G = size(g);
    p.cut = 0; if (night < 0.98) for (const c of this.cells) for (const [d, a, vx, vz] of [[4, -Math.PI / 6, -W / 2, R / 2], [5, Math.PI / 6, 0, R]] as const) if (NEIGHBOURS[c.c]![d]! < 0) p.draw(s.get('crust'), chain(shift((c.x + vx) * g, -0.02, (c.z + vz) * g), hinge(a), G), { fade: 1 - night });
    for (const c of this.cells) {
      const X = c.x * g, Z = c.z * g; if (night > 0.95 && Z > 12) continue; const dark = c.c === ARENA ? 0 : night * mix(0.46, 0.66, Math.min(1, Math.abs(c.z) / 8)); const o: Look = { dark };
      const d = Math.hypot(c.x - at.x, c.z - at.z); if (c.shut) c.want = m.k > 0.2 ? 1 : this.woken ? (d < 1.6 ? 1 : d < 4 ? 0.5 : hash(c.c + Math.floor(w / 4 + hash(c.c)), 7) > 0.94 ? 0.5 : 0) : 0;
      if (now >= c.at) c.open += Math.sign(c.want - c.open) * Math.min(Math.abs(c.want - c.open), dt * (c.want === 2 ? 4 : 4.5)); const f = Math.max(0, c.open - 1);
      if (f < 1) { const kind = c.shut ?? SHUT[Math.floor(hash(c.c * 3 + 1, 17) * SHUT.length)]!; const e = Math.min(1, c.open); if (kind === 'lid' && e > 0.1) { lie('ball', X, Z, G, o); const [tx, tz] = m.k > 0.2 ? [0, 0] : [at.x, at.z], l = Math.max(1.4, Math.hypot(tx - c.x, tz - c.z)) * 1.9; lie('pupil', X, Z, chain(G, shift(((tx - c.x) / l) * 0.9, (-(tz - c.z) / l) * 0.42), size(0.84)), o); } lie(`${kind}${Math.round(e * 2)}`, X, Z, G, o); }
      if (f > 0) { const q = Math.min(1, f * 1.02); if (c.c === ARENA && g > 1.25 && s.has('stage')) lie('stage', X, Z, size(g / 2)); else p.draw(s.made(c.tile, c.art), chain(shift(X, 0, Z), FLAT, size(g * q)), c.c === HOME.reliquary ? { ...o, swap: 1 } : o); }
    }
    if (m.k === 0 && at.c >= 0) { const c = this.cells[at.c]!; lie('hover', c.x, c.z, null); } if (picked) { const [x, z] = centre(HOME[picked]); lie('mark', x, z, null); }
    // Whatever stands up, from the back to the front. On the far side it leans with the page; on the near side it folds away.
    const stand: [number, () => void][] = []; const theta = (z: number) => Math.min(b.up, Math.max(0, b.back - z) / b.radius); const lean = (z: number) => (z < -0.1 ? mix(LEAN, 1.32, Math.min(1, theta(z) / 1.1)) : mix(LEAN, -1.45, m.bend)); const grown = mix(1, 2.05, smooth(0.1, 0.9, m.k));
    for (const t of this.things) {
      const c = this.cells[t.c]!, up = Math.min(1, Math.max(0, (c.open - 1.25) / 0.75)); if (up <= 0) continue; const x = (c.x + t.dx) * g, z = (c.z + t.dz) * g; if (night > 0.95 && z > 1) continue; const bounce = up * (1 + 0.45 * Math.sin(up * Math.PI)), k = (FIT[t.name] ?? 1) * t.s * grown; const look: Look = { swap: t.side, dark: night * 0.42, fade: c.z > 0.1 ? 1 - smooth(0.7, 0.95, m.k) : 1, curl: ['umbrellas', 'mushroom', 'handtree', 'wallflowers'].includes(t.name) ? 0.05 * Math.sin(w * 1.4 + x) : 0 };
      const base = chain(shift(x, t.name === 'chandelier' ? 0.35 + 0.1 * Math.sin(w * 1.1) : 0, z), tip(lean(z)));
      stand.push([z, () => { if (night < 0.5) lie('shade', x, z, size(0.62 * k * (t.name === 'opera' ? 1.5 : 1), 0.8 * k), { cut: 0, fade: 1 - night * 2 }); if (t.kind === 'tower') { const l = Math.max(2.5, Math.hypot(at.x - c.x, at.z - c.z)); this.puppets.tower(chain(base, size(k, k * bounce)), w, m.k > 0.2 ? [-Math.sign(x) * 0.8, -0.5] : [(at.x - c.x) / l, -(at.z - c.z) / l], t.side, t.c, look); } else p.draw(s.get(t.name), chain(base, t.name === 'chandelier' ? turn(0.04 * Math.sin(w * 0.9)) : shift(0, 0), size(k * t.flip * (0.5 + 0.5 * up), k * bounce)), look); }]);
    }
    if (night < 0.98) this.march(w, g, lean, stand, 1 - smooth(0.5, 0.9, m.k));
    // Two things that were not there before frame the fight.
    if (night > 0.02 && s.has('stage')) for (const [n, x, z, k, d] of [['umbrellas', -5.55, -2.1, 2.1, 0.0], ['mushroom', 5.75, -2.0, 2.15, 0.12], ['lamp', -4.35, -3.1, 1.4, 0.22], ['lamp', 4.3, -3.1, 1.4, 0.3]] as const) { const u = smooth(0.35 + d, 0.75 + d, m.k); if (u > 0) stand.push([z, () => p.draw(s.get(n), chain(shift(x, 0, z), tip(0.05), size(k * Math.sign(-x) * (0.6 + 0.4 * u), k * u * (1 + 0.35 * Math.sin(u * Math.PI)))), { curl: 0.03 * Math.sin(w + x) })]); }
    // The two of them never leave their spots: it is the ground that moves.
    const L = World.DUCHESS, Q = World.RELIQUARY, e = smooth(0, 0.8, m.k), tilt = mix(LEAN, 0, m.bend); const [hx, hz] = centre(HOME.duchess), [rx, rz] = centre(HOME.reliquary); const dash = this.left.act === 'strike' ? dashOf(this.left.t) : 0, ahead = this.left.act === 'strike' && this.left.t < 1.4;
    const shown = (c: number) => smooth(1.2, 1.9, this.cells[c]!.open); const dx = mix(hx, L[0], e) + dash, dz = mix(hz + 0.1, L[1], e), qx = mix(rx, Q[0], e), qz = mix(rz + 0.35, Q[1], e); const du = shown(HOME.duchess), qu = shown(HOME.reliquary); const flash = (d: Doing) => (d.act === 'struck' && d.t < 0.12 ? 0.9 : 0);
    if (du > 0) stand.push([ahead ? 2 : 0.4, () => { lie('shade', dx, dz + 0.02, size(mix(0.8, 1.1, e), 1.2), { cut: 0 }); this.puppets.duchess(chain(shift(dx, 0, dz), tip(tilt), size(mix(0.50, 0.46, e) * du)), w, this.left, { look: m.k > 0.1 ? [1, 0] : this.gaze(dx, dz), yaw: mix(0.16, 0.24, e), pale: flash(this.left) }); }]);
    if (qu > 0) stand.push([0.5, () => { lie('shade', qx, qz + 0.02, size(mix(0.85, 1.2, e), 1.2), { cut: 0 }); const k = mix(0.64, 0.6, e) * qu; this.puppets.reliquary(chain(shift(qx, 0, qz), tip(tilt), size(-k, k)), w, this.right, { open: mix(0.62, 0.72, e), yaw: mix(0.2, 0.26, e), pale: flash(this.right) }); }]);
    if (this.burst.t < 0.34) stand.push([0.3, () => p.draw(s.get('burst'), chain(shift(this.burst.x, this.burst.y, -0.4), turn(Math.floor(w * 12)), size(0.55 + this.burst.t * 2.2)), { cut: 0 })]);
    p.cut = 6; stand.sort((x, y) => x[0] - y[0]).forEach(([, f]) => f());
    for (const q of this.bits) { const u = q.age / q.life; p.draw(s.get(q.name), chain(shift(q.x, q.y, q.z), turn(q.spin * q.age), size(q.s * (1 + q.grow * u) * (u > 0.75 ? 1 - (u - 0.75) * 3 : 1))), q.name.startsWith('s') && q.name[1] === 'h' ? {} : { cut: 0 }); }
    // The small fry have found themselves places at the front.
    p.bend = null; const seat = smooth(0.7, 1, m.k); if (seat > 0) for (let i = 0; i < 9; i++) { const x = (i - 4) * 1.18 + 0.3 * hash(i), y = -0.16 - 0.20 * (i % 2) + 0.05 * Math.sin(w * 1.2 + i) + this.startle * 0.25 * Math.abs(Math.sin(w * 11 + i)) - (1 - seat) * 2; p.draw(s.get(`minion${i % 3}`), chain(shift(x, y, 4.4), turn(0.05 * Math.sin(w + i * 2)), size(i % 4 === 1 ? -0.86 : 0.86, 0.86)), { dark: 0.45, cut: 5 }); }
    p.cut = 0;
  }
  private gaze(x: number, z: number): [number, number] { const a = this.pointer.x - x, b = this.pointer.z - z, l = Math.max(3, Math.hypot(a, b)); return [a / l, -b / l]; }
  /** The waves: one cell a tick, along the road, as the rules have it. They meet in the middle and that is the end of them. */
  private march(w: number, g: number, lean: (z: number) => number, out: [number, () => void][], fade: number): void {
    for (const l of [0, 1, 2] as const) { const n = LANES[l].length, T = w / 1.15 + l * 2.6, tick = Math.floor(T), step = smooth(0.62, 1, T - tick), beat = tick % 8; const last = l === 1 ? 2 : 6;
      for (const side of [0, 1] as const) { const a = l === 1 ? 2 : Math.min(last - 0.0, 1 + beat), next = l === 1 ? 2 : Math.min(last, 2 + beat); const end = l === 1 ? 1 : beat === 7 ? 1 - step : beat === 0 ? step : 1; if (end <= 0.02) continue; const moving = next !== a && step > 0 && step < 1;
        for (let i = 0; i < 3; i++) { const meet = l !== 1 && a === 6 ? 0.18 : 0; const u = mix(a, next, step) + 0.5 + (i - 1) * (meet ? 0.15 : 0.27) - meet * 1.4; const [x, z] = along(l, side ? n - u : u); const c = this.cells[LANES[l][Math.min(n - 1, Math.max(0, Math.floor(side ? n - u : u)))]!]!; if (c.open < 1.8) continue; const X = x * g, Z = z * g; out.push([Z + 0.05, () => { this.puppets.minion(chain(shift(X, 0, Z), tip(lean(Z)), size((side ? -1 : 1) * 0.66 * end, 0.66 * end)), w, i + side, side, { fade, hop: moving ? 1 : meet ? 0.5 : 0.12 }); }]); } } }
  }

  // ---- the fight ------------------------------------------------------------------------
  spray(names: string[], x: number, y: number, n: number, dir: number, o: Partial<Bit> & { speed?: number; wide?: number } = {}): void { for (let i = 0; i < n; i++) { const a = (Math.random() - 0.5) * (o.wide ?? 1.6), v = (o.speed ?? 8) * (0.4 + Math.random()); this.bits.push({ name: names[i % names.length]!, x, y, z: 0.6 + Math.random() * 0.8, vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v + (o.vy ?? 2), spin: (Math.random() - 0.5) * 12, s: (o.s ?? 1) * (0.5 + Math.random()), age: 0, life: o.life ?? 0.9, fall: o.fall ?? 14, grow: o.grow ?? 0 }); } }
  step(dt: number): void { for (const d of [this.left, this.right]) { d.t += dt; if (d.t > 2.1) d.act = 'idle'; } this.burst.t += dt; this.startle = Math.max(0, this.startle - dt * 0.8); for (const b of this.bits) { b.age += dt; b.vy -= b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < 0.05 && b.fall > 0) { b.y = 0.05; b.vx *= 0.3; b.vy *= -0.3; b.spin *= 0.4; } } let j = 0; for (const b of this.bits) if (b.age < b.life) this.bits[j++] = b; this.bits.length = j; }
}
export const dashOf = (t: number): number => { const e = (a: number, b: number) => smooth(a, b, t); return -0.6 * e(0, 0.34) + 2.75 * e(0.36, 0.5) - 2.15 * e(0.95, 1.5); };

/** The title: the same shut things, wall to wall. `away` turns them over, from the middle outwards, onto whatever is behind. */
export function wall(p: Press, s: Studio, w: number, mouse: { x: number; y: number; seen: boolean }, away: number): void {
  const a = innerWidth / innerHeight, hh = 20 * Math.tan((20 * Math.PI) / 180), hw = hh * a, mx = mouse.seen ? (mouse.x * 2 - 1) * hw : Math.sin(w * 0.7) * hw * 0.7, my = mouse.seen ? (1 - mouse.y * 2) * hh : Math.cos(w * 0.5) * hh * 0.8; const n = Math.ceil(hw / W) + 1;
  for (let r = -4; r <= 4; r++) for (let q = -n; q <= n; q++) { const x = (q + (r & 1 ? 0.5 : 0)) * W, y = r * H, d = Math.hypot(x - mx, y - my), far = Math.hypot(x, y) / Math.hypot(hw, hh); const t = Math.min(1, Math.max(0, (away - far * 0.55) / 0.45)); if (t >= 1) continue; const c = Math.cos((t * Math.PI) / 2), kind = SHUT[Math.floor(hash(q + 40, r + 9) * SHUT.length)]!, o = away > 0 ? 2 : d < 1.9 ? 2 : d < 3.9 ? 1 : hash(q + Math.floor(w / 3 + hash(q, r)), r) > 0.95 ? 1 : 0; const at = chain(shift(x, y), size(c, 1)); if (o && kind === 'lid') { p.draw(s.get('ball'), at); const l = Math.max(2, d) * 1.9; p.draw(s.get('pupil'), chain(at, shift(((mx - x) / l) * 0.95, ((my - y) / l) * 0.5), size(0.86))); } p.draw(s.get(s.has(`${kind}${o}`) ? `${kind}${o}` : `${kind}0`), at, { dark: t * 0.6 }); }
}
export const WALL: Camera = { eye: [0, 0, 20], look: [0, 0, 0], fov: 40 };
