/**
 * Playtests: `npm run playtest -- <label> [games=64] [first=1] [workers=4]`.
 * Strategist plays Strategist over consecutive seeds. Seeds come in pairs
 * that play one match-up from both sides: seeds 2k+1 and 2k+2 field the
 * lineups of `lineups(k)`, the second with the sides swapped, so 64 seeds
 * cover all 32 match-ups both ways. Each match is written as a chronicle to
 * playtests/<label>/games/, with every number the report needs in
 * playtests/<label>/records.json. `report.ts` reads those.
 *
 * `--luck N` replays every seed N times under different luck instead, for
 * measuring how much the dice decide.
 */
import { fork } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { Strategist, lineups, type HeroId } from '../src/index.ts';
import { playChronicled, type GameRecord } from './chronicle.ts';

const args = process.argv.slice(2);
const flag = (k: string) => { const i = args.indexOf(k); if (i < 0) return undefined; const v = args[i + 1]; args.splice(i, 2); return v; };
const luckRuns = Number(flag('--luck') ?? 0);
const shard = flag('--shard');
const [label = 'scratch', gamesArg = '64', firstArg = '1', workersArg = '4'] = args;
const games = Number(gamesArg), first = Number(firstArg), workers = Number(workersArg);
const root = join(import.meta.dirname, '..', '..', '..', 'playtests', label);

interface Job { seed: number; luck: number }
const jobs: Job[] = [];
for (let seed = first; seed < first + games; seed++) {
  if (luckRuns) for (let k = 0; k < luckRuns; k++) jobs.push({ seed, luck: seed * 1000 + k });
  else jobs.push({ seed, luck: seed });
}

if (shard !== undefined) {
  const [k, n] = shard.split('/').map(Number) as [number, number];
  const out: GameRecord[] = [];
  jobs.forEach((job, i) => {
    if (i % n !== k) return;
    const [a, b] = lineups((job.seed - 1) >> 1);
    const teams: [HeroId[], HeroId[]] = (job.seed - 1) % 2 ? [b, a] : [a, b];
    const r = playChronicled(job.seed, [new Strategist(job.seed * 2), new Strategist(job.seed * 2 + 1)], teams, job.luck, !luckRuns);
    if (!luckRuns) writeFileSync(join(root, 'games', `seed-${String(job.seed).padStart(3, '0')}.md`), r.text);
    out.push({ ...r, text: '' });
  });
  writeFileSync(join(root, `shard-${k}.json`), JSON.stringify(out));
} else {
  const started = performance.now();
  if (existsSync(root)) rmSync(root, { recursive: true });
  mkdirSync(join(root, 'games'), { recursive: true });
  let done = 0;
  await Promise.all(Array.from({ length: workers }, (_, k) => new Promise<void>((resolve, reject) => {
    const child = fork(import.meta.filename, [label, gamesArg, firstArg, workersArg, '--shard', `${k}/${workers}`, ...(luckRuns ? ['--luck', String(luckRuns)] : [])], { execArgv: ['--import', 'tsx'] });
    child.on('exit', (code) => (code === 0 ? (done++, resolve()) : reject(new Error(`shard ${k} failed`))));
  })));
  const records: GameRecord[] = [];
  for (let k = 0; k < workers; k++) {
    records.push(...JSON.parse(readFileSync(join(root, `shard-${k}.json`), 'utf8')) as GameRecord[]);
    rmSync(join(root, `shard-${k}.json`));
  }
  records.sort((a, b) => a.seed - b.seed || a.luck - b.luck);
  writeFileSync(join(root, 'records.json'), JSON.stringify(records));
  console.log(`${records.length} matches in ${((performance.now() - started) / 1000).toFixed(0)}s -> playtests/${label}`);
}
