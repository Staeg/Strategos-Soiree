import { cardDef, CORE, heroDef, type GameEvent, type MatchView, type Side } from '@soiree/sim';
/** The match in words, for the log: every event the player was shown, and where it happened. */
export function tell(v: MatchView, e: GameEvent, me: Side): string {
  const hero = (u: number) => { const h = v.heroes[u]; return h ? `${h.side === me ? '' : 'their '}${heroDef(h.id).name}` : `#${u}`; }, side = (s: Side) => (s === me ? 'You' : 'They'), whose = (s: Side) => (s === me ? 'Your' : 'Their');
  switch (e.type) {
    case 'phase': return `Now: ${e.stage ?? e.phase}`; case 'encounter': return `Rivals meet on cell ${e.cell}`; case 'draw': return `${side(e.side)} drew a card`; case 'order': return `${side(e.side)} set the ${e.order} of ${hero(e.uid)}`; case 'march': return '';
    case 'minions': return `${e.died} of ${whose(e.side).toLowerCase()} minions died on cell ${e.cell}`; case 'hurt': return `${hero(e.uid)} takes ${e.amount} from a ${e.by}`; case 'heal': return `${hero(e.uid)} heals ${e.amount}`;
    case 'structure': { const s = v.structures[e.index]!; return `${whose(s.side)} ${s.kind} on cell ${s.cell} takes ${e.amount}`; } case 'fall': { const s = v.structures[e.index]!; return `${whose(s.side)} ${s.kind} on cell ${s.cell} falls`; }
    case 'death': return `${hero(e.uid)} falls`; case 'respawn': return `${hero(e.uid)} is back`; case 'ability': return `${hero(e.uid)} uses ${heroDef(v.heroes[e.uid]!.id).map.name}`; case 'ascend': return `${hero(e.uid)} ascends`;
    case 'card': { const q = e.play, t = q.target; return `${side(q.side)} played ${cardDef(q.card).name} from ${hero(q.source)}${t.kind === 'hero' ? ` on ${hero(t.uid)}` : t.kind === 'cell' ? ` on cell ${t.cell}` : ''}${e.fizzle ? `, which fizzled (${e.fizzle})` : ''}`; }
    case 'engage': return `Fight ${e.id} on cell ${e.cell}: ${e.members.map(hero).join(', ')}`; case 'act': return `${hero(e.uid)}: ${e.kind}${e.hits.length ? `, ${e.hits.map((x) => `${hero(x.uid)} ${x.amount >= 0 ? x.amount : `+${-x.amount}`}${x.shield ? ` (${x.shield} shield)` : ''}`).join(', ')}` : ''}`;
    case 'squad': return `${whose(e.side)} minions in fight ${e.id} hit ${e.hits.map((x) => (x.uid >= 0 ? `${hero(x.uid)} ${x.amount}` : `a minion ${x.amount}`)).join(', ')}`; case 'disengage': return `Fight ${e.id} ends`;
  }
}
/** Where an event happened, as far as this side can tell. */
export function cellsOf(v: MatchView, prev: MatchView, e: GameEvent): number[] {
  const hero = (u: number): number[] => { const h = v.heroes[u], b = prev.heroes[u]; return h && h.cell >= 0 && h.respawnAt < 0 ? [h.cell] : b && b.cell >= 0 && b.respawnAt < 0 ? [b.cell] : []; }, fight = (id: number) => v.engagements.filter((f) => f.id === id).map((f) => f.cell);
  const cells = ((): number[] => { switch (e.type) { case 'minions': case 'engage': case 'encounter': return [e.cell]; case 'hurt': case 'heal': case 'death': case 'ability': case 'ascend': case 'order': return hero(e.uid); case 'respawn': return [CORE[v.heroes[e.uid]!.side]]; case 'structure': case 'fall': return [v.structures[e.index]!.cell]; case 'card': { const t = e.play.target; return [...hero(e.play.source), ...(t.kind === 'hero' ? hero(t.uid) : t.kind === 'cell' ? [t.cell] : [])]; } case 'act': return [...hero(e.uid), ...e.hits.flatMap((x) => hero(x.uid))]; case 'squad': case 'disengage': return fight(e.id); default: return []; } })(); return [...new Set(cells)];
}
