// Fails the build when the game outgrows its download budget (docs/redesign/PLAN.md, section 4).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
const MAX = 250, dist = join(import.meta.dirname, '../dist'); let total = 0;
for (const f of ['index.html', 'sw.js', ...readdirSync(join(dist, 'assets')).map((x) => `assets/${x}`)]) { const b = readFileSync(join(dist, f)), k = Math.min(b.length, gzipSync(b).length) / 1024; total += k; console.log(`${k.toFixed(0).padStart(5)} KB  ${f}`); }
console.log(`${total > MAX ? 'OVER' : 'ok  '} ${total.toFixed(0)} of ${MAX} KB`); if (total > MAX) process.exit(1);
