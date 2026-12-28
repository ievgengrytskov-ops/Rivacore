// Compares CONTENT.md with the built pages. node scripts/check-content.mjs [v1 v2 ... | site]
import { readFileSync } from 'node:fs';
const args = process.argv.slice(2), targets = args.length ? args : ['v1', 'v2', 'v3', 'v4', 'v5'];
const dec = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replaceAll('&quot;', '"').replaceAll('&apos;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&nbsp;', ' ').replaceAll('&amp;', '&');
const norm = (s) => dec(s).normalize('NFC').toLowerCase().replace(/[’‘]/g, "'").replace(/[\s\u200b]+/g, ' ').trim();
const blocks = readFileSync('CONTENT.md', 'utf8').split(/^## Page /m).slice(1).map((b) => ({ page: b.split('\n')[0].trim(), lines: b.split('\n').slice(1) })).filter((b) => b.page.startsWith('/'));
const STAGE2 = ['/', '/utility-locating', '/projects'];
let miss = 0, total = 0;
for (const t of targets) {
  const list = t === 'site' ? blocks : blocks.filter((b) => STAGE2.includes(b.page)), out = [];
  for (const { page, lines } of list) {
    const file = `dist/${t === 'site' ? '' : t + '/'}${page === '/' ? 'index' : page.slice(1)}.html`, html = readFileSync(file, 'utf8');
    const text = norm(html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+([,.])/g, '$1'));
    const has = (id) => html.includes(`data-photo="${id}"`);
    for (const l of lines) {
      let ok = null, m;
      if ((m = l.match(/^- T: (.*?)(\s*<!--.*)?$/))) ok = text.includes(norm(m[1]).replace(/^\| | \|$/g, ''));
      else if ((m = l.match(/^- I: (\S+)/))) ok = has(m[1]);
      else if ((m = l.match(/^- V: (\S+)/))) ok = html.includes(`data-video="${m[1]}"`);
      else if ((m = l.match(/^- L: (\S+)/))) ok = html.includes(m[1]);
      else if ((m = l.match(/^- Title: (.*)/))) ok = norm(html.match(/<title>(.*?)<\/title>/)[1]) === norm(m[1]);
      else if ((m = l.match(/^- Description: ([^(].*)/))) ok = norm(html.match(/name="description" content="(.*?)"/)[1]) === norm(m[1]);
      if (ok === null) continue; total++; if (!ok) { miss++; out.push(`   ${page}  ${l}`); }
    }
  }
  console.log(`${t}: ${out.length ? `${out.length} not found\n${out.join('\n')}` : 'everything found'}`);
}
console.log(`checked ${total} items, not found ${miss}`);
