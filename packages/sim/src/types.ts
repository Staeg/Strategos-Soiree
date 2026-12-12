import type { RngState } from './rng.ts';
import type { StructureKind } from './board.ts';
import type { ArmedOp, CampId, CardId, HeroId } from './content.ts';

export type Side = 0 | 1;
/** 0 top, 1 mid, 2 bot. */
export type LaneId = 0 | 1 | 2;
export type Role = 'top' | 'jungle' | 'mid' | 'support' | 'carry';
export type Stance = 'passive' | 'aggressive';

/**
 * The match loops through these phases:
 *  map      real-time-ish; one step is one map tick (about a second).
 *  plan     both sides commit blind for the current stage; steps idle until both are in.
 *  resolve  one step per initiative value that has cards on it (one step in all for motion and strategy).
 *  clash    one step per fight tick in which somebody acts; empty ticks are skipped.
 */
export type Phase = 'map' | 'plan' | 'resolve' | 'clash' | 'over';

/**
 * A fight phase runs through three stages, each planned blind and revealed:
 *  motion    heroes move, all at once, with no initiative.
 *  play      cards resolve by initiative and engagements are fought.
 *  strategy  stances and the jungler's first camp for the coming map phase.
 */
export type Stage = 'motion' | 'play' | 'strategy';

export interface Stats {
  dmg: number;
  hp: number;
  res: number;
  spd: number;
}

/** A card effect waiting on its hero for the start of the hero's next engagement this phase. */
export interface Armed {
  op: ArmedOp;
  /** The card's target hero, or -1. */
  target: number;
}

/**
 * Everything about a hero that only lasts for the current fight phase. The
 * fields under "this engagement" are wiped whenever an engagement ends, so a
 * hero fighting twice in a phase starts its second fight clean.
 */
export interface FightFx {
  /** Engagement id, or -1. */
  engagement: number;
  shield: number;
  /** Engage cards with a higher initiative than this cannot target the hero. */
  evadeAfter: number;
  /** Never pulled into an engagement as a bystander. */
  aloof: boolean;
  /** Card effects waiting for the hero's next engagement. */
  armed: Armed[];
  /** The hero's next turn is its fight ability. */
  opening: boolean;
  /** Turns the hero loses at the start of its next engagement. */
  stalled: number;

  // this engagement
  /** Additive percent bonuses; `surgePct` only until fight tick `surgeUntil`. */
  dmgPct: number;
  surgePct: number;
  surgeUntil: number;
  res: number;
  spd: number;
  /** Uid this hero's basic attacks prefer until fight tick `focusUntil`, or -1. */
  focus: number;
  focusUntil: number;
  /** Speed lost, in percent and flat, until fight tick `slowUntil`. */
  slowPct: number;
  slowSpd: number;
  slowUntil: number;
  /** Extra percent damage taken until fight tick `exposeUntil`. */
  exposePct: number;
  exposeUntil: number;
  /** Percent DMG of the hero's next attack, or 0. */
  firstHitPct: number;
  /** Leaves the engagement after this fight tick, or -1. */
  fadeAt: number;
  /** Leaves the engagement right after its first kill too. */
  fadeOnKill: boolean;
  /** The next turn is spent attacking an ally. */
  swooned: boolean;
  /** Until this fight tick, every turn is spent attacking an ally. */
  charmUntil: number;
  /** Waxed over: can be neither healed nor shielded. */
  waxed: boolean;
  /** Fight-ability uses still to be lost. */
  muted: number;
  /** Cannot die until the engagement ends; loses `burn`% max HP every fight tick. */
  undying: boolean;
  burn: number;
  /** Fight tick of the hero's next turn, of its last one, and how many turns it has had. */
  nextTurn: number;
  lastTurn: number;
  turns: number;
}

/** A map-phase favour from a card, until map tick `until`. */
export interface Boon {
  kind: 'clear' | 'rallyCell' | 'rallyLane' | 'cadence' | 'etch';
  value: number;
  until: number;
}

export interface Hero {
  uid: number;
  side: Side;
  role: Role;
  id: HeroId;
  cell: number;
  hp: number;
  /** In XP_UNIT fractions of a point, so shared XP divides exactly. */
  xp: number;
  stance: Stance;
  retreating: boolean;
  /** The camp a jungler goes for first, by index, until it is cleared or seen empty; or -1. */
  camp: number;
  /** Map tick the hero returns, or -1 while alive. */
  respawnAt: number;
  /** Map tick the map ability is next ready. */
  mapReadyAt: number;
  /** Fight-phase number from which the ultimate is ready. */
  ultReadyAt: number;
  /** Ascensions are one-time: set once reached. */
  ascended: boolean;
  /** The hero's own resource (Beads, Void, Scrimshaw); its meaning is the hero's. */
  charge: number;
  /** Permanent growth from abilities, on top of base stats and XP. */
  grown: { dmg: number; spd: number };
  boons: Boon[];
  /** Where the hero stood when the fight phase began, for Rewind. */
  origin: { hp: number; cell: number; respawnAt: number };
  fx: FightFx;
}

/** Minions travel as stacks: `n` minions of `side` at index `pos` of a lane path. */
export interface MinionStack {
  lane: LaneId;
  pos: number;
  side: Side;
  n: number;
}

export interface Structure {
  kind: StructureKind;
  side: Side;
  lane: LaneId | -1;
  cell: number;
  hp: number;
  maxHp: number;
  /** Takes half damage before this map tick (Hold the Line). */
  guardedUntil: number;
}

export interface Camp {
  cell: number;
  owner: Side;
  kind: CampId;
  /** Creeps still standing, and the HP left on the one being fought. */
  creeps: number;
  hp: number;
  /** Ticks fought since it last stood whole: creeps strike on every `every`th. */
  fought: number;
  /** Map tick the camp refills, or -1 while it stands. */
  respawnAt: number;
}

/** Vision of every cell within `radius` of `cell`, until map tick `until`. */
export interface Ward {
  side: Side;
  cell: number;
  radius: number;
  until: number;
}

export type Target =
  | { kind: 'none' }
  | { kind: 'cell'; cell: number }
  | { kind: 'hero'; uid: number };

/** A committed card: who it comes from and what it is aimed at. */
export interface Play {
  side: Side;
  card: CardId;
  source: number;
  target: Target;
  /** Cancelled before it resolved. */
  cancelled?: boolean;
  /** The initiative it resolves at, when something moved it from the card's own. */
  initiative?: number;
}

/** Lane minions fighting inside an engagement; each acts on the same beat. */
export interface Squad {
  side: Side;
  hp: number[];
  nextTurn: number;
}

export interface Engagement {
  id: number;
  cell: number;
  members: number[];
  squads: Squad[];
  /** Fight tick at which it ends. */
  length: number;
  /** Nobody may join. */
  sealed: boolean;
  /** The hero whose every turn in it is its fight ability (High Noon), or -1. */
  blaze: number;
  /** Joined its clash: fighting or fought. */
  started: boolean;
  over: boolean;
}

export interface SideState {
  mana: number;
  hand: CardId[];
  deck: CardId[];
  discard: CardId[];
  plays: Play[];
  committed: boolean;
  /**
   * The strategy being drawn up blind: the stance each of the side's heroes
   * takes, in uid order, and the camp its jungler goes for first (or -1).
   */
  strategy: { stances: Stance[]; camp: number };
  /** Per camp: map tick this side last saw it empty, or -1 if believed up. */
  campIntel: number[];
  /** Until this map tick the side sees only the cells its units stand on. */
  blindUntil: number;
}

export interface MatchState {
  seed: number;
  /** Steps taken, whatever the phase. */
  seq: number;
  mapTick: number;
  /** Fight phases started so far; ultimate cooldowns count these. */
  fightPhase: number;
  fightTick: number;
  phase: Phase;
  /** The stage of the fight phase being planned or resolved; meaningless on the map. */
  stage: Stage;
  /** Map tick the next fight phase is called. */
  nextFight: number;
  /** Map tick the last fight phase ended. */
  lastFight: number;
  /** The cell of the jungle encounter that called this fight phase, or -1. */
  encounter: number;
  heroes: Hero[];
  minions: MinionStack[];
  structures: Structure[];
  camps: Camp[];
  wards: Ward[];
  engagements: Engagement[];
  /** Initiatives still to resolve this fight phase, ascending, and the one last resolved (-1 before any). */
  pending: number[];
  initiative: number;
  sides: [SideState, SideState];
  /** Separate streams so card shuffles never depend on how a fight went, and vice versa. */
  rng: { map: RngState; fight: RngState; cards: RngState };
  winner: Side | 'draw' | null;
  /** What happened during the last step, for renderers and logs. Rebuilt every step. */
  events: GameEvent[];
}

export type Command =
  /** Strategy: the stance a hero takes once both sides are in. */
  | { type: 'stance'; side: Side; uid: number; stance: Stance }
  /** Strategy: the camp, by index, the jungler goes for first; -1 leaves it to the jungler. */
  | { type: 'camp'; side: Side; camp: number }
  | { type: 'play'; side: Side; handIndex: number; source: number; target: Target }
  | { type: 'unplay'; side: Side; index: number }
  /** `discard` lists hand indices to drop first if more than CARDS_KEPT stay unplayed. */
  | { type: 'commit'; side: Side; discard: number[] };

/** What wore a structure down: a wave, a hero standing on it, a map ability or a card. */
export type StructureHit = 'minion' | 'hero' | 'ability' | 'card';

export type Fizzle = 'source' | 'target' | 'reach' | 'evaded' | 'engaged' | 'cancelled' | 'none';

export type GameEvent =
  | { type: 'phase'; phase: Phase; stage?: Stage }
  /** Heroes of both sides met off the lanes, on `cell`: a fight phase starts at once. */
  | { type: 'encounter'; cell: number }
  | { type: 'draw'; side: Side }
  | { type: 'order'; side: Side; uid: number; order: 'stance' | 'camp' | 'ult' }
  | { type: 'minions'; cell: number; side: Side; died: number }
  /** `n` minions of `side` walked from index `pos` of `lane` to the next cell along it. */
  | { type: 'march'; lane: LaneId; pos: number; side: Side; n: number }
  | { type: 'hurt'; uid: number; amount: number; by: 'minion' | 'tower' | 'creep' | 'card' | 'hero' }
  | { type: 'heal'; uid: number; amount: number }
  | { type: 'structure'; index: number; amount: number; by: StructureHit }
  | { type: 'fall'; index: number }
  | { type: 'death'; uid: number }
  | { type: 'respawn'; uid: number }
  | { type: 'ability'; uid: number }
  | { type: 'ascend'; uid: number }
  | { type: 'card'; play: Play; fizzle: Fizzle | null }
  | { type: 'engage'; id: number; cell: number; members: number[] }
  | { type: 'act'; uid: number; kind: 'attack' | 'ability' | 'ult'; hits: Hit[] }
  /** Minions fighting in engagement `id` strike; hits on minions carry uid -1. */
  | { type: 'squad'; id: number; side: Side; hits: Hit[] }
  | { type: 'disengage'; id: number };

export interface Hit {
  uid: number;
  /** Positive damage, negative healing; shields are reported separately. */
  amount: number;
  shield: number;
}
