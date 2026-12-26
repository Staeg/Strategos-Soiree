// Fails the build when a loading stage outgrows its budget (docs/redesign/PLAN.md, section 4).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
const dist = join(import.meta.dirname, '../dist');
const size = (f: string) => { const b = readFileSync(join(dist, f)); return Math.min(b.length, gzipSync(b).length); };
const files = ['index.html', 'sw.js', ...readdirSync(join(dist, 'assets')).map((f) => `assets/${f}`)];
const STAGES: [string, number, (f: string) => boolean][] = [
  ['title', 200, (f) => /index\.html|sw\.js|\/index-|\/title-|poster|fell|alegreya/.test(f)],
  ['combat', 1500, (f) => /\/(arena)-/.test(f)],
  ['heroes', 350 * 2, (f) => /\/(duchess|reliquary)-(?!small)[^.]*\.glb/.test(f)],
  ['dressed', 2000, (f) => /\/detail-/.test(f)],
  ['playable', 1250, () => true],
];
const sum = new Map<string, number>(); const left = new Set(files);
for (const [name, , test] of STAGES) for (const f of left) if (test(f)) { left.delete(f); const k = size(f) / 1024; sum.set(name, (sum.get(name) ?? 0) + k); console.log(`  ${name.padEnd(9)} ${k.toFixed(0).padStart(5)} KB  ${f}`); }
let bad = false, total = 0;
for (const [name, max] of STAGES) { const k = sum.get(name) ?? 0; total += k; if (k > max) bad = true; console.log(`${k > max ? 'OVER' : 'ok  '} ${name.padEnd(9)} ${k.toFixed(0)} of ${max} KB`); }
console.log(`${total > 10240 ? 'OVER' : 'ok  '} total     ${total.toFixed(0)} of 10240 KB`);
if (bad || total > 10240) process.exit(1);
