import type { LocalSession } from '@soiree/app-core';
import { atBase, CARD_OWNER, cardDef, CARDS_KEPT, cardReach, distance, heroDef, LANE_NAMES, LANES_AT, maxHp, STRUCTURE_SITES, type CardId, type GameEvent, type Hero, type MatchView, type Phase, type Play, type Reach, type Side, type Stage, type Stance, type Target } from '@soiree/sim';
import { Fight, fights, type Caption, type Step } from './fight.ts';
import { TOOLS } from './moves.ts';
import { hash } from './pen.ts';
import { chain, PRINT, shift, size, turn, view, type Camera, type Press } from './press.ts';
import type { Studio } from './studio.ts';
import { centre, WALL, wall, World, type Marks } from './world.ts';
/**
 * Runs the evening: the match and its clock, what the player is in the middle
 * of doing, and the order in which things are shown. The rules may be ahead
 * of the picture; `shown` is what the page may tell the player.
 */
export type Mode = { kind: 'idle' } | { kind: 'camp' } | { kind: 'card'; handIndex: number; source: number };
export type Inspect = { kind: 'card'; card: CardId; side: Side } | { kind: 'hero'; uid: number } | { kind: 'structure'; index: number } | { kind: 'camp'; index: number };
export interface Reveal { play: Play; fizzle: string | null }
/** What the conductor needs the page to do. */
export interface Hud { caption(c: Caption | null): void; toast(s: string, side?: Side): void; banner(s: string, sub?: string): void; reveal(r: Reveal | null): void; record(v: MatchView, prev: MatchView, e: GameEvent[]): void; over(v: MatchView): void }
interface Scene { len: number; go?: () => void; until?: () => boolean; end?: () => void }
type V3 = [number, number, number];
const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const PACE: Record<Phase, number> = { map: 1, plan: 0.12, resolve: 0.6, clash: 0.2, over: 1 }, SKY: Camera = { eye: [0, 0, 20], look: [0, 0, 0], fov: 40 };
/** Looks a little below the middle, since the player's hand lies over the foot of the page. */
const HOME = 2.5;
export const SPEEDS = [0.5, 1, 2, 4], STAGE_NAME: Record<Stage, string> = { motion: 'Motion', play: 'Play', strategy: 'Strategy' };
const store = { get: (k: string, d: boolean): boolean => { try { return (localStorage.getItem(k) ?? String(d)) === 'true'; } catch { return d; } }, set: (k: string, v: boolean): void => { try { localStorage.setItem(k, String(v)); } catch { /* a private window forgets */ } } };

export class Game {
  session: LocalSession | null = null; world: World | null = null; shown!: MatchView; hud!: Hud; readonly mouse = { x: 0.5, y: 0.45, seen: false, over: false }; readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  paused = false; speed = 1; zoomOn = store.get('soiree.zoom', true); holdOn = store.get('soiree.hold', false);
  mode: Mode = { kind: 'idle' }; selected = -1; hover = -1; hoverHero = -1; /** What the page has under the pointer. */ over: Inspect | null = null; pinned: Inspect | null = null; readonly discard = new Set<number>(); logCells: number[] = []; peek = false;
  /** 0 the map, 1 the fight. */ k = 0; private to = 0; private acc = 0; private scenes: Scene[] = []; private scene: Scene | null = null; private age = 0; private leaving = -1; private going: (() => void) | null = null; private seen = new Map<number, Hero>(); private aimAt: V3 = [0, 0, HOME]; private dist = 37; private stamp = 0; /** Changes whenever the page should look again. */ version = 0; private lit: Reveal | null = null; ready = false;
  constructor(private readonly p: Press, private readonly s: Studio) {}

  // ---- beginning and ending ------------------------------------------------------------
  begin(session: LocalSession): void { this.session = session; this.shown = session.view; this.world = new World(this.p, this.s, session.view); this.world.onCaption = (c) => this.hud.caption(c); this.paused = false; this.speed = 1; this.mode = { kind: 'idle' }; this.selected = -1; this.pinned = this.over = this.lit = null; this.logCells = []; this.hover = this.hoverHero = -1; this.discard.clear(); this.scenes = []; this.scene = null; this.k = this.to = 0; this.acc = 0; this.seen.clear(); this.aimAt = [0, 0, HOME]; this.dist = this.fitted = this.fit(); this.see(); this.version++; }
  /** Turns the wall over onto the match, once enough of it is drawn. */
  open(then: () => void): void { this.leaving = 0; this.going = then; }
  leave(): void { this.session = null; this.world = null; this.leaving = -1; this.k = this.to = 0; this.scenes = []; this.scene = null; this.version++; }
  get playing(): boolean { return !!this.session && this.leaving >= 0.55; }
  /** The whole board, whatever the shape of the window. */
  private fit(): number { return Math.min(50, Math.max(37, 37 * (1.62 / (innerWidth / innerHeight)))); }

  get me(): Side { return this.session!.side; }
  get v(): MatchView { return this.shown; }
  get planning(): boolean { return !this.busy && this.v.phase === 'plan' && !this.v.sides[this.me].committed; }
  get drafting(): boolean { return this.planning && this.v.stage === 'strategy'; }
  get stage(): Stage | null { return this.v.phase === 'plan' ? this.v.stage : null; }
  /** Something is being shown that the match has to wait for. */
  get busy(): boolean { return !!this.scene || this.scenes.length > 0; }
  get fighting(): boolean { return this.k > 0.5; }
  get alpha(): number { return this.busy ? 1 : Math.min(1, this.acc / (PACE[this.v.phase] / this.speed)); }

  // ---- the clock -------------------------------------------------------------------------
  private tick(dt: number): void {
    const s = this.session!; if (this.paused && this.v.phase !== 'plan') return;
    if (this.scene) { this.age += dt * this.speed; const c = this.scene; if (c.until ? c.until() : this.age >= c.len) { this.scene = null; c.end?.(); } else return; }
    while (!this.scene && this.scenes.length) { const c = this.scenes.shift()!; this.age = 0; c.go?.(); if (c.len > 0 || c.until) this.scene = c; else c.end?.(); this.version++; } if (this.scene) return;
    if (this.v.phase === 'over') return; const pace = this.v.phase === 'plan' ? PACE.plan : PACE[this.v.phase] / this.speed; this.acc += dt; if (this.acc < pace) return; this.acc = Math.min(this.acc - pace, pace * 0.5); this.took(s.advance());
  }
  /** One step of the match has been taken: decide how it is to be seen. */
  private took(events: GameEvent[]): void {
    const s = this.session!, v = s.view, prev = s.prev, pace = PACE[prev.phase] / this.speed; if (v === this.shown && !events.length) return;
    if (v.phase === 'clash') { const steps: Step[] = [{ view: v, events }], back: [MatchView, MatchView, GameEvent[]][] = [[v, prev, events]]; for (let i = 0; i < 3000 && s.view.phase === 'clash'; i++) { const e = s.advance(); steps.push({ view: s.view, events: e }); back.push([s.view, s.prev, e]); } this.stageFights(steps, back); return; }
    const cards = events.filter((e) => e.type === 'card'), timed = prev.phase === 'resolve' && prev.stage === 'play'; const shows = () => { this.look(v, events, prev.phase === 'map' || cards.length ? pace : 0.3); this.hud.record(v, prev, events); for (const e of events) this.react(e, v); };
    if (timed && cards.length) { for (const e of cards) this.reveal(e.play, e.fizzle, events); this.scenes.push({ len: 0, go: () => { this.lit = null; this.hud.reveal(null); shows(); } }); if (events.some((e) => e.type === 'engage')) this.scenes.push({ len: 0.35 }); } else { shows(); for (const e of cards) this.hud.toast(this.sentence(e.play, e.fizzle), e.play.side); }
  }
  /** Cards marked to be thrown away keep their marks as the hand changes under them; no more are marked than have to go. */
  private carry(was: readonly CardId[], v: MatchView): void {
    if (!this.discard.size) return; const now = v.sides[this.me].hand, out = [...this.discard], at = new Map<number, number>(); let i = 0; now.forEach((c, k) => { const q = was.indexOf(c, i); if (q >= 0) { at.set(q, k); i = q + 1; } });
    this.discard.clear(); for (const i of out) { const k = at.get(i); if (k !== undefined) this.discard.add(k); } this.trim(v);
  }
  private trim(v: MatchView): void { if (v.phase !== 'plan' || v.stage !== 'strategy') return; const over = Math.max(0, v.sides[this.me].hand.length - CARDS_KEPT); for (const i of this.discard) { if (this.discard.size <= over) break; this.discard.delete(i); } }
  private look(v: MatchView, events: readonly GameEvent[], pace: number): void { this.carry(this.shown.sides[this.me].hand, v); this.shown = v; this.see(); this.world!.show(v, events.flatMap((e) => (e.type === 'march' ? [e] : [])), pace); this.version++; if (v.phase !== 'plan') this.mode = { kind: 'idle' }; if (this.mode.kind === 'camp' && !this.drafting) this.mode = { kind: 'idle' }; }
  /** Who is on the page as last seen. */
  private see(): void { for (const h of this.shown.heroes) if (h.side !== this.me && h.cell >= 0 && h.respawnAt < 0) this.seen.set(h.uid, h); }
  /** A rival as last seen, or as it must have started if never seen; your own are always known. */
  known(h: Hero): { hero: Hero; fresh: boolean; ever: boolean } { if (h.side === this.me || h.respawnAt >= 0 || h.cell >= 0) return { hero: h, fresh: true, ever: true }; const last = this.seen.get(h.uid); if (last) return { hero: last, fresh: false, ever: true }; const start: Hero = { ...h, xp: 0, charge: 0, grown: { dmg: 0, spd: 0 }, boons: [] }; return { hero: { ...start, hp: maxHp(start) }, fresh: false, ever: false }; }

  sentence(p: Play, fizzle: string | null): string { const who = heroDef(this.v.heroes[p.source]!.id).name, t = p.target, to = t.kind === 'hero' && t.uid !== p.source ? `, on ${heroDef(this.v.heroes[t.uid]!.id).name}` : ''; return `${cardDef(p.card).name}: ${who}${to}${fizzle ? ` (fizzles, ${this.why(fizzle)})` : ''}`; }
  why(f: string): string { return ({ source: 'its hero cannot', target: 'its target is gone', reach: 'out of reach', evaded: 'evaded', engaged: 'already fighting', cancelled: 'cancelled', none: 'nothing to do' } as Record<string, string>)[f] ?? f; }
  /** A card turns over: who plays it, on whom, and what it does to them there and then. */
  private reveal(play: Play, fizzle: string | null, events: readonly GameEvent[]): void {
    this.scenes.push({ len: 1.3, go: () => {
      this.lit = { play, fizzle }; this.hud.reveal(this.lit); const w = this.world!, a = w.actors.get(play.source), t = play.target.kind === 'hero' ? w.actors.get(play.target.uid) : undefined, op = cardDef(play.card).effect.find((o) => o.op === 'strike' || o.op === 'shell');
      if (!fizzle && op && a && t && a.cell >= 0 && t.cell >= 0) { const hit = events.find((e) => e.type === 'hurt' && e.uid === t.uid && e.by === 'card'), n = hit?.type === 'hurt' ? hit.amount : 0; for (const x of TOOLS[a.id]) void this.s.want(x, true); w.blow({ from: a, as: a.id, kind: 'attack', to: [{ a: t, amount: n, shield: 0, help: false }], falls: [], heals: [] }, Math.max(1, this.speed), () => { if (n) { w.shout({ s: String(n), tone: 'r', at: [t.x, 2.6, t.z + 0.6], t: 0, life: 1, tilt: -0.08, big: 0.62 }); if (this.lit?.play === play) t.hp = Math.max(0, t.hp - n); t.d = { act: 'struck', t: 0 }; t.flash = 0.1; w.spray('blood', [t.x, 1.2, t.z], 1, 0.5); w.slam(0.25); } }); }
      else if (!fizzle && a && a.cell >= 0) a.d = { act: 'attack', t: 0 };
    } });
  }
  private react(e: GameEvent, v: MatchView): void {
    const w = this.world!, name = (u: number) => heroDef(v.heroes[u]!.id).name, whose = (s: Side) => (s === this.me ? 'Your' : 'Their');
    if (e.type === 'heal' && v.phase !== 'map') { const a = w.actors.get(e.uid)!; if (a.cell >= 0) w.shout({ s: `+${e.amount}`, tone: 'g', at: [a.x, 2.5, a.z + 0.5], t: 0, life: 1, tilt: 0.05, big: 0.5 }); }
    if (e.type === 'ability') { const a = w.actors.get(e.uid)!; if (a.d.act === 'idle' && a.cell >= 0) a.d = { act: 'ability', t: 0 }; }
    if (e.type === 'death') this.hud.toast(`${name(e.uid)} falls`, v.heroes[e.uid]!.side); if (e.type === 'ascend') this.hud.toast(`${name(e.uid)} ascends`, v.heroes[e.uid]!.side);
    if (e.type === 'fall') { const st = v.structures[e.index]!, [x, z] = centre(st.cell); this.hud.toast(`${whose(st.side)} ${st.kind === 'core' ? 'core is broken' : `${st.kind} tower falls`}`, st.side); w.spray('fall', [x, 0.8, z], 1, 1.3); w.slam(0.5); }
    if (e.type === 'encounter') this.hud.banner('An encounter', 'Rivals have met in the jungle, and a fight phase begins at once.');
    if (e.type === 'phase') { if (e.phase === 'plan' && e.stage) this.hud.banner(STAGE_NAME[e.stage], { motion: 'Move your heroes.', play: 'Choose your cards.', strategy: 'Stances, a first camp, and what to keep.' }[e.stage]); if (e.phase === 'map') this.discard.clear(); if (e.phase === 'over') this.scenes.push({ len: 1.4, end: () => this.hud.over(v) }); }
  }

  // ---- fights ----------------------------------------------------------------------------
  private stageFights(steps: Step[], back: [MatchView, MatchView, GameEvent[]][]): void {
    const w = this.world!, last = steps.at(-1)!, ids = fights(steps), one = steps[0]!, budget = ids.length > 2 ? 6 : ids.length > 1 ? 8 : 11; this.look(one.view, [], 0.3); this.hud.reveal(null); this.lit = null;
    for (const id of ids) {
      const zoom = this.zoomOn, f = new Fight(id, steps, w.actors, w, budget, !zoom); if (!f.cues.length) continue; const rate = () => Math.sqrt(this.speed);
      void this.s.want(w.stage(f.cell), true); const names = new Set(f.members.map((u) => one.view.heroes[u]!.id)); for (const n of names) for (const t of TOOLS[n]) void this.s.want(t, true); for (const c of f.cues) if (c.kind === 'ability' || c.kind === 'ult') void this.s.want(`word:${c.name}`);
      const title = () => { const by = (s: Side) => f.members.filter((u) => one.view.heroes[u]!.side === s).map((u) => heroDef(one.view.heroes[u]!.id).name).join(', ').replace(/, ([^,]*)$/, ' and $1'); this.hud.banner(`A fight ${this.where(f.cell)}`, `${by(this.me)} against ${by((1 - this.me) as Side)}`); };
      this.scenes.push({ len: 9, go: () => { w.fight = f; if (zoom) { w.aim(f.cell); this.to = 1; } title(); }, until: () => { if (zoom) { this.k = this.still ? 1 : Math.min(1, this.k + (this.dt * rate()) / 2.3); return this.k >= 1; } return this.age > 0.8; }, end: () => { f.started = true; if (this.holdOn) this.paused = true; performance.mark('landed'); } });
      this.scenes.push({ len: 9, until: () => f.done, end: () => { this.hud.caption(null); } });
      this.scenes.push({ len: 9, go: () => { this.to = 0; }, until: () => { if (!zoom || this.still) this.k = 0; else this.k = Math.max(0, this.k - (this.dt * rate()) / 1.6); return this.k <= 0; }, end: () => { w.fight = null; for (const u of f.members) { const a = w.actors.get(u)!; a.dark = 0; const h = last.view.heroes[u]!; if (h.respawnAt >= 0) a.here = 0; } } });
    }
    this.scenes.push({ len: 0, go: () => { for (const [v, p, e] of back) { this.hud.record(v, p, e); } this.look(last.view, [], 0.6); for (const [v, , es] of back) for (const e of es) if (e.type !== 'heal') this.react(e, v); } });
  }
  private dt = 0;
  skip(): void { const f = this.world?.fight; if (f?.started && !f.done) { f.skip(); this.paused = false; } }
  where(c: number): string { const st = STRUCTURE_SITES.find((x) => x.cell === c), l = LANES_AT[c]!; if (st?.kind === 'core') return `at ${st.side === this.me ? 'your' : 'their'} core`; const lane = { top: 'the top lane', mid: 'the middle lane', bot: 'the bottom lane' }; if (st) return `at ${st.side === this.me ? 'your' : 'their'} ${st.kind} tower, ${lane[LANE_NAMES[st.lane as 0 | 1 | 2]]}`; return l.length ? `in ${lane[LANE_NAMES[l[0]!]]}` : 'in the jungle'; }

  // ---- what the player does --------------------------------------------------------------
  own(uid: number): Hero | undefined { const h = this.v.heroes[uid]; return h && h.side === this.me ? h : undefined; }
  stanceOf(h: Hero): Stance { if (h.side !== this.me || this.stage !== 'strategy') return h.stance; const i = this.v.heroes.filter((o) => o.side === this.me).findIndex((o) => o.uid === h.uid); return this.v.sides[this.me].strategy.stances[i] ?? h.stance; }
  campOf(): number { return this.stage === 'strategy' ? this.v.sides[this.me].strategy.camp : this.v.heroes.find((h) => h.side === this.me && h.role === 'jungle')?.camp ?? -1; }
  private submit(i: Parameters<LocalSession['submit']>[0]): void { const s = this.session!; s.submit(i); this.took(s.update(0)); this.version++; }
  setStance(uid: number): void { const h = this.own(uid); if (h && this.drafting) this.submit({ type: 'stance', uid, stance: this.stanceOf(h) === 'passive' ? 'aggressive' : 'passive' }); }
  beginCamp(): void { if (this.drafting) { this.mode = this.mode.kind === 'camp' ? { kind: 'idle' } : { kind: 'camp' }; this.version++; } }
  select(uid: number): void { this.selected = uid; this.pinned = null; this.version++; }
  cancel(): void { this.mode = { kind: 'idle' }; this.pinned = null; this.selected = -1; this.version++; }
  pause(on = !this.paused): void { this.paused = on; this.version++; }
  setSpeed(n: number): void { this.speed = n; this.paused = false; this.version++; }
  toggle(what: 'zoom' | 'hold'): void { if (what === 'zoom') store.set('soiree.zoom', this.zoomOn = !this.zoomOn); else store.set('soiree.hold', this.holdOn = !this.holdOn); this.version++; }
  unplay(index: number): void { if (this.planning) { this.over = null; this.submit({ type: 'unplay', index }); } }
  commit(): void { if (!this.planning) return; const last = this.stage === 'strategy'; this.submit({ type: 'commit', discard: [...this.discard] }); if (last) this.discard.clear(); this.mode = { kind: 'idle' }; }
  /** Left-click pins a card (again lets go) and, while planning, picks it to play; right-click marks it to be discarded. */
  clickCard(i: number, right: boolean): void {
    const me = this.v.sides[this.me], id = me.hand[i]; if (id === undefined) return; this.version++; if (right) { if (this.planning) { if (!this.discard.delete(i)) { this.discard.add(i); this.trim(this.v); if (!this.discard.size) this.hud.toast(`You may keep all of these: only cards past ${CARDS_KEPT} have to go.`, this.me); } } return; }
    const pin: Inspect = { kind: 'card', card: id, side: this.me }, again = JSON.stringify(this.pinned) === JSON.stringify(pin); this.pinned = again ? null : pin; if (!this.planning) return; const def = cardDef(id);
    if (again) { if (this.mode.kind === 'card') this.mode = { kind: 'idle' }; } else if (def.cost <= me.mana && def.stages.includes(this.v.stage)) this.pick(i); else this.mode = { kind: 'idle' };
  }
  private pick(handIndex: number): void { const id = this.v.sides[this.me].hand[handIndex]!, owner = CARD_OWNER[id], bound = owner && this.v.heroes.find((h) => h.side === this.me && h.id === owner); if (bound) return this.aimCard(handIndex, bound.uid); const sel = this.own(this.selected); this.mode = { kind: 'card', handIndex, source: -1 }; if (sel && sel.respawnAt < 0) this.aimCard(handIndex, sel.uid); }
  private aimCard(handIndex: number, source: number): void { const def = cardDef(this.v.sides[this.me].hand[handIndex]!); if (def.aim === 'none') return this.play(handIndex, source, { kind: 'none' }); this.mode = { kind: 'card', handIndex, source }; this.version++; }
  private play(handIndex: number, source: number, target: Target): void { this.mode = { kind: 'idle' }; this.pinned = null; this.submit({ type: 'play', handIndex, source, target }); }
  clickHero(uid: number): void { const h = this.v.heroes[uid]!; if (this.mode.kind === 'card' && h.cell >= 0) this.aim([h], h.cell); else this.select(this.selected === uid ? -1 : uid); }
  private aim(near: Hero[], cell: number): void {
    const m = this.mode; if (m.kind !== 'card') return; const def = cardDef(this.v.sides[this.me].hand[m.handIndex]!); if (m.source < 0) { const src = near.find((h) => h.side === this.me); if (src) this.aimCard(m.handIndex, src.uid); return; }
    const hero = (foe: boolean) => near.find((h) => (h.side !== this.me) === foe), site = (foe: boolean) => this.v.structures.find((x) => x.cell === cell && (x.side !== this.me) === foe && x.hp > 0);
    if (def.aim === 'enemy' || def.aim === 'ally' || def.aim === 'siege') { const t = hero(def.aim !== 'ally'); if (t) return this.play(m.handIndex, m.source, { kind: 'hero', uid: t.uid }); }
    if ((def.aim === 'tower' && site(false)) || (def.aim === 'siege' && site(true))) return this.play(m.handIndex, m.source, { kind: 'cell', cell });
    if (def.aim === 'cell') { const from = this.v.heroes[m.source]!.cell, reach = Math.max(0, ...def.effect.map((op) => (op.op === 'move' ? op.reach : 0))); if (cell >= 0 && cell !== from && distance(from, cell) <= reach) this.play(m.handIndex, m.source, { kind: 'cell', cell }); }
  }
  spot(cell: number): Inspect | null { const st = this.v.structures.findIndex((x) => x.cell === cell); if (st >= 0) return { kind: 'structure', index: st }; const c = this.v.camps.findIndex((x) => x.cell === cell); return c >= 0 ? { kind: 'camp', index: c } : null; }
  clickBoard(): void {
    if (!this.playing || this.k > 0) return; this.version++; const near = this.world!.near(this.mouse.x * innerWidth, this.mouse.y * innerHeight).map((u) => this.v.heroes[u]!), cell = this.world!.under(...this.ground(this.camera()));
    if (this.mode.kind === 'camp') { const camp = this.v.camps.findIndex((c) => c.cell === cell); this.mode = { kind: 'idle' }; if (camp >= 0) this.submit({ type: 'camp', camp: camp === this.campOf() ? -1 : camp }); return; }
    if (this.mode.kind === 'card') { const def = cardDef(this.v.sides[this.me].hand[this.mode.handIndex]!); return this.aim(def.aim === 'cell' && this.mode.source >= 0 ? [] : near, def.aim === 'cell' ? cell : near[0]?.cell ?? cell); } if (near[0]) return this.select(this.selected === near[0].uid ? -1 : near[0].uid);
    const spot = this.spot(cell); this.selected = -1; this.pinned = spot && JSON.stringify(spot) !== JSON.stringify(this.pinned) ? spot : null;
  }
  /** What the player is reading about: whatever is under the pointer, else what they pinned, else the hero they chose. */
  inspected(): Inspect | null { const p = this.pinned; if (p?.kind === 'card') { const s = this.v.sides[p.side]; if (!s.hand.includes(p.card) && !s.plays.some((q) => q.card === p.card)) this.pinned = null; } if (this.over) return this.over; if (this.hoverHero >= 0) return { kind: 'hero', uid: this.hoverHero }; return (this.k === 0 && this.hover >= 0 ? this.spot(this.hover) : null) ?? this.pinned ?? (this.selected >= 0 ? { kind: 'hero', uid: this.selected } : null); }
  reach(): { r: Reach; moves: boolean; card: CardId } | null { const m = this.mode, it = this.inspected(), aimed = m.kind === 'card' ? this.v.sides[this.me].hand[m.handIndex] : undefined, card = aimed ?? (it?.kind === 'card' && it.side === this.me ? it.card : undefined); return card ? { r: cardReach(this.v, this.me, card, m.kind === 'card' && m.source >= 0 ? m.source : undefined), moves: cardDef(card).aim === 'cell', card } : null; }
  /** Why a card cannot be played as things stand, or nothing. */
  refusal(card: CardId): string { const owner = CARD_OWNER[card], h = owner && this.v.heroes.find((o) => o.side === this.me && o.id === owner), def = cardDef(card); if (this.stage && !def.stages.includes(this.stage)) return `Not a ${this.stage} card`; if (cardReach(this.v, this.me, card).sources.length) return this.planning && def.cost > this.v.sides[this.me].mana ? 'Not enough mana' : ''; if (h && h.respawnAt >= 0) return `${heroDef(h.id).name} is down`; return h && atBase(h) ? `${heroDef(h.id).name} is at base` : 'Nothing in reach'; }
  key(k: string): void { if (k === 'escape') this.cancel(); else if (k === ' ') this.pause(); else if (k === 's') this.setStance(this.selected); else if (k === 'c') this.beginCamp(); else if (k === 'z') this.toggle('zoom'); else if (k === 'enter') this.commit(); else if (k === 'tab') this.skip(); else if (['1', '2', '3', '4'].includes(k)) this.setSpeed(SPEEDS[Number(k) - 1]!); }

  // ---- the eye ---------------------------------------------------------------------------
  pan(dx: number, dy: number): void { const q = this.dist * 0.0009, room = Math.max(0, (this.fit() - this.dist) * 0.55) + 1.5; this.aimAt = [Math.min(room, Math.max(-room, this.aimAt[0] - dx * q)), 0, Math.min(room + HOME, Math.max(HOME - room, this.aimAt[2] - dy * q * 1.35))]; }
  zoom(d: number): void { this.dist = Math.min(this.fit() * 1.08, Math.max(13, this.dist * Math.exp(d * 0.0011))); this.pan(0, 0); }
  private camera(): Camera { const a = 0.82, d = this.dist, t = this.aimAt; return { eye: [t[0], Math.sin(a) * d, t[2] + Math.cos(a) * d], look: t, fov: 34 }; }
  /** Where the fight is watched from: further back the more there are. */
  private house(): Camera { const w = this.world!, [x, z] = w.middle, n = w.fight?.crowd ?? 1, d = [10.6, 10.8, 11.7, 13.4, 15.2, 16.4][n]! * Math.max(1, 1.5 / (innerWidth / innerHeight)), y = 2.2 + (d - 10.6) * 0.05, b = w.fight?.blows[0], lean = b && !this.still ? (b.from.x - x) * 0.05 + (b.to[0] ? (b.to[0].a.x - x) * 0.1 * Math.min(1, b.t * 2) : 0) : 0; this.sway += (lean - this.sway) * 0.06; return { eye: [x + this.sway * 1.6 + (this.mouse.x - 0.5) * 0.4, 2.7 + (d - 10.6) * 0.16, z + d], look: [x + this.sway, y, z], fov: 35, roll: -this.sway * 0.03 }; }
  private sway = 0; /** Where the whole board was last seen to fit; a reader who has not zoomed stays there when the window changes. */ private fitted = 37;
  /** One unbroken move, from above the map to a seat in front of the contested cell. The eye drops late, so the ground is seen to swell first. */
  private swoop(k: number): Camera { const a = this.camera(), h = this.house(), e = k * k * (3 - 2 * k), late = e ** 1.5; const pitch = (q: Camera) => Math.atan2(q.eye[1] - q.look[1], q.eye[2] - q.look[2]), far = (q: Camera) => Math.hypot(q.eye[1] - q.look[1], q.eye[2] - q.look[2]), t = pitch(a) + (pitch(h) - pitch(a)) * late, d = far(a) * (far(h) / far(a)) ** e, look = lerp(a.look, h.look, e); return { eye: [a.eye[0] + (h.eye[0] - a.eye[0]) * e, look[1] + Math.sin(t) * d, look[2] + Math.cos(t) * d], look, fov: a.fov + (h.fov - a.fov) * e, roll: 0.05 * Math.sin(k * Math.PI) * (h.look[0] < 0 ? -1 : 1) + (h.roll ?? 0) * e }; }
  private ground(c: Camera): [number, number] { const n = [c.look[0] - c.eye[0], c.look[1] - c.eye[1], c.look[2] - c.eye[2]] as V3, l = Math.hypot(...n), f = n.map((x) => x / l) as V3, q = Math.tan((c.fov * Math.PI) / 360), u = (this.mouse.x * 2 - 1) * q * (innerWidth / innerHeight), v = (1 - this.mouse.y * 2) * q, d: V3 = [f[0] + u, f[1] - f[2] * v, f[2] + f[1] * v], t = -c.eye[1] / Math.min(-0.05, d[1]); return [c.eye[0] + d[0] * t, c.eye[2] + d[2] * t]; }

  frame(now: number, real: number): void {
    const p = this.p; p.resize(); const fit = this.fit(); if (fit !== this.fitted) { if (this.dist === this.fitted) this.dist = fit; this.fitted = fit; } this.s.hang(this.k > 0 || this.playing ? 5 : 14); const w = Math.floor(now * 12) / 12; p.tick = Math.floor(now * (this.still ? 0.4 : 8)) % 24; this.dt = real;
    const wd = this.world; if (!wd || (this.leaving <= 0 && !(this.leaving === 0 && this.ready))) { p.bend = null; p.cut = 0; p.begin(WALL, [0, 0, 0]); wall(p, this.s, w, this.mouse, 0); p.print(PRINT); return; }
    if (this.leaving < 1) { this.leaving += this.still ? 1 : real / 0.95; if (this.leaving >= 0.55 && this.going) { const g = this.going; this.going = null; g(); performance.mark('playable'); } }
    wd.freeze = Math.max(0, wd.freeze - real); wd.neg = Math.max(0, wd.neg - real); const held = this.paused && this.v.phase !== 'plan', dt = wd.freeze > 0 || held ? 0 : real; if (this.playing) this.tick(real); wd.update(dt * (wd.fight?.started ? this.speed : 1), this.k);
    let c = this.k > 0 ? this.swoop(this.k) : this.camera(); if (wd.shake > 0.01 && !this.still) { const n = (i: number) => (hash(Math.floor(now * 24), i) - 0.5) * wd.shake; c = { ...c, eye: [c.eye[0] + n(1) * 0.5, c.eye[1] + n(2) * 0.4, c.eye[2]], roll: (c.roll ?? 0) + n(3) * 0.05 }; }
    const at = wd.pointer; if (this.k === 0) { const [x, z] = this.mouse.seen ? this.ground(c) : [0, 3]; at.x += (x - at.x) * 0.2; at.z += (z - at.z) * 0.2; }
    p.begin(SKY, [1, 0, 0]); const z = 1 + 0.5 * this.k; p.cut = 0; p.bend = null; p.draw(this.s.get('orrery'), chain(turn(w * 0.012 + this.k * 0.5), size(0.98 * z)), { boil: 0.6 }); p.draw(this.s.get('moon'), chain(shift(9.6 * z, 4.5 * z), turn(0.03 * Math.sin(w * 0.5) - w * 0.02), size(0.56))); p.VP = view(c, innerWidth / innerHeight);
    const on = this.k === 0 && this.playing && this.mouse.seen && this.mouse.over, hero = on ? wd.near(this.mouse.x * innerWidth, this.mouse.y * innerHeight)[0] ?? -1 : -1, cell = on ? (hero >= 0 ? this.v.heroes[hero]!.cell : wd.under(...this.ground(c))) : -1; if (hero !== this.hoverHero || cell !== this.hover) { this.hoverHero = hero; this.hover = cell; this.version++; }
    wd.draw(w, real, this.k, this.marks()); if (this.leaving < 1) { p.VP = view(WALL, innerWidth / innerHeight); p.bend = null; wall(p, this.s, w, this.mouse, this.leaving); p.VP = view(c, innerWidth / innerHeight); }
    p.print({ ...PRINT, negative: wd.neg > 0 && !this.still ? 1 : 0, vignette: 0.4 * this.k, slip: 1 + wd.shake * 2 }); if (now - this.stamp > 0.25) { this.stamp = now; this.version++; }
  }
  private marks(): Marks {
    const heroes: Marks['heroes'] = new Map(), out: Marks = { hover: this.hover, aim: [], go: [], note: [...this.logCells], pin: [], heroes, picked: this.selected }; if (this.k > 0) return out; if (this.selected >= 0) heroes.set(this.selected, 'hover'); if (this.hoverHero >= 0) heroes.set(this.hoverHero, 'hover'); if (this.over?.kind === 'hero') heroes.set(this.over.uid, 'hover');
    const p = this.pinned; if (p?.kind === 'structure') out.pin.push(this.v.structures[p.index]!.cell); if (p?.kind === 'camp') out.pin.push(this.v.camps[p.index]!.cell); const camp = this.v.camps[this.campOf()]; if (camp && (this.drafting || this.mode.kind === 'camp')) out.pin.push(camp.cell); if (this.mode.kind === 'camp') out.go.push(...this.v.camps.map((c) => c.cell));
    if (this.lit) { const { play: q, fizzle } = this.lit, t = q.target; heroes.set(q.source, 'own'); if (t.kind === 'hero') heroes.set(t.uid, this.v.heroes[t.uid]!.side === q.side ? 'ally' : 'foe'); if (t.kind === 'cell') (fizzle ? out.note : out.go).push(t.cell); return out; }
    const r = this.reach(); if (r && !this.busy) { const m = this.mode; if (m.kind === 'card' && m.source < 0) for (const u of r.r.sources) heroes.set(u, 'ally'); else { for (const u of r.r.heroes) heroes.set(u, this.v.heroes[u]!.side === this.me ? 'ally' : 'foe'); if (r.r.sources.length === 1 && !heroes.has(r.r.sources[0]!)) heroes.set(r.r.sources[0]!, 'own'); } (r.moves ? out.go : out.aim).push(...(r.moves && m.kind !== 'card' ? [] : r.r.cells)); } return out;
  }
}

