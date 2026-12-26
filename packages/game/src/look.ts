// Development only: turns one model round under combat light. look.html?m=duchess&a=30&d=4&y=1.2
import * as THREE from 'three';
import { bake } from './stage/env-bake.ts';
import { blankDetail, loadDetail, meshIn, model } from './stage/packs.ts';
import { Post } from './stage/post.ts';
import { shared, surface } from './stage/surface.ts';
const q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(q.get(k) ?? d);
const r = new THREE.WebGLRenderer({ antialias: false }); document.body.append(r.domElement); r.shadowMap.enabled = true;
const w = innerWidth, h = innerHeight; r.setPixelRatio(1); r.setSize(w, h);
const s = new THREE.Scene(); s.background = new THREE.Color(0x15171a); const cam = new THREE.PerspectiveCamera(30, w / h, 0.1, 200);
blankDetail(); await loadDetail(8); shared.uDress.value = 1; shared.uRim.value.set(0.02, 0.035, 0.04);
s.environment = bake(r, 0x1a2329, 0x070504, [[7, 5, 5, 1.6, 6, 0xffb765, 14], [-8, 4, -2, 1.2, 9, 0x5fc4d8, 10], [0, 6, 9, 6, 0.9, 0xfff0d0, 12]]).texture; s.environmentIntensity = 0.55;
const key = new THREE.DirectionalLight(0xffcf98, 2.0); key.position.set(4, 7, 5); key.castShadow = true; s.add(key); const back = new THREE.DirectionalLight(0x6fc8e0, 1.5); back.position.set(-5, 4, -6); s.add(back);
const g = await model(`${q.get('m')}.glb`); const m = meshIn(g); m.material = surface(q.has('baked') ? { baked: 1 } : {}); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; s.add(g);
const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 40), new THREE.MeshStandardMaterial({ color: 0x3a342c, roughness: 0.7 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; if (!q.has('nofloor')) s.add(floor);
const a = num('a', 25) * Math.PI / 180, d = num('d', 6), y = num('y', 1.25), e = num('e', 8) * Math.PI / 180; cam.position.set(Math.sin(a) * Math.cos(e) * d, y + Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d); cam.lookAt(0, y, 0);
const post = new Post(r, 4); post.resize(w, h); post.grade({ exposure: 1, saturation: 0.75, contrast: 1.05, bloom: 0.35, vignette: 0.4, grain: 0.03, tilt: 0, shadows: new THREE.Color(0.95, 1, 1.02), lights: new THREE.Color(1.03, 1, 0.95) });
r.setAnimationLoop((t) => { shared.uTime.value = t / 1000; r.setRenderTarget(post.scene); r.clear(); r.render(s, cam); post.render(t / 1000); document.title = 'ready'; });
