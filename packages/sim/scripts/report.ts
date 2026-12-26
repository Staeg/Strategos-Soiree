/**
 * Adds up a playtest: `npm run report -- <label> [<label>...]`, written to
 * playtests/<label>/report.md (the first label's) and printed.
 *
 * - Heroes: win rate, kills, deaths (and how many came on the map), fight
 *   damage, XP by source, how often each ability fired.
 * - Cards: how often each sat in hand in a stage it plays in, could be
 *   played, was played; how often it fizzled; what the fights it started or
 *   joined came to; and the Strategist's estimate of its worth when it could
 *   be played, per mana.
 * - Structure: match length, kills per match, the reward for first blood
 *   and first tower, what wears structures down, where XP comes from, and
 *   (for `--luck` runs) how often luck alone changes the winner.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CARDS, ROLES, cardDef, heroDef, type CardId, type HeroId } from '../src/index.ts';
import type { GameRecord } from './chronicle.ts';

const labels = process.argv.slice(2);
const root = (l: string) => join(import.meta.dirname, '..', '..', '..', 'playtests', l);
const records: GameRecord[] = labels.flatMap((l) => JSON.parse(readFileSync(join(root(l), 'records.json'), 'utf8')) as GameRecord[]);
const out: string[] = [];
const say = (t = '') => out.push(t);
const f = (n: number, d = 0) => (Number.isFinite(n) ? n.toFixed(d) : '-');
const pct = (n: number) => `${f(100 * n)}%`;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

const n = records.length;
const decided = records.filter((r) => r.winner === 0 || r.winner === 1);
say(`# Playtest ${labels.join(' + ')}: ${n} matches`);
say();
say(`Side 0 wins ${pct(decided.filter((r) => r.winner === 0).length / Math.max(1, decided.length))}, draws ${n - decided.length}. ` +
  `Mean length ${f(mean(records.map((r) => r.ticks)))} map ticks (median ${f(records.map((r) => r.ticks).sort((a, b) => a - b)[n >> 1] ?? 0)}), ${f(mean(records.map((r) => r.fightPhases)), 1)} fight phases.`);

// ---- structure -------------------------------------------------------------------
const kills = records.map((r) => r.heroes.reduce((t, h) => t + h.deaths, 0));
const mapDeaths = records.map((r) => r.heroes.reduce((t, h) => t + h.mapDeaths, 0));
const empty = records.flatMap((r) => r.fightKills);
say(`Hero deaths per match ${f(mean(kills), 1)} (${f(mean(mapDeaths), 1)} of them on the map); ${pct(empty.filter((k) => k === 0).length / Math.max(1, empty.length))} of fight phases kill nobody.`);
const fb = records.filter((r) => r.firstBlood && r.winner !== 'draw');
const ft = records.filter((r) => r.firstTower && r.winner !== 'draw');
say(`First blood's side wins ${pct(fb.filter((r) => r.firstBlood!.side === r.winner).length / Math.max(1, fb.length))} (mean tick ${f(mean(fb.map((r) => r.firstBlood!.tick)))}); ` +
  `first tower's side wins ${pct(ft.filter((r) => r.firstTower!.side === r.winner).length / Math.max(1, ft.length))} (mean tick ${f(mean(ft.map((r) => r.firstTower!.tick)))}).`);
for (const mark of [200, 400]) {
  const at = records.filter((r) => r.structureLost[mark] && r.winner !== 'draw');
  const ahead = at.filter((r) => r.structureLost[mark]![0] !== r.structureLost[mark]![1]);
  const leaderWins = ahead.filter((r) => (r.structureLost[mark]![0] < r.structureLost[mark]![1] ? 0 : 1) === r.winner).length;
  const xpAhead = at.filter((r) => r.xpAt?.[mark] && r.xpAt[mark]![0] !== r.xpAt[mark]![1]);
  const xpWins = xpAhead.filter((r) => (r.xpAt[mark]![0] > r.xpAt[mark]![1] ? 0 : 1) === r.winner).length;
  say(`At t${mark} (${ahead.length} matches still on): the side ahead on structures wins ${pct(leaderWins / Math.max(1, ahead.length))}, the side ahead on XP ${pct(xpWins / Math.max(1, xpAhead.length))}.`);
}
const by: Record<string, number> = {};
for (const r of records) for (const [k, v] of Object.entries(r.structureBy)) by[k] = (by[k] ?? 0) + v;
const byTotal = Object.values(by).reduce((a, b) => a + b, 0);
say(`Structure damage: ${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v / byTotal)}`).join(', ')}.`);
const xp: Record<string, number> = { minion: 0, camp: 0, hero: 0, tower: 0 };
for (const r of records) for (const h of r.heroes) for (const [k, v] of Object.entries(h.xp)) xp[k]! += v;
const xpTotal = Object.values(xp).reduce((a, b) => a + b, 0);
say(`XP: ${Object.entries(xp).map(([k, v]) => `${k} ${pct(v / xpTotal)}`).join(', ')}.`);

// Luck: matches replayed from one seed under different luck.
const bySeed = new Map<number, GameRecord[]>();
for (const r of records) bySeed.set(r.seed, [...(bySeed.get(r.seed) ?? []), r]);
const replayed = [...bySeed.values()].filter((rs) => rs.length > 1);
if (replayed.length) {
  const agree = replayed.map((rs) => {
    const w0 = rs.filter((r) => r.winner === 0).length;
    return Math.max(w0, rs.length - w0) / rs.length;
  });
  say(`Luck: replaying ${replayed.length} seeds ${replayed[0]!.length} times each, the more frequent winner takes ${pct(mean(agree))} of the replays on average ` +
    `(100% means luck never matters, 50% means a coin decides); ${pct(agree.filter((a) => a >= 0.8).length / agree.length)} of seeds go the same way 80%+ of the time.`);
}

// ---- heroes ------------------------------------------------------------------
say();
say('## Heroes');
say();
say('| Hero | Win | K | A | D (map) | Fights | Dmg/fight | Taken/fight | Heal+shield | XP | from minion/camp/hero/tower | Map ab. | Fight ab. | Ult |');
say('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const ids = [...new Set(records.flatMap((r) => r.heroes.map((h) => h.id)))] as HeroId[];
const heroRows = ids.map((id) => {
  const ls = records.flatMap((r) => r.heroes.filter((h) => h.id === id));
  const sum = (k: (h: (typeof ls)[number]) => number) => ls.reduce((t, h) => t + k(h), 0);
  const per = (k: (h: (typeof ls)[number]) => number) => sum(k) / ls.length;
  const fights = sum((h) => h.fights);
  return {
    id, win: per((h) => (h.won ? 1 : 0)),
    row: `| ${heroDef(id).name} | ${pct(per((h) => (h.won ? 1 : 0)))} | ${f(per((h) => h.kills), 1)} | ${f(per((h) => h.assists), 1)} | ${f(per((h) => h.deaths), 1)} (${f(per((h) => h.mapDeaths), 1)}) | ${f(per((h) => h.fights), 1)} | ${f(sum((h) => h.fightDamage) / Math.max(1, fights))} | ${f(sum((h) => h.fightTaken) / Math.max(1, fights))} | ${f(per((h) => h.healing + h.shielding))} | ${f(per((h) => h.finalXp))} | ${['minion', 'camp', 'hero', 'tower'].map((k) => f(per((h) => h.xp[k as 'minion']))).join('/')} | ${f(per((h) => h.mapAbility), 1)} | ${f(per((h) => h.fightAbility), 1)} | ${f(per((h) => h.ult), 1)} |`,
  };
});
for (const r of heroRows.sort((a, b) => heroDef(a.id).role.localeCompare(heroDef(b.id).role) || b.win - a.win)) say(r.row);

// ---- team fit ------------------------------------------------------------------
say();
say('## Team fit');
say();
say("How the row hero plays beside the column hero: its fight damage per fight / its deaths per match, in the matches they are teammates. Win rates cannot show synergy here: with one hero of each pair per side, a pair's win rate is exactly the sum of its heroes' edges. How a hero's own numbers move with its partner can.");
say();
const order = ids.slice().sort((a, b) => ROLES.indexOf(heroDef(a).role) - ROLES.indexOf(heroDef(b).role));
say(`| | ${order.map((id) => heroDef(id).name.replace(/^The /, '').split(' ')[0]).join(' | ')} |`);
say(`|---|${order.map(() => '---').join('|')}|`);
for (const a of order) {
  const cells = order.map((b) => {
    if (a === b || heroDef(a).role === heroDef(b).role) return '';
    const lines = records.flatMap((r) => (r.teams.some((t) => t.includes(a) && t.includes(b)) ? r.heroes.filter((h) => h.id === a) : []));
    if (!lines.length) return '-';
    const fights = lines.reduce((t, h) => t + h.fights, 0);
    return `${f(lines.reduce((t, h) => t + h.fightDamage, 0) / Math.max(1, fights))}/${f(mean(lines.map((h) => h.deaths)), 1)}`;
  });
  say(`| ${heroDef(a).name} | ${cells.join(' | ')} |`);
}

// ---- cards -------------------------------------------------------------------
say();
say('## Cards');
say();
say('Held: stage-openings with the card in hand in a stage it plays in. Playable: of those, with a source, a target in reach and the mana. Worth: the Strategist\'s mean estimate, when it could play the card, of playing it alone over playing nothing (score points; a kill is worth roughly 600), and per mana. Chosen: how often it then played it.');
say();
say('| Card | Cost | Held | Playable | Played | Chosen | Fizzled | Fights | K–D | Margin/fight | Worth | /mana |');
say('|---|---|---|---|---|---|---|---|---|---|---|---|');
const cardIds = [...new Set(records.flatMap((r) => r.cards.map((c) => c.card)))].filter((id) => id in CARDS) as CardId[];
const notes = records.flatMap((r) => r.notes);
const rows = cardIds.map((id) => {
  const ls = records.flatMap((r) => r.cards.filter((c) => c.card === id));
  const sum = (k: (c: (typeof ls)[number]) => number) => ls.reduce((t, c) => t + k(c), 0);
  const fizz = ls.reduce((t, c) => t + Object.values(c.fizzled).reduce((a, b) => a + b, 0), 0);
  const fizzWhy = Object.entries(ls.reduce((acc, c) => { for (const [k, v] of Object.entries(c.fizzled)) acc[k] = (acc[k] ?? 0) + v; return acc; }, {} as Record<string, number>)).map(([k, v]) => `${k} ${v}`).join(' ');
  const ns = notes.filter((x) => x.card === id);
  const worth = mean(ns.map((x) => x.gain));
  const cost = cardDef(id).cost;
  const fights = sum((c) => c.fights);
  return {
    id, worth,
    row: `| ${cardDef(id).name} | ${cost} | ${sum((c) => c.held)} | ${pct(sum((c) => c.playable) / Math.max(1, sum((c) => c.held)))} | ${sum((c) => c.played)} | ${ns.length ? pct(ns.filter((x) => x.chosen).length / ns.length) : '-'} | ${fizz ? `${fizz} (${fizzWhy})` : 0} | ${fights || '-'} | ${fights ? `${sum((c) => c.kills)}–${sum((c) => c.losses)}` : '-'} | ${fights ? f(sum((c) => c.margin) / fights) : '-'} | ${ns.length ? f(worth) : '-'} | ${ns.length && cost ? f(worth / cost) : '-'} |`,
  };
});
for (const r of rows.sort((a, b) => (b.worth || -1e9) - (a.worth || -1e9))) say(r.row);

const text = out.join('\n');
writeFileSync(join(root(labels[0]!), 'report.md'), text + '\n');
console.log(text);
