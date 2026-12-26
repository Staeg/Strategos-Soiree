// Saves each place's filtered reflections into src/packs. Needs the dev server: tsx load/bake-env.ts <url> <scratch-dir>
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const [url, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true }); const p = await b.newPage(); await p.goto(url!);
for (const n of ['board', 'arena']) { const [levels, data] = (await p.evaluate(`import('/src/stage/env-bake.ts').then((m) => m.sheet('${n}'))`) as string).split(' '); console.log(n, levels, 'levels'); writeFileSync(`${out}/env-${n}.png`, Buffer.from(data!.split(',')[1]!, 'base64')); }
await b.close();
