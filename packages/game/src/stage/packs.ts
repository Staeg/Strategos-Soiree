import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { shared } from './surface.ts';

const urls = import.meta.glob<string>('../packs/*', { eager: true, query: '?url', import: 'default' });
export const packUrl = (file: string): string => {
  const u = urls[`../packs/${file}`];
  if (!u) throw new Error(`No pack called ${file}`);
  return u;
};

/** A lost connection only delays a download: it waits for the network and tries again. */
export async function fetchPack(file: string, priority: 'high' | 'low' = 'high'): Promise<ArrayBuffer> {
  const started = await globalThis.__early?.get(packUrl(file)); globalThis.__early?.delete(packUrl(file)); if (started) return started;
  for (let wait = 400; ; wait = Math.min(wait * 2, 6000)) {
    try {
      const r = await fetch(packUrl(file), { priority });
      if (r.ok) return await r.arrayBuffer();
      if (r.status < 500) throw Object.assign(new Error(`${file}: ${r.status}`), { fatal: true });
    } catch (e) { if ((e as { fatal?: boolean }).fatal) throw e; }
    if (!navigator.onLine) await Promise.race([new Promise((ok) => addEventListener('online', ok, { once: true })), new Promise((ok) => setTimeout(ok, 6000))]);
    await new Promise((ok) => setTimeout(ok, wait));
  }
}

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export interface Pack { scene: THREE.Group; notes: unknown; get(name: string): THREE.Mesh }
export async function pack(file: string, priority: 'high' | 'low' = 'high'): Promise<Pack> {
  const g = await gltf.parseAsync(await fetchPack(file, priority), '');
  const { gltfExtensions: _, ...notes } = g.userData as Record<string, unknown>;
  return { scene: g.scene, notes, get: (name) => { const m = g.scene.getObjectByName(name); if (!m) throw new Error(`${file} has no ${name}`); return meshIn(m); } };
}
export const model = async (file: string): Promise<THREE.Group> => (await pack(file)).scene;
export const meshIn = (g: THREE.Object3D): THREE.Mesh => {
  let m: THREE.Mesh | undefined; g.traverse((o) => { if (!m && (o as THREE.Mesh).isMesh) m = o as THREE.Mesh; });
  if (!m) throw new Error('The pack holds no mesh');
  return m;
};

const LAYERS = 4;
/** Flat grey until the brushwork arrives, so nothing recompiles when it does. */
export function blankDetail(): void {
  const t = new THREE.DataArrayTexture(new Uint8Array(LAYERS).fill(128), 1, 1, LAYERS); t.format = THREE.RedFormat; t.needsUpdate = true;
  shared.uDetail.value = t;
}
export async function loadDetail(anisotropy: number): Promise<void> {
  const img = await createImageBitmap(new Blob([await fetchPack('detail.webp')], { type: 'image/webp' }));
  const N = img.width; const cv = new OffscreenCanvas(N, img.height); const cx = cv.getContext('2d', { willReadFrequently: true })!; cx.drawImage(img, 0, 0); img.close();
  const px = cx.getImageData(0, 0, N, N * LAYERS).data; const grey = new Uint8Array(N * N * LAYERS); for (let i = 0; i < grey.length; i++) grey[i] = px[i * 4]!;
  const t = new THREE.DataArrayTexture(grey, N, N, LAYERS);
  Object.assign(t, { format: THREE.RedFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy, needsUpdate: true });
  shared.uDetail.value?.dispose(); shared.uDetail.value = t;
}
