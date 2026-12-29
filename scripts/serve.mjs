// Static server for local checks: gzip, and the same slash rules as Cloudflare static assets.
import { createServer } from 'node:http'; import { readFile, stat } from 'node:fs/promises'; import { gzipSync } from 'node:zlib'; import { extname, join, normalize } from 'node:path';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.avif': 'image/avif', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp4': 'video/mp4', '.xml': 'application/xml', '.txt': 'text/plain' };
const isFile = (p) => stat(p).then((s) => s.isFile(), () => false);
const redirects = Object.fromEntries((await readFile('dist/_redirects', 'utf8')).trim().split('\n').map((l) => l.trim().split(/\s+/)).map(([a, b, c]) => [a, [b, +c]]));
const cache = new Map();
createServer(async (q, r) => {
  const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replaceAll('\\', '/');
  const splat = Object.keys(redirects).find((k) => k.endsWith('/*') && path.startsWith(k.slice(0, -1))), to = redirects[path] ?? redirects[splat];
  if (to) { r.writeHead(to[1], { location: to[0].replace(':splat', splat ? path.slice(splat.length - 1) : '') }); return r.end(); }
  let f = null; for (const c of [path, path.endsWith('/') ? path + 'index.html' : path + '.html']) if (await isFile(join('dist', c))) { f = join('dist', c); break; }
  const code = f ? 200 : 404; f ??= join('dist', '404.html');
  const type = T[extname(f)] ?? 'application/octet-stream', txt = /text|xml|javascript/.test(type);
  if (!cache.has(f)) { const b = await readFile(f); cache.set(f, txt ? gzipSync(b) : b); }
  r.writeHead(code, { 'content-type': type, 'cache-control': f.includes('_astro') ? 'public, max-age=31536000, immutable' : 'no-cache', ...(txt ? { 'content-encoding': 'gzip' } : {}) }); r.end(cache.get(f));
}).listen(+(process.argv[2] ?? 4321), '127.0.0.1', () => console.log('ready'));
