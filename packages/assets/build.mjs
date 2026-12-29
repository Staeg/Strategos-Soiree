// Turns Blender scripts into the packs the game loads.
//   node build.mjs                every asset
//   node build.mjs duchess arena  only these
//   node build.mjs --pack [names] repack raw/ without running Blender
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Logger, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, reorder, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { detail } from './detail.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const RAW = join(here, 'raw'), OUT = join(here, '../game/src/packs');
const args = process.argv.slice(2);
const packOnly = args.includes('--pack');
const wanted = args.filter((a) => !a.startsWith('-'));
const all = readdirSync(join(here, 'blender')).filter((f) => f.endsWith('.py') && !/^(lib|cast|sculpt|sculpt_hand|duchess_\w+|plates)\.py$/.test(f)).map((f) => f.slice(0, -3));
const names = wanted.length ? wanted : [...all, 'detail'];
/** Heroes also get a small version for the board: this share of their triangles. */
const SMALL = { duchess: 0.05, reliquary: 0.06 };

const blender = process.env.BLENDER ?? 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe';
const run = (name) => new Promise((ok, no) => {
  const p = spawn(blender, ['--background', '--factory-startup', '--python-exit-code', '1', '--python', join(here, 'blender', `${name}.py`), '--', RAW]);
  let out = '';
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  p.on('close', (code) => (code ? no(new Error(`${name}\n${out.split('\n').slice(-25).join('\n')}`)) : ok()));
});

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.ERROR)).registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

/** Positions keep real units (the shader maps its brushwork by them), snapped to a grid so they compress. */
const snap = (grid) => (doc) => {
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const each = (name, fn, Type, normalized) => {
      const a = prim.getAttribute(name); if (!a) return;
      const src = [], el = []; for (let i = 0; i < a.getCount(); i++) src.push(...fn(a.getElement(i, el)));
      a.setArray(new Type(src)).setNormalized(normalized);
    };
    each('POSITION', (v) => v.map((x) => Math.round(x * grid) / grid), Float32Array, false);
    each('NORMAL', (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => Math.round((x / l) * 127)); }, Int8Array, true);
    each('COLOR_0', (v) => [...v.slice(0, 3).map((x) => Math.round(Math.min(1, x) * 255)), 255], Uint8Array, true);
    each('TEXCOORD_0', (v) => v.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255)), Uint8Array, true);
    each('WEIGHTS_0', (v) => { const w = v.map((x) => Math.round(x * 255)); w[w.indexOf(Math.max(...w))] += 255 - w.reduce((a, b) => a + b, 0); return w; }, Uint8Array, true);
    for (const extra of ['TEXCOORD_1', 'TANGENT']) prim.setAttribute(extra, null);
  }
};

async function pack(name) {
  const write = async (out, ratio, grid, error = 0.02) => {
    const doc = await io.read(join(RAW, `${name}.glb`));
    const notes = join(RAW, `${name}.json`); if (existsSync(notes)) doc.getRoot().setExtras(JSON.parse(readFileSync(notes, 'utf8')));
    const steps = [snap(grid), dedup(), weld()];
    if (ratio < 1) steps.push(simplify({ simplifier: MeshoptSimplifier, ratio, error }));
    await doc.transform(...steps, prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder, target: 'size' }));
    // Compress without its usual quantising pass, which would change the units.
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
    doc.createExtension(KHRMeshQuantization).setRequired(true);
    const bytes = await io.writeBinary(doc);
    writeFileSync(join(OUT, `${out}.glb`), bytes);
    let tris = 0, verts = 0;
    for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { tris += p.getIndices().getCount() / 3; verts += p.getAttribute('POSITION').getCount(); }
    if (process.env.VERBOSE) for (const m of doc.getRoot().listNodes()) if (m.getMesh()) console.log('   ', m.getName(), m.getMesh().listPrimitives()[0].getAttribute('POSITION').getCount());
    console.log(`${out.padEnd(16)} ${String(Math.round(bytes.length / 1024)).padStart(5)} KB  ${verts} verts  ${tris} tris`);
  };
  await write(name, 1, SMALL[name] ? 2048 : 512);
  if (SMALL[name]) await write(`${name}-small`, SMALL[name], 1024);
}

mkdirSync(RAW, { recursive: true }); mkdirSync(OUT, { recursive: true });
const queue = [...names];
await Promise.all(Array.from({ length: Math.min(3, cpus().length >> 2) }, async () => {
  for (let n = queue.shift(); n; n = queue.shift()) {
    if (n === 'detail') { await detail(join(OUT, 'detail.webp')); console.log(`detail           ${Math.round(statSync(join(OUT, 'detail.webp')).size / 1024)} KB`); continue; }
    if (!packOnly) await run(n);
    if (existsSync(join(RAW, `${n}.glb`))) await pack(n);
  }
}));
