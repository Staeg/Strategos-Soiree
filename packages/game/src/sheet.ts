// Development only: lays drawings out on one printed page. sheet.html?n=wing,skirt&k=1
import { ART } from './cast.ts';
import { tile, type Land } from './land.ts';
import { Press, PRINT, shift, size, chain } from './press.ts';
import { Studio } from './studio.ts';
const q = new URLSearchParams(location.search), names = (q.get('n') ?? Object.keys(ART).join()).split(','), k = Number(q.get('k') ?? 1), dark = q.has('dark'); const el = document.createElement('canvas'); el.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; document.body.append(el);
const p = new Press(el), s = new Studio(p); p.resize(); const H = innerHeight / 100, W = innerWidth / 100, d = 50; const sheets = names.map((n) => { if (!n.startsWith('tile:')) return s.get(n); const [, land, r, f] = n.split(':'); return s.made(n, () => tile(land as Land, r ? r.split('+').map((x) => x.replaceAll('.', ',')) : [], 3, Number(f ?? 1)), f ? 1 : undefined); }); console.info(`drawn in ${Math.round(s.spent)} ms`);
while (!p.ready()) await new Promise((r) => setTimeout(r, 8));
p.begin({ eye: [0, 0, d], look: [0, 0, 0], fov: (2 * Math.atan(H / 2 / d) * 180) / Math.PI }, dark ? [1, 0, 0] : [0, 0, 0]); let x = -W / 2 + 0.2, y = H / 2 - 0.2, row = 0;
for (const a of sheets) { const w = (a.w / 100) * k, h = (a.h / 100) * k; if (x + w > W / 2) { x = -W / 2 + 0.2; y -= row + 0.15; row = 0; } p.draw(a, chain(shift(x + (a.ox / 100) * k, y - (a.oy / 100) * k), size(k))); x += w + 0.15; row = Math.max(row, h); }
p.print(PRINT); document.title = 'ready';
