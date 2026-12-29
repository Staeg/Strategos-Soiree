import type { CardId, HeroId } from '@soiree/sim';
import { ART } from './cast.ts';
import { tile, type Art, type Land } from './land.ts';
import { CORAL, GREEN, letter, measure, PAPER, Pen } from './pen.ts';
import { blank, cardPicture, hero, logo, pencil, sign, type Canvas } from './prints.ts';
/**
 * Everything that is drawn, by name. This half of the game runs beside the
 * page, in workers, so that nobody waits for a pen; the page itself holds
 * none of it.
 */
export interface Drawing { c: Canvas; w: number; h: number; ox: number; oy: number }
/** Lettering with its own paper edge and a coloured shadow, so it can be read over anything. */
const sign3 = (s: string, h: number, col: string): Art => { const w = measure(s, h), x = -w / 2, y = -h / 2; return [[x - h * 0.45, -h * 0.95, -x + h * 0.45, h * 0.95], (p) => { for (let i = 0; i < 10; i++) letter(p, s, x + Math.cos(i * 0.628) * h * 0.1, y + Math.sin(i * 0.628) * h * 0.1, h, { col: PAPER, weight: 0.24, jig: 0 }); letter(p, s, x + h * 0.05, y + h * 0.055, h, { col, weight: 0.24 }); letter(p, s, x, y, h, { weight: 0.2 }); }]; };
function find(name: string): Art {
  const known = ART[name]; if (known) return known; const [kind, a = '', b = '', c = '1', d = '1'] = name.split(':');
  if (kind === 'tile') return tile(a as Land, b ? b.split('+').map((r) => r.replaceAll('.', ',')) : [], Number(c), Number(d)); if (kind === 'word') return sign3(a, 50, CORAL); if (kind === 'num') return sign3(a, 96, b === 'g' ? GREEN : CORAL);
  throw new Error(`Nobody has drawn ${name}.`);
}
export function draw(name: string, k: number): Drawing {
  const [[a, b, c, d], f] = find(name), big = c - a > 900, m = big ? 0 : 12, x = a - m, y = b - m, w = c - a + 2 * m, h = d - b + 2 * m; if (big) k = Math.min(k, 0.95); if (name.startsWith('tile') && name.endsWith(':2')) k = Math.min(k, 1);
  const e = blank(Math.ceil(w * k), Math.ceil(h * k)), g = pencil(e); g.scale(k, k); g.translate(-x, -y); f(new Pen(g)); return { c: e, w, h, ox: -x, oy: -y };
}
/** Pictures for the interface, already in colour. */
export function print(name: string, W: number, H: number): Canvas {
  const [kind, id = ''] = name.split(':'); if (kind === 'face' || kind === 'fig') return hero(id as HeroId, W, H, kind === 'face'); if (kind === 'card') return cardPicture(id as CardId, W, H); if (kind === 'logo') return logo(W); return sign(id, W, H, kind === 'swap');
}
