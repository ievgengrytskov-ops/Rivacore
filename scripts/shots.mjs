// node scripts/shots.mjs dark|light page... (home for the first page): screenshots at 390/768/1440 plus layout checks (overflow, clipped text, console errors, foreign requests, focus).
import { chromium } from 'playwright-core'; import { mkdirSync } from 'node:fs';
const [theme, ...list] = process.argv.slice(2), port = 4321; mkdirSync('reports/shots', { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const issues = [];
await Promise.all([390, 768, 1440].map(async (w) => {
  const ctx = await b.newContext({ viewport: { width: w, height: w === 390 ? 844 : w === 768 ? 1024 : 900 } });
  await ctx.addInitScript((t) => localStorage.setItem('theme', t), theme);
  for (const name of list) {
    const p = name === 'home' ? '' : name, pg = await ctx.newPage(), at = `${theme} ${name} @${w}`;
    pg.on('pageerror', (e) => issues.push(`${at} JS ${e.message}`)); pg.on('console', (m) => m.type() === 'error' && !(name === '404' && /404/.test(m.text())) && issues.push(`${at} console ${m.text()}`));
    pg.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${port}`) && !/^(data|blob):/.test(r.url())) issues.push(`${at} foreign ${r.url()}`); if (r.url().endsWith('.mp4')) issues.push(`${at} video loaded without Play`); });
    pg.on('response', (r) => r.status() >= 400 && !(name === '404' && r.url().endsWith('/404')) && issues.push(`${at} ${r.status()} ${r.url()}`));
    await pg.goto(`http://127.0.0.1:${port}/${p}`, { waitUntil: 'load' });
    await pg.evaluate(() => Promise.all([...document.images].filter((i) => i.loading === 'eager').map((i) => i.decode().catch(() => {}))));
    await pg.screenshot({ path: `reports/shots/${theme}-${name}-${w}-top.jpg`, quality: 85, type: 'jpeg' });
    await pg.evaluate(async () => { document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')); await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); await document.fonts.ready; });
    issues.push(...(await pg.evaluate((at) => {
      const out = [], W = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth > W) { out.push(`${at} horizontal scroll ${document.documentElement.scrollWidth}`); }
      for (const e of document.querySelectorAll('h1,h2,h3,p,li,a,span,address,td,th,label,button,summary')) {
        if (e.closest('.skip,.vh,[aria-hidden=true],[inert],details:not([open]) nav,.tt,ul[tabindex="0"]')) continue; const r = e.getBoundingClientRect(); if (!r.width || !e.innerText?.trim()) continue;
        if (r.right > W + 1 || r.left < -1) out.push(`${at} off screen <${e.tagName}> ${e.innerText.slice(0, 40)}`);
        const s = getComputedStyle(e); if (e.scrollWidth > e.clientWidth + 2 && s.overflowX !== 'visible' && e.clientWidth) out.push(`${at} clipped <${e.tagName}> ${e.innerText.slice(0, 40)}`);
      }
      for (const i of document.images) if (i.complete && !i.naturalWidth) out.push(`${at} broken image ${i.src}`);
      return [...new Set(out)].slice(0, 8);
    }, at)));
    await pg.screenshot({ path: `reports/shots/${theme}-${name}-${w}.jpg`, quality: 70, type: 'jpeg', fullPage: true });
    await pg.close();
  }
  await ctx.close();
}));
await b.close(); console.log(`${theme} ${list}: ${issues.length ? '\n  ' + issues.join('\n  ') : 'no layout, console or network problems'}`);
