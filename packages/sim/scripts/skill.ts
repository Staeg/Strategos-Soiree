/**
 * Skill against luck: how often the Strategist beats the Tactician, and the
 * Tactician the Novice, over both sides of each seed.
 *
 *   npm run skill -w @soiree/sim -- [seeds=12] [first=1]
 */
import { createAgent, runMatch, Strategist, type Agent } from '../src/index.ts';

const seeds = Number(process.argv[2] ?? 12), first = Number(process.argv[3] ?? 1);
const pairs: [string, (k: number) => Agent, (k: number) => Agent][] = [
  ['strategist vs tactician', (k) => new Strategist(k), (k) => createAgent('tactician', k)],
  ['tactician vs novice', (k) => createAgent('tactician', k), (k) => createAgent('novice', k)],
];
for (const [name, a, b] of pairs) {
  let wins = 0, games = 0;
  for (let seed = first; seed < first + seeds; seed++) {
    for (const side of [0, 1] as const) {
      const agents = side === 0 ? [a(seed * 2), b(seed * 2 + 1)] as const : [b(seed * 2 + 1), a(seed * 2)] as const;
      const { final } = runMatch(seed, agents);
      games++;
      if (final.winner === side) wins++;
    }
  }
  console.log(`${name}: ${wins}/${games} (${Math.round((100 * wins) / games)}%)`);
}
