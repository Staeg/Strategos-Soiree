// Every hero's attack and ability, two on three, photographed: tsx load/moves.ts <url> <out-dir> hero,hero
import { chromium } from 'playwright-core';
const [url, out, ids] = process.argv.slice(2), b = await chromium.launch({ channel: 'chrome', headless: true }), p = await (await b.newContext({ viewport: { width: 1000, height: 562 } })).newPage(); p.on('pageerror', (e) => console.log(String(e).slice(0, 500)));
for (const id of ids!.split(',')) for (const act of ['attack', 'ability', 'ult']) { await p.goto(`${url}troupe.html?move=${id}&act=${act}`); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 8000 }); for (const t of [0.3, 0.52, 0.7]) { await p.evaluate((k) => (globalThis as any).__at(k), t); await p.screenshot({ path: `${out}/m-${id}-${act}-${t * 100}.jpg`, type: 'jpeg', quality: 85 }); } }
await b.close();
