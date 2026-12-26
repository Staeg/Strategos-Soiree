import * as THREE from 'three';
import { EDGE, LEVELS, RANGE } from './env.ts';

// Development only: draws and filters each place's reflections, for load/bake-env.ts to save as a picture.
export const ROOMS: Record<string, [top: number, bottom: number, panels: Panel[]]> = {
  board: [0x4a5f78, 0x2a1a0e, [[14, 6, -8, 7, 6, 0xffb060, 7], [-10, 12, 6, 6, 6, 0xa8c4e8, 2]]],
  arena: [0x0e181c, 0x050403, [[0, 5, -14, 5, 6, 0xff9a40, 9], [-13, 4, -3, 1.6, 9, 0x3fb0c0, 9], [13, 4, -3, 1.6, 9, 0x3fb0c0, 9], [-3, 8, 12, 7, 0.9, 0xffe8c8, 13], [6, 2, 14, 0.8, 6, 0xffe0b8, 8]]],
};

/** Something for brass to reflect: a few glowing panels in a dark room. [x, y, z, w, h, colour, strength] */
export type Panel = [number, number, number, number, number, number, number];
export function bake(r: THREE.WebGLRenderer, top: number, bottom: number, panels: Panel[]): THREE.WebGLCubeRenderTarget {
  const s = new THREE.Scene();
  const sky = new THREE.SphereGeometry(20, 24, 12); const c = new Float32Array(sky.attributes.position!.count * 3); const [a, b] = [new THREE.Color(top), new THREE.Color(bottom)];
  for (let i = 0; i < c.length / 3; i++) new THREE.Color().copy(b).lerp(a, THREE.MathUtils.smoothstep(sky.attributes.position!.getY(i), -8, 14)).toArray(c, i * 3);
  sky.setAttribute('color', new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [x, y, z, w, h, col, k] of panels) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  const p = new THREE.PMREMGenerator(r); const t = p.fromScene(s, 0.02, 0.1, 100, { size: EDGE }); p.dispose();
  s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
  return t;
}

/** The filtered cube as one picture: six faces across, one row per level of roughness after the first. */
export function sheet(name: string): string {
  const r = new THREE.WebGLRenderer(); const t = bake(r, ...ROOMS[name]!); const gl = r.getContext() as WebGL2RenderingContext;
  const cv = document.createElement('canvas'); cv.width = EDGE * 3; cv.height = EDGE; const cx = cv.getContext('2d')!; cx.fillRect(0, 0, cv.width, cv.height); const fb = gl.createFramebuffer(); const tex = (r.properties.get(t.texture) as { __webglTexture: WebGLTexture }).__webglTexture;
  for (let l = 1, y = 0, n = EDGE >> 1; l < LEVELS; l++, y += n, n >>= 1) for (let f = 0; f < 6; f++) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, tex, l);
    const px = new Float32Array(n * n * 4); gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, px); const im = cx.createImageData(n, n);
    for (let i = 0; i < px.length; i++) im.data[i] = i % 4 === 3 ? 255 : Math.round(Math.cbrt(Math.min(1, px[i]! / RANGE)) * 255);
    cx.putImageData(im, f * n, y);
  }
  if (gl.getError()) throw new Error('could not read the cube back'); return `${t.texture.mipmaps!.length} ${cv.toDataURL('image/png')}`;
}
