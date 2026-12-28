import { readFileSync, existsSync, readdirSync } from 'node:fs';
const files = readdirSync('dist', { recursive: true }).map((f) => f.replaceAll('\\', '/')), html = files.filter((f) => f.endsWith('.html')); const bad = []; let n = 0;
const resolve = (p) => [p, p.endsWith('/') ? p + 'index.html' : p + '.html'].map((x) => x.replace(/^\//, '')).find((x) => files.includes(x) && /\.\w+$/.test(x));
for (const f of files.filter((f) => /\.(html|js|css|xml)$/.test(f))) { const t = readFileSync('dist/' + f, 'utf8'); if (/wixstatic|parastorage|wixsite/.test(t)) bad.push(`${f}: Wix reference`); }
for (const f of html) { const t = readFileSync('dist/' + f, 'utf8'), self = '/' + f.replace(/index\.html$/, '').replace(/\.html$/, '');
  const refs = [...t.matchAll(/(?:href|src|poster)="([^"]+)"/g)].map((m) => m[1]).concat([...t.matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(' ')[0])));
  for (const r of new Set(refs)) { if (/^(https?:|mailto:|data:)/.test(r)) continue; n++; const u = new URL(r.replaceAll('&amp;', '&'), 'http://x' + self), file = resolve(u.pathname);
    if (!file) bad.push(`${f}: ${r}`); else if (u.hash && file.endsWith('.html') && !readFileSync('dist/' + file, 'utf8').includes(`id="${u.hash.slice(1)}"`)) bad.push(`${f}: no anchor ${r}`); } }
console.log(`links checked: ${n}, broken: ${bad.length}`); bad.forEach((b) => console.log('  ' + b));
