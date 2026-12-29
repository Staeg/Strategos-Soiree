// Bugs found once and mended, checked so that they stay mended: tsx load/bugs.ts <url>
// Do not run this under Git Bash's `timeout`: when time is up it makes Chrome's own processes exit from within, which looks just like the page crashing.
import { chromium, type Page } from 'playwright-core';
const url = process.argv[2]!, b = await chromium.launch({ channel: 'chrome', headless: true }); let bad = 0; const ok = (n: string, v: unknown) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n); };
const fresh = async (): Promise<Page> => { const c = await b.newContext({ viewport: { width: 1600, height: 900 } }); await c.addInitScript('globalThis.__name = (f) => f'); return c.newPage(); };
const begin = async (p: Page, seed = 5) => { await p.waitForSelector('.doors button'); await p.evaluate(`{ const q = globalThis.__g; q.play(new q.LocalSession({ seed: ${seed}, difficulty: 'tactician', side: 0 })); }`); await p.waitForFunction('globalThis.__g.g.playing && globalThis.__g.g.planning', null, { timeout: 20000 }); };
const G = <T>(p: Page, f: string) => p.evaluate(`(() => { const { g, page, press, studio } = globalThis.__g; return (${f}); })()`) as Promise<T>;
const part = async (n: string, f: () => Promise<void>) => { try { await f(); } catch (e) { ok(`${n}: ${String(e).slice(0, 200)}`, false); } };
await Promise.all([
  part('match', async () => {
    const p = await fresh(); await p.goto(url); await begin(p);
    await p.keyboard.press('1'); await G(p, 'g.select(0)'); const st = await G(p, 'g.stanceOf(g.v.heroes[0])'); await p.keyboard.press('Control+s'); ok('Ctrl+S is left to the browser', (await G(p, 'g.stanceOf(g.v.heroes[0])')) === st);
    // Get to a stage with a card that can be played, and mark the last card.
    let i = -1; for (let n = 0; n < 200 && i < 0; n++) { await G(p, `(g.planning ? (g.v.stage === 'motion' && g.v.sides[0].hand.length > 3 ? 0 : g.commit()) : g.setSpeed(12), g.skip(), 0)`); await p.waitForTimeout(120); if (await G(p, `g.planning && g.v.stage === 'motion' && g.v.sides[0].hand.length > 3`)) i = await G(p, `g.v.sides[0].hand.findIndex((c, i, h) => i < h.length - 1 && g.refusal(c) === '')`); if (i < 0 && await G(p, 'g.planning')) await G(p, '(g.commit(), 0)'); }
    if (i < 0) ok('found a card to play', false); else {
      await G(p, `(g.discard.clear(), g.discard.add(g.v.sides[0].hand.length - 1), g.version++)`); const id = await G<string>(p, 'g.v.sides[0].hand.at(-1)'); await p.waitForTimeout(100); await p.evaluate(`globalThis.kept = document.querySelector('.hand .card:last-child .front')`);
      await G(p, `(() => { const m = g.session, r = (g.clickCard(${i}, false), g.reach()); const s = g.mode.source >= 0 ? g.mode.source : r.r.sources[0]; if (g.mode.kind === 'card' && g.mode.source < 0) g.clickHero(s); const q = g.reach(); if (g.mode.kind === 'card') q.r.heroes.length ? g.clickHero(q.r.heroes[0]) : g.play(g.mode.handIndex, s, { kind: 'cell', cell: q.r.cells[0] }); return 0; })()`); await p.waitForTimeout(150);
      ok('a card was played', await G(p, 'g.v.sides[0].plays.length === 1')); ok('playing a card leaves the others marked', await G(p, `g.discard.size === 1 && g.v.sides[0].hand[[...g.discard][0]] === '${id}'`)); ok('cards already drawn are used again', await p.evaluate(`globalThis.kept === document.querySelector('.hand .card:last-child .front')`));
      await G(p, '(g.commit(), 0)'); await p.waitForTimeout(100); ok('marks last until the strategy', await G(p, 'g.discard.size >= 1'));
    }
    await G(p, `(() => { const a = g.world.actors.get(0); a.d = { act: 'attack', t: 0 }; g.world.fight = null; return 0; })()`); await p.waitForTimeout(1700); ok('nobody is left in a pose', await G(p, `g.world.actors.get(0).d.act !== 'attack' || g.world.actors.get(0).d.t < 1.3`));
    // Leave in the middle of a card being shown, with the end of a match still on the page.
    await G(p, `(g.lit = { play: { side: 0, card: g.v.sides[0].hand[0] ?? 'x', source: 0, target: { kind: 'none' } }, fizzle: null }, g.logCells = [3], page.over(g.v), page.home(), 0)`); await p.waitForTimeout(200); await begin(p, 6); ok('a new match starts clean', await G(p, `!g.lit && !g.logCells.length && !document.querySelector('.finale')`));
    const d = await G<number>(p, 'g.dist'); await p.setViewportSize({ width: 800, height: 900 }); await p.waitForTimeout(300); ok('the board fits again when the window changes', (await G<number>(p, 'g.dist')) > d + 1);
  }),
  part('a broken frame', async () => {
    const p = await fresh(); let reports = 0; p.on('console', (m) => { if (m.text().includes('crash report')) reports++; }); await p.goto(url); await begin(p); await G(p, `(g.world.draw = () => { throw new Error('on purpose'); }, 0)`); await p.waitForTimeout(1200); ok(`a broken frame is reported once (${reports})`, reports === 1); ok('and the reader is told', await p.isVisible('#crash'));
  }),
  part('painters', async () => {
    const p = await fresh(); await p.route(/painter\.worker/, (r) => r.abort()); await p.goto(url); await begin(p); await p.waitForTimeout(500); ok('without its painters the page draws for itself', await G(p, `g.playing && press.drawn > 20`)); ok('and says nothing about it', !(await p.isVisible('#crash').catch(() => false)));
  }),
]);
console.log(bad ? `${bad} problems` : 'all well'); await b.close();
