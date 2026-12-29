import { at, BLACK, BLOOD, CORAL, GREEN, hash, ink, letter, line, measure, mix, move, noise, oval, PAPER, type P, type Pen, RUST, swell, taper } from './pen.ts';
import { candle, drips, eye, flameAt, hand, keyhole, lipsShut, mouth, pointing, shutEye, tooth } from './motifs.ts';
/** Every drawing, by name: its frame [left, top, right, bottom] round the point it turns on, and how to make it. */
type Art = [frame: [number, number, number, number], draw: (p: Pen) => void];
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
    const s: P[] = [[-20, -322], [-34, -160], [-40, 16], [40, 16], [34, -160], [20, -322]]; p.shape(s, BLACK, 3); p.within(s, () => { for (let i = 0; i < 9; i++) { const y = -296 + i * 38; tooth(p, -15, y, 24, 22, { kind: 'fang', turn: -1.5, lw: 1.4 }); tooth(p, 15, y + 18, 24, 22, { kind: 'fang', turn: 1.5, lw: 1.4 }); } }); p.stroke([[-20, -320], [-34, -160], [-40, 16]], 5, CORAL); p.stroke([[20, -320], [34, -160], [40, 16]], 5, CORAL);
  }],
  /** She walks on these. */
  footA: [[-64, -24, 64, 124], (p) => { p.limb([[0, -18], [2, 8]], () => 27, PAPER, 3); hand(p, 0, 8, 60, { turn: Math.PI, curl: [0.25, 0.1, -0.1, -0.25], spread: 1.5, nail: CORAL }); p.stroke([[-15, -12], [0, -7], [15, -12]], 6, GREEN); }],
  footB: [[-64, -24, 64, 124], (p) => { p.limb([[0, -18], [-2, 8]], () => 27, PAPER, 3); hand(p, 0, 8, 58, { turn: Math.PI + 0.12, flip: true, curl: [-0.32, -0.12, 0.2, 0.4], spread: 0.9, nail: BLACK }); p.stroke([[-15, -12], [0, -7], [15, -12]], 6, CORAL); }],
  torso: [[-90, -190, 90, 20], (p) => {
    const b: P[] = [[-44, 6], [-38, -40], [-54, -92], [-72, -140], [-60, -172], [0, -182], [60, -172], [72, -140], [54, -92], [38, -40], [44, 6], [0, 14]]; p.shape(b, BLACK, 4);
    for (let i = 0; i < 6; i++) { const y = -152 + i * 26, w = [58, 52, 44, 37, 33, 34][i]!; for (const s of [-1, 1]) p.stroke([[s * 5, y + 10], [s * w * 0.55, y - 5], [s * w, y + 7]], swell(12 - i, 0.5, 0.4), PAPER); }
    p.stroke([[0, -168], [1, -80], [0, 4]], 8, PAPER); for (let i = 0; i < 10; i++) p.stroke([[-5, -158 + i * 16], [5, -158 + i * 16]], 2.4); p.shape([[-47, 4], [0, -8], [47, 4], [46, 18], [0, 10], [-46, 18]], CORAL, 3); p.shape(oval(0, 4, 13, 15), GREEN, 3); keyhole(p, 0, 4, 9);
  }],
  /** A ruff of other people's teeth. */
  ruff: [[-170, -150, 170, 62], (p) => {
    for (let ring = 0; ring < 3; ring++) { const n = 23 - ring * 5, R = 146 - ring * 36; for (let i = 0; i < n; i++) { const a = mix(-0.24, Math.PI + 0.24, (i + 0.5) / n) + Math.PI; const [x, y] = at(0, 6, R * 0.52, a); tooth(p, x, y, (R * 1.18 * Math.PI) / n * 0.92, R * 0.46, { turn: a - Math.PI / 2, kind: (i + ring) % 4 === 0 ? 'molar' : 'incisor', gold: hash(i, ring + 20) > 0.88, crack: hash(i, ring) > 0.8 }); } }
    p.stroke(Array.from({ length: 12 }, (_, i) => at(0, 6, 26, mix(-0.2, Math.PI + 0.2, i / 11) + Math.PI)), 12, CORAL);
  }],
  ruffFront: [[-90, -20, 90, 60], (p) => { for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9, x = mix(-62, 62, t); tooth(p, x, 2 + 14 * Math.sin(Math.PI * t), 18, 27, { turn: (0.5 - t) * -0.8, kind: 'incisor', gold: i === 6 }); } p.stroke([[-70, 0], [0, 17], [70, 0]], swell(9, 0.5), CORAL); p.stroke([[-70, 0], [0, 17], [70, 0]].map(([x, y]) => [x!, y! - 5] as P), swell(3, 0.4)); }],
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
  /** The snuffer: a bell with a tongue, and taste. */
  snuffer: [[-110, -330, 110, 250], (p) => {
    p.stroke([[0, 240], [3, 60], [-2, -120], [0, -250]], 13); p.stroke([[-2, 236], [1, 60], [-4, -120], [-2, -248]], 2.6, PAPER); for (const y of [220, 120, 20, -90, -200]) { p.shape(oval(0, y, 12, 8), CORAL, 2.6); }
    p.stroke([[0, -246], [-6, -296], [-50, -316], [-84, -288], [-78, -256]], 11); p.stroke([[0, -250], [18, -280], [6, -306], [-10, -292], [-2, -280]], taper(8, 0.3)); const b: P[] = [[-78, -262], [-96, -240], [-108, -196], [-122 + 14, -164], [-78, -156], [-46, -164], [-50, -196], [-62, -240]];
    p.shape(b, GREEN, 4); p.hatch(b, (x) => (x + 80) / 40 + 0.15, { angle: 1.3, gap: 5 }); p.stroke([[-106, -190], [-78, -182], [-50, -190]], 4); p.shape(oval(-78, -160, 31, 9), BLACK, 3); eye(p, -78, -212, 11, { iris: CORAL, lashes: 0 });
    p.shape([[-88, -160], [-90, -138], [-84, -118], [-76, -114], [-69, -120], [-66, -140], [-68, -160]], CORAL, 3); p.stroke([[-78, -158], [-78, -124]], taper(3));
  }],
};

// ---- The Reliquary: a cupboard with a congregation in it ---------------------------------
const gable: P[] = [[-132, 0], [-132, -300], [-66, -372], [0, -430], [66, -372], [132, -300], [132, 0]];
const doorShape: P[] = [[0, 0], [0, -298], [64, -366], [130, -424], [130, 0]];
const reliquary: Record<string, Art> = {
  shrine: [[-176, -490, 176, 46], (p) => {
    p.shape(gable, PAPER, 6, { smooth: false }); p.hatch(gable, () => 0.4, { angle: 1.57, gap: 7, smooth: false }); const inn: P[] = move(gable, 0, -14, 0.88); p.fill(inn, BLACK, { smooth: false });
    p.within(inn, () => { for (let i = 0; i < 40; i++) p.stroke([[0, -230], at(0, -230, 330, (i / 40) * TAU)], (t) => 1 + 6 * t, i % 2 ? CORAL : tint(0.7, 1)); p.fill(oval(0, -230, 74, 96), BLACK); }, false);
    p.stroke(inn, 5, GREEN, { closed: true, smooth: false }); p.shape([[-160, -286], [-132, -318], [0, -452], [132, -318], [160, -286], [140, -280], [0, -418], [-140, -280]], GREEN, 5, { smooth: false }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const t = (i + 0.5) / 6, x = s * mix(146, 8, t), y = mix(-304, -444, t); hand(p, x, y, 21, { turn: s * 0.7, lw: 1.8, curl: [0.2, 0.2, 0.2, 0.2], flip: s < 0, nail: CORAL }); }
    p.shape([[-150, 0], [150, 0], [160, 20], [150, 34], [-150, 34], [-160, 20]], PAPER, 5); for (let i = 0; i < 13; i++) tooth(p, -138 + i * 23, 6, 20, 24, { kind: 'molar', gold: i === 4 || i === 10, lw: 1.8 });
    eye(p, 0, -394 + 12, 15, { iris: CORAL, lashes: 5 });
  }],
  doorOut: [[-10, -440, 144, 12], (p) => { p.shape(doorShape, GREEN, 5, { smooth: false }); p.hatch(doorShape, (x) => 0.3 + 0.35 * (x / 128), { angle: 1.57, gap: 7, smooth: false }); for (const y of [-40, -160, -270]) { p.stroke([[2, y], [40, y - 8], [74, y + 4], [104, y - 6]], taper(12, 0.3)); for (const x of [16, 46, 76]) p.dot(x, y - 2, 2.6, PAPER); } p.shape(oval(104, -150, 14, 16), PAPER, 3.4); keyhole(p, 104, -150, 10); shutEye(p, 60, -214, 20, 7); lipsShut(p, 60, -110, 24); }],
  doorIn: [[-10, -440, 144, 12], (p) => {
    p.shape(doorShape, CORAL, 5, { smooth: false }); const b = move(doorShape, 6, -8, 0.90); p.fill(b, PAPER, { smooth: false }); p.fill(b, tint(0, 0, 0.9), { smooth: false }); p.within(b, () => { for (let i = 0; i < 26; i++) p.stroke([[64, -248], at(64, -248, 300, (i / 26) * TAU)], (t) => 1 + 5 * t, tint(0, 0.8, 0)); }, false); p.stroke(b, 4, BLACK, { closed: true, smooth: false });
    p.shape(oval(64, -248, 42, 44), PAPER, 4); p.shape([[24, -10], [30, -120], [40, -196], [64, -214], [88, -196], [98, -120], [106, -10]], BLACK, 3); for (let i = 0; i < 6; i++) p.stroke([[36 + i * 11, -14], [42 + i * 8, -110], [54 + i * 4, -190]], swell(2.6, 0.1), PAPER); p.shape(oval(64, -246, 21, 27), PAPER, 3.4); lipsShut(p, 64, -244, 13); hand(p, 58, -110, 34, { turn: 0.1, nail: CORAL, spread: 0.3 }); hand(p, 72, -110, 34, { turn: -0.1, flip: true, nail: CORAL, spread: 0.3 });
  }],
  saint: [[-90, -300, 90, 24], (p) => {
    const v: P[] = [[-78, 8], [-74, -90], [-58, -170], [-54, -226], [-36, -272], [0, -290], [36, -272], [54, -226], [58, -170], [74, -90], [78, 8], [0, 14]]; p.shape(v, PAPER, 4.6); p.hatch(v, (x, y) => 0.14 + Math.abs(x / 78) ** 2 * 0.8 + 0.28 * Math.max(0, Math.sin(x * 0.22 + y * 0.012)), { angle: 1.5, gap: 5.4 });
    p.shape([[-32, -190], [-36, -228], [-22, -262], [0, -270], [22, -262], [36, -228], [32, -190], [0, -172]], CORAL, 4); mouth(p, 0, -222, 40, 13, { turn: Math.PI / 2, teeth: 9, tongue: false }); 
    for (const [x, y, s, t, f] of [[-8, -58, 52, 0.12, false], [8, -58, 52, -0.12, true], [-16, -86, 40, 0.3, false], [16, -86, 40, -0.3, true]] as const) hand(p, x, y, s, { turn: t, flip: f, spread: 0.35, curl: [0.02, 0.02, 0.02, 0.04], nail: GREEN });
    p.stroke([[-60, -30], [-34, -66], [-12, -56]], 16); p.stroke([[60, -30], [34, -66], [12, -56]], 16);
  }],
  /** A halo of people pointing. */
  halo: [[-160, -160, 160, 160], (p) => { for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, [x, y] = at(0, 0, 84, a); p.limb([at(0, 0, 70, a), [x, y]], () => 17, i % 2 ? GREEN : CORAL, 2.6, 0); pointing(p, x, y, 42, a + Math.PI / 2); } p.stroke(oval(0, 0, 76), 13, BLACK, { closed: true }); p.stroke(oval(0, 0, 76), 4, GREEN, { closed: true }); }],
  /** The gun is a throat. It turns on its left end. */
  throat: [[-40, -96, 420, 96], (p) => {
    const top = (x: number) => -(46 + 12 * Math.sin(x * 0.012) + 26 * (x / 330) ** 3), q: P[] = []; for (let x = -20; x <= 330; x += 25) q.push([x, top(x)]); for (let x = 330; x >= -20; x -= 25) q.push([x, -top(x)]); p.shape(q, CORAL, 5); p.hatch(q, (x, y) => Math.max(0, y / 60) * 0.95 + 0.12, { angle: 0.05, gap: 6 });
    for (let x = 0; x < 320; x += 24) { const h = -top(x); p.stroke([[x + 7, -h * 1.02], [x - 5, -h * 0.4], [x - 5, h * 0.4], [x + 7, h * 1.02]], swell(7, 0.3), x % 48 ? BLACK : tint(0.2, 1)); p.stroke([[x + 13, -h * 0.9], [x + 3, -h * 0.4], [x + 3, h * 0.2]], swell(3.2, 0.1), PAPER); }
    for (let i = 0; i < 7; i++) p.stroke([[20 + i * 44, top(20 + i * 44) * 0.7], [44 + i * 44, top(30) * 0.35 + 8 * Math.sin(i)], [58 + i * 44, 10 * Math.cos(i * 2)]], taper(5), tint(0, 0, 1)); mouth(p, 346, 0, 82, 30, { turn: Math.PI / 2, teeth: 9, deep: true, fang: true, lips: 0.42, lip: BLOOD });
  }],
  /** It gets about on this. */
  wheel: [[-140, -140, 140, 140], (p) => {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const T = (q: P[]) => move(q, 0, 0, 1, a); p.limb(T([[0, -30], [15, -66], [2, -104]]), (t) => 27 - 13 * t, i % 3 === 0 ? CORAL : PAPER, 3, 0.4); p.stroke(T([[-7, -88], [2, -92], [11, -86]]), 5, i % 3 === 0 ? GREEN : CORAL); const sh = T([[-9, -102], [-11, -120], [-6, -131], [16, -133], [36, -129], [40, -121], [24, -118], [12, -112], [11, -102]]); p.shape(sh, BLACK, 2); p.stroke(T([[-2, -124], [14, -127]]), 2.6, PAPER); }
    p.shape(oval(0, 0, 44), GREEN, 4.6); p.shape(oval(0, 0, 33), PAPER, 3); eye(p, 0, 2, 19, { iris: CORAL, lashes: 7 });
  }],
  sing0: [[-34, -30, 34, 34], (p) => { mouth(p, 0, 0, 19, 20, { teeth: 5, tongue: true, lips: 0.35 }); }],
  sing1: [[-34, -30, 34, 34], (p) => { mouth(p, 0, 0, 24, 14, { teeth: 7, tongue: false, lips: 0.45, lip: tint(0, 1, 0.6) }); }],
  sing2: [[-34, -30, 34, 34], (p) => { mouth(p, 0, 0, 15, 22, { teeth: 4, deep: true, lips: 0.35, fang: true }); }],
};

// ---- Minions: teeth that have been called up ------------------------------------------------
function molar(p: Pen, hat: number): void {
  for (const s of [-1, 1]) { p.limb([[s * 13, -30], [s * 15, -14], [s * 14, -3]], () => 9, BLACK, 0, 0); p.fill([[s * 14 - 7, -5], [s * 14 + 13, -5], [s * 14 + 14, 1], [s * 14 - 7, 1]], BLACK); }
  const b: P[] = [[-33, -84], [-38, -62], [-33, -40], [-27, -22], [-18, -20], [-9, -36], [0, -40], [9, -36], [18, -20], [27, -22], [33, -40], [38, -62], [33, -84], [16, -92], [0, -86], [-16, -92]]; p.shape(b, PAPER, 4); p.hatch(b, (x, y) => x / 45 + 0.06 + 0.4 * Math.max(0, (y + 44) / 30), { angle: 0.5, gap: 4.6 });
  eye(p, -13, -66, 7.5, { iris: GREEN, lashes: 3, look: [0.4, 0] }); eye(p, 14, -67, 6.5, { iris: GREEN, lashes: 3, look: [0.4, 0] }); if (hat === 1) mouth(p, 0, -49, 11, 6, { teeth: 4 }); else p.stroke([[-10, -50], [0, -47 + hat * 2], [10, -51]], swell(4, 0.3));
  if (hat === 0) { p.shape([[-19, -92], [-22, -132], [0, -138], [22, -132], [19, -92]], BLACK, 3); p.fill([[-20, -100], [0, -95], [20, -100], [20, -110], [0, -105], [-20, -110]], GREEN); p.stroke([[-34, -90], [0, -84], [34, -90]], swell(8, 0.4)); }
  if (hat === 1) { p.shape([[-44, -84], [-26, -112], [0, -124], [26, -112], [44, -84], [0, -94]], GREEN, 4); p.stroke([[-42, -86], [0, -98], [42, -86]], 5); p.shape(oval(0, -108, 7), CORAL, 2.4); p.stroke([[4, -118], [12, -138], [28, -142]], taper(7)); }
  if (hat === 2) { p.shape([[-36, -76], [-42, -104], [-22, -126], [8, -128], [34, -112], [40, -82], [24, -98], [-14, -100]], GREEN, 4); for (let i = 0; i < 6; i++) p.stroke([[-34 + i * 13, -82 - 14 * Math.sin((i + 0.5) / 2)], [-28 + i * 12, -108]], taper(4)); p.stroke([[-34, -72], [-30, -44], [-10, -34]], 4, GREEN); }
  p.stroke([[36, -58], [48, -46], [50, -40]], 5); p.stroke([[50, 0], [50, -104]], 4); p.shape([[50, -126], [57, -108], [50, -100], [43, -108]], PAPER, 2.4, { smooth: false });
}

// ---- The board --------------------------------------------------------------------------------
export const HEX = 170; // its radius, in drawing units
export const hexPts = (r: number, w = 1): P[] => Array.from({ length: 6 }, (_, i) => at(0, 0, r, (i / 6) * TAU + Math.PI / 6)).map(([x, y]) => [x * w, y] as P);
/** One lid, `open` from 0 (asleep) to 1 (staring). */
const lidShape = (up: boolean, open: number): P[] => { const h = hexPts(HEX - 3), W = h[0]![0], s = up ? -1 : 1, m = up ? 36 - 138 * open : 36 + 62 * open, n = up ? 26 - 104 * open : 26 + 40 * open; const q: P[] = [[-W, 0], [-W, s * HEX * 0.49], [0, s * (HEX - 3)], [W, s * HEX * 0.49], [W, 0], ...[[0.5, n], [0.25, mix(n, m, 0.7)], [0, m], [-0.25, mix(n, m, 0.7)], [-0.5, n]].map(([x, y]) => [x! * W, y!] as P)]; return q.flatMap((a, i) => line(a, q[(i + 1) % q.length]!).slice(1)); };
function lidUp(p: Pen, o: number): void {
  const q = lidShape(true, o), m = 36 - 138 * o; p.fill(q, PAPER, { smooth: false }); p.hatch(q, (x, y) => 0.10 + 0.46 * (Math.abs(y) / HEX) ** 2.4 + 0.18 * Math.max(0, (Math.abs(x) - 96) / 50), { angle: 0, gap: 6.5, bend: 0.16, smooth: false });
  p.within(q, () => { for (const k of [0.36, 0.52, 0.66]) { const u = mix(k, 1, o * 0.6); p.stroke([[-138, -HEX * u * 0.55], [-70, -HEX * u], [0, -HEX * u * 1.14], [70, -HEX * u], [138, -HEX * u * 0.55]], swell(4.6, 0.1)); } }, false); p.stroke(q.filter((_, i) => i % 3 === 0), 3, BLACK, { closed: true, smooth: false });
  const n = 26 - 104 * o; p.stroke([[-146, 0], [-73, n], [0, m], [73, n], [146, 0]], swell(11, 0.3)); for (let i = 0; i < 15; i++) { const t = (i + 0.5) / 15, x = mix(-136, 136, t), y = m * Math.sin(Math.PI * t) ** 0.9, d = 1 - 2 * o; p.stroke([[x, y], [x * 1.04, y + 17 * d], [x * 1.1, y + 32 * d]], taper(6.5)); }
}
function lidLow(p: Pen, o: number): void {
  const q = lidShape(false, o), W = 144; p.fill(q, PAPER, { smooth: false }); p.hatch(q, (x, y) => 0.12 + 0.44 * (y / HEX) ** 2.2 + 0.18 * Math.max(0, (Math.abs(x) - 96) / 50), { angle: 0, gap: 6.5, bend: -0.12, smooth: false }); p.stroke([[-126, HEX * 0.42], [0, HEX * 0.76], [126, HEX * 0.42]], swell(4, 0.1)); p.stroke(q.filter((_, i) => i % 3 === 0), 3, BLACK, { closed: true, smooth: false }); if (o) p.stroke([[-W, 0], [-W / 2, 26 + 40 * o], [0, 36 + 62 * o], [W / 2, 26 + 40 * o], [W, 0]], swell(5, 0.3));
}
function crooked(p: Pen, n: number): void { // a house with an expression
  const w = [62, 50, 76][n]!, h = [118, 150, 96][n]!, l = [-8, 10, 5][n]!; const b: P[] = [[-w, 0], [-w + 4 + l, -h], [w - 4 + l, -h], [w, 0]]; p.shape([[-w, 0], [-w * 0.98 + l * 0.5, -h * 0.5], [-w + 4 + l, -h], [w - 4 + l, -h], [w * 0.97 + l * 0.5, -h * 0.5], [w, 0]], n === 1 ? tint(0, 0.85) : PAPER, 4, { smooth: false }); p.hatch(b, (x) => (x + w * 0.1) / w * 0.8, { angle: 0.04, gap: 6, smooth: false });
  const r: P[] = n === 0 ? [[-w - 14 + l, -h + 6], [-w * 0.4 + l, -h - 52], [l + 8, -h - 96], [w * 0.5 + l, -h - 46], [w + 14 + l, -h + 6]] : n === 1 ? [[-w - 12 + l, -h + 4], [-w * 0.7 + l, -h - 34], [-10 + l, -h - 62], [w * 0.8 + l, -h - 34], [w + 14 + l, -h + 4]] : [[-w - 12 + l, -h + 6], [-w * 0.6 + l, -h - 44], [w * 0.2 + l, -h - 58], [w * 0.75 + l, -h - 34], [w + 12 + l, -h + 6]]; p.shape(r, BLACK, 4); p.within(r, () => { for (let j = 0; j < 7; j++) for (let i = -6; i < 7; i++) p.stroke([[i * 17 + (j % 2) * 8 - 7 + l, -h - j * 14], [i * 17 + (j % 2) * 8 + l, -h - j * 14 + 8], [i * 17 + (j % 2) * 8 + 7 + l, -h - j * 14]], 1.8, PAPER); });
  const ey = -h * 0.66; eye(p, -w * 0.42 + l * 0.7, ey, 13, { iris: n === 2 ? CORAL : GREEN, lashes: 5, open: 0.9 }); if (n === 1) shutEye(p, w * 0.42 + l * 0.7, ey, 11, 5); else eye(p, w * 0.42 + l * 0.7, ey, 13, { iris: n === 2 ? CORAL : GREEN, lashes: 5, open: 0.7 }); mouth(p, l * 0.2, -26, 17, 22, { teeth: 5, tongue: true, lips: 0.3 }); p.shape([[w * 0.3 + l, -h - 30], [w * 0.3 + l, -h - 92], [w * 0.62 + l, -h - 92], [w * 0.62 + l, -h - 20]], PAPER, 3.4, { smooth: false });
}
const board: Record<string, Art> = {
  ...Object.fromEntries([0, 1, 2, 3].map((s): [string, Art] => [`lid${s}`, [[-160, -178, 160, 178], (p) => { lidLow(p, s / 3); lidUp(p, s / 3); }]])),
  ball: [[-160, -178, 160, 178], (p) => { const h = hexPts(HEX - 6); p.fill(h, PAPER, { smooth: false }); p.within(h, () => { p.hatch(h, (x, y) => Math.hypot(x, y) / 150 - 0.62, { angle: 0.6, gap: 7, smooth: false }); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + hash(i); p.stroke([at(0, 0, 170, a), at(0, 0, 130, a + 0.08), at(0, 0, 100, a - 0.05)], taper(6), CORAL); } }, false); }],
  pupil: [[-90, -90, 90, 90], (p) => { p.fill(oval(0, 0, 78), CORAL); for (let i = 0; i < 54; i++) p.stroke([at(0, 0, 32, (i / 54) * TAU), at(0, 0, 73 - 18 * hash(i), (i / 54) * TAU + 0.05)], taper(5, 0.2)); p.stroke(oval(0, 0, 78), 8, BLACK, { closed: true }); p.fill(oval(0, 0, 36), BLACK); p.fill(oval(-20, -24, 13, 10), PAPER); }],
  /** Ground: whorls, like a thumb pressed into a lawn. */
  whorl: [[-160, -176, 160, 176], (p) => { const h = hexPts(HEX - 5); p.fill(h, PAPER, { smooth: false }); p.fill(h, tint(0, 0, 0.92), { smooth: false }); p.within(h, () => { for (let r = 9; r < 190; r += 12.5) { const q: P[] = []; for (let i = 0; i <= 44; i++) { const a = (i / 44) * TAU; q.push([Math.cos(a) * r * 0.9 + 9 * Math.sin(a * 2 + r * 0.03), Math.sin(a) * r * 1.12 + 11 * Math.sin(a + r * 0.045)]); } p.stroke(q.slice(0, 44 - Math.floor(r / 26) % 5), 5.6); } }, false); p.stroke(h, 6, BLACK, { closed: true, smooth: false }); }],
  lawn: [[-160, -176, 160, 176], (p) => { const h = hexPts(HEX - 5); p.fill(h, PAPER, { smooth: false }); p.fill(h, tint(0, 0, 0.8), { smooth: false }); p.within(h, () => { for (let i = 0; i < 130; i++) { const x = mix(-150, 150, hash(i, 3)), y = mix(-165, 165, hash(i, 4)); p.stroke([[x, y], [x + 3, y - 9], [x + 9 * (hash(i, 5) - 0.3), y - 18]], taper(3.6)); } }, false); p.stroke(h, 6, BLACK, { closed: true, smooth: false }); }],
  /** Streets paved with what was left over. */
  molars: [[-160, -176, 160, 176], (p) => { const h = hexPts(HEX - 5); p.fill(h, BLACK, { smooth: false }); p.within(h, () => { for (let j = -6; j <= 6; j++) for (let i = -5; i <= 5; i++) { const x = i * 33 + (j % 2) * 16, y = j * 28; const q: P[] = [[x - 14, y - 6], [x - 8, y - 12], [x, y - 9], [x + 8, y - 12], [x + 14, y - 5], [x + 13, y + 8], [x + 4, y + 11], [x - 6, y + 9], [x - 13, y + 9]]; p.fill(q, hash(i + 20, j + 20) > 0.93 ? CORAL : PAPER); p.hatch(q, (_, b) => (b - y) / 12 * 0.5 + 0.1, { gap: 4, angle: 0.3 }); p.stroke([[x - 5, y - 2], [x, y + 2], [x + 5, y - 3]], 1.8); } }, false); p.stroke(h, 6, BLACK, { closed: true, smooth: false }); }],
  house0: [[-90, -225, 90, 10], (p) => crooked(p, 0)], house1: [[-80, -255, 90, 10], (p) => crooked(p, 1)], house2: [[-100, -200, 104, 10], (p) => crooked(p, 2)],
  /** Trees. They wave. */
  tree0: [[-130, -312, 130, 10], (p) => { p.limb([[0, 4], [-8, -50], [4, -108]], (t) => 34 - 12 * t, PAPER, 3.6); const t = hand(p, 4, -106, 88, { turn: 0.05, spread: 1.5, nail: GREEN, curl: [0.2, 0.05, -0.12, -0.3], long: 1.0 }); t.forEach(([x, y], i) => { for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.62 + i * 0.1; const [u, v] = at(x, y, 13, a); p.shape(oval(u, v, 13, 7, a, 10), GREEN, 2.4); } }); }],
  tree1: [[-124, -296, 124, 10], (p) => { p.limb([[0, 4], [10, -44], [-2, -100]], (t) => 30 - 10 * t, tint(0, 0.85), 3.6); const t = hand(p, -2, -98, 80, { turn: -0.1, flip: true, spread: 1.3, col: tint(0, 0.85), nail: PAPER, curl: [0.4, 0.3, 0.35, 0.5], eye: true }); t.slice(0, 4).forEach(([x, y], i) => { for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k - 1.5) * 0.7; const [u, v] = at(x, y, 11, a + i * 0.1); p.shape(oval(u, v, 12, 6, a, 10), GREEN, 2.2); } }); }],
  /** Somebody listening at the edge of the wood. */
  ear: [[-60, -140, 60, 10], (p) => { p.limb([[0, 4], [3, -22], [0, -44]], () => 15, GREEN, 3); const q: P[] = [[0, -36], [-26, -50], [-40, -86], [-24, -122], [10, -130], [38, -110], [42, -74], [24, -50], [14, -38]]; p.shape(q, tint(0, 0.5), 4); p.hatch(q, (x) => 0.1 + x / 60, { gap: 5, angle: 0.9 }); p.stroke([[24, -56], [30, -88], [12, -114], [-12, -108], [-22, -82], [-6, -64], [4, -74], [-4, -88], [8, -96]], swell(6, 0.3)); }],
  fountain: [[-90, -170, 90, 14], (p) => { p.shape(oval(0, -10, 84, 20), PAPER, 4); p.fill(oval(0, -14, 70, 13), BLACK); p.limb([[0, -12], [0, -60]], () => 22, PAPER, 3.4); mouth(p, 0, -92, 34, 24, { teeth: 7, tongue: true }); for (let i = 0; i < 7; i++) { const s = (i - 3) / 3; p.stroke([[s * 14, -112], [s * 44, -154 + 20 * Math.abs(s)], [s * 74, -90], [s * 70, -20]], taper(6, 0.3), i % 2 ? CORAL : GREEN); } }],
  /** The towers: candles that watch the road. */
  stalk: [[-90, -420, 90, 20], (p) => {
    p.shape([[-70, 10], [-60, -26], [-34, -44], [34, -44], [60, -26], [70, 10], [0, 18]], PAPER, 5); for (let i = 0; i < 6; i++) tooth(p, -52 + i * 21, -8, 19, 20, { kind: 'molar', lw: 2 }); p.limb([[0, -36], [-14, -130], [10, -240], [0, -350]], (t) => 72 - 30 * t + 8 * Math.sin(t * 20), PAPER, 5, 0.55); for (let j = 0; j < 4; j++) { const y = -78 - j * 74, x = [-6, -10, 4, 6][j]!, w = 38 - j * 4; const q: P[] = [[x - w, y], [x, y - 9], [x + w, y], ...drips(x + w, x - w, y + 12, 44, 5, j * 2 + 3)]; p.shape(q, j % 2 ? PAPER : GREEN, 4); p.hatch(q, (a) => (a - x) / w * 0.8 + 0.08, { angle: 1.4, gap: 5.5 }); }
    p.shape([[-36, -344], [-46, -366], [-30, -384], [30, -384], [46, -366], [36, -344], [0, -334]], CORAL, 4.5); mouth(p, -2, -206, 15, 11, { teeth: 5 });
  }],
  orb: [[-130, -120, 130, 110], (p) => { p.shape(oval(0, 0, 90, 80), PAPER, 5); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.2; p.stroke([at(0, 0, 84, a), at(0, 0, 66, a + 0.1), at(0, 0, 54, a - 0.04)], taper(5), CORAL); } p.hatch(oval(0, 0, 90, 80), (x, y) => (x + y) / 130, { angle: 0.8, gap: 6, bend: 0.1 }); }],
  orbIris: [[-60, -60, 60, 60], (p) => { p.fill(oval(0, 0, 46), GREEN); for (let i = 0; i < 34; i++) p.stroke([at(0, 0, 18, (i / 34) * TAU), at(0, 0, 44 - 8 * hash(i), (i / 34) * TAU)], taper(4, 0.2)); p.stroke(oval(0, 0, 46), 6, BLACK, { closed: true }); p.fill(oval(0, 0, 20), BLACK); p.fill(oval(-13, -14, 8, 6), PAPER); }],
  orbLid: [[-140, -140, 140, 20], (p) => { const q: P[] = [[-98, 6], [-92, -46], [-50, -88], [0, -98], [50, -88], [92, -46], [98, 6], [50, 14], [0, 17], [-50, 14]]; p.shape(q, GREEN, 5); p.hatch(q, (_, y) => 0.2 + Math.max(0, -y - 30) / 100, { angle: 0, bend: 0.18, gap: 6 }); p.stroke([[-98, 6], [0, 17], [98, 6]], swell(10, 0.5)); for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9; p.stroke([[mix(-92, 92, t), 10], [mix(-104, 104, t), -8 + 4], [mix(-128, 128, t), -20]], taper(7)); } }],
  /** The boulevard: one long tongue, laid out in welcome. Its near end is at the foot. */
  tongue: [[-150, -1500, 150, 1500], (p) => {
    const q: P[] = []; for (let y = -1500; y <= 1500; y += 60) q.push([-128 + 9 * Math.sin(y * 0.011), y]); for (let y = 1500; y >= -1500; y -= 60) q.push([128 + 9 * Math.sin(y * 0.013 + 2), y]); p.shape(q, CORAL, 7, { off: [3, 2] }); p.within(q, () => { for (let y = -1500; y < 1500; y += 26) for (const s of [-1, 1]) p.stroke([[s * 128, y], [s * 96, y + 9], [s * (70 - 18 * hash(y)), y + 8]], taper(6)); p.dots(q, 900, [2, 5], BLACK, (x) => 0.35 + Math.abs(x) / 170); p.dots(q, 420, [2, 4.6], PAPER, (x) => 1 - Math.abs(x) / 130); });
    p.stroke(Array.from({ length: 40 }, (_, i) => [5 * Math.sin(i * 0.9), -1500 + i * 77] as P), (t) => 9 + 4 * Math.sin(t * 60)); p.stroke(Array.from({ length: 40 }, (_, i) => [8 + 5 * Math.sin(i * 0.9), -1500 + i * 77] as P), 3, PAPER);
  }],
  /** Where it comes from. */
  maw: [[-300, -300, 300, 190], (p) => { mouth(p, 0, -40, 232, 128, { teeth: 11, deep: true, fang: true, lips: 0.34 }); eye(p, -186, -224, 32, { iris: GREEN, lashes: 9, turn: 0.2, look: [0.3, 0.5] }); eye(p, 186, -224, 32, { iris: GREEN, lashes: 9, turn: -0.2, look: [-0.3, 0.5] }); }],
  ring: [[-120, -120, 120, 120], (p) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; tooth(p, ...at(0, 0, 84, a), 28, 26, { turn: a - Math.PI / 2, kind: 'fang' }); } p.stroke(oval(0, 0, 84), 8, CORAL, { closed: true }); }],
  crumb: [[-20, -20, 20, 20], (p) => tooth(p, 0, -12, 18, 24, { kind: 'molar' })],
};

// ---- The hall, which is a mouth ------------------------------------------------------------------
const hall: Record<string, Art> = {
  gullet: [[-1100, -700, 1100, 700], (p) => {
    p.c.fillStyle = BLACK; p.c.fillRect(-1100, -700, 2200, 1400); for (let i = 0; i < 17; i++) { const r = 1240 * 0.80 ** i; const q: P[] = Array.from({ length: 40 }, (_, k) => { const a = (k / 40) * TAU; const w = 1 + 0.05 * Math.sin(a * 6 + i * 1.3) + 0.03 * Math.sin(a * 11 + i); return [Math.cos(a) * r * w, Math.sin(a) * r * 0.74 * w - 40 * (1 - r / 1240)] as P; }); p.fill(q, i % 2 ? BLACK : [CORAL, tint(0.35, 1), tint(0, 0.8)][(i / 2) % 3 | 0]!); if (i % 2 === 0) p.hatch(q, (x, y) => 0.30 + 0.45 * noise(x * 0.01, y * 0.01 + i) + 0.4 * Math.max(0, (y + 40) / (r * 0.8)), { angle: 1.57, gap: 11 }); p.stroke(q, Math.max(2, r * 0.012), BLACK, { closed: true }); }
    eye(p, 0, -34, 20, { iris: GREEN, lashes: 0 });
  }],
  /** The chandelier is a uvula with ambitions. */
  uvula: [[-220, -20, 220, 420], (p) => {
    const q: P[] = [[-70, -16], [-52, 70], [-30, 150], [-46, 220], [-44, 276], [0, 308], [44, 276], [46, 220], [30, 150], [52, 70], [70, -16]]; p.shape(q, CORAL, 7); p.hatch(q, (x, y) => (x / 60) * 0.9 + 0.12 + 0.2 * Math.max(0, y / 300), { angle: 1.4, gap: 7 }); p.fill([[-26, 214], [-18, 262], [-6, 276], [-14, 232]], PAPER);
    for (const [r, y, n] of [[190, 176, 7], [112, 96, 5]] as const) { p.stroke([[-r, y - 20], [-r * 0.6, y + 14], [0, y + 26], [r * 0.6, y + 14], [r, y - 20]], 12); p.stroke([[-r, y - 24], [-r * 0.6, y + 10], [0, y + 22], [r * 0.6, y + 10], [r, y - 24]], 3, GREEN); for (let i = 0; i < n; i++) { const s = mix(-1, 1, i / (n - 1)); candle(p, s * r, y - 12 + 34 * (1 - s * s), 17, 40, i); } }
  }],
  sideTeeth: [[-60, -520, 420, 460], (p) => { for (let i = 5; i >= 0; i--) { const t = i / 5, s = mix(1.15, 0.42, t), x = 40 + 330 * t; tooth(p, x, -300 + 90 * t, 150 * s, 250 * s, { kind: 'molar', lw: 5 * s + 1, crack: i % 2 === 0, gold: i === 3 }); tooth(p, x + 8, 420 - 180 * t, 145 * s, -215 * s, { kind: 'molar', lw: 5 * s + 1, gold: i === 1 }); } p.fill([[-60, -520], [420, -520], [420, -200], [250, -238], [100, -290], [-60, -330]], tint(0.25, 1), { smooth: false }); p.hatch([[-60, -520], [420, -520], [420, -200], [250, -238], [100, -290], [-60, -330]], (_, y) => 0.25 + (y + 520) / -500 + 0.5, { angle: 1.5, gap: 9, smooth: false }); p.stroke([[-60, -330], [100, -290], [250, -238], [420, -200]], 9); p.fill([[-60, 460], [420, 460], [420, 236], [250, 292], [100, 366], [-60, 420]], tint(0.25, 1), { smooth: false }); p.stroke([[-60, 420], [100, 366], [250, 292], [420, 236]], 9); }],
  stage: [[-1000, -330, 1000, 330], (p) => {
    const q = oval(0, 0, 960, 300, 0, 40); p.shape(q, CORAL, 9); p.within(q, () => { p.hatch(q, (x, y) => 0.10 + 0.75 * Math.max(0, Math.hypot(x / 960, y / 300) - 0.55) * 2 + 0.18 * noise(x * 0.01, y * 0.02), { angle: 0.0, gap: 9, bend: -0.03 }); p.dots(q, 700, [3, 8], BLACK, (x, y) => 0.25 + 0.7 * Math.hypot(x / 960, y / 300)); p.dots(q, 380, [3, 7], PAPER, (x, y) => 1 - Math.hypot(x / 960, y / 300)); p.stroke([[-20, -300], [14, -120], [-10, 60], [8, 300]], (t) => 6 + 18 * t); p.stroke([[-10, -300], [26, -120], [2, 60], [22, 300]], (t) => 2 + 5 * t, PAPER); });
    p.stroke(oval(0, 10, 620, 176, 0, 40), 5, BLACK, { closed: true }); for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; p.dot(Math.cos(a) * 650, 10 + Math.sin(a) * 186, 6, GREEN); }
  }],
  drape: [[-60, -560, 420, 600], (p) => { // velvet, or lip
    const q: P[] = [[-60, -560], [400, -560], [370, -420], [290, -300], [190, -190], [150, -60], [176, 60], [120, 200], [96, 380], [130, 600], [-60, 600]]; p.fill(q, CORAL, { smooth: false }); p.hatch(q, (x, y) => 0.32 + 0.6 * Math.max(0, Math.sin((x + 60) * 0.045 + Math.sin(y * 0.006) * 1.4 - y * 0.002)), { angle: 1.62, gap: 8, smooth: false }); p.stroke(q.slice(1, 10), 11); for (let i = 0; i < 6; i++) p.stroke([[40 + i * 58, -560], [20 + i * 42, -330], [0 + i * 26, -60], [-10 + i * 24, 220], [-16 + i * 28, 600]], swell(13, 0.3)); p.stroke([[-60, -40], [40, -10], [170, 30]], 26, GREEN); p.stroke([[-60, -40], [40, -10], [170, 30]], 4); for (let i = 0; i < 5; i++) p.limb([[168, 34], [178 + i * 6 - 12, 84], [174 + i * 11 - 22, 150]], (t) => 15 - 9 * t, GREEN, 3, 0);
  }],
  /** The proscenium. It can close. */
  teethUp: [[-1100, -420, 1100, 230], (p) => { p.fill([[-1100, -420], [1100, -420], [1100, -40], [700, 6], [300, 26], [0, 30], [-300, 26], [-700, 6], [-1100, -40]], BLOOD, { smooth: false }); for (let i = 0; i < 15; i++) { const u = (i - 7) / 7, x = u * 1010, y = 6 - 60 * u * u; const f = Math.abs(i - 7) === 3; tooth(p, x, y, 142, (f ? 200 : 134) * (1 - 0.18 * Math.abs(u)), { kind: f ? 'fang' : Math.abs(i - 7) > 4 ? 'molar' : 'incisor', gold: i === 5, crack: i === 8 || i === 12, lw: 7 }); } const g: P[] = [[-1100, -420], [1100, -420], [1100, -46]]; const low: P[] = []; for (let i = 14; i >= 0; i--) { const u = (i - 7) / 7, x = u * 1010, y = 14 - 60 * u * u; low.push([x + 72, y + 26], [x, y - 12]); } low.push([-1100, -30]); const m = [...g, ...low]; p.fill(m, tint(0.15, 1), { smooth: false }); p.hatch(m, (x, y) => 0.22 + Math.max(0, -y - 60) / 240 + 0.25 * noise(x * 0.01, 3), { angle: 1.57, gap: 9, smooth: false }); p.stroke(low, 8); }],
  teethLow: [[-1100, -230, 1100, 420], (p) => { for (let i = 0; i < 17; i++) { const u = (i - 8) / 8, x = u * 1030, y = 20 + 40 * u * u; tooth(p, x, y, 126, -(112 + 26 * hash(i, 4)) * (1 - 0.15 * Math.abs(u)), { kind: Math.abs(i - 8) > 4 ? 'molar' : 'incisor', gold: i === 11, crack: i === 6, lw: 7 }); } const low: P[] = []; for (let i = 0; i < 17; i++) { const u = (i - 8) / 8, x = u * 1030, y = 8 + 40 * u * u; low.push([x - 64, y - 22], [x, y + 16]); } const m: P[] = [...low, [1100, 40], [1100, 420], [-1100, 420]]; p.fill(m, tint(0.15, 1), { smooth: false }); p.hatch(m, (x, y) => 0.24 + Math.max(0, y - 60) / 240 + 0.25 * noise(x * 0.01, 9), { angle: 1.57, gap: 9, smooth: false }); p.stroke(low, 8); }],
  /** The audience. */
  patron0: [[-90, -170, 90, 40], (p) => { p.fill([[-86, 40], [-74, -20], [-40, -40], [-34, -86], [-30, -92], [-34, -160], [34, -162], [30, -92], [36, -84], [40, -40], [74, -20], [86, 40]], BLACK); p.fill([[-56, -88], [56, -88], [54, -96], [-54, -98]], BLACK, { smooth: false }); }],
  patron1: [[-90, -170, 90, 40], (p) => { p.fill([[-80, 40], [-62, -16], [-30, -34], [-44, -76], [-34, -118], [0, -132], [34, -118], [44, -76], [30, -34], [62, -16], [80, 40]], BLACK); for (let i = 0; i < 7; i++) p.stroke([[-30 + i * 10, -120], [-44 + i * 15, -146 - 12 * Math.sin(i)], [-54 + i * 18, -160]], taper(9)); }],
  patron2: [[-90, -170, 90, 40], (p) => { p.fill([[-84, 40], [-70, -14], [-34, -30], [-40, -70], [-60, -120], [-78, -150], [-44, -128], [-20, -108], [0, -112], [20, -108], [44, -128], [78, -150], [60, -120], [40, -70], [34, -30], [70, -14], [84, 40]], BLACK); }],
  stare: [[-34, -26, 34, 24], (p) => { p.fill([[-28, 2], [-14, -12], [0, -16], [14, -12], [28, 0], [12, 11], [0, 13], [-14, 10]], PAPER); }], stareDot: [[-10, -10, 10, 10], (p) => { p.fill(oval(0, 0, 7), BLACK); }],
  splat0: [[-120, -120, 120, 120], (p) => splat(p, 1)], splat1: [[-120, -120, 120, 120], (p) => splat(p, 2)], smoke0: [[-110, -110, 110, 110], (p) => puff(p, 1)], smoke1: [[-110, -110, 110, 110], (p) => puff(p, 4)],
  drop: [[-14, -14, 14, 14], (p) => p.dot(0, 0, 9, CORAL)], blob: [[-14, -14, 14, 14], (p) => p.dot(0, 0, 10, BLACK)],
  burst: [[-240, -240, 240, 240], (p) => { const q: P[] = []; for (let i = 0; i < 34; i++) q.push(at(0, 0, i % 2 ? 78 + 30 * hash(i) : 170 + 66 * hash(i, 2), (i / 34) * TAU)); p.fill(q, BLACK, { smooth: false }); p.fill(move(q, 0, 0, 0.84), CORAL, { smooth: false }); p.fill(move(q, 0, 0, 0.60), GREEN, { smooth: false }); p.fill(move(q, 0, 0, 0.38), PAPER, { smooth: false }); }],
  shade: [[-160, -34, 160, 34], (p) => { p.hatch(oval(0, 0, 150, 28), () => 0.95, { angle: 0, gap: 7 }); }],
};
function splat(p: Pen, s: number): void { const col = s === 1 ? BLACK : CORAL, q: P[] = []; for (let i = 0; i < 18; i++) q.push(at(0, 0, 40 + 14 * hash(i, s), (i / 18) * TAU)); p.fill(q, col); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + hash(i, s) * 0.4, r = 62 + 46 * hash(i, s + 9); p.stroke([at(0, 0, 34, a), at(0, 0, r * 0.8, a), at(0, 0, r, a)], (t) => 15 * (1 - t) ** 2 + 3, col); p.dot(...at(0, 0, r, a), 4 + 5 * hash(i, s + 2), col); } for (let i = 0; i < 16; i++) p.dot(...at(0, 0, 60 + 54 * hash(i, s + 4), hash(i, s + 5) * TAU), 2 + 6 * hash(i, s + 6), s === 1 ? BLACK : CORAL); }
function puff(p: Pen, s: number): void { const q: P[] = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, [x, y] = at(0, 0, 68 + 8 * hash(i, s), a); for (let k = -3; k <= 3; k++) q.push(at(x, y, 28, a + k * 0.46)); } p.shape(q, PAPER, 5); p.hatch(q, (x, y) => (x + y) / 110 + 0.12, { angle: -0.6, gap: 8, bend: 0.1 }); for (let i = 0; i < 4; i++) { const [x, y] = at(0, 0, 34, i * 1.7 + s); p.stroke([at(x, y, 20, 0 + i), at(x, y, 20, 1.6 + i), at(x, y, 16, 3.2 + i), at(x, y, 7, 4.6 + i)], swell(5, 0.2)); } }

const words = (s: string, h: number, o: Parameters<typeof letter>[5] = {}): Art => { const w = measure(s, h); return [[-w / 2 - h * 0.4, -h * 0.9, w / 2 + h * 0.4, h * 0.95], (p) => letter(p, s, -w / 2, -h / 2, h, o)]; };
export const ART: Record<string, Art> = { ...duchess, ...reliquary, minion0: [[-60, -150, 66, 8], (p) => molar(p, 0)], minion1: [[-60, -150, 66, 8], (p) => molar(p, 1)], minion2: [[-60, -150, 66, 8], (p) => molar(p, 2)], ...board, ...hall };
export { words, type Art };
