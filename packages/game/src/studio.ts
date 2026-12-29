import { ART, words } from './cast.ts';
import type { Art } from './land.ts';
import { Pen } from './pen.ts';
import type { Press, Sheet } from './press.ts';
/** Draws things the first time they are asked for, and keeps them. */
export class Studio {
  private readonly done = new Map<string, Sheet>(); spent = 0; readonly cost: Record<string, number> = {};
  constructor(readonly press: Press, readonly scale = 1.25) {}
  draw(art: Art, k = this.scale): HTMLCanvasElement { const [[x0, y0, x1, y1], f] = art; const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * k); c.height = Math.ceil((y1 - y0) * k); const g = c.getContext('2d')!; g.scale(k, k); g.translate(-x0, -y0); f(new Pen(g)); return c; }
  private keep(name: string, art: Art, k?: number): Sheet { const t = performance.now(); const [[a, b, c, d], f] = art, m = c - a > 900 ? 0 : 12; const x0 = a - m, y0 = b - m, x1 = c + m, y1 = d + m; art = [[x0, y0, x1, y1], f]; const s = this.press.sheet(this.draw(art, k), x1 - x0, y1 - y0, -x0, -y0); this.done.set(name, s); const ms = performance.now() - t; this.spent += ms; this.cost[name] = Math.round(ms); return s; }
  get(name: string): Sheet { return this.done.get(name) ?? this.keep(name, ART[name]!, Math.max(...ART[name]![0]) > 900 ? 0.95 : undefined); }
  /** A drawing nobody named in advance, such as one particular stretch of road. */
  made(name: string, art: () => Art, k?: number): Sheet { return this.done.get(name) ?? this.keep(name, art(), k); }
  has(name: string): boolean { return this.done.has(name); }
  word(s: string, h: number, col?: string): Sheet { const n = `"${s}${h}${col ?? ''}`; return this.done.get(n) ?? this.keep(n, words(s, h, col ? { col } : {})); }
  /** Draws ahead of need, a little in each spare moment. */
  async ahead(list: readonly (string | readonly [string, () => Art])[], slice = 45): Promise<void> { let t = performance.now(); for (const n of list) { const [name, art] = typeof n === 'string' ? [n, null] as const : n; if (this.has(name)) continue; if (art) this.made(name, art); else this.get(name); if (performance.now() - t > slice) { await new Promise((r) => setTimeout(r, 0)); t = performance.now(); } } }
}
