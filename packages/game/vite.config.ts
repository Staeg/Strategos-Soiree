import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import solid from 'vite-plugin-solid';
import { defineConfig, type Plugin } from 'vite';

const build = (() => { try { return execSync('git rev-parse --short HEAD').toString().trim(); } catch { return 'unknown'; } })();

/** Writes the service worker with the names of this build's files, so it can drop the last build's. */
const worker = (): Plugin => ({
  name: 'soiree-worker', apply: 'build',
  generateBundle(_, bundle) {
    const files = Object.keys(bundle).filter((f) => f.startsWith('assets/')).map((f) => f.slice(7));
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: readFileSync(new URL('./src/shell/sw.js', import.meta.url), 'utf8').replace('__FILES__', JSON.stringify(files)) });
  },
});

export default defineConfig({
  base: './',
  plugins: [solid(), worker()],
  define: { __BUILD__: JSON.stringify(build) },
  build: { rollupOptions: { input: ['index.html', 'eldritch.html'] }, target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  server: { port: 5180, strictPort: true },
});
