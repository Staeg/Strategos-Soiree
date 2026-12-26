import * as THREE from 'three';
import { Post, type Grade } from './post.ts';
import { shared } from './surface.ts';

/** A place the camera can be: the board or an arena. */
export interface Place {
  scene: THREE.Scene;
  grade: Grade;
  update(dt: number, time: number): void;
  /** Draws whatever the main pass needs first, such as the floor's reflection. */
  before?(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera): void;
}

export const TIERS = {
  high: { dpr: 1.5, samples: 4, shadow: 2048, mirror: 0.5 },
  medium: { dpr: 1, samples: 2, shadow: 1024, mirror: 0.34 },
  low: { dpr: 0.75, samples: 0, shadow: 512, mirror: 0 },
};
export type Tier = keyof typeof TIERS;

export class Stage {
  readonly r: THREE.WebGLRenderer;
  readonly cam = new THREE.PerspectiveCamera(32, 1, 0.3, 400);
  readonly post: Post;
  tier: Tier = 'high';
  place: Place | null = null;
  time = 0;
  /** Called before each frame is drawn. */
  onFrame: (dt: number) => void = () => {};
  /** Longest and recent frame times, for the load tests. */
  readonly frames: number[] = [];
  private slow = 0;
  private readonly depth = new THREE.MeshDepthMaterial({ side: THREE.BackSide });

  constructor(canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, context: canvas.getContext('webgl2')!, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    this.r.toneMapping = THREE.NoToneMapping;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.r.info.autoReset = false;
    const forced = new URLSearchParams(location.search).get('tier'); if (forced && forced in TIERS) { this.tier = forced as Tier; this.slow = -Infinity; }
    this.post = new Post(this.r, TIERS[this.tier].samples);
    addEventListener('resize', () => this.resize()); this.resize(); this.post.compile();
  }

  resize(): void {
    const t = TIERS[this.tier], dpr = Math.min(devicePixelRatio, t.dpr) * (this.tier === 'low' ? 0.75 : 1);
    this.r.setPixelRatio(dpr); this.r.setSize(innerWidth, innerHeight, false);
    const w = Math.floor(innerWidth * dpr), h = Math.floor(innerHeight * dpr);
    this.post.scene.samples = t.samples; this.post.scene.dispose(); this.post.resize(w, h); shared.uScreen.value.set(w, h);
    this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix();
  }

  private last = 0;
  start(): void {
    this.r.setAnimationLoop((now) => {
      const real = this.last ? now - this.last : 16; this.last = now; this.frames.push(real); if (this.frames.length > 4000) this.frames.shift();
      const dt = Math.min(real, 100) / 1000; this.time += dt; shared.uTime.value = this.time;
      this.onFrame(dt); this.place?.update(dt, this.time);
      this.draw(); this.adapt(real);
    });
  }
  draw(): void {
    if (!this.place) return;
    this.r.info.reset();
    this.cam.updateMatrixWorld();
    this.place.before?.(this.r, this.cam);
    this.r.setRenderTarget(this.post.scene); this.r.clear(); this.r.render(this.place.scene, this.cam);
    this.post.render(this.time);
  }
  /** A machine that keeps missing frames gets a lighter tier; it never climbs back mid-match. */
  private adapt(ms: number): void {
    if (document.hidden || ms > 250 || this.time < 3) return;
    this.slow = Math.max(0, this.slow + (ms > 21 ? 1 : -0.5));
    if (this.slow > 90 && this.tier !== 'low') { this.tier = this.tier === 'high' ? 'medium' : 'low'; this.slow = 0; this.resize(); }
  }
  /** Compiles a place's shaders and uploads it without showing it. */
  async warm(p: Place): Promise<void> {
    const casters: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [];
    p.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.castShadow) { casters.push([m, m.material]); m.customDepthMaterial = this.depth; } });
    this.r.setRenderTarget(this.post.scene); this.r.compile(p.scene, this.cam);
    // three.js would only discover the shadow shaders in the first frame, and then wait for each in turn.
    for (const [m] of casters) m.material = this.depth; const fog = p.scene.fog; p.scene.fog = null;
    const only = new THREE.Group(); only.children = casters.map(([m]) => m); this.r.compile(only, this.cam, p.scene); for (const [m, was] of casters) m.material = was; p.scene.fog = fog; this.r.setRenderTarget(null);
    // or the driver only hears of them with the next frame
    while (this.r.info.programs!.some((x) => !(x as unknown as { isReady(): boolean }).isReady())) await new Promise((ok) => setTimeout(ok, 8));
  }
}
