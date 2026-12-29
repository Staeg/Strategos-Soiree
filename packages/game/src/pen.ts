/**
 * The brush. Drawings are made on ordinary canvases whose red, green and blue
 * are not colours but plates: how much black, coral and absinthe ink goes down.
 * No ink on an opaque pixel is bare paper. The press (press.ts) prints them.
 */
export type P = readonly [number, number];
export type Ink = string;
/** Black, coral, absinthe, each 0..1; between the two the press lays halftone dots. */
export const ink = (k: number, r = 0, g = 0, a = 1): Ink => `rgba(${Math.round(k * 255)},${Math.round(r * 255)},${Math.round(g * 255)},${a})`;
export const PAPER = ink(0), BLACK = ink(1), CORAL = ink(0, 1), GREEN = ink(0, 0, 1), RUST = ink(0, 1, 1), BLOOD = ink(0.55, 1, 0);

const TAU = Math.PI * 2;
export const hash = (x: number, y = 0): number => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
/** The shake in every line; asked for a million times while drawing, so it avoids sines. */
const speck = (i: number, j: number): number => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x: number, y = 0): number => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); const p = speck(i, j), q = speck(i, j + 1); const m = p + (speck(i + 1, j) - p) * a, n = q + (speck(i + 1, j + 1) - q) * a; return m + (n - m) * b; };
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const at = (x: number, y: number, r: number, a: number): P => [x + Math.cos(a) * r, y + Math.sin(a) * r];

/** A smooth line through the points. */
export function through(p: readonly P[], closed = false, step = 5): P[] {
  const n = p.length; if (n < 3 && !closed) return n < 2 ? [...p] : line(p[0]!, p[1]!, step);
  const g = (i: number): P => closed ? p[(i + n) % n]! : i < 0 ? [2 * p[0]![0] - p[1]![0], 2 * p[0]![1] - p[1]![1]] : i >= n ? [2 * p[n - 1]![0] - p[n - 2]![0], 2 * p[n - 1]![1] - p[n - 2]![1]] : p[i]!;
  const out: P[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let s = 0; s < k; s++) { const t = s / k; const f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); out.push([f(0), f(1)]); }
  }
  if (!closed) out.push(p[n - 1]!); return out;
}
export const line = (a: P, b: P, step = 6): P[] => { const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: k + 1 }, (_, i) => [mix(a[0], b[0], i / k), mix(a[1], b[1], i / k)] as P); };
export const oval = (x: number, y: number, rx: number, ry = rx, turn = 0, n = 26): P[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, u = Math.cos(a) * rx, v = Math.sin(a) * ry; return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)] as P; });
export const flip = (p: readonly P[], x = 0): P[] => p.map(([a, b]) => [2 * x - a, b] as P).reverse();
export const move = (p: readonly P[], x: number, y: number, s = 1, r = 0): P[] => p.map(([a, b]) => [x + (a * Math.cos(r) - b * Math.sin(r)) * s, y + (a * Math.sin(r) + b * Math.cos(r)) * s] as P);

type Width = number | ((t: number) => number);
/** Pressure: thin at both ends, full in the belly. */
export const swell = (w: number, end = 0.12, belly = 0.45) => (t: number): number => w * Math.max(end, Math.sin(Math.PI * Math.min(1, t < belly ? (t / belly) * 0.5 : 0.5 + ((t - belly) / (1 - belly)) * 0.5)) ** 0.8);
export const taper = (w: number, end = 0.1) => (t: number): number => w * Math.max(end, 1 - t);

export class Pen {
  private n = 0;
  constructor(readonly c: CanvasRenderingContext2D, readonly shake = 1.1) { c.lineJoin = 'round'; c.lineCap = 'round'; }

  /** No hand draws the same line twice, or a straight one ever. */
  private wander(p: readonly P[], k = this.shake): P[] { const s = ++this.n * 13.7; return p.map(([x, y]) => [x + (noise(x * 0.035 + s, y * 0.035) - 0.5) * 5 * k + (noise(x * 0.17, y * 0.17 + s) - 0.5) * 1.6 * k, y + (noise(x * 0.035, y * 0.035 + s + 50) - 0.5) * 5 * k + (noise(x * 0.17 + s, y * 0.17) - 0.5) * 1.6 * k] as P); }
  trace(p: readonly P[], close = true): void { this.c.beginPath(); p.forEach(([x, y], i) => (i ? this.c.lineTo(x, y) : this.c.moveTo(x, y))); if (close) this.c.closePath(); }

  /** One brushstroke of changing weight. */
  stroke(pts: readonly P[], w: Width = 3, col: Ink = BLACK, o: { smooth?: boolean; closed?: boolean; steady?: boolean } = {}): void {
    let p = o.smooth === false ? pts.flatMap((q, i) => (i ? line(pts[i - 1]!, q).slice(1) : [q])) : through(pts, o.closed); if (o.closed) p = [...p, p[0]!]; if (!o.steady) p = this.wander(p, this.shake * 0.55); if (p.length < 2) return;
    const f = typeof w === 'function' ? w : () => w, s = ++this.n, L: P[] = [], R: P[] = [], m = p.length - 1;
    for (let i = 0; i <= m; i++) { const a = p[Math.max(0, i - 1)]!, b = p[Math.min(m, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; const h = (f(i / m) / 2) * (0.78 + 0.5 * noise(i * 0.16, s)); L.push([p[i]![0] + nx * h, p[i]![1] + ny * h]); R.push([p[i]![0] - nx * h, p[i]![1] - ny * h]); }
    this.c.fillStyle = col; this.trace([...L, ...R.reverse()]); this.c.fill();
    for (const [i, t] of [[0, 0], [m, 1]] as const) { const r = f(t) / 2; if (r > 0.6) { this.c.beginPath(); this.c.arc(p[i]![0], p[i]![1], r * 0.9, 0, TAU); this.c.fill(); } }
  }
  /** Flat ink, laid by a plate that never quite lines up with the drawing. */
  fill(pts: readonly P[], col: Ink, o: { smooth?: boolean; off?: P } = {}): void { const p = o.smooth === false ? pts : through(pts, true); const [x, y] = o.off ?? [0, 0]; this.c.fillStyle = col; this.trace(p.map((q) => [q[0] + x, q[1] + y] as P)); this.c.fill(); }
  /** Filled and outlined. */
  shape(pts: readonly P[], col: Ink = PAPER, w: Width = 3.2, o: { smooth?: boolean; off?: P; edge?: Ink } = {}): void { this.fill(pts, PAPER, o.smooth === false ? { smooth: false } : {}); if (col !== PAPER) this.fill(pts, col, { ...(o.smooth === false && { smooth: false }), off: o.off ?? [1.5, 1.2] }); if (w) this.stroke(pts, w, o.edge ?? BLACK, { closed: true, ...(o.smooth === false && { smooth: false }) }); }
  within(pts: readonly P[], fn: () => void, smooth = true): void { this.c.save(); this.trace(smooth ? through(pts, true) : pts); this.c.clip(); fn(); this.c.restore(); }

  /** Engraver's shading: lines whose weight follows `shade` (0 none, 1 nearly solid), bending with the form. */
  hatch(pts: readonly P[], shade: (x: number, y: number) => number, o: { angle?: number; gap?: number; bend?: number; col?: Ink; smooth?: boolean } = {}): void {
    const p = o.smooth === false ? pts : through(pts, true); const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2;
    const a = o.angle ?? 0.6, gap = o.gap ?? 5.5, ca = Math.cos(a), sa = Math.sin(a); this.c.save(); this.trace(p); this.c.clip(); this.c.fillStyle = o.col ?? BLACK;
    for (let v = -R; v <= R; v += gap) {
      const s = ++this.n; let L: P[] = [], Q: P[] = []; const done = () => { if (L.length > 1) { this.trace([...L, ...Q.reverse()]); this.c.fill(); } L = []; Q = []; };
      for (let u = -R; u <= R; u += 6) { const b = v + (o.bend ?? 0) * (1 - (u / R) ** 2) * R + (noise(u * 0.02, s) - 0.5) * 3.2; const x = cx + u * ca - b * sa, y = cy + u * sa + b * ca; const k = shade(x, y) + (noise(u * 0.05, s + 9) - 0.5) * 0.22; if (k < 0.06) { done(); continue; } const h = Math.min(gap * 0.46, gap * 0.5 * k); L.push([x + sa * h, y - ca * h]); Q.push([x - sa * h, y + ca * h]); }
      done();
    }
    this.c.restore();
  }
  dots(pts: readonly P[], n: number, r: [number, number], col: Ink = BLACK, dens: (x: number, y: number) => number = () => 1): void {
    const p = through(pts, true), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = ++this.n;
    this.within(pts, () => { this.c.fillStyle = col; for (let i = 0; i < n; i++) { const x = mix(x0, x1, hash(i, s)), y = mix(y0, y1, hash(i, s + 1)); if (hash(i, s + 2) > dens(x, y)) continue; this.c.beginPath(); this.c.arc(x, y, mix(r[0], r[1], hash(i, s + 3)), 0, TAU); this.c.fill(); } });
  }
  dot(x: number, y: number, r: number, col: Ink = BLACK): void { this.c.fillStyle = col; this.trace(through(oval(x, y, r, r * (0.92 + 0.16 * hash(++this.n)), 0, 8), true, 3)); this.c.fill(); }
  /** A limb: a skin of changing thickness along a line, outlined, shaded down one side. */
  limb(pts: readonly P[], w: (t: number) => number, col: Ink = PAPER, lw = 3, shade = 0.55, open = false): P[] {
    const p = through(pts), m = p.length - 1, L: P[] = [], R: P[] = [];
    for (let i = 0; i <= m; i++) { const a = p[Math.max(0, i - 1)]!, b = p[Math.min(m, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = w(i / m) / 2; L.push([p[i]![0] - ((b[1] - a[1]) / l) * h, p[i]![1] + ((b[0] - a[0]) / l) * h]); R.push([p[i]![0] + ((b[1] - a[1]) / l) * h, p[i]![1] - ((b[0] - a[0]) / l) * h]); }
    const e = p[m]!, d = p[m - 1]!, l = Math.hypot(e[0] - d[0], e[1] - d[1]) || 1, r = w(1) / 2, tip: P[] = [-0.6, 0, 0.6].map((k) => [e[0] + ((e[0] - d[0]) / l) * r * (1 - k * k * 0.9) - ((e[1] - d[1]) / l) * -k * r, e[1] + ((e[1] - d[1]) / l) * r * (1 - k * k * 0.9) + ((e[0] - d[0]) / l) * -k * r] as P);
    const poly = [...L, ...tip, ...[...R].reverse()]; this.fill(poly, PAPER, { smooth: false }); if (col !== PAPER) this.fill(poly, col, { smooth: false, off: [1, 1] });
    if (shade) { this.c.save(); this.trace(poly); this.c.clip(); for (let i = 2; i < m; i += 1.1) { const j = Math.floor(i), q = R[j]!, o = L[j]!; const k = shade * (0.55 + 0.6 * noise(i * 0.4, this.n)); this.stroke([q, [mix(q[0], o[0], k), mix(q[1], o[1], k) + 1.5]], taper(1.9, 0.15), BLACK, { smooth: false, steady: true }); } this.c.restore(); }
    if (lw) this.stroke(open ? [...L, ...tip, ...[...R].reverse()].filter((_, i) => i % 2 === 0) : poly.filter((_, i) => i % 2 === 0), lw, BLACK, { closed: !open }); return poly;
  }
}

// ---- lettering: a skeleton alphabet drawn with a broad, unsteady nib --------------
const G: Record<string, number[][]> = { // x,y pairs on a 4 by 6 body; a leading 9 marks straight strokes
  A: [[9, 0, 6, 2.1, 0], [9, 2.1, 0, 4.2, 6], [0.9, 4.1, 2.1, 4.6, 3.3, 4]], B: [[9, 0.3, 0, 0.3, 6], [0.3, 0.1, 2.8, 0.2, 3, 1.7, 2.2, 2.8, 0.3, 2.9], [0.3, 2.9, 3, 3, 3.7, 4.5, 2.7, 5.9, 0.3, 5.9]], C: [[3.8, 1.2, 2.6, 0, 0.8, 0.6, 0.1, 3, 0.8, 5.4, 2.6, 6, 3.9, 4.8]], D: [[9, 0.3, 0, 0.3, 6], [0.3, 0.1, 2.6, 0.4, 4, 3, 2.6, 5.7, 0.3, 5.9]],
  E: [[9, 0.3, 0, 0.3, 6], [9, 0.3, 0.1, 3.4, 0], [9, 0.3, 2.9, 2.6, 2.8], [9, 0.3, 5.9, 3.6, 5.8]], F: [[9, 0.3, 0, 0.3, 6.3], [9, 0.3, 0.1, 3.4, 0], [9, 0.3, 2.9, 2.6, 2.8]], G: [[3.8, 1.2, 2.6, 0, 0.8, 0.6, 0.1, 3, 0.8, 5.4, 2.5, 6, 3.7, 5], [9, 3.7, 6.6, 3.7, 3.3], [9, 2.4, 3.3, 4.3, 3.3]], H: [[9, 0.3, 0, 0.3, 6], [9, 3.7, 0, 3.7, 6], [0.3, 3.1, 2, 2.7, 3.7, 3.1]], I: [[9, 0.5, 0, 0.5, 6]],
  J: [[2.3, 0, 2.4, 4.6, 1.4, 6.4, 0, 5.8]], K: [[9, 0.3, 0, 0.3, 6], [9, 3.5, 0, 0.4, 3.2], [1.2, 2.6, 2.6, 4.4, 4.1, 6.2]], L: [[9, 0.3, 0, 0.3, 6], [0.3, 5.9, 2, 5.7, 3.5, 6]], M: [[9, 0.3, 6, 0.6, 0], [9, 0.6, 0, 2.6, 4], [9, 2.6, 4, 4.6, 0], [9, 4.6, 0, 4.9, 6]], N: [[9, 0.3, 6, 0.3, 0], [9, 0.3, 0, 3.7, 6], [9, 3.7, 6, 3.7, 0]],
  O: [[2.1, 0, 0.5, 1, 0, 3, 0.6, 5.1, 2.1, 6, 3.6, 5.1, 4.2, 3, 3.6, 1, 2.1, 0]], P: [[9, 0.3, 0, 0.3, 6.3], [0.3, 0.1, 2.9, 0.2, 3.5, 1.7, 2.7, 3.2, 0.3, 3.2]], Q: [[2.1, 0, 0.5, 1, 0, 3, 0.6, 5.1, 2.1, 6, 3.6, 5.1, 4.2, 3, 3.6, 1, 2.1, 0], [2.2, 4.4, 3.2, 5.8, 4.8, 6.8]], R: [[9, 0.3, 0, 0.3, 6], [0.3, 0.1, 2.9, 0.2, 3.4, 1.6, 2.6, 3, 0.3, 3], [1.6, 3, 2.8, 4.6, 4.2, 6.3]],
  S: [[3.4, 1.1, 2.3, 0, 0.7, 0.4, 0.5, 1.9, 2, 2.9, 3.6, 4, 3.3, 5.6, 1.6, 6.1, 0.1, 5]], T: [[9, 2, 0.1, 2, 6.2], [0, 0.4, 2, 0, 4, 0.4]], U: [[0.3, 0, 0.3, 4.2, 1, 5.8, 2.4, 6, 3.5, 5, 3.7, 0]], V: [[9, 0, 0, 2.1, 6], [9, 2.1, 6, 4.1, 0]], W: [[9, 0, 0, 1.4, 6], [9, 1.4, 6, 2.8, 1.6], [9, 2.8, 1.6, 4.2, 6], [9, 4.2, 6, 5.6, 0]], X: [[9, 0.1, 0, 3.9, 6], [9, 3.8, 0, 0, 6]], Y: [[9, 0, 0, 2, 3], [9, 4, 0, 1.2, 6.4]], Z: [[9, 0.1, 0.1, 3.8, 0], [9, 3.8, 0, 0.1, 5.9], [0.1, 5.9, 2, 5.7, 3.9, 6]],
  0: [[2, 0, 0.5, 1, 0, 3, 0.6, 5.1, 2, 6, 3.4, 5.1, 4, 3, 3.4, 1, 2, 0]], 1: [[9, 0, 1.2, 1.4, 0], [9, 1.4, 0, 1.4, 6]], 2: [[0.2, 1.4, 1.4, 0, 3.2, 0.8, 3, 2.6, 0.1, 5.9], [0.1, 5.9, 2, 5.6, 3.8, 6]], 3: [[0.2, 0.8, 2, 0, 3.4, 1.2, 1.4, 2.7], [1.4, 2.7, 3.7, 3.6, 3, 5.7, 0.1, 5.6]], 4: [[9, 2.8, 0, 0, 4], [9, 0, 4, 4, 3.9], [9, 2.8, 0, 2.8, 6.4]], 5: [[9, 3.4, 0, 0.6, 0.1], [9, 0.6, 0.1, 0.4, 2.7], [0.4, 2.7, 2.8, 2.3, 3.8, 4.2, 2.4, 6, 0.1, 5.4]], 6: [[3.2, 0.1, 0.8, 2, 0.1, 4.4, 1.6, 6, 3.6, 5, 3.2, 3.1, 0.4, 3.6]], 7: [[9, 0, 0.1, 3.8, 0], [3.8, 0, 2, 3, 1.4, 6.3]], 8: [[1.9, 2.8, 0.5, 1.6, 1.9, 0, 3.3, 1.4, 1.9, 2.8, 0.1, 4.4, 1.9, 6, 3.8, 4.5, 1.9, 2.8]], 9: [[3.4, 2.4, 1.2, 3.2, 0.3, 1.4, 1.8, 0, 3.5, 1.2, 3.2, 4, 1.2, 6.1]],
  '+': [[9, 0, 3.2, 3, 3.1], [9, 1.5, 1.6, 1.5, 4.7]], "'": [[9, 0.6, 0, 0.3, 1.3]], '-': [[0, 3.2, 1, 3, 2.2, 3.2]], '.': [[9, 0.4, 5.7, 0.5, 6]], ',': [[9, 0.6, 5.6, 0.2, 6.9]], '!': [[9, 0.5, 0, 0.6, 4], [9, 0.6, 5.6, 0.65, 6]], ':': [[9, 0.4, 2, 0.5, 2.3], [9, 0.4, 5.4, 0.5, 5.7]], '?': [[0.1, 1.3, 1.5, 0, 3, 1.2, 1.6, 2.9, 1.5, 4.1], [9, 1.4, 5.6, 1.5, 6]],
};
const widthOf = (ch: string): number => (ch === ' ' ? 2.2 : Math.max(...(G[ch] ?? G.I!).flatMap((s) => (s[0] === 9 ? s.slice(1) : s).filter((_, i) => i % 2 === 0))));
const fold = (s: string): [string, boolean][] => [...s.toUpperCase()].map((c) => (c === 'É' ? ['E', true] : c === '’' ? ["'", false] : [c, false]));
export const measure = (s: string, h: number, space = 1.35): number => fold(s).reduce((w, [c]) => w + (widthOf(c) + space) * (h / 6), -space * (h / 6));
/** Letters `h` tall from (x, y), the top left. An O has something in it, looking out. */
export function letter(p: Pen, s: string, x: number, y: number, h: number, o: { col?: Ink; weight?: number; space?: number; jig?: number } = {}): void {
  const k = h / 6, W = (o.weight ?? 0.17) * h, col = o.col ?? BLACK;
  fold(s).forEach(([ch, acute], i) => {
    if (ch !== ' ') {
      const r = (hash(i, s.length) - 0.5) * 0.10 * (o.jig ?? 1), dy = (hash(i, 7) - 0.5) * h * 0.09 * (o.jig ?? 1), w = widthOf(ch) / 2; const T = (a: number, b: number): P => { const u = (a - w) * k, v = (b - 3) * k; return [x + w * k + u * Math.cos(r) - v * Math.sin(r), y + 3 * k + dy + u * Math.sin(r) + v * Math.cos(r)]; };
      for (const s0 of G[ch] ?? G['?']!) { const straight = s0[0] === 9, s1 = straight ? s0.slice(1) : s0, q: P[] = []; for (let j = 0; j < s1.length; j += 2) q.push(T(s1[j]!, s1[j + 1]!)); const d = Math.abs(q[q.length - 1]![1] - q[0]![1]) / (Math.hypot(q[q.length - 1]![0] - q[0]![0], q[q.length - 1]![1] - q[0]![1]) || 1); const f = straight ? 0.42 + 0.72 * d : 0.85; p.stroke(q, (t) => W * f * (0.72 + 0.5 * Math.abs(2 * t - 1) ** 2.5), col, { smooth: !straight }); }
      if (ch === 'O' && h > 26) { const c = T(2.1, 3); p.fill(oval(c[0], c[1], h * 0.10, h * 0.13), col); p.dot(c[0] - h * 0.03, c[1] - h * 0.05, h * 0.028, PAPER); }
      if (acute) p.stroke([T(1.4, -1), T(3, -2.2)], taper(W * 0.8, 0.3), col);
    }
    x += (widthOf(ch) + (o.space ?? 1.35)) * k;
  });
}
