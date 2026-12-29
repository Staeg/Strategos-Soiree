import { at, BLACK, BLOOD, CORAL, GREEN, hash, ink, line, mix, move, noise, oval, PAPER, type Ink, type P, type Pen, swell, taper, through } from './pen.ts';
/** The things this world is made of: eyes, teeth, mouths, hands. Everything else is arranged from them. */
const TAU = Math.PI * 2;

export function eye(p: Pen, x: number, y: number, r: number, o: { open?: number; iris?: Ink; look?: P; lashes?: number; turn?: number; blank?: boolean; lid?: Ink } = {}): void {
  const k = o.open ?? 1, T = (q: P[]): P[] => move(q, x, y, r, o.turn ?? 0); const up: P[] = [[-1.5, 0.12], [-0.8, -0.52 * k], [0, -0.78 * k], [0.8, -0.56 * k], [1.5, -0.05]], lo: P[] = [[1.5, -0.05], [0.7, 0.44 * k], [0, 0.58 * k], [-0.8, 0.4 * k], [-1.5, 0.12]];
  const all = [...up, ...lo.slice(1, -1)]; p.fill(T(oval(0, -0.1, 1.55, 1.0 * Math.max(0.5, k), 0)), o.lid ?? PAPER); p.fill(T(all), PAPER);
  p.within(T(all), () => {
    if (!o.blank) {
      const [lx, ly] = o.look ?? [0, 0], ix = lx * 0.45, iy = ly * 0.2 - 0.08; p.fill(T(oval(ix, iy, 0.66)), o.iris ?? CORAL); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; p.stroke(T([at(ix, iy, 0.3, a), at(ix, iy, 0.62 - 0.12 * hash(i), a)]), taper(r * 0.075, 0.2), BLACK, { smooth: false }); }
      p.stroke(T(oval(ix, iy, 0.66)), r * 0.09, BLACK, { closed: true }); p.fill(T(oval(ix, iy, 0.30)), BLACK); p.fill(T(oval(ix - 0.17, iy - 0.2, 0.12, 0.09)), PAPER);
    }
    for (let i = 0; i < 7; i++) { const a = hash(i, r) * TAU; p.stroke(T([[Math.cos(a) * 1.5, Math.sin(a) * 0.6], [Math.cos(a) * 1.1 + 0.06, Math.sin(a) * 0.42], [Math.cos(a + 0.12) * 0.85, Math.sin(a) * 0.32]]), taper(r * 0.05), CORAL); }
    p.hatch(T(all), (_, b) => (b < y - r * 0.32 * k ? 0.5 : 0), { angle: 1.4 + (o.turn ?? 0), gap: Math.max(3, r * 0.13) });
  });
  p.stroke(T(up), swell(r * 0.26, 0.2)); p.stroke(T(lo), swell(r * 0.13, 0.3));
  p.stroke(T([[-1.3, -0.35 * k - 0.1], [-0.4, -0.92 * k - 0.12], [0.6, -0.86 * k - 0.12], [1.3, -0.38 * k - 0.08]]), swell(r * 0.09, 0.1)); p.stroke(T([[-0.9, 0.62 * k + 0.1], [0, 0.82 * k + 0.1], [0.8, 0.6 * k + 0.1]]), swell(r * 0.06, 0.1));
  for (let i = 0, n = o.lashes ?? 7; i < n; i++) { const t = (i + 0.5) / n, u = mix(-1.25, 1.35, t), v = -0.74 * k * Math.sin(Math.PI * mix(0.12, 0.9, t)) + 0.02; p.stroke(T([[u, v], [u * 1.10 + (t - 0.5) * 0.12, v - 0.22], [u * 1.24 + (t - 0.5) * 0.35, v - 0.42]]), taper(r * 0.13, 0.1)); }
}
/** Shut, with its lashes down. */
export function shutEye(p: Pen, x: number, y: number, r: number, n = 7): void { p.stroke([[x - 1.4 * r, y], [x, y + 0.5 * r], [x + 1.4 * r, y]], swell(r * 0.24, 0.2)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, u = mix(-1.2, 1.2, t); const v = 0.48 * Math.sin(Math.PI * t); p.stroke([[x + u * r, y + v * r], [x + u * 1.12 * r, y + (v + 0.25) * r], [x + u * 1.22 * r, y + (v + 0.4) * r]], taper(r * 0.12)); } p.stroke([[x - 1.1 * r, y - 0.5 * r], [x, y - 0.25 * r], [x + 1.1 * r, y - 0.5 * r]], swell(r * 0.08, 0.1)); }

/** One tooth hanging from (x, y); a negative `h` grows it upwards. */
export function tooth(p: Pen, x: number, y: number, w: number, h: number, o: { kind?: 'incisor' | 'fang' | 'molar'; turn?: number; crack?: boolean; gold?: boolean; lw?: number } = {}): void {
  const s = Math.sign(h), H = Math.abs(h), k = o.kind ?? 'incisor'; const T = (q: P[]): P[] => move(q.map(([a, b]) => [a * w, b * H * s] as P), x, y, 1, o.turn ?? 0);
  const q: P[] = k === 'fang' ? [[-0.5, 0], [-0.46, 0.35], [-0.2, 0.75], [0.04, 1], [0.24, 0.72], [0.47, 0.35], [0.5, 0]] : k === 'molar' ? [[-0.48, 0], [-0.54, 0.4], [-0.5, 0.82], [-0.3, 1], [-0.1, 0.9], [0.08, 0.98], [0.3, 1], [0.5, 0.84], [0.55, 0.4], [0.48, 0]] : [[-0.42, 0], [-0.5, 0.5], [-0.47, 0.9], [-0.2, 1.0], [0.2, 0.98], [0.47, 0.9], [0.5, 0.5], [0.42, 0]];
  const t = T(q); p.fill(t, PAPER); if (o.gold) p.fill(t, GREEN, { off: [1, 1] }); const cs = Math.cos(o.turn ?? 0), sn = Math.sin(o.turn ?? 0);
  p.hatch(t, (a, b) => { const u = ((a - x) * cs + (b - y) * sn) / w, v = (-(a - x) * sn + (b - y) * cs) / H * s; return Math.max(0, u * 1.5 - 0.06) * 0.8 + 0.5 * Math.max(0, 0.22 - v); }, { angle: 0.12 + (o.turn ?? 0), gap: Math.max(3.2, w * 0.09) });
  p.stroke(t, o.lw ?? Math.max(2, w * 0.07), BLACK, { closed: true }); if (o.crack) p.stroke(T([[0.1, 1], [0.02, 0.8], [0.14, 0.66], [0.0, 0.5], [0.08, 0.4]]), taper(w * 0.05), BLACK, { smooth: false });
}

/** Lips, teeth and what is behind them. */
export function mouth(p: Pen, x: number, y: number, w: number, h: number, o: { teeth?: number; tongue?: boolean; lip?: Ink; turn?: number; deep?: boolean; fang?: boolean; lips?: number } = {}): void {
  const T = (q: P[]): P[] => move(q.map(([a, b]) => [a * w, b * h] as P), x, y, 1, o.turn ?? 0), L = o.lips ?? 0.24;
  const inn: P[] = [[-0.94, 0], [-0.6, -0.62], [-0.16, -0.80], [0, -0.70], [0.16, -0.80], [0.6, -0.62], [0.94, 0], [0.55, 0.66], [0, 0.86], [-0.55, 0.66]]; const m = Math.min(1, w / h);
  const out: P[] = [[-1.16, -0.02], [-0.66, -0.86 - L * 0.5], [-0.2, -1.05 - L], [0, -0.90 - L], [0.2, -1.05 - L], [0.66, -0.86 - L * 0.5], [1.16, -0.02], [0.66, 0.86 + L], [0, 1.08 + L * 1.3], [-0.66, 0.86 + L]];
  p.shape(T(out), o.lip ?? CORAL, Math.max(2.4, w * 0.035)); p.hatch(T(out), (a, b) => { const u = (a - x) / w, v = (b - y) / h; return 0.26 + 0.5 * Math.max(0, Math.abs(v) - 0.95) + 0.35 * Math.abs(u) ** 3; }, { angle: Math.PI / 2 + (o.turn ?? 0), gap: Math.max(4, w * 0.06), bend: 0.05 }); p.fill(T([[-0.5, 1.02 + L * 0.6], [-0.1, 1.1 + L * 0.8], [0.12, 1.08 + L * 0.7], [-0.1, 1.0 + L * 0.5]]), PAPER);
  p.fill(T(inn), BLACK);
  p.within(T(inn), () => {
    if (o.deep) for (let i = 1; i < 6; i++) p.stroke(T(oval(0, 0.1, 0.8 - i * 0.13, 0.62 - i * 0.1)), Math.max(1.4, w * 0.018), i % 2 ? CORAL : PAPER, { closed: true });
    if (o.tongue) { const t = T([[-0.5, 0.95], [-0.42, 0.35], [-0.12, 0.16], [0, 0.25], [0.12, 0.16], [0.42, 0.35], [0.5, 0.95]]); p.shape(t, CORAL, Math.max(2, w * 0.03)); p.stroke(T([[0, 0.28], [0.01, 0.6], [0, 0.9]]), taper(w * 0.05)); p.dots(t, 26, [w * 0.008, w * 0.018]); }
    const n = o.teeth ?? 8; for (let i = 0; i < n; i++) { const u = mix(-0.84, 0.84, (i + 0.5) / n), c = 1 - u * u * 0.75, tw = (1.72 / n) * w; const f = o.fang && (i === 1 || i === n - 2); const a = T([[u, -0.86 * Math.sqrt(1 - u * u * 0.9)]])[0]!; tooth(p, a[0], a[1], tw * 0.96, h * (0.30 + 0.2 * c) * (f ? 1.5 : 1) * (0.9 + 0.2 * hash(i, w)) * m ** 0.3, { kind: f ? 'fang' : 'incisor', turn: o.turn ?? 0, gold: hash(i, w + 3) > 0.9, lw: Math.max(1.4, w * 0.02) }); if (i % 1 === 0) { const b = T([[u, 0.93 * Math.sqrt(1 - u * u * 0.9)]])[0]!; tooth(p, b[0], b[1], tw * 0.9, -h * (0.20 + 0.12 * c) * (0.9 + 0.25 * hash(i, w + 1)), { turn: o.turn ?? 0, lw: Math.max(1.4, w * 0.02) }); } }
  });
  p.stroke(T(inn), Math.max(2, w * 0.03), BLACK, { closed: true });
}
export function lipsShut(p: Pen, x: number, y: number, w: number, lip: Ink = CORAL): void { const T = (q: P[]): P[] => move(q, x, y, w); const o: P[] = [[-1, 0], [-0.5, -0.24], [-0.14, -0.36], [0, -0.28], [0.14, -0.36], [0.5, -0.24], [1, 0], [0.5, 0.32], [0, 0.42], [-0.5, 0.32]]; p.shape(T(o), lip, Math.max(2, w * 0.05)); p.hatch(T(o), (_, b) => 0.24 + 0.4 * Math.abs(b - y) / w, { angle: 1.57, gap: Math.max(3.4, w * 0.08) }); p.stroke(T([[-1.02, -0.02], [-0.4, 0.02], [0, -0.04], [0.4, 0.02], [1.02, -0.02]]), swell(w * 0.10, 0.2)); }

/** A hand from the wrist at (x, y), reaching up the page. `curl` bends each finger; joints are where they should not be. */
export function hand(p: Pen, x: number, y: number, s: number, o: { turn?: number; curl?: readonly number[]; spread?: number; thumb?: number; col?: Ink; flip?: boolean; nail?: Ink; long?: number; shade?: number; lw?: number; eye?: boolean } = {}): P[] {
  const f = o.flip ? -1 : 1, col = o.col ?? PAPER, lw = o.lw ?? Math.max(1.8, s * 0.045), T = (q: P[]): P[] => move(q.map(([a, b]) => [a * f, b] as P), x, y, s, o.turn ?? 0); const sp = o.spread ?? 1, tips: P[] = [], nail = o.nail ?? BLACK, dark = col === BLACK;
  const finger = (b: P, a0: number, L: number, w: number, c: number) => {
    const q: P[] = [b]; let a = a0, [u, v] = b; for (const l of [0.42, 0.34, 0.28]) { u += Math.sin(a) * L * l; v -= Math.cos(a) * L * l; q.push([u, v]); a += c; } const t = T(q); p.limb(t, (k) => s * w * (1 - 0.35 * k + 0.13 * Math.max(0, Math.cos(k * 3 * TAU - 0.4))), col, dark ? 0 : lw, dark ? 0 : (o.shade ?? 0.35)); const tip = t[3]!, pr = t[2]!; const an = Math.atan2(tip[1] - pr[1], tip[0] - pr[0]);
    if (dark) p.stroke(t, (k) => s * 0.02 * (1 - k), PAPER); else for (const k of [1, 2]) { const j = t[k]!; p.stroke([at(j[0], j[1], s * w * 0.42, an + 1.5), at(j[0], j[1], s * w * 0.1, an + 1.2), at(j[0], j[1], s * w * 0.42, an - 1.5)], swell(lw * 0.8, 0.2)); }
    const nq = move([[-0.10, -0.55], [0.35, -0.42], [1.35, 0], [0.35, 0.42], [-0.10, 0.55]], tip[0], tip[1], s * w * 0.62, an); p.fill(nq, nail); if (nail !== BLACK) p.stroke(nq, lw * 0.6, BLACK, { closed: true }); tips.push(at(tip[0], tip[1], s * w * 0.8, an));
  };
  const c = o.curl ?? [0.12, 0.08, 0.1, 0.16], l = o.long ?? 1;
  finger([0.24, -0.62], 0.24 * sp + 0.02, 0.86 * l, 0.17, c[0]!); finger([0.08, -0.70], 0.05 * sp, 0.98 * l, 0.175, c[1]!); finger([-0.09, -0.69], -0.13 * sp, 0.92 * l, 0.165, c[2]!); finger([-0.25, -0.60], -0.34 * sp, 0.72 * l, 0.14, c[3]!);
  const palm = T([[-0.20, 0.12], [-0.24, -0.12], [-0.34, -0.42], [-0.32, -0.64], [-0.16, -0.76], [0.06, -0.78], [0.26, -0.72], [0.34, -0.50], [0.28, -0.20], [0.20, 0.0], [0.19, 0.12]]); p.fill(palm, PAPER); if (col !== PAPER) p.fill(palm, col, dark ? {} : { off: [1, 1] });
  finger([0.24, -0.24], 0.95 + (o.thumb ?? 0), 0.66 * l, 0.185, -0.28);
  if (!dark) { p.within(palm, () => p.hatch(palm, (a, b) => { const [q] = move([[a, b]], 0, 0); return 0.30 + 0.35 * noise(q![0] * 0.03, q![1] * 0.03); }, { angle: 1.1 + (o.turn ?? 0), gap: Math.max(3.4, s * 0.07) })); p.stroke(T([[-0.20, 0.12], [-0.24, -0.12], [-0.34, -0.42], [-0.33, -0.62]]), swell(lw * 1.1, 0.4)); p.stroke(T([[0.32, -0.62], [0.33, -0.46]]), lw); p.stroke(T([[0.19, 0.12], [0.20, 0], [0.26, -0.14]]), swell(lw, 0.4)); p.stroke(T([[-0.2, -0.5], [0, -0.42], [0.2, -0.5]]), swell(lw * 0.7, 0.1)); p.stroke(T([[0.12, -0.58], [0.06, -0.3], [0.1, -0.08]]), swell(lw * 0.7, 0.1)); }
  if (o.eye) { const e = T([[0.01, -0.40]])[0]!; eye(p, e[0], e[1], s * 0.17, { lashes: 5, turn: (o.turn ?? 0), look: [0, 0] }); }
  return tips;
}

/** A closed fist with one finger out, accusing whatever is above it. */
export function pointing(p: Pen, x: number, y: number, s: number, turn: number, col: Ink = PAPER): void {
  const T = (q: P[]): P[] => move(q, x, y, s, turn), lw = Math.max(2, s * 0.06); p.limb(T([[0.16, -0.5], [0.2, -0.95], [0.15, -1.42]]), (t) => s * 0.24 * (1 - 0.35 * t), col, lw, 0.25); p.shape(T([[-0.24, 0.1], [-0.36, -0.22], [-0.38, -0.58], [-0.2, -0.7], [0.3, -0.62], [0.36, -0.3], [0.22, 0.1]]), col, lw);
  for (let i = 0; i < 3; i++) p.stroke(T([[-0.34 + i * 0.17, -0.62], [-0.26 + i * 0.17, -0.4], [-0.33 + i * 0.17, -0.26]]), swell(lw, 0.3)); p.limb(T([[0.3, -0.16], [0.1, -0.34], [-0.12, -0.3]]), () => s * 0.19, col, lw, 0); p.fill(T([[0.08, -1.32], [0.22, -1.32], [0.17, -1.62]]), BLACK);
}
/** Wax: a sheet that has run. Returns its lower edge. */
export function drips(x0: number, x1: number, y: number, depth: number, n: number, seed = 1): P[] { const q: P[] = []; for (let i = 0; i <= n; i++) { const t = i / n, x = mix(x0, x1, t), w = (x1 - x0) / n; q.push([x, y + 4 * hash(i, seed)]); if (i < n) { const d = depth * (0.35 + 0.65 * hash(i, seed + 5)); q.push([x + w * 0.24, y + d * 0.72], [x + w * 0.42, y + d], [x + w * 0.60, y + d * 0.76]); } } return q; }
export function candle(p: Pen, x: number, y: number, w: number, h: number, seed = 1): void {
  const d = drips(x + w / 2, x - w / 2, y - h * 0.78, h * 0.4, 3, seed); const b: P[] = [[x - w / 2, y], [x - w * 0.46, y - h * 0.6], [x - w * 0.5, y - h], [x, y - h * 1.04], [x + w * 0.5, y - h], [x + w * 0.46, y - h * 0.6], [x + w / 2, y]]; p.shape(b, PAPER, Math.max(1.8, w * 0.09)); p.hatch(b, (a) => ((a - x) / w) * 1.3 + 0.1, { angle: 0.1, gap: 4 }); p.shape([[x - w * 0.56, y - h * 1.0], [x, y - h * 1.06], [x + w * 0.56, y - h * 1.0], ...d.slice(1, -1)], PAPER, Math.max(1.8, w * 0.08));
  p.stroke([[x, y - h * 1.03], [x + 1, y - h * 1.03 - w * 0.35]], w * 0.09); flameAt(p, x, y - h * 1.03 - w * 0.25, w * 0.42, w * 1.7);
}
export function flameAt(p: Pen, x: number, y: number, r: number, h: number, col: Ink = CORAL): void { const q: P[] = [[x, y], [x - r, y - h * 0.24], [x - r * 0.72, y - h * 0.52], [x - r * 0.1, y - h * 0.76], [x + r * 0.2, y - h], [x + r * 0.5, y - h * 0.66], [x + r, y - h * 0.32], [x + r * 0.7, y - h * 0.08]]; p.shape(q, col, Math.max(1.6, r * 0.14)); p.fill([[x, y - h * 0.04], [x - r * 0.5, y - h * 0.22], [x - r * 0.1, y - h * 0.5], [x + r * 0.25, y - h * 0.62], [x + r * 0.55, y - h * 0.26]], PAPER); p.fill([[x, y - h * 0.04], [x - r * 0.5, y - h * 0.22], [x - r * 0.1, y - h * 0.5], [x + r * 0.25, y - h * 0.62], [x + r * 0.55, y - h * 0.26]], GREEN); }
export function keyhole(p: Pen, x: number, y: number, s: number, col: Ink = BLACK): void { p.fill([...oval(x, y - s * 0.32, s * 0.42, s * 0.42, 0, 14).slice(3).concat(oval(x, y - s * 0.32, s * 0.42, s * 0.42, 0, 14).slice(0, 3))], col); p.fill([[x - s * 0.14, y - s * 0.1], [x - s * 0.36, y + s * 0.8], [x + s * 0.36, y + s * 0.8], [x + s * 0.14, y - s * 0.1]], col, { smooth: false }); }
export { line, through, BLOOD };
