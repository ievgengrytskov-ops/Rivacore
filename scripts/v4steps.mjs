// Scroll steps of the V4 drive, desktop and phone: node scripts/v4steps.mjs
import { chromium } from 'playwright-core'; import sharp from 'sharp';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const T = [0, 0.13, 0.22, 0.31, 0.43, 0.53, 0.72, 0.9];
await Promise.all([[1440, 900, 720], [390, 844, 330]].map(async ([w, h, cw]) => { const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 600))); p.on('pageerror', (e) => console.log(e.message)); await p.goto('http://127.0.0.1:4321/v4/'); await p.waitForTimeout(1500);
  if (w > 1000) console.log(await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g?.getExtension('WEBGL_debug_renderer_info'); return e && g.getParameter(e.UNMASKED_RENDERER_WEBGL); }), await p.evaluate(() => document.documentElement.className));
  const parts = [], ch = Math.round(cw * h / w), cols = w > 1000 ? 2 : 4; for (const [i, t] of T.entries()) { await p.evaluate((t) => { const e = document.querySelector('[data-trip]'); scrollTo({ top: t * (e.offsetHeight - innerHeight), behavior: 'instant' }); }, t); await p.waitForTimeout(1400); parts.push({ input: await sharp(await p.screenshot()).resize(cw, ch).toBuffer(), left: (i % cols) * (cw + 6), top: Math.floor(i / cols) * (ch + 6) }); }
  await sharp({ create: { width: cols * (cw + 6), height: Math.ceil(T.length / cols) * (ch + 6), channels: 3, background: '#f0f' } }).composite(parts).jpeg({ quality: 88 }).toFile(`reports/trip-${w}.jpg`); }));
await b.close();
