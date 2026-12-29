import { at, BLACK, CORAL, flip, GREEN, hash, ink, letter, measure, mix, move, oval, PAPER, RUST, swell, taper, through, type P, type Pen } from './pen.ts';
import { candle, drips, eye, flameAt, hand, keyhole, shutEye } from './motifs.ts';
import { gramophone, LAND, type Art } from './land.ts';
import { abacus } from './cast/abacus.ts';
import { ghast } from './cast/ghast.ts';
import { effects } from './cast/effects.ts';
import { gnomon } from './cast/gnomon.ts';
import { halyard } from './cast/halyard.ts';
import { lacuna } from './cast/lacuna.ts';
import { scrimshander } from './cast/scrimshander.ts';
import { tenor } from './cast/tenor.ts';
import { vespertine } from './cast/vespertine.ts';
/** Everybody who was invited, in pieces, and everything they throw. */
const TAU = Math.PI * 2, tint = (k: number, r = 0, g = 0) => ink(k, r, g);

// ---- The Duchess: a moth that married a candle ---------------------------------------
const wing: P[] = [[0, -30], [60, -120], [170, -250], [290, -330], [372, -318], [388, -240], [360, -150], [330, -92], [352, -30], [352, 70], [318, 168], [250, 226], [170, 214], [96, 140], [40, 60]];
const duchess: Record<string, Art> = {
  wing: [[-30, -360, 420, 260], (p) => {
    p.shape(wing, tint(0, 0, 0.55), 5, { off: [4, 3] });
    p.within(wing, () => {
      for (let i = 0; i < 9; i++) { const k = 1 - i * 0.085; if (i % 2 === 0) p.fill(move(wing, 0, 0, k), i % 4 === 0 ? BLACK : tint(0, 0, 0.9)); else p.fill(move(wing, 0, 0, k), i % 4 === 1 ? PAPER : tint(0, 0.85, 0)); if (i > 4) break; }
      const inn = move(wing, 0, 0, 0.60); p.fill(inn, tint(0, 0, 0.35)); p.hatch(inn, (x, y) => 0.75 - Math.hypot(x, y) / 330, { angle: -0.9, gap: 6 });
      for (let i = 0; i < 13; i++) { const a = mix(-1.05, 1.02, i / 12), L = 395; p.stroke([[8, -10], at(0, 0, L * 0.4, a + 0.06), at(0, 0, L * 0.7, a), at(0, 0, L, a - 0.03)], taper(7, 0.25)); }
      for (let i = 0; i < 26; i++) { const a = mix(-1.1, 1.05, i / 25), r = 300 + 40 * Math.sin(a * 5); const [x, y] = at(0, 0, r, a); p.dot(x, y, 5.5, PAPER); }
    });
    for (const [x, y, r] of [[262, -222, 56], [232, 118, 42]] as const) { p.fill(oval(x, y, r * 1.5, r * 1.35), BLACK); p.stroke(oval(x, y, r * 1.36, r * 1.22), r * 0.09, GREEN, { closed: true }); p.fill(oval(x, y, r * 1.18, r * 1.05), CORAL); eye(p, x, y, r * 0.62, { iris: GREEN, look: [-0.4, 0.1], lashes: 0, turn: x > 240 ? -0.5 : 0.35 }); for (let i = 0; i < 24; i++) p.stroke([at(x, y, r * 1.38, (i / 24) * TAU), at(x, y, r * 1.62, (i / 24) * TAU + 0.05)], taper(5), BLACK); }
    p.stroke(wing, 6, BLACK, { closed: true }); for (let i = 0; i < 70; i++) { const q = wing[4 + Math.floor((i / 70) * 9)]!, r = wing[5 + Math.floor((i / 70) * 9)]!, t = ((i / 70) * 9) % 1; const x = mix(q[0], r[0], t), y = mix(q[1], r[1], t), a = Math.atan2(y, x); p.stroke([[x, y], at(x, y, 11 + 8 * hash(i), a + (hash(i, 2) - 0.5) * 0.5)], taper(3.6)); }
  }],
  skirt: [[-194, -334, 194, 62], (p) => {
    const b: P[] = [[-46, -318], [-62, -250], [-104, -150], [-150, -50], [-172, 8], [-90, 22], [0, 26], [90, 22], [172, 8], [150, -50], [104, -150], [62, -250], [46, -318], [0, -326]]; p.shape(b, PAPER, 5);
    const w = (y: number) => { const t = (y + 318) / 326; return 46 + 126 * t ** 1.12; };
    for (let j = 5; j >= 0; j--) { const y = -318 + j * 54, y1 = y + 74, a = w(y + 6), c = w(y1 - 14); const d = drips(c, -c, y1 - 16, 34, 7 + j, j * 3 + 1); const q: P[] = [[-a, y], [0, y - 7], [a, y], ...d]; const col = j % 2 ? PAPER : tint(0, 0, 0.92); p.shape(q, col, 3.6, { smooth: true }); p.hatch(q, (x, yy) => Math.max(0, x / w(yy)) ** 2 * 0.85 + 0.12 + 0.4 * Math.max(0, 1 - (yy - y) / 16), { angle: 1.45, gap: 6 }); for (let i = 0; i < 5 + j; i++) { const x = mix(-c * 0.8, c * 0.8, (i + 0.5) / (5 + j)); if (j % 2) shutEye(p, x, y + 34, 9, 5); else keyhole(p, x, y + 33, 10); } }
    const s: P[] = [[-20, -322], [-34, -160], [-40, 16], [40, 16], [34, -160], [20, -322]]; p.shape(s, BLACK, 3); p.within(s, () => { for (let i = 0; i < 13; i++) { const t = i / 12, y = 12 - 236 * t, w = mix(34, 14, t); p.fill([[-w, y], [w, y], [w * 0.94, y - 9], [-w * 0.94, y - 9]], i % 4 === 2 ? GREEN : PAPER, { smooth: false }); } p.fill([[-12, -226], [-12, -262], [0, -276], [12, -262], [12, -226]], CORAL); p.dot(6, -244, 2.6, BLACK); p.dot(-9, -296, 2, PAPER); p.dot(8, -304, 2.6, GREEN); }); p.stroke([[-20, -320], [-34, -160], [-40, 16]], 5, CORAL); p.stroke([[20, -320], [34, -160], [40, 16]], 5, CORAL);
  }],
  /** She walks on these. */
  footA: [[-64, -30, 64, 124], (p) => { p.stroke([[0, -26], [-16, 22], [6, 62], [2, 100]], taper(15, 0.3)); p.stroke([[-3, -16], [-17, 20], [2, 58]], taper(4, 0.2), PAPER); p.dot(-15, 22, 9, CORAL); p.dot(5, 62, 6, GREEN); for (const s of [-1, 1]) p.stroke([[2, 96], [2 + s * 9, 110], [2 + s * 20, 106]], taper(7)); }],
  footB: [[-64, -30, 64, 124], (p) => { p.stroke([[0, -26], [18, 16], [-4, 58], [2, 100]], taper(15, 0.3)); p.stroke([[3, -16], [18, 16], [0, 54]], taper(4, 0.2), PAPER); p.dot(17, 17, 9, GREEN); p.dot(-3, 58, 6, CORAL); for (const s of [-1, 1]) p.stroke([[2, 96], [2 + s * 9, 110], [2 + s * 20, 106]], taper(7)); }],
  torso: [[-90, -190, 90, 20], (p) => {
    const b: P[] = [[-44, 6], [-38, -40], [-54, -92], [-72, -140], [-60, -172], [0, -182], [60, -172], [72, -140], [54, -92], [38, -40], [44, 6], [0, 14]]; p.shape(b, BLACK, 4);
    for (let i = 0; i < 6; i++) { const y = -152 + i * 26, w = [58, 52, 44, 37, 33, 34][i]!; for (const s of [-1, 1]) p.stroke([[s * 5, y + 10], [s * w * 0.55, y - 5], [s * w, y + 7]], swell(12 - i, 0.5, 0.4), PAPER); }
    p.stroke([[0, -168], [1, -80], [0, 4]], 8, PAPER); for (let i = 0; i < 10; i++) p.stroke([[-5, -158 + i * 16], [5, -158 + i * 16]], 2.4); p.shape([[-47, 4], [0, -8], [47, 4], [46, 18], [0, 10], [-46, 18]], CORAL, 3); p.shape(oval(0, 4, 13, 15), GREEN, 3); keyhole(p, 0, 4, 9);
  }],
  /** A ruff folded out of somebody else's letters. */
  ruff: [[-170, -150, 170, 62], (p) => {
    const n = 21; for (let ring = 0; ring < 2; ring++) for (let i = 0; i < n; i++) { const a = mix(-0.26, Math.PI + 0.26, (i + 0.5) / n) + Math.PI, w = 0.088, R = ring ? 92 : 144, I = 22; const T = (r: number, d: number): P => at(0, 6, r, a + d); const q: P[] = [T(I, -w), T(R - 12, -w), T(R, -w * 0.5), T(R + 4, 0), T(R, w * 0.5), T(R - 12, w), T(I, w)]; p.shape(q, (i + ring) % 3 === 0 ? GREEN : PAPER, 3, { smooth: false }); p.fill([T(I, 0), T(R - 4, 0), T(R - 12, w), T(I, w)], tint(0.42), { smooth: false }); if (!ring) { p.fill([T(R - 30, -0.03), T(R - 22, 0), T(R - 30, 0.03), T(R - 40, 0)], i % 2 ? CORAL : BLACK, { smooth: false }); p.dot(...T(R + 6, 0), 4.5, i % 2 ? BLACK : CORAL); } }
    p.stroke(Array.from({ length: 12 }, (_, i) => at(0, 6, 26, mix(-0.2, Math.PI + 0.2, i / 11) + Math.PI)), 12, CORAL);
  }],
  ruffFront: [[-90, -20, 90, 60], (p) => { for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9, x = mix(-62, 62, t), y = 2 + 14 * Math.sin(Math.PI * t), a = (0.5 - t) * -0.8; const T = (q: P[]) => move(q, x, y, 1, a); p.shape(T([[-9, 0], [-10, 20], [0, 30], [10, 20], [9, 0]]), i % 3 === 1 ? GREEN : PAPER, 2.8, { smooth: false }); p.fill(T([[0, 0], [0, 28], [10, 20], [9, 0]]), tint(0.42), { smooth: false }); } p.stroke([[-70, 0], [0, 17], [70, 0]], swell(9, 0.5), CORAL); p.stroke([[-70, 0], [0, 17], [70, 0]].map(([x, y]) => [x!, y! - 5] as P), swell(3, 0.4)); }],
  /** Nobody home: an egg, a keyhole, a crack. */
  head: [[-84, -232, 84, 26], (p) => {
    p.limb([[0, 20], [0, -26]], () => 32, PAPER, 3.4); const f: P[] = [[0, 0], [-32, -16], [-54, -62], [-56, -110], [-38, -150], [0, -166], [38, -150], [56, -110], [54, -62], [32, -16]]; p.shape(f, PAPER, 4.6); p.hatch(f, (x, y) => Math.max(0, (x - 12) / 52) * 0.95 + Math.max(0, (y + 34) / 60), { angle: 0.7, gap: 5.2, bend: 0.12 });
    p.fill(oval(-33, -58, 12, 9), CORAL); p.fill(oval(33, -58, 12, 9), CORAL); keyhole(p, 0, -84, 34); p.stroke(oval(0, -95, 20, 20), 2.6, BLACK, { closed: true });
    p.stroke([[0, -48], [1, -34], [-2, -22]], taper(6), CORAL); p.stroke([[-38, -146], [-26, -128], [-34, -116], [-20, -104]], taper(4), BLACK, { smooth: false }); p.stroke([[-26, -128], [-14, -132]], taper(3), BLACK, { smooth: false });
    const d = drips(52, -52, -138, 40, 6, 9); p.shape([[-50, -136], [-36, -162], [0, -176], [36, -162], [50, -136], ...d], tint(0, 0, 0.9), 4); p.hatch([[-50, -136], [-36, -162], [0, -176], [36, -162], [50, -136], ...d], (x) => x / 60 + 0.12, { angle: 1.4, gap: 5 });
    for (const [x, h, s] of [[-34, 30, 2], [34, 26, 4]] as const) { candle(p, x, -150, 14, h, s); }
    p.shape([[-13, -168], [-12, -180], [0, -184], [12, -180], [13, -168]], PAPER, 3);
  }],
  flame: [[-90, -250, 90, 20], (p) => { const q: P[] = [[0, 8], [-46, -18], [-68, -70], [-52, -122], [-22, -158], [-14, -206], [10, -240], [16, -190], [40, -150], [66, -104], [66, -46], [40, -6]]; p.shape(q, CORAL, 5); for (let i = 0; i < 9; i++) { const a = mix(-2.7, -0.4, i / 8); p.stroke([at(0, -72, 46, a), at(2, -86, 62, a), at(4, -104, 74, a)], taper(6), RUST); } p.fill(oval(0, -70, 46, 38), GREEN); }],
  flameEye: [[-70, -60, 70, 50], (p) => { eye(p, 0, 0, 30, { blank: true, lashes: 9, lid: GREEN }); }],
  iris: [[-26, -26, 26, 26], (p) => { p.fill(oval(0, 0, 19), CORAL); for (let i = 0; i < 22; i++) p.stroke([at(0, 0, 8, (i / 22) * TAU), at(0, 0, 18, (i / 22) * TAU)], taper(2.2, 0.3), BLACK, { smooth: false }); p.stroke(oval(0, 0, 19), 3, BLACK, { closed: true }); p.fill([[0, -13], [5, 0], [0, 13], [-5, 0]], BLACK); p.fill(oval(-6, -7, 3.6, 2.8), PAPER); }],
  armUp: [[-30, -20, 30, 170], (p) => { const q: P[] = [[0, 0], [6, 60], [0, 146]]; p.shape([[-22, -6], [-28, 26], [-16, 56], [16, 56], [28, 26], [22, -6], [0, -14]], tint(0, 0, 0.92), 4); p.limb(q.slice(1), (t) => 21 - 4 * t, BLACK, 0, 0); for (const y of [2, 20, 38]) p.stroke([[-22, y], [0, y + 9], [22, y]], swell(4, 0.4)); p.stroke([[-15, 56], [0, 62], [15, 56]], 7, CORAL); p.stroke([[-5, 70], [-3, 104], [-6, 138]], swell(2.6, 0.1), PAPER); p.dot(0, 146, 10); }],
  armLow: [[-74, -14, 74, 256], (p) => { p.limb([[0, 0], [-4, 60], [0, 128]], (t) => 19 - 6 * t, BLACK, 0, 0); p.stroke([[-5, 8], [-8, 60], [-4, 120]], swell(2.4, 0.1), PAPER); p.stroke([[-11, 112], [0, 117], [11, 112]], 5, CORAL); hand(p, 0, 126, 64, { turn: Math.PI, col: BLACK, nail: CORAL, curl: [0.2, 0.05, -0.06, -0.15], spread: 1.2, long: 1.25 }); }],
  armGrip: [[-60, -14, 60, 200], (p) => { p.limb([[0, 0], [5, 60], [0, 128]], (t) => 19 - 6 * t, BLACK, 0, 0); p.stroke([[-5, 8], [0, 60], [-4, 120]], swell(2.4, 0.1), PAPER); p.stroke([[-11, 112], [0, 117], [11, 112]], 5, CORAL); hand(p, 0, 126, 54, { turn: Math.PI, col: BLACK, nail: CORAL, curl: [1.15, 1.2, 1.25, 1.2], spread: 0.6 }); }],
  /** The snuffer: a bell that has seen things. */
  snuffer: [[-110, -330, 110, 250], (p) => {
    p.stroke([[0, 240], [3, 60], [-2, -120], [0, -250]], 13); p.stroke([[-2, 236], [1, 60], [-4, -120], [-2, -248]], 2.6, PAPER); for (const y of [220, 120, 20, -90, -200]) { p.shape(oval(0, y, 12, 8), CORAL, 2.6); }
    p.stroke([[0, -246], [-6, -296], [-50, -316], [-84, -288], [-78, -256]], 11); p.stroke([[0, -250], [18, -280], [6, -306], [-10, -292], [-2, -280]], taper(8, 0.3)); const b: P[] = [[-78, -262], [-96, -240], [-108, -196], [-122 + 14, -164], [-78, -156], [-46, -164], [-50, -196], [-62, -240]];
    p.shape(b, GREEN, 4); p.hatch(b, (x) => (x + 80) / 40 + 0.15, { angle: 1.3, gap: 5 }); p.stroke([[-106, -190], [-78, -182], [-50, -190]], 4); p.shape(oval(-78, -160, 31, 9), BLACK, 3); eye(p, -78, -212, 11, { iris: CORAL, lashes: 0 });
    p.stroke([[-78, -158], [-76, -132]], 4); p.shape(oval(-76, -122, 13, 14), CORAL, 3.4); p.dot(-80, -126, 3, PAPER);
  }],
};

// ---- The Reliquary: a cabinet with an eclipse in it --------------------------------------
const gable: P[] = [[-132, 0], [-132, -300], [-66, -372], [0, -430], [66, -372], [132, -300], [132, 0]];
const doorShape: P[] = [[0, 0], [0, -298], [64, -366], [130, -424], [130, 0]];
/** A door key, bow at the origin, bit at the far end. */
export const doorKey = (p: Pen, x: number, y: number, s: number, a: number, col: string, kind = 0): void => { const T = (q: P[]) => move(q, x, y, s, a); p.fill(T([[0.2, -0.13], [1.7, -0.13], [1.7, 0.13], [0.2, 0.13]]), BLACK, { smooth: false }); for (let i = 0; i < 2 + (kind % 2); i++) p.fill(T([[1.68 - i * 0.26, 0], [1.68 - i * 0.26, 0.56 - 0.12 * ((i + kind) % 2)], [1.52 - i * 0.26, 0.56 - 0.12 * ((i + kind) % 2)], [1.52 - i * 0.26, 0]]), BLACK, { smooth: false }); p.stroke(T([[0.3, 0], [1.6, 0]]), s * 0.10, col); if (kind % 3 === 2) for (const [u, v] of [[-0.1, -0.24], [-0.1, 0.24], [-0.42, 0]]) p.stroke(T(oval(u!, v!, 0.24)), s * 0.14, BLACK, { closed: true }); else { p.shape(T(oval(0, 0, 0.42, 0.40)), col, s * 0.10); p.fill(T(oval(0, 0, 0.2)), BLACK); } };
const reliquary: Record<string, Art> = {
  shrine: [[-176, -500, 176, 46], (p) => {
    p.shape(gable, PAPER, 6, { smooth: false }); p.hatch(gable, () => 0.4, { angle: 1.57, gap: 7, smooth: false }); const inn: P[] = move(gable, 0, -14, 0.88); p.fill(inn, BLACK, { smooth: false });
    p.within(inn, () => { for (let i = 0; i < 40; i++) p.stroke([[0, -230], at(0, -230, 330, (i / 40) * TAU)], (t) => 1 + 6 * t, i % 2 ? CORAL : tint(0.7, 1)); p.fill(oval(0, -230, 74, 96), BLACK); for (let i = 0; i < 34; i++) p.dot(mix(-110, 110, hash(i, 3)), mix(-380, -20, hash(i, 4)), 1.6 + 2.4 * hash(i, 5), PAPER); }, false);
    p.stroke(inn, 5, GREEN, { closed: true, smooth: false }); p.shape([[-160, -286], [-132, -318], [0, -452], [132, -318], [160, -286], [140, -280], [0, -418], [-140, -280]], GREEN, 5, { smooth: false }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const t = (i + 0.4) / 4; candle(p, s * mix(146, 14, t), mix(-300, -434, t), 13, 24 + 8 * hash(i, s + 3), i); }
    p.shape([[-150, 0], [150, 0], [160, 20], [150, 34], [-150, 34], [-160, 20]], BLACK, 5); for (let i = 0; i < 17; i++) { const x = -142 + i * 16.8; p.shape([[x, 5], [x + 14, 5], [x + 14, 30], [x, 30]], PAPER, 1.8, { smooth: false }); if (i % 7 !== 2 && i % 7 !== 6 && i < 16) p.fill([[x + 10, 4], [x + 20, 4], [x + 20, 20], [x + 10, 20]], BLACK, { smooth: false }); }
    keyhole(p, 0, -384, 17, BLACK); p.stroke(oval(0, -389, 14, 15), 3, CORAL, { closed: true });
  }],
  doorOut: [[-10, -440, 144, 12], (p) => { p.shape(doorShape, GREEN, 5, { smooth: false }); p.hatch(doorShape, (x) => 0.3 + 0.35 * (x / 128), { angle: 1.57, gap: 7, smooth: false }); for (const y of [-40, -160, -280]) { p.stroke([[2, y], [40, y - 8], [74, y + 4], [104, y - 6]], taper(12, 0.3)); for (const x of [16, 46, 76]) p.dot(x, y - 2, 2.6, PAPER); } p.shape(oval(104, -150, 14, 16), PAPER, 3.4); keyhole(p, 104, -150, 10); for (let i = 0; i < 3; i++) { const y = -96 - i * 122 * 0.98; p.shape(oval(58, y, 24), BLACK, 3); if (i < 2) p.fill(oval(58 + 10 - i * 4, y, 24 - 3 - i * 8, 20), PAPER); } }],
  doorIn: [[-10, -440, 144, 12], (p) => {
    p.shape(doorShape, CORAL, 5, { smooth: false }); const b = move(doorShape, 6, -8, 0.90); p.fill(b, PAPER, { smooth: false }); p.fill(b, tint(0, 0, 0.9), { smooth: false }); p.within(b, () => { for (let i = 0; i < 26; i++) p.stroke([[64, -248], at(64, -248, 300, (i / 26) * TAU)], (t) => 1 + 5 * t, tint(0, 0.8, 0)); }, false); p.stroke(b, 4, BLACK, { closed: true, smooth: false });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; p.shape([at(64, -248, 33, a - 0.2), at(64, -248, i % 2 ? 46 : 56, a), at(64, -248, 33, a + 0.2)], i % 2 ? PAPER : CORAL, 2.6, { smooth: false }); } p.shape(oval(64, -248, 34), PAPER, 4); p.fill(oval(74, -252, 27, 28), BLACK); shutEye(p, 52, -246, 9, 5);
    p.stroke([[64, -200], [60, -120], [66, -14]], 7); for (let i = 0; i < 6; i++) { const y = -36 - i * 27, s = i % 2 ? 1 : -1; p.shape([[63, y], [63 + s * 18, y - 16], [63 + s * 40, y - 12], [63 + s * 22, y + 3]], i % 3 ? PAPER : CORAL, 2.8); } p.shape(oval(64, -14, 26, 9), BLACK, 2);
  }],
  /** Whoever is in there has an eclipse where the face should go. */
  saint: [[-110, -320, 110, 24], (p) => {
    const v: P[] = [[-78, 8], [-74, -90], [-58, -170], [-54, -226], [-36, -272], [0, -290], [36, -272], [54, -226], [58, -170], [74, -90], [78, 8], [0, 14]]; p.shape(v, PAPER, 4.6); p.hatch(v, (x, y) => 0.14 + Math.abs(x / 78) ** 2 * 0.8 + 0.28 * Math.max(0, Math.sin(x * 0.22 + y * 0.012)), { angle: 1.5, gap: 5.4 });
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; p.fill([at(0, -222, 37, a - 0.12), at(0, -222, i % 2 ? 56 : 70, a + 0.06), at(0, -222, 37, a + 0.12)], i % 2 ? CORAL : GREEN, { smooth: false }); } p.fill(oval(0, -222, 41), CORAL); p.fill(oval(0, -222, 36), BLACK); p.stroke(oval(0, -222, 36), 2.4, PAPER, { closed: true }); for (const s of [-1, 1]) p.dot(s * 11, -226, 4, PAPER);
    for (const [x, t, f] of [[-8, 0.12, false], [8, -0.12, true]] as const) hand(p, x, -58, 54, { turn: t, flip: f, spread: 0.35, curl: [0.02, 0.02, 0.02, 0.04], nail: GREEN }); p.stroke([[-60, -30], [-34, -66], [-12, -56]], 16); p.stroke([[60, -30], [34, -66], [12, -56]], 16);
  }],
  /** A halo of keys, none of which fit. */
  halo: [[-170, -170, 170, 170], (p) => { p.stroke(oval(0, 0, 76), 13, BLACK, { closed: true }); p.stroke(oval(0, 0, 76), 4, GREEN, { closed: true }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; doorKey(p, ...at(0, 0, 94, a), 34, a, [CORAL, GREEN, PAPER][i % 3]!, i); } }],
  /** The gun is the horn of something that plays very old records. It turns on its left end. */
  horn: [[-40, -130, 440, 130], (p) => { gramophone(p, [[-20, 8], [70, 26], [170, 12], [300, -4], [352, -8]], 52, 158, CORAL, 9); p.shape([[-34, -26], [6, -30], [14, 34], [-30, 42]], BLACK, 3); for (const [x, y] of [[62, 24], [128, 18], [196, 10]] as const) { p.stroke([[x, y - 32], [x + 7, y], [x, y + 34]], 9, GREEN); p.stroke([[x, y - 32], [x + 7, y], [x, y + 34]], 2.4); } p.stroke([[20, 30], [44, 70], [78, 74], [84, 52]], 7); p.dot(84, 52, 9, GREEN); }],
  /** It gets about on this. */
  wheel: [[-140, -140, 140, 140], (p) => {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const T = (q: P[]) => move(q, 0, 0, 1, a); p.limb(T([[0, -30], [15, -66], [2, -104]]), (t) => 27 - 13 * t, i % 3 === 0 ? CORAL : PAPER, 3, 0.4); p.stroke(T([[-7, -88], [2, -92], [11, -86]]), 5, i % 3 === 0 ? GREEN : CORAL); const sh = T([[-9, -102], [-11, -120], [-6, -131], [16, -133], [36, -129], [40, -121], [24, -118], [12, -112], [11, -102]]); p.shape(sh, BLACK, 2); p.stroke(T([[-2, -124], [14, -127]]), 2.6, PAPER); }
    p.shape(oval(0, 0, 44), GREEN, 4.6); p.shape(oval(0, 0, 33), PAPER, 3); eye(p, 0, 2, 19, { iris: CORAL, lashes: 7 });
  }],
  bell0: [[-34, -40, 34, 40], (p) => { p.stroke(oval(0, -28, 6), 3.4, BLACK, { closed: true }); p.shape([[-7, -22], [-15, 4], [-26, 18], [26, 18], [15, 4], [7, -22]], GREEN, 3.6); p.hatch([[-7, -22], [-15, 4], [-26, 18], [26, 18], [15, 4], [7, -22]], (x) => x / 26, { angle: 1.4, gap: 4.5 }); p.stroke([[-20, 10], [20, 10]], 2.6); p.shape(oval(0, 24, 7), CORAL, 2.6); }],
  bell1: [[-34, -40, 34, 40], (p) => { p.stroke(oval(0, -30, 5), 3.4, BLACK, { closed: true }); p.shape([[-20, -22], [20, -22], [23, 20], [-23, 20]], CORAL, 3.6, { smooth: false }); p.fill([[-3, -6], [3, -6], [6, 14], [-6, 14]], BLACK, { smooth: false }); p.dot(0, -8, 6, BLACK); p.dot(0, 27, 5, BLACK); }],
  bell2: [[-34, -40, 34, 40], (p) => { p.stroke(oval(0, -30, 5), 3.4, BLACK, { closed: true }); p.shape(oval(0, 0, 23, 24), PAPER, 3.6); p.fill([[-23, 3], [23, 3], [23, 7], [-23, 7]], BLACK, { smooth: false }); for (const x of [-10, 10]) p.dot(x, 13, 3.6, BLACK); p.stroke([[-9, 13], [10, 13]], 3); p.hatch(oval(0, 0, 23, 24), (x) => x / 40, { gap: 5 }); }],
};

// ---- Minions: small things out of drawers ---------------------------------------------------
const stilts = (p: Pen, xs: readonly number[], y: number): void => { for (const x of xs) p.stroke([[x * 0.6, y], [x * 1.25, y * 0.55], [x, 0]], taper(7, 0.5)); };
const minions: Record<string, Art> = {
  /** A beetle in a borrowed hat. */
  minion0: [[-60, -150, 66, 8], (p) => { for (const s of [-1, 1]) for (const [y, k] of [[-44, 34], [-32, 40], [-20, 26]] as const) p.stroke([[s * 20, y], [s * (k + 6), y - 8], [s * k, y + 20]], taper(6, 0.4)); const b = oval(0, -44, 31, 38); p.shape(b, GREEN, 4); p.hatch(b, (x) => x / 34, { angle: 0.7, gap: 5 }); p.stroke([[0, -80], [1, -8]], 4); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.dot(s * 14, -60 + i * 17, 4.4, BLACK); p.shape(oval(0, -86, 20, 14), BLACK, 2); for (const s of [-1, 1]) { p.dot(s * 8, -87, 4, PAPER); p.stroke([[s * 14, -94], [s * 30, -104], [s * 36, -118]], taper(4)); } p.shape([[-15, -96], [-17, -132], [17, -132], [15, -96]], BLACK, 3, { smooth: false }); p.fill([[-16, -102], [16, -102], [16, -110], [-16, -110]], GREEN, { smooth: false }); p.stroke([[-27, -95], [27, -95]], 6); }],
  /** A teacup that got up and left. */
  minion1: [[-60, -150, 66, 8], (p) => { stilts(p, [-26, -10, 12, 28], -44); p.stroke([[34, -88], [58, -86], [52, -60], [28, -58]], 8); const b: P[] = [[-40, -98], [-36, -64], [-18, -42], [18, -42], [36, -64], [40, -98], [0, -92]]; p.shape(b, PAPER, 4); p.fill([[-39, -86], [39, -86], [37, -74], [-37, -74]], GREEN); p.hatch(b, (x) => x / 46, { angle: 1.3, gap: 5 }); p.shape(oval(0, -98, 40, 9), GREEN, 4); keyhole(p, 0, -62, 11); for (const x of [-12, 12]) p.stroke([[x, -106], [x - 8, -120], [x + 5, -130], [x, -144]], swell(5)); }],
  /** A pawn that has never once been told what the game is. */
  minion2: [[-60, -150, 66, 8], (p) => { stilts(p, [-18, 0, 18], -26); const b: P[] = [[-32, -22], [-28, -36], [-14, -50], [-10, -78], [-20, -86], [20, -86], [10, -78], [14, -50], [28, -36], [32, -22]]; p.shape(b, BLACK, 4); p.stroke([[-24, -32], [24, -32]], 4, GREEN); p.stroke([[-7, -72], [-10, -50]], 3, PAPER); p.shape(oval(0, -106, 22), GREEN, 4); p.hatch(oval(0, -106, 22), (x) => x / 26, { gap: 5 }); eye(p, 2, -106, 8.5, { iris: CORAL, lashes: 0, look: [0.5, 0] }); p.stroke([[34, 0], [36, -104]], 4.4); p.shape([[36, -128], [44, -110], [36, -98], [28, -110]], PAPER, 2.6, { smooth: false }); }],
};

// ---- What flies about ---------------------------------------------------------------------------
const flying: Record<string, Art> = {
  splat0: [[-120, -120, 120, 120], (p) => splat(p, 1)], splat1: [[-120, -120, 120, 120], (p) => splat(p, 2)], smoke0: [[-110, -110, 110, 110], (p) => puff(p, 1)], smoke1: [[-110, -110, 110, 110], (p) => puff(p, 4)],
  drop: [[-14, -14, 14, 14], (p) => p.dot(0, 0, 9, CORAL)], blob: [[-14, -14, 14, 14], (p) => p.dot(0, 0, 10, BLACK)],
  burst: [[-240, -240, 240, 240], (p) => { const q: P[] = []; for (let i = 0; i < 34; i++) q.push(at(0, 0, i % 2 ? 78 + 30 * hash(i) : 170 + 66 * hash(i, 2), (i / 34) * TAU)); p.fill(q, BLACK, { smooth: false }); p.fill(move(q, 0, 0, 0.84), CORAL, { smooth: false }); p.fill(move(q, 0, 0, 0.60), GREEN, { smooth: false }); p.fill(move(q, 0, 0, 0.38), PAPER, { smooth: false }); }],
  shot0: [[-40, -24, 40, 24], (p) => { doorKey(p, -20, 0, 26, 0, CORAL, 1); }], shot1: [[-20, -20, 20, 20], (p) => { p.shape(oval(0, 0, 15), GREEN, 3.4); for (const [x, y] of [[-5, -5], [5, -5], [-5, 5], [5, 5]] as const) p.dot(x, y, 2.6, BLACK); }], shot2: [[-28, -14, 28, 14], (p) => { p.fill([[-20, -3], [16, -3], [24, 0], [16, 3], [-20, 3]], BLACK, { smooth: false }); p.stroke([[-21, -9], [-21, 9]], 5); }], feather: [[-16, -34, 16, 34], (p) => { p.shape([[0, -28], [11, -6], [7, 18], [0, 26], [-7, 18], [-11, -6]], PAPER, 2.6); p.stroke([[0, -26], [0, 32]], 2.4); }],
};
function splat(p: Pen, s: number): void { const col = s === 1 ? BLACK : CORAL, q: P[] = []; for (let i = 0; i < 18; i++) q.push(at(0, 0, 40 + 14 * hash(i, s), (i / 18) * TAU)); p.fill(q, col); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + hash(i, s) * 0.4, r = 62 + 46 * hash(i, s + 9); p.stroke([at(0, 0, 34, a), at(0, 0, r * 0.8, a), at(0, 0, r, a)], (t) => 15 * (1 - t) ** 2 + 3, col); p.dot(...at(0, 0, r, a), 4 + 5 * hash(i, s + 2), col); } for (let i = 0; i < 16; i++) p.dot(...at(0, 0, 60 + 54 * hash(i, s + 4), hash(i, s + 5) * TAU), 2 + 6 * hash(i, s + 6), s === 1 ? BLACK : CORAL); }
function puff(p: Pen, s: number): void { const q: P[] = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, [x, y] = at(0, 0, 68 + 8 * hash(i, s), a); for (let k = -3; k <= 3; k++) q.push(at(x, y, 28, a + k * 0.46)); } p.shape(q, PAPER, 5); p.hatch(q, (x, y) => (x + y) / 110 + 0.12, { angle: -0.6, gap: 8, bend: 0.1 }); for (let i = 0; i < 4; i++) { const [x, y] = at(0, 0, 34, i * 1.7 + s); p.stroke([at(x, y, 20, 0 + i), at(x, y, 20, 1.6 + i), at(x, y, 16, 3.2 + i), at(x, y, 7, 4.6 + i)], swell(5, 0.2)); } }

/** Lettering, as a drawing. */
export const words = (s: string, h: number, o: Parameters<typeof letter>[5] = {}): Art => { const w = measure(s, h); return [[-w / 2 - h * 0.4, -h * 0.9, w / 2 + h * 0.4, h * 0.95], (p) => letter(p, s, -w / 2, -h / 2, h, o)]; };
export const ART: Record<string, Art> = { ...LAND, ...duchess, ...reliquary, ...gnomon, ...vespertine, ...abacus, ...tenor, ...lacuna, ...halyard, ...ghast, ...scrimshander, ...minions, ...flying, ...effects };
