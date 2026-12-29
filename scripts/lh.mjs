// node scripts/lh.mjs quality|perf path... : Lighthouse mobile. "is-crawlable" is skipped: previews are noindex on purpose.
import lighthouse from 'lighthouse'; import { chromium } from 'playwright-core'; import { mkdirSync, writeFileSync } from 'node:fs';
const [mode, ...raw] = process.argv.slice(2), paths = raw.map((p) => '/' + p), port = 9300 + (process.pid % 600); mkdirSync('reports/lh', { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: [`--remote-debugging-port=${port}`] });
for (const p of paths) {
  const r = await lighthouse(`http://127.0.0.1:${process.env.PORT ?? 4321}${p}`, { port, logLevel: 'error', onlyCategories: mode === 'perf' ? ['performance'] : ['accessibility', 'best-practices', 'seo'], skipAudits: ['is-crawlable'] });
  const c = r.lhr.categories, a = r.lhr.audits; writeFileSync(`reports/lh/${mode}${p.replaceAll('/', '_')}.json`, JSON.stringify(r.lhr));
  console.log(p.padEnd(24), Object.values(c).map((x) => `${x.id} ${Math.round(x.score * 100)}`).join('  '), mode === 'perf' ? `LCP ${a['largest-contentful-paint'].displayValue}  TBT ${a['total-blocking-time'].displayValue}  CLS ${a['cumulative-layout-shift'].displayValue}  ${a['total-byte-weight'].displayValue}  machine ${Math.round(r.lhr.environment.benchmarkIndex)}` : '');
  if (mode !== 'perf') for (const x of Object.values(c)) for (const f of x.auditRefs) { const u = a[f.id]; if (f.weight && u.score !== null && u.score < 1) console.log(`   ! ${f.id}: ${(u.details?.items ?? []).slice(0, 4).map((i) => i.node?.selector ?? i.description ?? i.url ?? '').join(' | ').slice(0, 260)}`); }
}
await b.close();
