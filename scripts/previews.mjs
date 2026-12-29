// Pictures for the picker page: node scripts/previews.mjs [v4 …]   (build and start the server first, then build again)
import { chromium } from 'playwright-core'; import sharp from 'sharp';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
// the moment further down that each design is remembered for: [section, share of its scroll]
const best = { v1: ['.key', 0.66], v2: ['.radar', 0.97], v3: ['.drive', 0.91], v4: ['.trip', 0.4] };
const scene = async (p, v) => {
  if (v === 'v5') { await p.click('[data-choose=survey]'); await p.waitForTimeout(1200); await p.click('.survey label:nth-of-type(1)'); await p.click('.survey label:nth-of-type(4)'); await p.mouse.move(5, 5); await p.waitForTimeout(700); }
  else { const [sel, k] = best[v]; const go = (k) => p.evaluate(([s, k]) => { const e = document.querySelector(s); scrollTo({ top: e.getBoundingClientRect().top + scrollY + (e.offsetHeight - innerHeight) * k, behavior: 'instant' }); }, [sel, k]); await go(0.02); await p.waitForTimeout(1500); await go(k); await p.waitForTimeout(3500); }
  await sharp(await p.screenshot()).jpeg({ quality: 88 }).toFile(`src/assets/previews/${v}-scene.jpg`);
};
for (const [w, h] of [[1440, 900], [390, 844]]) { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1 }); for (const v of process.argv.length > 2 ? process.argv.slice(2) : ['v1', 'v2', 'v3', 'v4', 'v5']) { /* one at a time: parallel captures of the WebGL page came out scrambled */ const p = await c.newPage(); await p.goto(`http://127.0.0.1:${process.env.PORT ?? 4321}/${v}/`); await p.addStyleTag({ content: '.vb { display: none !important; } html { --vb: 0px !important; }' }); await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].filter((i) => i.loading === 'eager').map((i) => i.decode().catch(() => {}))])); if (v === 'v4') await p.waitForSelector('[data-live]', { timeout: 20000 }); await p.waitForTimeout(1800); await sharp(await p.screenshot()).jpeg({ quality: 88 }).toFile(`src/assets/previews/${v}-${w}.jpg`); if (w > 500) await scene(p, v); await p.close(); } await c.close(); }
await b.close(); console.log('previews saved');
