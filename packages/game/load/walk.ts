// Plays the sample and photographs it: tsx load/walk.ts <url> <out-dir>
import { chromium } from 'playwright-core';
const [url, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: !process.argv.includes('--show'), args: ['--window-position=0,0'] });
const p = await (await b.newContext({ viewport: { width: Number(process.env.W ?? 1600), height: Number(process.env.H ?? 900) } })).newPage();
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 1500)); }); p.on('pageerror', (e) => console.log(String(e.stack).slice(0, 900)));
const snap = (n: string) => p.screenshot({ path: `${out}/w-${n}.jpg`, quality: 88, type: 'jpeg' });
const mark = (n: string) => p.waitForFunction((k) => performance.getEntriesByName(k).length > 0, n, { timeout: 20000 });
try {
  await p.goto(url!); await mark('title'); await snap('0title'); await p.click('#enter'); await mark('combat'); await p.waitForTimeout(1900); await snap('1board');
  await p.evaluate(() => { const s = (globalThis as any).__soiree; const v = s.board.heroes.duchess.position.clone(); v.y = 2.6; v.project(s.stage.cam); (globalThis as any).at = [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
  const [x, y] = await p.evaluate(() => (globalThis as any).at); await p.mouse.click(x, y); await p.hover('.card:nth-child(2)'); await p.waitForTimeout(600); await snap('2inspect');
  console.log('board', await p.evaluate(() => { const i = (globalThis as any).__soiree.stage.r.info; return { calls: i.render.calls, tris: i.render.triangles, programs: i.programs.length }; }));
  await p.click('text=Begin the fight'); for (const [n, ms] of [['3dive', 750], ['4smoke', 250], ['5land', 550]] as const) { await p.waitForTimeout(ms); await snap(n); }
  await mark('landed'); await p.waitForTimeout(1500); await snap('6a'); await p.waitForTimeout(1500); await snap('6b'); await p.waitForTimeout(900); await snap('6fight');
  console.log('fight', await p.evaluate(() => { const i = (globalThis as any).__soiree.stage.r.info; return { calls: i.render.calls, tris: i.render.triangles, programs: i.programs.length, tier: (globalThis as any).__soiree.stage.tier }; }));
  for (const [n, ms] of [['7chop', 750], ['8volley', 1500], ['9after', 1100]] as const) { await p.waitForTimeout(ms); await snap(n); }
  console.log(await p.evaluate(() => performance.getEntriesByType('mark').map((m) => `${m.name} ${Math.round(m.startTime)}`).join('  ')));
} catch (e) { console.log(String(e).slice(0, 600)); await snap('error'); }
await b.close();
