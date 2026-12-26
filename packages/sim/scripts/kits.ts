/**
 * Writes docs/kits.md, the heroes and cards as the sim plays them, straight
 * from content.ts, so the reference never drifts from the rules.
 *
 *   npm run kits -w @soiree/sim
 */
import { writeFileSync } from 'node:fs';
import { CARDS, HEROES, STAPLES, type CardId } from '../src/content.ts';

const cardRow = (id: CardId): string => {
  const c = CARDS[id];
  const when = c.stages.includes('play') ? `i${c.initiative}` : c.stages.map((s) => s[0]!.toUpperCase()).join('');
  return `| ${c.name} | ${c.cost} | ${when} | ${c.keywords.filter((k) => k !== 'Bound').join(', ') || '-'} | ${c.text} |`;
};
const table = (ids: readonly CardId[]): string[] => ['| Card | Cost | When | Keywords | Text |', '|---|---|---|---|---|', ...ids.map(cardRow)];
const every = (n: number, unit: 'tick' | 'turn') => (n > 1 ? `, every ${n} ${unit}s` : n === 1 ? `, every ${unit}` : '');

const out = [
  '# Hero kits',
  '',
  'Generated from `packages/sim/src/content.ts` by `npm run kits -w @soiree/sim`; do not edit by hand.',
  '"When" is the initiative (i0-i9) for play-stage cards, else M (motion) or S (strategy).',
  '',
  '## Staples',
  '',
  ...table(STAPLES),
];
for (const h of Object.values(HEROES)) {
  const { hp, dmg, res, spd } = h.stats;
  const ult = h.ult.kind === 'card' ? `${h.ult.name} (card, cooldown ${h.ult.cooldown})` : `${h.ult.name} (${h.ult.kind})`;
  out.push(
    '', `## ${h.name} (${h.role})`, '',
    `HP ${hp} · DMG ${dmg} · RES ${res} · SPD ${spd}`, '',
    `- **Map · ${h.map.name}**${every(h.map.every, 'tick')}: ${h.map.text}`,
    `- **Fight · ${h.fight.name}**${every(h.fight.every, 'turn')}: ${h.fight.text}`,
    `- **Ultimate · ${ult}**: ${h.ult.text}`, '',
    ...table([...h.cards, ...(h.ult.kind === 'card' ? [h.ult.card] : [])] as CardId[]),
  );
}
const path = new URL('../../../docs/kits.md', import.meta.url);
writeFileSync(path, out.join('\n') + '\n');
console.log(`wrote ${path.pathname}`);
