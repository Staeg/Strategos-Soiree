import { CELLS, LANES, LANES_AT, laneCell, maxHp, NEIGHBOURS, STRUCTURE_SITES, type Hero, type LaneId, type MatchView, type Side } from '@soiree/sim';
import type { Fight, Shout, Stagehand } from './fight.ts';
import { HEX, roadPoint, SHUT, type Land, type Shut } from './land.ts';
import { high, SIGNS, strike, type Actor, type Blow, type V3 } from './moves.ts';
import { hash, mix } from './pen.ts';
import { chain, hinge, shift, size, tip, turn, type Bend, type Camera, type Look, type M4, type Press } from './press.ts';
import { DONE, key, minion, PUPPETS, tower, type Rig } from './puppets.ts';
import type { Studio } from './studio.ts';
/**
 * The estate and the battlefield, which are the same place. Every cell here is
 * a cell of the sim's own board, and everything stands on one. When a fight
 * breaks out on a cell, that cell swells where it lies until it holds the
 * fighters, and the rest of the estate sits up behind it to watch.
 */
const R = HEX / 100, W = R * Math.sqrt(3), H = R * 1.5, FLAT = tip(Math.PI / 2), LEAN = 0.34;
export const centre = (c: number): [number, number] => [(CELLS[c]!.q + CELLS[c]!.r / 2) * W, CELLS[c]!.r * H];
const smooth = (a: number, b: number, t: number): number => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
/** How far the board has turned into a battlefield, taken apart: 0 the map, 1 the fight. */
const SPREAD = 2.7, BACK = 1.15, FRONT = 1.25, ROLL = 5;

const way = (l: LaneId, i: number): [number, number] => { const p = LANES[l], n = NEIGHBOURS[p[i]!]!; return [i ? n.indexOf(p[i - 1]!) : -1, i < p.length - 1 ? n.indexOf(p[i + 1]!) : -1]; };
/** A point on a lane; the whole part of `u` counts cells, so `i + 0.5` is the middle of one. */
function along(l: LaneId, u: number): [number, number] { const p = LANES[l], i = Math.min(p.length - 1, Math.max(0, Math.floor(u))), [a, b] = way(l, i), [x, z] = centre(p[i]!), [dx, dz] = roadPoint(a, b, u - i); return [x + dx / 100, z + dz / 100]; }
/** Room to stand on a cell without standing on its road. */
function beside(c: number): [number, number] { const l = LANES_AT[c]!; if (l.length !== 1) return [0, 0]; const [a, b] = way(l[0]!, LANES[l[0]!].indexOf(c)); const m = roadPoint(a, b, 0.5), n = Math.hypot(...m); if (n > 20) return [(-m[0] / n) * 0.62, (-m[1] / n) * 0.62]; const p = roadPoint(a, b, 1), q = roadPoint(a, b, 0), d = Math.hypot(p[0] - q[0], p[1] - q[1]); let [x, z] = [-(p[1] - q[1]) / d, (p[0] - q[0]) / d]; if (z > 0) [x, z] = [-x, -z]; return [x * 0.86, z * 0.86]; }

interface Thing { name: string; c: number; dx: number; dz: number; s: number; flip: number; side: Side; kind: 'decor' | 'camp' | 'structure'; i: number }
interface Cell { c: number; x: number; z: number; shut: Shut; tile: string; wild: boolean; open: number; seen: boolean }
interface Piece extends Actor { bx: number; bz: number; fx: number; fz: number; tx: number; tz: number; u: number; cell: number; bs: number; ts: number }
interface Squad { lane: LaneId; side: Side; u0: number; u1: number; n: number; fade: number }
const WILD: readonly Land[] = ['maze', 'spores', 'water', 'sky', 'lawn', 'dial'], LANE: Record<LaneId, Land> = { 0: 'lawn', 1: 'chess', 2: 'leaves' }, DECOR = ['umbrellas', 'mushroom', 'handtree', 'knight', 'teahouse', 'snailhouse', 'door', 'lamp'] as const;
const FIT: Record<string, number> = { wallflowers: 0.6, cloakroom: 0.84, topiary: 0.88, chandelier: 0.8, wyrm: 0.9, umbrellas: 0.62, mushroom: 0.66, handtree: 0.56, knight: 0.6, lamp: 0.56, door: 0.62, teahouse: 0.64, snailhouse: 0.64, opera: 0.72, heron: 0.6, stalk: 0.46, ruin: 0.75 };
const CROWD: Record<string, readonly (readonly [number, number, number])[]> = { wallflowers: [[-0.72, -0.5, 1], [-0.1, -0.78, 1], [0.62, -0.55, 1], [-0.4, 0.05, 1], [0.35, -0.12, 1], [0.86, 0.02, 1]], cloakroom: [[-0.62, -0.5, 0.74], [0.55, -0.6, 0.74], [-0.15, -0.1, 0.74], [0.85, 0.05, 0.74]], topiary: [[-0.4, -0.5, 0.82], [0.45, -0.05, 0.82]], chandelier: [[0, -0.1, 1]], wyrm: [[0, -0.15, 1]] };
interface Bit { name: string; x: number; y: number; z: number; vx: number; vy: number; spin: number; s: number; age: number; life: number; fall: number; grow: number }
/** What the player should notice on the board this frame. */
export interface Marks { hover: number; aim: number[]; go: number[]; note: number[]; pin: number[]; heroes: Map<number, 'own' | 'foe' | 'ally' | 'hover'>; picked: number }

export class World implements Stagehand {
  readonly cells: Cell[]; readonly things: Thing[] = []; readonly actors = new Map<number, Piece>(); readonly pointer = { x: 0, z: 40 }; readonly blows: { b: Blow; land: () => void }[] = []; readonly bits: Bit[] = []; shouts: Shout[] = []; fight: Fight | null = null; view: MatchView; shake = 0; neg = 0; freeze = 0;
  onCaption: Stagehand['caption'] = () => {}; private squads: Squad[] = []; private u = 1; private pace = 1; private focus: [number, number] = [0, 0]; private readonly rig: Rig;
  constructor(private readonly p: Press, private readonly s: Studio, v: MatchView) {
    this.view = v; this.rig = { put: (n, m, o) => p.draw(s.get(n), m, o) }; const camps = new Map(v.camps.map((k, i) => [k.cell, [k, i] as const]));
    this.cells = CELLS.map((_, c) => {
      const [x, z] = centre(c), h = (k: number) => hash(c * 3 + k, 17), lanes = LANES_AT[c]!, wild = !lanes.length, camp = camps.get(c);
      const land: Land = lanes.length > 1 ? 'dais' : lanes.length ? LANE[lanes[0]!] : camp ? (camp[0].kind === 'wyrm' || camp[0].kind === 'cloakroom' ? 'maze' : camp[0].kind === 'chandelier' ? 'dial' : 'lawn') : WILD[Math.floor(h(2) * WILD.length)]!;
      const roads = lanes.map((l) => { const [a, b] = way(l, LANES[l].indexOf(c)); return `${l}.${a}.${b}`; });
      if (camp) CROWD[camp[0].kind]!.forEach(([dx, dz, k], i) => this.things.push({ name: camp[0].kind, c, dx, dz, s: k, flip: i % 2 ? -1 : 1, side: camp[0].owner, kind: 'camp', i: camp[1] * 10 + i })); else if (wild && land !== 'water' && h(4) > 0.25) this.things.push({ name: DECOR[(c * 5 + 3) % 8]!, c, dx: 0.62 * (h(5) - 0.5), dz: -0.78, s: 1, flip: h(3) > 0.5 ? -1 : 1, side: 0, kind: 'decor', i: 0 });
      return { c, x, z, shut: SHUT[Math.floor(h(1) * SHUT.length)]!, tile: `tile:${land}:${roads.join('+')}:${1 + (c % 2)}`, wild, open: 0, seen: false };
    });
    v.structures.forEach((st, i) => { const site = STRUCTURE_SITES[i]!, [dx, dz] = beside(st.cell); this.things.push({ name: site.kind === 'core' ? 'opera' : site.kind === 'inner' ? 'heron' : 'stalk', c: st.cell, dx, dz: site.kind === 'core' ? -0.55 : dz, s: 1, flip: st.side ? -1 : 1, side: st.side, kind: 'structure', i }); });
    for (const h of v.heroes) this.actors.set(h.uid, { uid: h.uid, id: h.id, side: h.side, hp: h.hp, max: maxHp(h), shield: 0, x: 0, z: 0, size: 0.3, dx: 0, dy: 0, d: { act: 'idle', t: 0 }, walk: 0, face: h.side ? -1 : 1, here: 0, fallen: 0, flash: 0, aim: 0, dark: 0, bx: 0, bz: 0, fx: 0, fz: 0, tx: 0, tz: 0, u: 1, cell: -1, bs: 0.3, ts: 0.3 });
    this.show(v, [], 0);
  }
  /** The names of everything the estate needs before it can be shown, and of what can follow. */
  need(): string[] { return [...new Set([...this.cells.filter((c) => c.open || !c.wild || this.view.visible[c.c]).map((c) => c.tile), ...SHUT.map((s) => `${s}0`), ...this.things.filter((t) => t.kind !== 'decor').map((t) => t.name), 'orb', 'orbIris', 'orbLid', 'minion0', 'minion1', 'minion2', 'shade', 'hover', 'mark', 'crust', 'moon', 'orrery', 'plinth0', 'plinth1'])]; }
  later(): string[] { return [...new Set([...this.cells.map((c) => c.tile), ...this.things.map((t) => t.name), 'ball', 'pupil', 'ruin', ...SHUT.flatMap((s) => [`${s}1`, `${s}2`]), ...SIGNS])]; }
  stage(c: number): string { return `${this.cells[c]!.tile}:2`; }

  // ---- what the match says -----------------------------------------------------------
  /** Takes in a new state of the match; everybody walks to where it has them over the next `pace` seconds. */
  show(v: MatchView, marches: readonly { lane: LaneId; pos: number; side: Side; n: number }[], pace: number): void {
    this.view = v; this.pace = pace; this.u = pace > 0 ? 0 : 1; const on = new Map<number, [Hero[], Hero[]]>(); for (const h of v.heroes) if (h.cell >= 0 && h.respawnAt < 0) { const g = on.get(h.cell) ?? [[], []]; g[h.side].push(h); on.set(h.cell, g); }
    for (const c of this.cells) c.seen = !!v.visible[c.c];
    for (const h of v.heroes) {
      const a = this.actors.get(h.uid)!, there = h.cell >= 0 && h.respawnAt < 0; a.max = maxHp(h); if (!this.fight?.members.includes(h.uid)) { a.hp = h.respawnAt >= 0 ? 0 : Math.max(0, h.hp); a.shield = h.fx.shield; if (there) a.fallen = 0; }
      if (!there) { a.cell = -1; if (h.respawnAt >= 0 && !a.fallen && a.here > 0.5) a.fallen = 0.001; continue; }
      const g = on.get(h.cell)!, own = g[h.side], i = own.indexOf(h), n = own.length, foes = g[1 - h.side]!.length, out = h.side ? 1 : -1, [x, z] = centre(h.cell), busy = this.things.some((t) => t.c === h.cell && t.kind !== 'decor'), many = Math.max(n, foes);
      const [dx, dz] = foes || busy ? [out * (many > 1 ? 0.34 + 0.4 * (i % 3) : 0.56), 0.62 - (i % 2) * 0.55 + (i > 2 ? -0.5 : 0)] : n === 1 ? [0, 0.35] : [(i - (n - 1) / 2) * (n > 3 ? 0.62 : 0.78), i % 2 ? -0.1 : 0.62];
      a.tx = x + dx; a.tz = z + dz; a.ts = many > 2 ? 0.27 : many > 1 ? 0.33 : 0.41; if (a.cell < 0 || pace <= 0) { a.bx = a.tx; a.bz = a.tz; a.bs = a.ts; if (a.cell < 0) a.here = 0; } a.fx = a.bx; a.fz = a.bz; a.cell = h.cell;
    }
    // The waves: those that marched walk from the cell they left; the rest hold theirs.
    const left = new Map<string, number>(), k = (l: number, p: number, s: number) => `${l},${p},${s}`; for (const m of v.minions) left.set(k(m.lane, m.pos, m.side), (left.get(k(m.lane, m.pos, m.side)) ?? 0) + m.n); const total = new Map(left); this.squads = []; const off = (l: LaneId, p: number, s: Side) => (total.get(k(l, p, 1 - s)) ? (s ? 0.27 : -0.27) : 0);
    for (const e of marches) { const to = e.pos + (e.side ? -1 : 1), id = k(e.lane, to, e.side), have = left.get(id) ?? 0, n = Math.min(e.n, have); left.set(id, have - n); this.squads.push({ lane: e.lane, side: e.side, u0: e.pos + 0.5, u1: to + 0.5 + off(e.lane, to, e.side), n: n || e.n, fade: n ? 0 : 1 }); }
    for (const [id, n] of left) if (n > 0) { const [l, p, s] = id.split(',').map(Number) as [LaneId, number, Side], u = p + 0.5 + off(l, p, s); this.squads.push({ lane: l, side: s, u0: u, u1: u, n, fade: 0 }); }
  }
  /** How many minions of each side are on a cell. */
  count(c: number): [number, number] { const n: [number, number] = [0, 0]; for (const m of this.view.minions) if (laneCell(m.lane, m.pos) === c) n[m.side] += m.n; return n; }

  // ---- things that happen ------------------------------------------------------------
  spray(what: 'blood' | 'heal' | 'ward' | 'fall', [x, y, z]: V3, dir: number, k: number): void {
    const go = (names: string[], n: number, o: { speed: number; wide: number; s: number; life?: number; fall?: number; vy?: number; grow?: number }) => { for (let i = 0; i < n; i++) { const a = (Math.random() - 0.5) * o.wide, v = o.speed * (0.4 + Math.random()) * k; this.bits.push({ name: names[i % names.length]!, x, y, z: z + 0.3 + Math.random() * 0.5, vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v + (o.vy ?? 2) * k, spin: (Math.random() - 0.5) * 12, s: o.s * k * (0.5 + Math.random()), age: 0, life: o.life ?? 0.8, fall: (o.fall ?? 14) * k, grow: o.grow ?? 0 }); } };
    if (what === 'blood') go(['drop', 'splat0', 'drop', 'feather', 'drop'], 12, { speed: 6, wide: 4.5, s: 0.75 }); else if (what === 'heal') go(['fxPlus'], 7, { speed: 1.4, wide: 6, s: 0.8, fall: -2.5, vy: 1.4, life: 1 }); else if (what === 'ward') go(['fxPlus'], 4, { speed: 1.4, wide: 6, s: 0.7, fall: -2, vy: 1, life: 0.8 }); else go(['smoke0', 'smoke1'], 9, { speed: 2.4, wide: 6.2, s: 0.6, fall: -0.8, vy: 0.8, life: 1.1, grow: 0.9 });
  }
  slam(k: number): void { this.shake = Math.max(this.shake, 1.1 * k); if (k > 0.55) this.freeze = 0.09 * k; if (k >= 0.95) this.neg = 0.09; }
  caption: Stagehand['caption'] = (c) => this.onCaption(c);
  shout(s: Shout): void { this.shouts.push(s); }
  hush(): void { this.shouts.length = 0; }
  private letters(s: Shout): string[] { return s.tone === 'word' ? [`word:${s.s}`] : [...s.s].map((c) => `num:${c}:${s.tone}`); }
  /** A blow struck on the open board, by a card. */
  blow(b: Omit<Blow, 't' | 'rate' | 'landed' | 'origin' | 'small'>, rate: number, land: () => void): void { b.from.d = { act: b.kind === 'pins' ? 'attack' : b.kind, t: 0 }; this.blows.push({ b: { ...b, t: 0, rate, landed: false, origin: [b.from.x, PUPPETS[b.from.id].chest * b.from.size, b.from.z], small: true }, land }); }

  update(dt: number, k: number): void {
    this.u = this.pace > 0 ? Math.min(1, this.u + dt / this.pace) : 1; const F = this.focus, e = smooth(0, 0.8, k), g = mix(1, SPREAD, smooth(0.05, 0.85, k)), f = this.fight;
    for (const a of this.actors.values()) {
      const u = this.u < 1 ? this.u * this.u * (3 - 2 * this.u) : 1, far = Math.hypot(a.tx - a.fx, a.tz - a.fz); a.bx = mix(a.fx, a.tx, u); a.bz = mix(a.fz, a.tz, u); a.bs += (a.ts - a.bs) * Math.min(1, dt * 5); a.walk = far > 0.7 && this.u < 1 ? 1 : 0; a.d.t += dt; if (a.d.act !== 'idle' && a.d.t > (a.d.act === 'struck' ? 0.75 : DONE + 0.05)) a.d = { act: 'idle', t: 0 }; a.flash = Math.max(0, a.flash - dt); if (a.fallen) a.fallen = Math.min(1, a.fallen + dt * 1.7);
      const spot = f?.spots.get(a.uid), want = f && spot && !f.small ? 1 : a.cell >= 0 ? 1 : 0; if (a.here < 1 && f?.members.includes(a.uid) && !f.small && a.here > 0 && k > 0.5) a.here = Math.max(0.0001, a.here - dt * 2.5); else a.here += Math.sign(want - a.here) * Math.min(Math.abs(want - a.here), dt * 4);
      const mx = F[0] + (a.bx - F[0]) * g, mz = F[1] + (a.bz - F[1]) * g; if (spot && f && !f.small) { a.x = mix(a.bx, F[0] + spot.x, e); a.z = mix(a.bz, F[1] + spot.z, e); a.size = mix(a.bs, spot.size, e); a.face = e > 0.1 || !a.walk ? (a.side ? -1 : 1) : a.face; } else { a.x = mx; a.z = mz; a.size = a.bs * mix(1, 1.7, smooth(0.1, 0.9, k)); a.face = a.walk && Math.abs(a.tx - a.fx) > 0.3 ? Math.sign(a.tx - a.fx) : a.side ? -1 : 1; }
    }
    for (const x of this.blows) { x.b.t += dt * x.b.rate; if (!x.b.landed && x.b.t >= 0.66) { x.b.landed = true; x.land(); } if (x.b.t >= DONE) x.b.from.d = { act: 'idle', t: 0 }; } for (let i = this.blows.length; i--; ) if (this.blows[i]!.b.t >= DONE) this.blows.splice(i, 1);
    this.fight?.update(dt); for (const s of this.shouts) s.t += dt; this.shouts = this.shouts.filter((s) => s.t < s.life); this.shake *= Math.exp(-dt * 7);
    for (const b of this.bits) { b.age += dt; b.vy -= b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < 0.05 && b.fall > 0) { b.y = 0.05; b.vx *= 0.3; b.vy *= -0.3; b.spin *= 0.4; } } let j = 0; for (const b of this.bits) if (b.age < b.life) this.bits[j++] = b; this.bits.length = j;
  }
  /** Moves the middle of the coming fight onto its own cell. Only while the board lies flat, or it would jump. */
  aim(c: number): void { this.focus = centre(c); }
  get middle(): [number, number] { return this.focus; }
  under(x: number, z: number): number { let b = -1, m = R * 0.98; for (const c of this.cells) { const d = Math.hypot(c.x - x, c.z - z); if (d < m) { m = d; b = c.c; } } return b; }
  /** Heroes near a point of the page, nearest first. */
  near(px: number, py: number): number[] { const out: [number, number][] = []; for (const a of this.actors.values()) { if (a.here < 0.5 || a.cell < 0) continue; const [x0, y0] = this.p.project(a.x, 0, a.z), [, y1] = this.p.project(a.x, high(a) * 0.92, a.z - high(a) * 0.33), w = (y0 - y1) * 0.3; if (py < y0 + 4 && py > y1 && Math.abs(px - x0) < w) out.push([a.uid, Math.abs(px - x0) - a.z * 0.01]); } return out.sort((a, b) => a[1] - b[1]).map(([u]) => u); }

  // ---- the picture -------------------------------------------------------------------
  draw(w: number, dt: number, k: number, m: Marks): void {
    const { p, s, rig } = this, at = this.pointer, [FX, FZ] = this.focus, g = mix(1, SPREAD, smooth(0.05, 0.85, k)), night = smooth(0.22, 1, k), f = k > 0 ? this.fight : null, arena = f && !f.small ? f.cell : -1; const X = (x: number) => FX + (x - FX) * g, Z = (z: number) => FZ + (z - FZ) * g; const b: Bend = { back: FZ - 3.4, front: FZ + 3.7, radius: ROLL, up: BACK * night, down: FRONT * night }; p.bend = b;
    const lie = (n: string, x: number, z: number, q: M4 | null, o: Look = {}) => p.draw(s.get(n), q ? chain(shift(x, 0, z), FLAT, q) : chain(shift(x, 0, z), FLAT), o), G = size(g);
    p.cut = 0; if (night < 0.98) for (const c of this.cells) for (const [d, a, vx, vz] of [[4, -Math.PI / 6, -W / 2, R / 2], [5, Math.PI / 6, 0, R]] as const) if (NEIGHBOURS[c.c]![d]! < 0) p.draw(s.get('crust'), chain(shift(X(c.x + vx), -0.02, Z(c.z + vz)), hinge(a), G), { fade: 1 - night });
    for (const c of this.cells) {
      const x = X(c.x), z = Z(c.z), rim = Math.hypot(c.x - FX, c.z - FZ); if (night > 0.95 && (z - FZ > 9 || rim > 13)) { continue; } const unseen = c.seen || c.c === arena ? 0 : c.wild ? 0.13 : 0.34, dark = c.c === arena ? 0 : Math.max(unseen, night * mix(0.46, 0.66, Math.min(1, rim / 8))), o: Look = { dark };
      const d = Math.hypot(c.x - at.x, c.z - at.z), want = !c.wild || c.seen || c.c === arena ? 2 : k > 0.2 ? 1 : d < 1.5 ? 1 : d < 3.4 ? 0.5 : hash(c.c + Math.floor(w / 4 + hash(c.c)), 7) > 0.95 ? 0.5 : 0; c.open += Math.sign(want - c.open) * Math.min(Math.abs(want - c.open), dt * 4.2);
      const t = Math.max(0, c.open - 1); if (t < 1) { const e = Math.min(1, c.open); if (c.shut === 'lid' && e > 0.1) { lie('ball', x, z, G, o); const l = Math.max(1.4, d) * 1.9, [tx, tz] = k > 0.2 ? [FX, FZ] : [at.x, at.z]; lie('pupil', x, z, chain(G, shift(((tx - c.x) / l) * 0.9, (-(tz - c.z) / l) * 0.42), size(0.84)), o); } const n = `${c.shut}${Math.round(e * 2)}`; lie(s.has(n) ? n : `${c.shut}0`, x, z, G, o); }
      if (t > 0) { const fine = this.stage(c.c); if (c.c === arena && g > 1.25 && s.has(fine)) lie(fine, x, z, size(g / 2)); else lie(c.tile, x, z, size(g * Math.min(1, t * 1.02)), LANES_AT[c.c]!.length > 1 && c.x > 0 ? { ...o, swap: 1 } : o); }
    }
    if (night < 0.5) { const beatA = 0.55 + 0.45 * Math.sin(w * 6), put = (c: number, n: string, o: Look) => { const q = this.cells[c]; if (q) lie(n, X(q.x), Z(q.z), G, { ...o, fade: (o.fade ?? 1) * (1 - night * 2) }); }; for (const c of m.aim) put(c, 'mark', { fade: beatA }); for (const c of m.go) put(c, 'mark', { swap: 1, fade: beatA }); for (const c of m.note) put(c, 'mark', { pale: 1, fade: 0.9 }); for (const c of m.pin) put(c, 'hover', { swap: 1 }); if (m.hover >= 0) put(m.hover, 'hover', {}); }
    // Whatever lies under people's feet.
    const people = [...this.actors.values()].filter((a) => a.here > 0.01 && a.fallen < 1); for (const a of people) { const part = f && !f.small && f.members.includes(a.uid), fade = a.here * (part ? 1 : 1 - night) * (1 - a.fallen); if (fade <= 0.01) continue; const q = high(a) / 4.7, lit = m.heroes.get(a.uid); lie('shade', a.x, a.z + 0.02, size(q * 1.15, q * 1.3), { fade }); lie(`plinth${a.side}`, a.x, a.z, size(q * (part ? 0.95 : 0.82)), { fade, dark: a.dark }); if (lit && night < 0.5) lie(lit === 'foe' ? 'fxMark' : 'fxAid', a.x, a.z, chain(turn(w * (lit === 'hover' ? 0.4 : 1.6)), size(q * (lit === 'hover' || lit === 'own' ? 0.86 : 1.0))), lit === 'own' ? { pale: 0 } : {}); }
    if (f) for (const x of f.blows) strike(rig, x, w, true); for (const x of this.blows) strike(rig, x.b, w, true);
    // Whatever stands up, from the back to the front. On the far side it leans with the page; on the near side it folds away.
    const stand: [number, () => void][] = [], theta = (z: number) => Math.min(b.up, Math.max(0, b.back - z) / b.radius), lean = (z: number) => (z < FZ - 0.1 ? mix(LEAN, 1.32, Math.min(1, theta(z) / 1.1)) : mix(LEAN, -1.45, night)), grown = mix(1, 2.05, smooth(0.1, 0.9, k)); const full = new Set(people.map((a) => a.cell));
    for (const t of this.things) {
      const c = this.cells[t.c]!, st = t.kind === 'structure' ? this.view.structures[t.i]! : null, camp = t.kind === 'camp' ? this.view.camps[Math.floor(t.i / 10)]! : null; if (t.c === arena && night > 0.6 && !st) continue; const down = !!st && st.hp <= 0; let up = st ? 1 : Math.min(1, Math.max(0, (c.open - 1.25) / 0.75)); let fade = 1, dark = night * 0.42;
      if (camp) { if (camp.creeps < 0) { if (t.i % 10) continue; up = 1; dark = 0.92; fade = 0.72; } else if (t.i % 10 >= camp.creeps) continue; } if (t.kind === 'decor' && full.has(t.c)) continue; if (st && !c.seen) dark = Math.max(dark, 0.45); if (up <= 0) continue;
      const x = X(c.x + t.dx), z = Z(c.z + t.dz); if (night > 0.95 && z > FZ + 0.8) continue; if (t.c === arena) fade = 1 - smooth(0.5, 0.8, k) * (z > FZ - 1.4 ? 1 : 0); else if (z > FZ + 0.4) fade *= 1 - smooth(0.7, 0.95, k); if (fade <= 0.01) continue;
      const name = down ? 'ruin' : t.name, bounce = up * (1 + 0.45 * Math.sin(up * Math.PI)), q = (FIT[name] ?? 1) * t.s * grown, look: Look = { swap: st && t.side ? 1 : 0, dark, fade, curl: ['umbrellas', 'mushroom', 'handtree', 'wallflowers'].includes(name) ? 0.05 * Math.sin(w * 1.4 + x) : 0 }, base = chain(shift(x, name === 'chandelier' ? 0.35 + 0.1 * Math.sin(w * 1.1) : 0, z), tip(lean(z)));
      stand.push([z, () => { if (night < 0.5) lie('shade', x, z, size(0.62 * q * (name === 'opera' ? 1.5 : 1), 0.8 * q), { cut: 0, fade: fade * (1 - night * 2) }); if (st && !down && t.name === 'stalk') { const l = Math.max(2.5, Math.hypot(at.x - c.x, at.z - c.z)); tower(rig, chain(base, size(q, q * bounce)), w, k > 0.2 ? [Math.sign(FX - x) * 0.8, -0.5] : [(at.x - c.x) / l, -(at.z - c.z) / l], t.c, look); } else p.draw(s.get(name), chain(base, name === 'chandelier' ? turn(0.04 * Math.sin(w * 0.9)) : shift(0, 0), size(q * t.flip * (0.5 + 0.5 * up), q * bounce)), look); }]);
    }
    const mf = 1 - smooth(0.4, 0.8, k); if (mf > 0) for (const q of this.squads) { const n = Math.min(5, Math.ceil(q.n / 3)), dir = q.side ? -1 : 1; for (let i = 0; i < n; i++) { const u = mix(q.u0, q.u1, this.u) - dir * (i - (n - 1) / 2) * 0.15, [x0, z0] = along(q.lane, u), wob = (i % 2 ? 0.17 : -0.17), x = X(x0 + wob * 0.6), z = Z(z0 + wob), fade = mf * (1 - q.fade * this.u); stand.push([z, () => minion(rig, chain(shift(x, 0, z), tip(lean(z)), size(dir * 0.46, 0.46)), w, i + q.side, { swap: q.side, fade, hop: q.u0 !== q.u1 && this.u < 1 ? 1 : 0.15 })]); } }
    // Two things that were not there before frame the fight.
    if (night > 0.02 && arena >= 0) { const wide = f!.crowd > 3 ? 1.35 : f!.crowd > 2 ? 1.18 : 1; for (const [n, x, z, q, d] of [['umbrellas', -5.9, -2.2, 2.1, 0.0], ['mushroom', 6.1, -2.1, 2.15, 0.12], ['lamp', -4.35, -3.1, 1.4, 0.22], ['lamp', 4.3, -3.1, 1.4, 0.3]] as const) { if (n === 'lamp' && f!.crowd > 1) continue; const u = smooth(0.35 + d, 0.75 + d, k); if (u > 0) stand.push([FZ + z, () => p.draw(s.get(n), chain(shift(FX + x * wide, 0, FZ + z), tip(0.05), size(q * Math.sign(-x) * (0.6 + 0.4 * u), q * u * (1 + 0.35 * Math.sin(u * Math.PI)))), { curl: 0.03 * Math.sin(w + x), dark: 0.12 })]); } }
    for (const a of people) {
      const part = !!f && !f.small && f.members.includes(a.uid), u = PUPPETS[a.id], fade = (part ? 1 : 1 - night) * Math.min(1, a.here * 1.5); if (fade <= 0.01) continue; const tilt = part ? mix(LEAN, 0, night) : lean(a.z), fall = a.fallen ? a.fallen * a.fallen : 0, q = a.size * u.size * (0.4 + 0.6 * a.here), front = a.d.act !== 'idle' && a.d.act !== 'struck' && u.go ? 0.6 : 0;
      stand.push([a.z + front, () => u.draw(rig, chain(shift(a.x + a.dx, a.dy, a.z), tip(tilt), turn(fall * 1.45 * a.face), size(q * a.face, q * (1 - fall * 0.4))), { w: w + a.uid * 0.77, d: a.d, walk: a.walk, aim: a.aim, look: { pale: a.flash > 0 ? 0.92 : 0, fade: fade * (1 - Math.max(0, a.fallen * 2 - 1)), dark: a.dark }, gaze: [0.8, 0] })]);
    }
    p.cut = 6; stand.sort((x, y) => x[0] - y[0]).forEach(([, fn]) => fn()); if (f) for (const x of f.blows) strike(rig, x, w, false); for (const x of this.blows) strike(rig, x.b, w, false);
    for (const q of this.bits) { const u = q.age / q.life; p.draw(s.get(q.name), chain(shift(q.x, q.y, q.z), turn(q.spin * q.age), size(q.s * (1 + q.grow * u) * (u > 0.75 ? 1 - (u - 0.75) * 3 : 1))), { cut: 0 }); }
    this.say(); p.bend = null;
    // The small fry have found themselves places at the front.
    const seat = smooth(0.7, 1, k); if (seat > 0 && arena >= 0) for (let i = 0; i < 9; i++) { const x = (i - 4) * 1.18 + 0.3 * hash(i), y = -0.3 - 0.2 * (i % 2) + 0.05 * Math.sin(w * 1.2 + i) + this.shake * 0.2 * Math.abs(Math.sin(w * 11 + i)) - (1 - seat) * 2; p.draw(s.get(`minion${i % 3}`), chain(shift(FX + x, y, FZ + 4.4), turn(0.05 * Math.sin(w + i * 2)), size(i % 4 === 1 ? -0.8 : 0.8, 0.8)), { dark: 0.45, cut: 5 }); } p.cut = 0;
  }
  private say(): void { for (const q of this.shouts) { if (q.life - q.t < 0.1) continue; const pop = key(q.t, [0, 1.7], [0.1, 0.92], [0.18, 1]) * q.big, rise = q.tone === 'word' ? 0 : Math.min(1, q.t * 2.4) * 0.5 * q.big, base = chain(shift(q.at[0], q.at[1] + rise, q.at[2]), turn(q.tilt + 0.02 * Math.sin(Math.floor(q.t * 12) * 3)), size(pop)), ls = this.letters(q).map((n) => this.s.get(n)); const ws = ls.map((l) => ((l?.w ?? 90) - (q.tone === 'word' ? 0 : 88)) / 100), all = ws.reduce((a, b) => a + b, 0); let x = -all / 2; ls.forEach((l, i) => { this.p.draw(l, chain(base, shift(x + ws[i]! / 2, 0)), { cut: 0, boil: 0.6 }); x += ws[i]!; }); } }
}

/** The title: the same shut things, wall to wall. `away` turns them over, from the middle outwards, onto whatever is behind. */
export function wall(p: Press, s: Studio, w: number, mouse: { x: number; y: number; seen: boolean }, away: number): void {
  const a = innerWidth / innerHeight, hh = 20 * Math.tan((20 * Math.PI) / 180), hw = hh * a, mx = mouse.seen ? (mouse.x * 2 - 1) * hw : Math.sin(w * 0.7) * hw * 0.7, my = mouse.seen ? (1 - mouse.y * 2) * hh : Math.cos(w * 0.5) * hh * 0.8; const n = Math.ceil(hw / W) + 1;
  for (let r = -5; r <= 5; r++) for (let q = -n; q <= n; q++) {
    const x = (q + (r & 1 ? 0.5 : 0)) * W, y = r * H, d = Math.hypot(x - mx, y - my), far = Math.hypot(x, y) / Math.hypot(hw, hh), t = Math.min(1, Math.max(0, (away - far * 0.55) / 0.45)); if (t >= 1) continue;
    const kind = SHUT[Math.floor(hash(q + 40, r + 9) * SHUT.length)]!, o = away > 0 ? 2 : d < 1.9 ? 2 : d < 3.9 ? 1 : hash(q + Math.floor(w / 3 + hash(q, r)), r) > 0.95 ? 1 : 0, at = chain(shift(x, y), size(Math.cos((t * Math.PI) / 2), 1)), open = s.has(`${kind}${o}`);
    if (o && open && kind === 'lid') { p.draw(s.get('ball'), at); const l = Math.max(2, d) * 1.9; p.draw(s.get('pupil'), chain(at, shift(((mx - x) / l) * 0.95, ((my - y) / l) * 0.5), size(0.86))); } p.draw(s.get(open ? `${kind}${o}` : `${kind}0`), at, { dark: t * 0.6 });
  }
}
export const WALL: Camera = { eye: [0, 0, 20], look: [0, 0, 0], fov: 40 };
export const WALLS = [...SHUT.map((s) => `${s}0`), 'ball', 'pupil', ...SHUT.flatMap((s) => [`${s}1`, `${s}2`])];
