import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';
const TYPE: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
/** Serves a build the way GitHub Pages does: gzip for everything but pictures and fonts, and a ten-minute cache. */
export const sent = { bytes: 0 };
export function serve(dir: string): Promise<Server> {
  const zipped = new Map<string, Buffer>();
  const s = createServer((q, r) => {
    let f = join(dir, normalize(decodeURIComponent(new URL(q.url!, 'http://x').pathname))); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!f.startsWith(normalize(dir)) || !existsSync(f)) { r.writeHead(404).end(); return; }
    const head = { 'content-type': TYPE[extname(f)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' };
    if (/\.(webp|woff2)$/.test(f)) { sent.bytes += statSync(f).size; r.writeHead(200, { ...head, 'content-length': statSync(f).size }); createReadStream(f).pipe(r); return; }
    if (!zipped.has(f)) zipped.set(f, gzipSync(readFileSync(f)));
    const b = zipped.get(f)!; sent.bytes += b.length; r.writeHead(200, { ...head, 'content-encoding': 'gzip', 'content-length': b.length }); r.end(b);
  });
  return new Promise((ok) => s.listen(0, '127.0.0.1', () => ok(s)));
}
