/**
 * The chronicle of one match: a readable log of what happened, written as
 * the match is played, and the numbers the playtest report adds up across
 * many matches. Only the tuning scripts use it.
 */
import {
  CARD_OWNER, LANE_NAMES, XP_UNIT, advance, cardDef, cardReach, createMatch, heroDef, maxHp, telemetry, viewFor,
  type Agent, type CardId, type GameEvent, type HeroId, type MatchState, type Note, type Side, type Strategist, type XpSource,
} from '../src/index.ts';

export interface HeroLine {
  id: HeroId;
  side: Side;
  won: boolean;
  kills: number;
  assists: number;
  deaths: number;
  /** Deaths outside fight phases: to towers, minions, creeps or laning blows. */
  mapDeaths: number;
  fightDamage: number;
  fightTaken: number;
  healing: number;
  shielding: number;
  fights: number;
  xp: Record<XpSource, number>;
  finalXp: number;
  mapAbility: number;
  fightAbility: number;
  ult: number;
  structureDamage: number;
}

export interface CardLine {
  card: CardId;
  side: Side;
  /** Stage-openings at which it sat in hand in a stage it can be played in, could be played (a source and a target in reach, mana enough), and was. */
  held: number;
  playable: number;
  played: number;
  fizzled: Record<string, number>;
  /** Engages and joins: kills and deaths in the fights the card led to, from its side. */
  fights: number;
  kills: number;
  losses: number;
  /** Fight damage dealt minus taken by the card's side in those fights. */
  margin: number;
}

export interface GameRecord {
  seed: number;
  luck: number;
  teams: [HeroId[], HeroId[]];
  winner: Side | 'draw' | null;
  ticks: number;
  /** Map tick and side of the first hero death and the first fallen structure. */
  firstBlood: { tick: number; side: Side } | null;
  firstTower: { tick: number; side: Side } | null;
  /** Structure HP each side has lost by map tick 200 and 400, if the match lasted. */
  structureLost: Record<number, [number, number]>;
  /** Each side's total XP at map tick 200 and 400. */
  xpAt: Record<number, [number, number]>;
  structureBy: Record<string, number>;
  minionKills: number;
  heroes: HeroLine[];
  cards: CardLine[];
  notes: Note[];
  fightPhases: number;
  /** Kills per fight phase. */
  fightKills: number[];
  text: string;
}

const SIDE_NAME = ['Teal', 'Rose'] as const;

export function playChronicled(seed: number, agents: [Agent, Agent], teams?: [HeroId[], HeroId[]], luck = seed, write = true): GameRecord {
  let s: MatchState = createMatch(seed, teams, luck);
  const lines: string[] = [];
  const say = (t: string) => { if (write) lines.push(t); };
  const name = (uid: number) => {
    const h = s.heroes[uid]!;
    return `${SIDE_NAME[h.side][0]}.${short(heroDef(h.id).name)}`;
  };
  const heroes: HeroLine[] = s.heroes.map((h) => ({
    id: h.id, side: h.side, won: false, kills: 0, assists: 0, deaths: 0, mapDeaths: 0, fightDamage: 0, fightTaken: 0, healing: 0, shielding: 0, fights: 0,
    xp: { minion: 0, camp: 0, hero: 0, tower: 0 }, finalXp: 0, mapAbility: 0, fightAbility: 0, ult: 0, structureDamage: 0,
  }));
  const cards = new Map<string, CardLine>();
  const cardLine = (card: CardId, side: Side) => {
    const key = `${card}/${side}`;
    if (!cards.has(key)) cards.set(key, { card, side, held: 0, playable: 0, played: 0, fizzled: {}, fights: 0, kills: 0, losses: 0, margin: 0 });
    return cards.get(key)!;
  };
  const notes: Note[] = [];
  for (const a of agents) if ('notes' in a) (a as Strategist).notes = notes;
  telemetry.xp = (h, units, from) => { heroes[h.uid]!.xp[from] += units / XP_UNIT; };

  const rec: GameRecord = {
    seed, luck, teams: [s.heroes.filter((h) => h.side === 0).map((h) => h.id), s.heroes.filter((h) => h.side === 1).map((h) => h.id)],
    winner: null, ticks: 0, firstBlood: null, firstTower: null, structureLost: {}, xpAt: {}, structureBy: {}, minionKills: 0,
    heroes, cards: [], notes, fightPhases: 0, fightKills: [], text: '',
  };
  say(`# Seed ${seed}${luck !== seed ? ` (luck ${luck})` : ''}`);
  for (const side of [0, 1] as const) say(`${SIDE_NAME[side]}: ${rec.teams[side].map((id) => `${heroDef(id).name} (${heroDef(id).role})`).join(', ')}`);
  say(`Camps: ${s.camps.filter((c) => c.owner === 0).map((c) => c.kind).join(', ')}`);

  // Fight bookkeeping.
  interface Fight { id: number; cell: number; members: Set<number>; dealt: Map<number, number>; taken: Map<number, number>; abilities: Map<number, number>; deaths: number[]; cards: CardLine[] }
  const fights = new Map<number, Fight>();
  let phaseKills = 0;
  /** Engage and Join cards that resolved, waiting for the fight they lead to. */
  const pendingFightCards: { uid: number; line: CardLine }[] = [];
  // Map-phase bookkeeping between fight phases.
  let mapLog = { deaths: [] as string[], falls: [] as string[], since: 0 };
  const lastHurt = new Map<number, string>();

  const flushMap = () => {
    if (mapLog.deaths.length || mapLog.falls.length) {
      say(`  map t${mapLog.since}-${s.mapTick}: ${[...mapLog.deaths.map((d) => `${d} died`), ...mapLog.falls.map((f) => `${f} fell`)].join('; ')}`);
    }
    mapLog = { deaths: [], falls: [], since: s.mapTick };
  };

  const openStage = () => {
    // Which cards could be played as this stage opens.
    for (const side of [0, 1] as const) {
      const me = s.sides[side];
      const v = viewFor(s, side);
      for (const id of new Set(me.hand)) {
        const def = cardDef(id);
        if (!def.stages.includes(s.stage)) continue;
        const line = cardLine(id, side);
        line.held++;
        const r = cardReach(v, side, id);
        if (def.cost <= me.mana && r.sources.length && (def.aim === 'none' || r.heroes.length || r.cells.length)) line.playable++;
      }
    }
  };

  let prevPhase = s.phase, prevStage = s.stage;
  if (s.phase === 'plan') openStage();
  for (let guard = 0; s.phase !== 'over' && guard < 40000; guard++) {
    const cmds = [...agents[0].act(viewFor(s, 0), 0), ...agents[1].act(viewFor(s, 1), 1)];
    const revealing = s.phase === 'plan';
    const plays = revealing ? s.sides.flatMap((me) => me.plays) : [];
    advance(s, cmds);

    // A reveal: both sides' plays are public.
    if (revealing && s.phase !== 'plan' || (revealing && s.stage !== prevStage)) {
      const all = s.sides.flatMap((me) => me.plays).length ? s.sides.flatMap((me) => me.plays) : plays;
      if (all.length) {
        const by = [0, 1].map((side) => all.filter((p) => p.side === side).map((p) => {
          const t = p.target.kind === 'hero' ? `→${name(p.target.uid)}` : p.target.kind === 'cell' ? `→c${p.target.cell}` : '';
          return `${cardDef(p.card).name}${CARD_OWNER[p.card] ? '' : `(${name(p.source)})`}${t}${cardDef(p.card).stages.includes('play') && prevStage === 'play' ? `@${cardDef(p.card).initiative}` : ''}`;
        }));
        say(`  ${prevStage}: Teal [${by[0]!.join(', ')}] · Rose [${by[1]!.join(', ')}]`);
        for (const p of all) cardLine(p.card, p.side).played++;
      }
    }

    for (const e of s.events) eventInto(e);
    function eventInto(e: GameEvent) {
      switch (e.type) {
        case 'card': {
          if (e.fizzle) {
            const line = cardLine(e.play.card, e.play.side);
            line.fizzled[e.fizzle] = (line.fizzled[e.fizzle] ?? 0) + 1;
            say(`    ${cardDef(e.play.card).name} (${name(e.play.source)}) fizzled: ${e.fizzle}`);
          } else {
            const def = cardDef(e.play.card);
            if (def.keywords.includes('Engage') || def.keywords.includes('Join')) pendingFightCards.push({ uid: e.play.source, line: cardLine(e.play.card, e.play.side) });
          }
          return;
        }
        case 'engage': {
          let f = fights.get(e.id);
          if (!f) {
            f = { id: e.id, cell: e.cell, members: new Set(), dealt: new Map(), taken: new Map(), abilities: new Map(), deaths: [], cards: [] };
            fights.set(e.id, f);
          }
          for (const uid of e.members) f.members.add(uid);
          for (let i = pendingFightCards.length - 1; i >= 0; i--) {
            if (e.members.includes(pendingFightCards[i]!.uid)) { f.cards.push(pendingFightCards[i]!.line); pendingFightCards.splice(i, 1); }
          }
          return;
        }
        case 'act': {
          const h = s.heroes[e.uid]!;
          const f = fights.get(h.fx.engagement) ?? [...fights.values()].find((x) => x.members.has(e.uid));
          if (e.kind === 'ability') heroes[e.uid]!.fightAbility++;
          if (e.kind === 'ult') heroes[e.uid]!.ult++;
          for (const hit of e.hits) {
            if (hit.uid < 0) { heroes[e.uid]!.fightDamage += hit.amount; continue; }
            const target = s.heroes[hit.uid]!;
            if (hit.amount < 0) { heroes[e.uid]!.healing -= hit.amount; continue; }
            if (target.side === h.side && hit.amount === 0 && hit.shield > 0) { heroes[e.uid]!.shielding += hit.shield; continue; }
            if (target.side === h.side) continue;
            heroes[e.uid]!.fightDamage += hit.amount + hit.shield;
            heroes[hit.uid]!.fightTaken += hit.amount + hit.shield;
            if (f) {
              f.dealt.set(e.uid, (f.dealt.get(e.uid) ?? 0) + hit.amount + hit.shield);
              f.taken.set(hit.uid, (f.taken.get(hit.uid) ?? 0) + hit.amount + hit.shield);
            }
          }
          if (f && e.kind !== 'attack') f.abilities.set(e.uid, (f.abilities.get(e.uid) ?? 0) + 1);
          return;
        }
        case 'squad': return;
        case 'hurt': lastHurt.set(e.uid, e.by); return;
        case 'heal': return;
        case 'death': {
          const h = heroes[e.uid]!;
          h.deaths++;
          if (!rec.firstBlood) rec.firstBlood = { tick: s.mapTick, side: s.heroes[e.uid]!.side === 0 ? 1 : 0 };
          const f = [...fights.values()].find((x) => x.members.has(e.uid) && !x.deaths.includes(e.uid));
          if (f && (s.phase === 'clash' || s.phase === 'resolve' || s.phase === 'plan')) {
            f.deaths.push(e.uid);
            phaseKills++;
            const foes = [...f.members].filter((uid) => s.heroes[uid]!.side !== s.heroes[e.uid]!.side);
            for (const uid of foes) heroes[uid]!.assists++;
            const dealer = foes.reduce((a, b) => ((f.dealt.get(b) ?? 0) > (f.dealt.get(a) ?? 0) ? b : a), foes[0] ?? -1);
            if (dealer >= 0) heroes[dealer]!.kills++;
          } else {
            h.mapDeaths++;
            mapLog.deaths.push(`${name(e.uid)} (${lastHurt.get(e.uid) ?? '?'})`);
          }
          return;
        }
        case 'structure': {
          rec.structureBy[e.by] = (rec.structureBy[e.by] ?? 0) + e.amount;
          return;
        }
        case 'fall': {
          const st = s.structures[e.index]!;
          if (!rec.firstTower) rec.firstTower = { tick: s.mapTick, side: st.side === 0 ? 1 : 0 };
          mapLog.falls.push(`${SIDE_NAME[st.side]} ${st.kind} ${st.lane >= 0 ? LANE_NAMES[st.lane as 0 | 1 | 2] : ''}`.trim());
          return;
        }
        case 'minions': rec.minionKills += e.died; return;
        case 'ability': heroes[e.uid]!.mapAbility++; return;
        case 'disengage': {
          const f = fights.get(e.id);
          if (!f) return;
          const sideOf = (uid: number) => s.heroes[uid]!.side;
          const members = [...f.members];
          for (const uid of members) heroes[uid]!.fights++;
          const part = (side: Side) => members.filter((uid) => sideOf(uid) === side)
            .map((uid) => `${name(uid)} ${f.dealt.get(uid) ?? 0}/${f.taken.get(uid) ?? 0}${f.abilities.get(uid) ? `·${f.abilities.get(uid)}ab` : ''}${f.deaths.includes(uid) ? '†' : ''}`).join(' ');
          say(`    fight c${f.cell}: ${part(0)}  vs  ${part(1)}`);
          for (const line of f.cards) {
            line.fights++;
            const mine = members.filter((uid) => sideOf(uid) === line.side);
            line.kills += f.deaths.filter((uid) => sideOf(uid) !== line.side).length;
            line.losses += f.deaths.filter((uid) => sideOf(uid) === line.side).length;
            line.margin += mine.reduce((t, uid) => t + (f.dealt.get(uid) ?? 0) - (f.taken.get(uid) ?? 0), 0);
          }
          fights.delete(e.id);
          return;
        }
        case 'phase': {
          if (e.phase === 'plan' && e.stage === 'motion') {
            flushMap();
            rec.fightPhases++;
            const hp = (side: Side) => s.heroes.filter((h) => h.side === side).map((h) => (h.respawnAt >= 0 ? 'dead' : `${Math.round((100 * h.hp) / maxHp(h))}`)).join(' ');
            const towers = (side: Side) => s.structures.filter((st) => st.side === side).reduce((t, st) => t + st.hp, 0);
            say(`\n## Fight phase ${s.fightPhase} at t${s.mapTick} — towers ${towers(0)} : ${towers(1)} — xp ${xpOf(s, 0)} : ${xpOf(s, 1)}`);
            say(`  hp%: Teal ${hp(0)} · Rose ${hp(1)}; mana ${s.sides[0].mana} : ${s.sides[1].mana}`);
            say(`  hands: Teal [${s.sides[0].hand.map((c) => cardDef(c).name).join(', ')}] · Rose [${s.sides[1].hand.map((c) => cardDef(c).name).join(', ')}]`);
            phaseKills = 0;
          }
          if (e.phase === 'map' && prevPhase !== 'map') {
            rec.fightKills.push(phaseKills);
            const st = (side: Side) => s.heroes.filter((h) => h.side === side).map((h) => (h.stance === 'aggressive' ? 'A' : 'p')).join('');
            const camp = (side: Side) => { const j = s.heroes.find((h) => h.side === side && h.role === 'jungle'); return j && j.camp >= 0 ? ` →${s.camps[j.camp]!.owner === side ? 'own' : 'RIVAL'} ${s.camps[j.camp]!.kind}` : ''; };
            say(`  stances: Teal ${st(0)}${camp(0)} · Rose ${st(1)}${camp(1)}`);
          }
          return;
        }
        default: return;
      }
    }

    for (const mark of [200, 400]) {
      if (s.mapTick === mark && rec.structureLost[mark] === undefined) {
        const lost = (side: Side) => s.structures.filter((st) => st.side === side).reduce((t, st) => t + st.maxHp - st.hp, 0);
        rec.structureLost[mark] = [lost(0), lost(1)];
        rec.xpAt[mark] = [xpOf(s, 0), xpOf(s, 1)];
      }
    }
    if (s.phase === 'plan' && (prevPhase !== 'plan' || prevStage !== s.stage)) openStage();
    prevPhase = s.phase;
    prevStage = s.stage;
  }
  flushMap();
  delete telemetry.xp;
  rec.winner = s.winner;
  rec.ticks = s.mapTick;
  for (const h of s.heroes) {
    const line = heroes[h.uid]!;
    line.won = s.winner === h.side;
    line.finalXp = h.xp / XP_UNIT;
  }
  rec.cards = [...cards.values()];
  say(`\n**${s.winner === 'draw' ? 'Draw' : `${SIDE_NAME[s.winner as Side]} wins`}** at t${s.mapTick}.`);
  rec.text = lines.join('\n');
  return rec;
}

const xpOf = (s: MatchState, side: Side) => Math.round(s.heroes.filter((h) => h.side === side).reduce((t, h) => t + h.xp, 0) / XP_UNIT);

function short(name: string): string {
  return name.replace(/^The /, '').split(' ').map((w) => w.slice(0, 4)).join('');
}
