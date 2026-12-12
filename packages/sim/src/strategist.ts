import { CORE, distance } from './board.ts';
import { CARDS_KEPT, CARD_OWNER, MANA_KEPT, XP_UNIT, buildDeck, campDef, cardDef, heroDef, isArmed, type CardId } from './content.ts';
import { createAgent, type Agent } from './ai.ts';
import { alive, foe, maxHp } from './hero.ts';
import { cardReach } from './reach.ts';
import { randInt, seedRng, shuffle, type RngState } from './rng.ts';
import { advance } from './sim.ts';
import type { Command, MatchState, Side, Stance, Target } from './types.ts';
import { viewFor, type MatchView } from './vision.ts';

/**
 * The Strategist plans by playing the future out. For each stage of a fight
 * phase it builds a few possible worlds consistent with what it can see (the
 * rival's hidden heroes where they were last seen, the rival's hand drawn
 * from the cards it has not yet seen spent), lets a Tactician play the rival
 * in each, and grows its own plan one play at a time, keeping a play only if
 * it raises the average outcome across those worlds. It is a reasonable,
 * imperfect player: it models its rival as simpler than itself, looks only
 * a short way ahead, and judges positions with a hand-weighed score.
 *
 * It never touches the real match: every world is a private copy with its
 * own randomness, so its thinking cannot perturb the game.
 */
export interface StrategistOptions {
  /** Possible worlds sampled per decision. */
  samples: number;
  /** Map ticks played out after a stage before the position is scored (strategy always plays to the next fight). */
  horizon: number;
  /** Plays added to a plan at most. */
  depth: number;
}

const DEFAULTS: StrategistOptions = { samples: 3, horizon: 20, depth: 4 };

interface Option { id: CardId; source: number; target: Target }

/** What the Strategist thought of a card it could have played: for tuning scripts. */
export interface Note {
  fightPhase: number;
  stage: string;
  card: CardId;
  source: number;
  /** Estimated worth of playing it, alone, over playing nothing, before its price. */
  gain: number;
  chosen: boolean;
}

export class Strategist implements Agent {
  readonly name = 'Strategist';
  private rng: RngState;
  private opts: StrategistOptions;
  /** Where each rival hero was last seen, and when. */
  private seen = new Map<number, { cell: number; tick: number }>();
  /** Every card weighed, if a script wants to know. */
  notes: Note[] | null = null;

  constructor(seed: number, opts: Partial<StrategistOptions> = {}) {
    this.rng = seedRng(seed, 211);
    this.opts = { ...DEFAULTS, ...opts };
  }

  act(v: MatchView, side: Side): Command[] {
    for (const h of v.heroes) if (h.side !== side && h.cell >= 0) this.seen.set(h.uid, { cell: h.cell, tick: v.mapTick });
    if (v.phase !== 'plan' || v.sides[side].committed) return [];
    const worlds = Array.from({ length: this.opts.samples }, () => this.world(v, side));
    if (v.stage === 'strategy') return this.strategy(v, side, worlds);
    return [...this.plan(v, side, worlds), { type: 'commit', side, discard: [] }];
  }

  // ---- possible worlds ------------------------------------------------------

  /** A full match state consistent with the view, the unknowns filled by sampling. */
  private world(v: MatchView, side: Side): MatchState {
    const s = structuredClone(v) as MatchState & Partial<MatchView>;
    delete s.viewer; delete s.visible; delete s.rivalHand;
    const rival = foe(side);
    for (const h of s.heroes) {
      if (h.side !== rival || h.cell >= 0) continue;
      h.cell = alive(h) ? (this.seen.get(h.uid)?.cell ?? CORE[rival]) : CORE[rival];
    }
    for (const c of s.camps) if (c.creeps < 0) [c.creeps, c.hp] = [campDef(c.kind).creeps, campDef(c.kind).hp];
    const them = s.sides[rival];
    const lineup = s.heroes.filter((h) => h.side === rival).map((h) => h.id);
    const pool = buildDeck(lineup);
    for (const id of them.discard) pool.splice(pool.indexOf(id), 1);
    const ults: CardId[] = [];
    for (const h of s.heroes) {
      const u = heroDef(h.id).ult;
      if (h.side === rival && u.kind === 'card' && s.fightPhase >= h.ultReadyAt) ults.push(u.card);
    }
    const n = v.rivalHand;
    const drawn = shuffle(this.rng, pool);
    const keepUlts = ults.slice(0, n);
    them.hand = [...keepUlts, ...drawn.slice(0, n - keepUlts.length)];
    them.deck = drawn.slice(n - keepUlts.length);
    them.plays = [];
    them.committed = false;
    s.rng = { map: seedRng(randInt(this.rng, 1 << 30), 1), fight: seedRng(randInt(this.rng, 1 << 30), 2), cards: seedRng(randInt(this.rng, 1 << 30), 3) };
    return s;
  }

  // ---- planning a stage -----------------------------------------------------

  /**
   * Grows a set of plays greedily, each step kept only if it raises the mean
   * score across the worlds by more than it costs. A step is one play, or in
   * the play stage an engage together with one waiting card (a Tactic or a
   * Join) that only pays off inside a fight, since neither may look worth it
   * alone.
   */
  private plan(v: MatchView, side: Side, worlds: MatchState[]): Command[] {
    const singles = this.options(v, side);
    if (!singles.length) return [];
    let steps: Option[][] = singles.map((o) => [o]);
    if (v.stage === 'play') {
      const engages = singles.filter((o) => cardDef(o.id).keywords.includes('Engage'));
      const waiting = singles.filter((o) => cardDef(o.id).effect.some(isArmed));
      for (const e of engages) for (const w of waiting) if (w.id !== e.id) steps.push([e, w]);
    }
    let chosen: Option[] = [];
    let best = this.score(worlds, side, chosen);
    const firstLook: Note[] = [];
    const gains = new Map<Option[], number>();
    for (let round = 0; round < this.opts.depth; round++) {
      let pick: Option[] | undefined, pickScore = best;
      for (const step of steps) {
        const next = [...chosen, ...step];
        if (!affordable(v, side, next)) continue;
        const sc = this.score(worlds, side, next);
        if (round === 0) {
          gains.set(step, sc - best);
          if (step.length === 1) firstLook.push({ fightPhase: v.fightPhase, stage: v.stage, card: step[0]!.id, source: step[0]!.source, gain: sc - best, chosen: false });
        }
        // Plays must earn their keep: cards held, and mana that would carry over, have worth later.
        const net = sc - price(v, side, next);
        if (net > pickScore) [pick, pickScore] = [step, net];
      }
      if (!pick) break;
      chosen = [...chosen, ...pick];
      best = pickScore + price(v, side, chosen);
      // Moves are many: later rounds of motion only reconsider those that looked worth something alone.
      if (round === 0 && v.stage === 'motion') steps = steps.filter((o) => (gains.get(o) ?? 0) > 0).sort((a, b) => gains.get(b)! - gains.get(a)!).slice(0, PRUNE);
      steps = steps.filter((st) => !st.some((o) => chosen.includes(o)));
    }
    if (this.notes) {
      for (const n of firstLook) n.chosen = chosen.some((o) => o.id === n.card && o.source === n.source);
      this.notes.push(...firstLook);
    }
    return toCommands(v, side, chosen);
  }

  private score(worlds: MatchState[], side: Side, plan: Option[]): number {
    let total = 0;
    worlds.forEach((w, k) => {
      const s = structuredClone(w);
      s.rng.fight = seedRng(k * 7919 + 13, 2);
      s.rng.map = seedRng(k * 104729 + 7, 1);
      advance(s, toCommands(s, side, plan).concat({ type: 'commit', side, discard: [] }));
      total += this.playOut(s, side, this.opts.horizon);
    });
    return total / worlds.length;
  }

  /**
   * Plays a world on from its current plan with Tacticians on both sides
   * (this side has already committed), past the current stage and `horizon`
   * map ticks into the next map phase, then scores it.
   */
  private playOut(s: MatchState, side: Side, horizon: number): number {
    const agents = [createAgent('tactician', 1), createAgent('tactician', 2)];
    // Encounters on the way are fought out; the next scheduled fight phase ends the play-out.
    let limit = s.fightPhase;
    let mapTicks = 0;
    let planning = 0;
    for (let guard = 0; guard < 4000 && s.phase !== 'over'; guard++) {
      if (s.phase === 'map') {
        if (mapTicks++ >= horizon) break;
        advance(s, []);
        if (s.events.some((e) => e.type === 'encounter')) limit++;
        continue;
      }
      if (s.fightPhase > limit) break;
      const cmds: Command[] = [];
      if (s.phase === 'plan') {
        planning++;
        for (const x of [0, 1] as const) {
          if (s.sides[x].committed) continue;
          // Tacticians act one command a step; strategy is kept as it stands in the play-out,
          // and a Tactician still deciding after a dozen steps is cut short.
          const c = s.stage === 'strategy' || planning > 12 ? [{ type: 'commit', side: x, discard: [] } as Command] : agents[x]!.act(viewFor(s, x), x);
          cmds.push(...c);
        }
      } else planning = 0;
      advance(s, cmds);
    }
    return evaluate(s, side);
  }

  /** Every play the side could make now, aimed at something in reach as it sees the board. */
  private options(v: MatchView, side: Side): Option[] {
    const me = v.sides[side];
    const out: Option[] = [];
    const seenIds = new Set<CardId>();
    for (const id of me.hand) {
      const def = cardDef(id);
      if (seenIds.has(id) || def.cost > me.mana || !def.stages.includes(v.stage)) continue;
      seenIds.add(id);
      const reach = cardReach(v, side, id);
      for (const source of reach.sources) {
        const src = v.heroes[source]!;
        if (!alive(src)) continue;
        const r = cardReach(v, side, id, source);
        switch (def.aim) {
          case 'none':
            // Waiting effects and joins only matter near a fight; staples need a plausible source.
            if (CARD_OWNER[id] === undefined && !nearEnemy(v, side, src.cell, 3)) break;
            out.push({ id, source, target: { kind: 'none' } });
            break;
          case 'enemy': case 'ally':
            for (const uid of r.heroes) if (uid !== source || def.aim === 'enemy') out.push({ id, source, target: { kind: 'hero', uid } });
            break;
          case 'siege':
            for (const uid of r.heroes) out.push({ id, source, target: { kind: 'hero', uid } });
            for (const cell of r.cells) out.push({ id, source, target: { kind: 'cell', cell } });
            break;
          case 'tower':
            for (const cell of r.cells) out.push({ id, source, target: { kind: 'cell', cell } });
            break;
          case 'cell':
            for (const cell of moveCells(v, side, source, r.cells)) out.push({ id, source, target: { kind: 'cell', cell } });
            break;
        }
      }
    }
    return out;
  }

  // ---- strategy -------------------------------------------------------------

  /**
   * Stances, the jungler's camp, strategy cards and discards. Each change is
   * tried on its own against the plan so far and kept if the worlds, played
   * to the next fight phase, end better for it.
   */
  private strategy(v: MatchView, side: Side, worlds: MatchState[]): Command[] {
    const mine = v.heroes.filter((h) => h.side === side);
    const stances: Stance[] = [...v.sides[side].strategy.stances];
    let camp = v.sides[side].strategy.camp;
    let plays: Option[] = [];
    const horizon = 50;
    const value = (st: Stance[], c: number, p: Option[]) => {
      let total = 0;
      worlds.forEach((w, k) => {
        const s = structuredClone(w);
        s.rng.map = seedRng(k * 104729 + 7, 1);
        const cmds: Command[] = mine.map((h, i) => ({ type: 'stance', side, uid: h.uid, stance: st[i]! }));
        cmds.push({ type: 'camp', side, camp: c }, ...toCommands(s, side, p), { type: 'commit', side, discard: [] });
        advance(s, cmds);
        total += this.playOut(s, side, horizon);
      });
      return total / worlds.length;
    };
    let best = value(stances, camp, plays);
    const firstLook: Note[] = [];
    for (let round = 0; round < 2; round++) {
      let improved = false;
      mine.forEach((h, i) => {
        if (!alive(h)) return;
        const flip = [...stances];
        flip[i] = stances[i] === 'aggressive' ? 'passive' : 'aggressive';
        const sc = value(flip, camp, plays);
        if (sc > best + 1) [best, improved] = [sc, true], stances[i] = flip[i]!;
      });
      const j = mine.find((h) => h.role === 'jungle');
      if (j && alive(j)) {
        for (const c of campChoices(v, side, j.cell)) {
          if (c === camp) continue;
          const sc = value(stances, c, plays);
          if (sc > best + 1) [best, camp, improved] = [sc, c, true];
        }
      }
      for (const o of this.options(v, side)) {
        if (plays.some((p) => p.id === o.id) || !affordable(v, side, [...plays, o])) continue;
        const raw = value(stances, camp, [...plays, o]);
        if (round === 0) firstLook.push({ fightPhase: v.fightPhase, stage: v.stage, card: o.id, source: o.source, gain: raw - best, chosen: false });
        const sc = raw - price(v, side, [...plays, o]) + price(v, side, plays);
        if (sc > best + 1) [best, plays, improved] = [sc, [...plays, o], true];
      }
      if (!improved) break;
    }
    if (this.notes) {
      for (const n of firstLook) n.chosen = plays.some((o) => o.id === n.card && o.source === n.source);
      this.notes.push(...firstLook);
    }
    const out: Command[] = mine.flatMap((h, i) => (alive(h) && stances[i] !== v.sides[side].strategy.stances[i] ? [{ type: 'stance', side, uid: h.uid, stance: stances[i]! } as Command] : []));
    if (camp !== v.sides[side].strategy.camp) out.push({ type: 'camp', side, camp });
    const after = v.sides[side].hand.filter((_, i) => !toCommands(v, side, plays).some((c) => c.type === 'play' && c.handIndex === i));
    out.push(...toCommands(v, side, plays), { type: 'commit', side, discard: discards(after) });
    return out;
  }
}

// ---- scoring -------------------------------------------------------------------

const MANA_WORTH = 6;
/** Moves reconsidered after the first round of planning a motion stage. */
const PRUNE = 6;
const CARD_WORTH = 8;
/** A won match, in score points: about thirty kills' worth, so a sure win outweighs anything, while a long-shot one does not swamp an average. */
const WIN = 20000;

/**
 * A hand-weighed score of a position for `side`: health and life, experience,
 * structures, and a win or loss above all. Heroes dead or walking home count
 * for less than their HP, since they are out of the lanes.
 */
export function evaluate(s: MatchState, side: Side): number {
  if (s.phase === 'over') return s.winner === side ? WIN : s.winner === 'draw' ? 0 : -WIN;
  let v = 0;
  for (const h of s.heroes) {
    const sign = h.side === side ? 1 : -1;
    let w = (h.xp / XP_UNIT) * 4;
    if (alive(h)) w += 300 * (h.hp / maxHp(h)) + 250 - (h.retreating ? 60 : 0);
    else w -= 8 * Math.max(0, h.respawnAt - s.mapTick);
    v += sign * w;
  }
  for (const st of s.structures) v += (st.side === side ? 1 : -1) * st.hp * (st.kind === 'core' ? 0.8 : 0.4);
  for (const x of [0, 1] as const) v += (x === side ? 1 : -1) * (Math.min(s.sides[x].mana, MANA_KEPT) * MANA_WORTH + Math.min(CARDS_KEPT, s.sides[x].hand.length) * CARD_WORTH);
  return v;
}

// ---- helpers ---------------------------------------------------------------------

/** What a plan gives up: the cards it spends, and the mana it spends that would otherwise have carried over. */
function price(v: MatchState, side: Side, plan: Option[]): number {
  const mana = v.sides[side].mana;
  const spent = plan.reduce((t, o) => t + cardDef(o.id).cost, 0);
  return plan.length * CARD_WORTH + (Math.min(mana, MANA_KEPT) - Math.min(mana - spent, MANA_KEPT)) * MANA_WORTH;
}

function affordable(v: MatchState, side: Side, plan: Option[]): boolean {
  const hand = [...v.sides[side].hand];
  let mana = v.sides[side].mana;
  for (const o of plan) {
    const i = hand.indexOf(o.id);
    if (i < 0) return false;
    hand.splice(i, 1);
    mana -= cardDef(o.id).cost;
  }
  return mana >= 0;
}

/** Play commands for a plan, with hand indices valid as each play leaves the hand. */
function toCommands(v: MatchState, side: Side, plan: Option[]): Command[] {
  const hand = [...v.sides[side].hand];
  const out: Command[] = [];
  for (const o of plan) {
    const i = hand.indexOf(o.id);
    if (i < 0) continue;
    hand.splice(i, 1);
    out.push({ type: 'play', side, handIndex: i, source: o.source, target: o.target });
  }
  return out;
}

const nearEnemy = (v: MatchView, side: Side, cell: number, r: number) =>
  v.heroes.some((h) => h.side !== side && alive(h) && h.cell >= 0 && distance(h.cell, cell) <= r);

/** The cells worth trying a move to: onto or beside a visible enemy, or a step nearer home when hurt. */
function moveCells(v: MatchView, side: Side, source: number, reachable: number[]): number[] {
  const h = v.heroes[source]!;
  const enemies = v.heroes.filter((e) => e.side !== side && alive(e) && e.cell >= 0);
  const scored = reachable.filter((c) => c !== h.cell).map((c) => {
    const gap = Math.min(9, ...enemies.map((e) => distance(e.cell, c)));
    return { c, gap, home: distance(c, CORE[side]) };
  });
  const attack = scored.filter((x) => x.gap <= 1).sort((a, b) => a.gap - b.gap).slice(0, 4).map((x) => x.c);
  const away = scored.sort((a, b) => a.home - b.home || b.gap - a.gap).slice(0, 1).map((x) => x.c);
  return [...new Set([...attack, ...away])];
}

/** Leave the camp to the jungler, or send it to one of the two nearest rival camps believed up. */
function campChoices(v: MatchView, side: Side, from: number): number[] {
  const rival = v.camps.map((c, i) => ({ c, i })).filter(({ c, i }) => c.owner !== side && v.sides[side].campIntel[i]! < 0);
  rival.sort((a, b) => distance(from, a.c.cell) - distance(from, b.c.cell));
  return [-1, ...rival.slice(0, 2).map((x) => x.i)];
}

/** Discard what is least useful once the hand is cut: plain moves first, then whatever is cheapest. */
function discards(hand: CardId[]): number[] {
  if (hand.length <= CARDS_KEPT) return [];
  const worth = (id: CardId) => {
    const d = cardDef(id);
    if (d.keywords.includes('Ultimate')) return 99;
    if (d.keywords.includes('Engage')) return 6 + d.cost;
    if (d.keywords.includes('Join')) return 5;
    if (d.stages.length === 1 && d.stages[0] === 'motion') return 1;
    return 2 + d.cost;
  };
  return hand.map((id, i) => [i, worth(id)] as const).sort((a, b) => a[1] - b[1]).slice(0, hand.length - CARDS_KEPT).map(([i]) => i);
}
