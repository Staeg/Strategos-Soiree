import { heroDef, type GameEvent, type Hero, type HeroId, type MatchView, type Side } from '@soiree/sim';
import { chest, high, type Actor, type Blow, type Kind, type Target, type V3 } from './moves.ts';
import { DONE, LAND, PUPPETS } from './puppets.ts';
/**
 * One fight, staged. The rules settle a whole clash at once; this takes the
 * record of it and plays it back a blow at a time, so that it is always clear
 * who is doing what to whom, however fast it went.
 */
export interface Step { view: MatchView; events: GameEvent[] }
interface Hurt { uid: number; amount: number; shield: number; help: boolean; word?: string }
interface Cue { from: number; as: HeroId; kind: Kind; side: Side; name: string; hits: Hurt[]; heals: Hurt[]; falls: number[]; leaves: number[]; /** What everybody holds once this is over. */ after: MatchView | null }
export interface Caption { side: Side; who: string; what: string; to: { name: string; side: Side; note: string }[] }
export interface Shout { s: string; tone: 'word' | 'r' | 'g'; at: V3; t: number; life: number; tilt: number; big: number }
export interface Stagehand { spray(what: 'blood' | 'heal' | 'ward' | 'fall', at: V3, dir: number, k: number): void; slam(k: number): void; caption(c: Caption | null): void; shout(s: Shout): void; /** Clears away the last blow's numbers, so nobody mistakes them for this one's. */ hush(): void }

/** Where people stand to fight: nearest the middle first, by how many there are on the side. */
const PLACES: readonly (readonly (readonly [number, number])[])[] = [[], [[2.5, 0.3]], [[1.95, 0.75], [3.95, -0.45]], [[1.8, 0.95], [3.55, -0.35], [5.2, 0.85]], [[1.75, 1.05], [3.2, -0.45], [4.75, 0.95], [6.1, -0.4]], [[1.7, 1.15], [3.0, -0.45], [4.35, 1.05], [5.6, -0.45], [6.9, 0.95]]];
const SIZE = [0.46, 0.46, 0.42, 0.37, 0.34, 0.32];

export class Fight {
  readonly cell: number; readonly members: number[]; readonly spots = new Map<number, { x: number; z: number; size: number }>(); readonly cues: Cue[] = []; readonly blows: Blow[] = []; /** The most on either side. */ readonly crowd: number;
  private i = 0; private rest = 0.9; private readonly rate: number; done = false; started = false;
  constructor(readonly id: number, steps: readonly Step[], private readonly actors: Map<number, Actor>, private readonly hand: Stagehand, budget: number, readonly small: boolean) {
    const at = (v: MatchView) => v.engagements.find((e) => e.id === id), first = at(steps[0]!.view)!; this.cell = first.cell; this.members = [...new Set(steps.flatMap((s) => at(s.view)?.members ?? []))];
    const hero = (uid: number) => steps[0]!.view.heroes[uid]!; const sides = [0, 1].map((s) => this.members.filter((u) => hero(u).side === s)); this.crowd = Math.max(...sides.map((s) => s.length), 1);
    // Whoever takes blows best stands in front.
    for (const [s, us] of sides.entries()) us.sort((a, b) => heroDef(hero(b).id).stats.hp - heroDef(hero(a).id).stats.hp).forEach((u, i) => { const [x, z] = PLACES[Math.min(5, us.length)]![Math.min(4, i)]!; this.spots.set(u, { x: s ? x : -x, z, size: SIZE[Math.min(5, this.crowd)]! }); });
    this.read(steps, at); const n = Math.max(1, this.cues.length); this.rate = Math.min(2.3, Math.max(1, (n * 1.3) / budget));
  }
  /** Turns what happened into a list of blows. */
  private read(steps: readonly Step[], at: (v: MatchView) => { members: number[] } | undefined): void {
    let there = [...(at(steps[0]!.view)?.members ?? [])];
    for (const { view: v, events } of steps) {
      const mine = (uid: number) => this.members.includes(uid), before = this.cues.length; let healed: Hurt[] = [];
      for (const e of events) {
        if (e.type === 'heal' && mine(e.uid)) healed.push({ uid: e.uid, amount: -e.amount, shield: 0, help: true });
        else if (e.type === 'act' && mine(e.uid)) {
          const h = v.heroes[e.uid]!, def = heroDef(h.id), base = { from: e.uid, side: h.side, falls: [], leaves: [], after: null };
          if (e.kind === 'ult') { this.cues.push({ ...base, as: h.id, kind: 'ult', name: def.ult.name, hits: [], heals: healed }); healed = []; continue; }
          healed = []; const ward = (id: HeroId) => heroDef(id).fight.op.op === 'ward'; const hurts = (as: HeroId, hs: typeof e.hits): Hurt[] => hs.filter((x) => x.uid >= 0).map((x) => ({ uid: x.uid, amount: x.amount, shield: x.shield, help: x.amount < 0 || (e.kind === 'ability' && ward(as) && x.amount === 0) }));
          if (e.kind === 'ability' && def.fight.op.op === 'unmake') { const [took, ...echo] = e.hits, stolen = took && v.heroes[took.uid]; if (took && stolen) this.cues.push({ ...base, as: h.id, kind: 'ability', name: def.fight.name, hits: [{ uid: took.uid, amount: 0, shield: 0, help: false, word: 'Unmade' }], heals: [] }); if (stolen && echo.length) this.cues.push({ ...base, as: stolen.id, kind: 'ability', name: `${heroDef(stolen.id).fight.name}, taken`, hits: hurts(stolen.id, echo), heals: [] }); continue; }
          const hits = hurts(h.id, e.hits); if (e.kind === 'ability' && def.fight.op.op === 'swoon') for (const x of hits) x.word = 'Swooned'; if (hits.length) this.cues.push({ ...base, as: h.id, kind: e.kind, name: e.kind === 'ability' ? def.fight.name : 'Attack', hits, heals: [] });
        } else if (e.type === 'squad' && e.id === this.id) { const hits = e.hits.filter((x) => x.uid >= 0).map((x) => ({ ...x, help: false })), who = there.find((u) => v.heroes[u]!.side === e.side); if (hits.length && who !== undefined) this.cues.push({ from: who, as: v.heroes[who]!.id, kind: 'pins', side: e.side, name: 'Minions', hits, heals: [], falls: [], leaves: [], after: null }); }
        else if (e.type === 'death' && mine(e.uid)) this.cues[this.cues.length - 1]?.falls.push(e.uid);
      }
      const now = at(v)?.members ?? there, last = this.cues[this.cues.length - 1]; if (last) { for (const u of there) if (!now.includes(u) && !this.cues.some((c) => c.falls.includes(u))) last.leaves.push(u); if (this.cues.length > before) last.after = v; } there = [...now];
    }
  }
  private person(uid: number): Actor { return this.actors.get(uid)!; }
  private target(h: Hurt): Target { return { a: this.person(h.uid), amount: h.amount, shield: h.shield, help: h.help }; }
  private begin(c: Cue): void {
    this.hand.hush();     const from = this.person(c.from); const to = c.hits.filter((h) => h.uid !== c.from || !h.help).map((h) => this.target(h)); const b: Blow = { from, as: c.as, kind: c.kind, to, t: 0, rate: this.rate, landed: false, falls: c.falls.map((u) => this.person(u)), heals: c.heals.map((h) => this.target(h)), origin: chest(from), small: this.small };
    if (c.kind === 'pins') b.origin = [from.x + (c.side ? 1 : -1) * 1.2 * from.size, 0, from.z + 0.4]; else { from.d = { act: c.kind, t: 0 }; const T = to[0]?.a, p = to[0] && !to[0].help ? chest(T!) : null; from.aim = p ? Math.atan2(p[1] - b.origin[1], Math.abs(p[0] - b.origin[0])) * 0.5 : 0; }
    this.blows.push(b); const note = (h: Hurt) => (h.word ?? (h.help ? (h.amount < 0 ? `+${-h.amount}` : `shield ${h.shield}`) : h.amount > 0 ? `${h.amount}` : 'blocked')); const list = c.kind === 'ult' ? c.heals : c.hits;
    this.hand.caption({ side: c.side, who: c.kind === 'pins' ? 'Minions' : heroDef(from.id).name, what: c.kind === 'pins' ? 'Attack' : c.name, to: list.map((h) => ({ name: heroDef(this.person(h.uid).id).name, side: this.person(h.uid).side, note: note(h) })) });
    const names = new Set([...to, ...b.heals].map((t) => t.a)); for (const u of this.members) { const a = this.person(u); a.dark = names.size && a !== from && !names.has(a) ? 0.55 : 0; }
  }
  private land(b: Blow, c: Cue): void {
    b.landed = true; let worst = 0; const all = [...c.hits, ...c.heals];
    for (const h of all) {
      const a = this.person(h.uid), at: V3 = [a.x, high(a) * 0.72, a.z + 0.8], dir = Math.sign(a.x - b.origin[0]) || 1, big = this.small ? 0.5 : 1; if (h.word) this.hand.shout({ s: h.word, tone: 'word', at, t: 0, life: 0.9, tilt: -0.05, big: 0.8 * big });
      if (h.help) { if (h.amount < 0) { a.hp = Math.min(a.max, a.hp - h.amount); this.hand.shout({ s: `+${-h.amount}`, tone: 'g', at, t: 0, life: 0.95, tilt: 0.06, big: 0.8 * big }); this.hand.spray('heal', chest(a), dir, a.size / 0.46); } else { a.shield += h.shield; this.hand.shout({ s: `+${h.shield}`, tone: 'g', at, t: 0, life: 0.95, tilt: 0.06, big: 0.8 * big }); this.hand.spray('ward', chest(a), dir, a.size / 0.46); } continue; }
      a.hp = Math.max(0, a.hp - h.amount); a.shield = Math.max(0, a.shield - h.shield); if (h.amount + h.shield <= 0) continue; worst = Math.max(worst, (h.amount + h.shield) / a.max); a.flash = 0.11; if (a.d.act === 'idle' || a.d.act === 'struck') a.d = { act: 'struck', t: 0 }; this.hand.spray('blood', chest(a), dir, a.size / 0.46);
      this.hand.shout({ s: String(h.amount || h.shield), tone: h.amount ? 'r' : 'g', at, t: 0, life: 1, tilt: dir * -0.09, big: big * Math.min(0.9, 0.52 + (h.amount / a.max) * 1.5) });
    }
    if (worst) this.hand.slam(Math.min(1, 0.35 + worst * 2.4) * (this.small ? 0.25 : 1));
    for (const a of b.falls) { a.hp = 0; a.fallen = Math.max(a.fallen, 0.001); this.hand.spray('fall', chest(a), 1, a.size / 0.46); }
  }
  /** Whatever the blows left out (burning, growing) is put right between them. */
  private settle(v: MatchView | null): void { if (!v) return; for (const u of this.members) { const a = this.person(u), h: Hero = v.heroes[u]!; if (h.respawnAt >= 0) a.hp = 0; else { a.hp = Math.max(0, h.hp); a.shield = h.fx.shield; } } }
  update(dt: number): void {
    if (this.done || !this.started) return; if (this.rest > 0) { this.rest -= dt; return; }
    const b = this.blows[0]; if (b) { const c = this.cues[this.i - 1]!; b.t += dt * b.rate; if (!b.landed && b.t >= LAND) this.land(b, c); this.carry(b); if (b.t < DONE) return; b.from.dx = b.from.dy = 0; b.from.d = { act: 'idle', t: 0 }; this.blows.length = 0; this.settle(c.after); for (const u of c.leaves) this.person(u).here = Math.min(this.person(u).here, 0.99); this.rest = 0.13 / this.rate; if (this.i >= this.cues.length) { this.rest = 0.8; this.hand.caption(null); for (const u of this.members) this.person(u).dark = 0; } return; }
    if (this.i < this.cues.length) this.begin(this.cues[this.i++]!); else this.end();
  }
  private carry(b: Blow): void { const go = PUPPETS[b.from.id].go; if (!go || b.kind === 'pins' || b.kind === 'ult') return; const [u, y] = go(b.t, b.kind === 'ability'), T = b.to[0]?.a, a = b.from; if (!T) return; const gap = T.x - a.x, near = Math.sign(gap) * 1.15 * (a.size / 0.46); a.dx = u >= 1 ? gap - near : u * gap; a.dy = y * a.size * 2; }
  private end(): void { this.done = true; for (const u of this.members) { const a = this.person(u); a.dark = 0; a.dx = a.dy = 0; a.d = { act: 'idle', t: 0 }; } this.hand.caption(null); }
  skip(): void { this.blows.length = 0; for (; this.i < this.cues.length; this.i++) { const c = this.cues[this.i]!; this.settle(c.after); for (const u of c.falls) this.person(u).fallen = 1; } this.settle(this.cues.at(-1)?.after ?? null); this.end(); }
  get progress(): number { return this.cues.length ? this.i / this.cues.length : 1; }
}
/** Takes a finished clash apart into its fights, the largest first. */
export function fights(steps: readonly Step[]): number[] {
  const ids = new Map<number, number>(); for (const { view, events } of steps) for (const e of events) if (e.type === 'act' || e.type === 'squad') { const g = view.engagements.find((x) => (e.type === 'act' ? x.members.includes(e.uid) : x.id === e.id)); if (g) ids.set(g.id, g.members.length); }return [...ids].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
