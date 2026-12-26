import sharp from 'sharp';
import { rng } from './rng.mjs';

/**
 * The only texture in the game: four tiling grey layers stacked in one tall
 * image. Colour lives in the models; these are the brushwork over it.
 *   0 brush strokes   1 scratched metal   2 masonry   3 weave and leaves
 */
const N = 512;
export async function detail(file) {
  const out = Buffer.alloc(N * N * 4);
  const layer = (k, fn) => {
    const f = fn(); let lo = Infinity, hi = -Infinity;
    const s = [...f].filter((_, i) => i % 97 === 0).sort((a, b) => a - b); lo = s[Math.floor(s.length * .01)]; hi = s[Math.floor(s.length * .99)];
    for (let i = 0; i < N * N; i++) out[k * N * N + i] = Math.max(0, Math.min(255, 255 * (f[i] - lo) / (hi - lo)));
  };
  /** Lays down `n` opaque strokes, wrapping at the edges. */
  const strokes = (r, n, len, wid, angle, base) => {
    const f = new Float32Array(N * N).fill(.5); if (base) f.set(base);
    for (let i = 0; i < n; i++) {
      const cx = r() * N, cy = r() * N, a = angle(r, cx / N, cy / N), L = len * (.5 + r()), W = wid * (.5 + r()), v = r();
      const c = Math.cos(a), s = Math.sin(a), R = Math.ceil(L + W), bend = (r() - .5) * .6 / L, ph = r() * 9;
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const u = x * c + y * s; let w = -x * s + y * c; w += u * u * bend;
        const e = Math.max(Math.abs(u) / L, Math.abs(w) / W); if (e >= 1) continue;
        const bristle = .5 + .5 * Math.sin(w * 2.3 + ph) * Math.sin(w * .9 + ph * 2);
        const k = Math.min(1, (1 - e) * 4) * (.35 + .5 * bristle);
        const at = ((Math.floor(cy + y) % N + N) % N) * N + ((Math.floor(cx + x) % N + N) % N);
        f[at] = f[at] * (1 - k) + (v * .8 + bristle * .2) * k;
      }
    }
    return f;
  };
  layer(0, () => strokes(rng(1), 5200, 24, 5.5, (r, x, y) => Math.sin(x * 6.283) * .9 + Math.cos(y * 6.283) * .9 + (r() - .5) * .8));
  layer(1, () => { const b = strokes(rng(2), 500, 40, 26, (r) => r() * 3.14); for (let i = 0; i < b.length; i++) b[i] = .5 + (b[i] - .5) * .55; return strokes(rng(3), 1500, 46, 1.1, (r) => (r() < .7 ? .4 + r() * .3 : r() * 3.14), b); });
  layer(2, () => {
    const r = rng(4), rows = 12, f = strokes(rng(5), 3000, 12, 4, (q) => q() * 3.14); const tone = Array.from({ length: rows * 6 }, () => r());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const row = Math.floor(y / N * rows), u = (x / N * 6 + (row % 2) * .5) % 6, c = Math.floor(u), v = y / N * rows - row;
      const wob = .03 * Math.sin(x * .1 + row) * Math.sin(y * .13 + c), d = Math.min((u - c) * 2, (1 - (u - c)) * 2, v, 1 - v) + wob;
      const m = Math.min(1, Math.max(0, (d - .05) / .09)); f[y * N + x] = m * (.35 + .4 * tone[row * 6 + c] + .3 * f[y * N + x]);
    }
    return f;
  });
  layer(3, () => {
    const f = strokes(rng(6), 9000, 9, 4.5, (r) => r() * 3.14);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) f[y * N + x] = f[y * N + x] * .78 + .22 * (.5 + .5 * Math.sin((x + y) * Math.PI / 4) * Math.sin((x - y) * Math.PI / 4));
    return f;
  });
  await sharp(out, { raw: { width: N, height: N * 4, channels: 1 } }).webp({ quality: 72, effort: 6 }).toFile(file);
}
