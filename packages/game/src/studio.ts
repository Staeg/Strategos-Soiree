import type { Press, Sheet } from './press.ts';
/**
 * Hands out drawings. Asking for one that is not drawn yet sends for it and
 * gives nothing back: whoever asked goes without for a frame or two. Workers
 * hold the pens; a browser without them draws on the page instead.
 */
export type Job = { id: number; kind: 'sheet'; name: string; k: number } | { id: number; kind: 'print'; name: string; w: number; h: number };
export interface Done { id: number; bmp: ImageBitmap; w: number; h: number; ox: number; oy: number }
type Take = (d: Done) => void;
interface Ask { job: Job; urgent: boolean }
export class Studio {
  private readonly sheets = new Map<string, Sheet>(); private readonly asked = new Map<string, Promise<void>>(); private readonly pictures = new Map<string, Promise<ImageBitmap>>();
  private readonly takers = new Map<number, Take>(); private readonly line: Ask[] = []; private readonly idle: ((j: Job) => void)[] = []; private readonly dry: (() => void)[] = []; private n = 0;
  readonly scale = Math.min(1.5, Math.max(0.8, (innerHeight * devicePixelRatio * 0.9) / 1080));
  constructor(readonly press: Press) {
    const many = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 2)); let ok = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined';
    if (ok) try { ok = !!new OffscreenCanvas(1, 1).getContext('2d'); } catch { ok = false; }
    if (!ok) { this.alone(); return; }
    for (let i = 0; i < many; i++) {
      const w = new Worker(new URL('./painter.worker.ts', import.meta.url), { type: 'module', name: `painter ${i}` }); let on: Job | null = null; const run = (j: Job) => { on = j; w.postMessage(j); };
      w.onmessage = (e: MessageEvent<Done>) => { on = null; this.back(e.data); this.idle.push(run); this.next(); }; this.idle.push(run); this.painters++;
      // A painter that stops hands its drawing to the others, and the last of them to the page.
      w.onerror = (e) => { e.preventDefault(); console.error('A painter stopped:', e.message); w.terminate(); const k = this.idle.indexOf(run); if (k >= 0) this.idle.splice(k, 1); if (on) this.line.unshift({ job: on, urgent: true }); on = null; if (--this.painters === 0) this.alone(); else this.next(); };
    }
  }
  private painters = 0;
  /** Draws on the page itself, one thing at a time. */
  private alone(): void { void import('./draw.ts').then(({ draw, print }) => { const one = (j: Job) => setTimeout(() => { const d = j.kind === 'sheet' ? draw(j.name, j.k) : { c: print(j.name, j.w, j.h), w: j.w, h: j.h, ox: 0, oy: 0 }; void createImageBitmap(d.c as HTMLCanvasElement, { premultiplyAlpha: 'premultiply' }).then((bmp) => { this.back({ id: j.id, bmp, w: d.w, h: d.h, ox: d.ox, oy: d.oy }); this.idle.push(one); this.next(); }); }); this.idle.push(one); this.next(); }); }
  private back(d: Done): void { const f = this.takers.get(d.id); this.takers.delete(d.id); f?.(d); }
  private next(): void { while (this.idle.length && this.line.length) { let i = this.line.findIndex((a) => a.urgent); if (i < 0) i = 0; this.idle.shift()!(this.line.splice(i, 1)[0]!.job); } }
  /** Dry drawings wait here for a moment between frames; each frame takes a few milliseconds' worth to the press. */
  hang(ms: number): void { const t = performance.now(); while (this.dry.length && performance.now() - t < ms) this.dry.shift()!(); }
  want(name: string, urgent = false): Promise<void> {
    const had = this.asked.get(name); if (had) return had;
    const p = new Promise<void>((ok) => { const id = ++this.n; this.takers.set(id, (d) => { this.dry.push(() => { this.sheets.set(name, this.press.sheet(d.bmp, d.w, d.h, d.ox, d.oy)); d.bmp.close(); ok(); }); }); this.line.push({ job: { id, kind: 'sheet', name, k: this.scale }, urgent }); this.next(); }); this.asked.set(name, p); return p;
  }
  get(name: string): Sheet | null { const s = this.sheets.get(name); if (s) return s; void this.want(name, true); return null; }
  has(name: string): boolean { return this.sheets.has(name); }
  all(names: Iterable<string>, urgent = false): Promise<unknown> { return Promise.all([...names].map((n) => this.want(n, urgent))); }
  /** A coloured picture for the interface. */
  picture(name: string, w: number, h: number): Promise<ImageBitmap> { const key = `${name} ${w} ${h}`; let p = this.pictures.get(key); if (!p) { p = new Promise((ok) => { const id = ++this.n; this.takers.set(id, (d) => ok(d.bmp)); this.line.push({ job: { id, kind: 'print', name, w, h }, urgent: name.startsWith('logo') }); this.next(); }); this.pictures.set(key, p); } return p; }
  get waiting(): number { return this.takers.size + this.dry.length; }
}
