// Plays a real match and photographs it: tsx load/walk.ts <url> <out-dir> [seed] [fights] [skip]. `skip` fast-forwards that many fight phases first.
import { chromium } from 'playwright-core';
const [url, out, seed = '7', want = '2', skip = '0'] = process.argv.slice(2), N = process.env.NAME ?? 'x';
const b = await chromium.launch({ channel: 'chrome', headless: true }), ctx = await b.newContext({ viewport: { width: Number(process.env.W ?? 1600), height: Number(process.env.H ?? 900) } }); await ctx.addInitScript('globalThis.__name = (f) => f');
const p = await ctx.newPage(); p.on('console', (m) => { if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 900)); }); p.on('pageerror', (e) => console.log('PAGE', String(e.stack).slice(0, 900)));
{ const c = await b.newBrowserCDPSession(); await c.send('Target.setDiscoverTargets', { discover: true }); c.on('Target.targetCrashed', (e) => console.log('CRASHED', JSON.stringify(e), 'after', Math.round(performance.now() / 1000), 's')); }
const snap = (n: string) => p.screenshot({ path: `${out}/${N}-${n}.jpg`, quality: 88, type: 'jpeg' }), mark = (n: string) => p.waitForFunction((k) => performance.getEntriesByName(k).length > 0, n, { timeout: 25000 }), rest = (ms: number) => p.waitForTimeout(ms);
/** Stops the picture while it is taken: the page's own clock is held through `freeze`. */
const T0 = Date.now(), left = () => Date.now() - T0 < Number(process.env.MS ?? 85000);
try {
  await p.goto(url!); await mark('title'); if (skip === '0' && !process.env.QUICK) { await rest(1500); await snap('00title'); await p.click('.pair button:last-child'); await rest(1500); await p.hover('.col:nth-child(2)'); await rest(300); await snap('01lineup'); await p.click('.lineup footer button:first-child'); }
  await p.evaluate(([s, k]) => { const q = (globalThis as any).__g, l = new q.LocalSession({ seed: s, difficulty: 'tactician', side: 0 }), me = q.me = q.createAgent('tactician', 99); for (let i = 0, n = l.view.fightPhase; i < 6000 && (l.view.fightPhase < n + k! || l.view.phase !== 'map') && l.view.phase !== 'over' && k; i++) { for (const c of me.act(l.view, 0)) { const { side: _, ...rest } = c; l.submit(rest); } l.advance(); } q.play(l); }, [Number(seed), Number(skip)] as const);
  await mark('playable'); await mark('dressed'); await rest(600); await p.mouse.move(800, 420); await rest(500); await snap('10map');
  let last = '', n = 0, fights = 0;
  while (left() && fights < Number(want)) {
    const st = await p.evaluate(() => { const { g } = (globalThis as any).__g; if (g.v.phase === 'map' && !g.busy && g.speed !== 4) g.setSpeed(4); return { phase: g.v.phase, stage: g.v.stage, planning: g.planning, k: g.k, fight: !!g.world.fight?.started, over: g.v.phase === 'over', reveal: !!document.querySelector('.reveal.on') }; });
    if (st.over) { await rest(2500); await snap('99over'); break; }
    if (st.planning) { const id = `${st.stage}`; if (id !== last) { last = id; await rest(2500); await p.hover('.card:nth-child(3)', { timeout: 700 }).catch(() => {}); await rest(300); await snap(`2${n++}plan-${st.stage}`); } await p.evaluate(() => { const q = (globalThis as any).__g, g = q.g; g.setSpeed(1); for (let i = 0; i < 12 && g.planning; i++) for (const c of q.me.act(g.v, 0)) { const { side: _, ...r } = c; g.submit(r); } }); await rest(150); continue; } last = '';
    if (st.reveal) { await rest(600); await snap(`3${n++}reveal`); await rest(700); continue; }
    if (st.k > 0.02 && st.k < 1 && !st.fight) { if (st.k > 0.1 && st.k < 0.9) await snap(`4${fights}zoom${Math.round(st.k * 100)}`); continue; }
    if (st.fight && st.k === 1) { const f = fights++; for (let i = 0; left(); i++) { const s = await p.evaluate(() => { const f = (globalThis as any).__g.g.world.fight; return f && !f.done ? { t: f.blows[0]?.t ?? -1, i: f.i, who: f.blows[0]?.as ?? '', kind: f.blows[0]?.kind ?? '' } : null; }); if (!s) break; if (s.t > 0.3 && s.t < 0.9 && i < 400) { await snap(`5${f}-${String(s.i).padStart(2, '0')}-${s.who}-${s.kind}-${Math.round(s.t * 100)}`); } await rest(60); } await rest(900); if (left()) await snap(`6${f}back`); continue; }
    await rest(120);
  }
  console.log(await p.evaluate(() => performance.getEntriesByType('mark').map((m) => `${m.name} ${Math.round(m.startTime)}`).join('  ')), 'cards drawn', await p.evaluate(() => (globalThis as any).__g.press.drawn));
} catch (e) { console.log(String(e).slice(0, 600)); await snap('error'); }
await b.close();
