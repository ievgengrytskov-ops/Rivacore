// Static server for local checks: gzip, and the same slash rules as Cloudflare static assets.
import { createServer } from 'node:http'; import { readFile, stat } from 'node:fs/promises'; import { gzipSync } from 'node:zlib'; import { extname, join, normalize } from 'node:path';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.avif': 'image/avif', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp4': 'video/mp4', '.xml': 'application/xml', '.txt': 'text/plain' };
const isFile = (p) => stat(p).then((s) => s.isFile(), () => false);
const redirects = Object.fromEntries((await readFile('dist/_redirects', 'utf8')).trim().split('\n').map((l) => l.trim().split(/\s+/)).map(([a, b, c]) => [a, [b, +c]]));
const cache = new Map();
// The same vote rules as worker/index.ts, kept in memory: only for local checks. Start with "novotes" to see the site without the service.
const votes = new Map(), noVotes = process.argv[3] === 'novotes';
const tally = (v) => ({ counts: Object.fromEntries(['v1', 'v2', 'v3', 'v4', 'v5'].map((d) => [d, [...votes.values()].filter((s) => s.has(d)).length])), mine: [...(votes.get(v) ?? [])].sort() });
createServer(async (q, r) => {
  if (q.url.startsWith('/api/votes') && !noVotes) {
    const send = (o) => { r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); r.end(JSON.stringify(o)); };
    if (q.method === 'GET') return send(tally(new URL(q.url, 'http://x').searchParams.get('voter')));
    let t = ''; for await (const c of q) t += c; const { voter, design, on } = JSON.parse(t), s = votes.get(voter) ?? new Set(); on ? s.add(design) : s.delete(design); votes.set(voter, s); return send(tally(voter));
  }
  const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replaceAll('\\', '/');
  if (redirects[path]) { r.writeHead(redirects[path][1], { location: redirects[path][0] }); return r.end(); }
  let f = null; for (const c of [path, path.endsWith('/') ? path + 'index.html' : path + '.html']) if (await isFile(join('dist', c))) { f = join('dist', c); break; }
  const code = f ? 200 : 404; f ??= join('dist', '404.html');
  const type = T[extname(f)] ?? 'application/octet-stream', txt = /text|xml|javascript/.test(type);
  if (!cache.has(f)) { const b = await readFile(f); cache.set(f, txt ? gzipSync(b) : b); }
  r.writeHead(code, { 'content-type': type, 'cache-control': f.includes('_astro') ? 'public, max-age=31536000, immutable' : 'no-cache', ...(txt ? { 'content-encoding': 'gzip' } : {}) }); r.end(cache.get(f));
}).listen(+(process.argv[2] ?? 4321), '127.0.0.1', () => console.log('ready'));
