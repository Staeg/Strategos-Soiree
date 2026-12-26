// Screenshots for looking at things: tsx load/shot.ts <base> <out-dir> name=path ...
import { chromium } from 'playwright-core';
const [base, out, ...shots] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: !process.argv.includes('--show'), args: ['--window-position=0,0'] });
const ctx = await b.newContext({ viewport: { width: Number(process.env.W ?? 1100), height: Number(process.env.H ?? 1000) } });
await Promise.all(shots.map(async (s) => {
  const [name, ...rest] = s.split('='); const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(name, m.text().slice(0, 900)); }); p.on('pageerror', (e) => console.log(name, String(e).slice(0, 900)));
  await p.goto(base + rest.join('='));
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 25000 }).catch(() => console.log(name, 'never ready'));
  await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${name}.png` });
}));
await b.close();
