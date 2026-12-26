import * as THREE from 'three';
import { fetchPack } from './packs.ts';

/** Reflections come ready filtered (load/bake-env.ts): filtering them here cost half a second of shader compiling. */
export const EDGE = 256, LEVELS = 6, RANGE = 16;

export async function environment(r: THREE.WebGLRenderer, name: string, priority: 'high' | 'low' = 'high'): Promise<THREE.Texture> {
  const img = await createImageBitmap(new Blob([await fetchPack(`env-${name}.webp`, priority)], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const cx = new OffscreenCanvas(img.width, img.height).getContext('2d', { willReadFrequently: true })!; cx.drawImage(img, 0, 0); img.close();
  const half = Uint16Array.from({ length: 256 }, (_, i) => THREE.DataUtils.toHalfFloat((i / 255) ** 3 * RANGE));
  const t = new THREE.WebGLCubeRenderTarget(EDGE, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false });
  for (let l = 0; l < LEVELS; l++) t.texture.mipmaps!.push({ width: EDGE >> l, height: EDGE >> l } as never);
  (t.texture as unknown as { isPMREMTexture: boolean }).isPMREMTexture = true;
  r.initRenderTarget(t); const gl = r.getContext() as WebGL2RenderingContext;
  r.state.bindTexture(gl.TEXTURE_CUBE_MAP, (r.properties.get(t.texture) as { __webglTexture: WebGLTexture }).__webglTexture);
  for (const k of [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL]) gl.pixelStorei(k, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  const send = (l: number, f: number, n: number, px: Uint8ClampedArray) => gl.texSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, l, 0, 0, n, n, gl.RGBA, gl.HALF_FLOAT, Uint16Array.from(px, (v) => half[v]!));
  for (let l = 1, y = 0, n = EDGE >> 1; l < LEVELS; l++, y += n, n >>= 1) for (let f = 0; f < 6; f++) send(l, f, n, cx.getImageData(f * n, y, n, n).data);
  // Only a perfect mirror would read the sharpest level, and there is none: it is neither shipped nor ever sampled.
  gl.texParameterf(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_LOD, 1);
  return t.texture;
}
