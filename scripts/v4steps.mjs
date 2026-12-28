import { chromium } from 'playwright-core'; import sharp from 'sharp';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const parts = [];
let x = 0; for (const [w, h, s] of [[1440, 900, 0.6], [390, 844, 0.64]]) { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto('http://127.0.0.1:4321/v4/'); let y = 0;
  for (const t of [0, 0.8, 1.6]) { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), t * h); await p.waitForTimeout(500); parts.push({ input: await sharp(await p.screenshot()).resize(Math.round(w * s)).toBuffer(), left: x, top: y }); y += Math.round(h * s) + 6; } x += Math.round(w * s) + 10; }
await b.close(); await sharp({ create: { width: x, height: 1640, channels: 3, background: '#f0f' } }).composite(parts).jpeg({ quality: 85 }).toFile('reports/v4-steps.jpg');
