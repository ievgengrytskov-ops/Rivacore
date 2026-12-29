// Accessibility rules (contrast included) on both themes: node scripts/contrast.mjs
import { chromium } from 'playwright-core'; import { readFileSync } from 'node:fs';
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8'), b = await chromium.launch({ channel: 'chrome' }); let n = 0;
await Promise.all(['light', 'dark'].map(async (theme) => { { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' }); await c.addInitScript((t) => localStorage.setItem('theme', t), theme);
  for (const q of ['', 'services', 'utility-locating', 'drone', 'projects', 'indigenous-relations', 'about', '404']) { const p = await c.newPage(); await p.goto(`http://127.0.0.1:4321/${q}`); await p.evaluate(axe); const r = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }).then((r) => [r.violations.map((x) => `${x.id}: ${x.nodes.slice(0, 5).map((k) => `${k.target} ${k.any[0]?.data?.contrastRatio ?? ''} ${k.any[0]?.data?.fgColor ?? ''}/${k.any[0]?.data?.bgColor ?? ''}`).join(' | ')} (${x.nodes.length})`), document.documentElement.dataset.theme]));
    if (r[1] !== theme) console.log(q, 'theme not applied'); for (const x of r[0]) { n++; console.log(`/${q} ${theme}: ${x}`); } await p.close(); } await c.close(); } }));
await b.close(); console.log(n ? `${n} problems` : 'axe: no violations in both themes');
