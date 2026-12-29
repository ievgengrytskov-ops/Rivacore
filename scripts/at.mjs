// Screens at chosen scroll points: node scripts/at.mjs services 1440 out.jpg "[data-svc]:0.3" "#contact:0" ...  (selector:share of the section already scrolled)
import { chromium } from 'playwright-core'; import sharp from 'sharp';
const [path, w, out, ...pts] = process.argv.slice(2), W = Number(w), H = W < 500 ? 844 : W < 900 ? 1024 : 900;
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H }, colorScheme: process.env.THEME ?? 'dark' });
p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 900))); p.on('pageerror', (e) => console.log('ERR', e.message));
if (process.env.THEME) await p.addInitScript((t) => localStorage.setItem('theme', t), process.env.THEME);
await p.goto(`http://127.0.0.1:4321/${path}`); const cw = W < 500 ? 330 : 720, ch = Math.round(cw * H / W), cols = W < 500 ? 4 : 2, parts = [];
for (const [i, q] of pts.entries()) { const k = q.lastIndexOf(':'), s = q.slice(0, k), f = Number(q.slice(k + 1)); await p.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height * f, behavior: 'instant' }); }, [s, f]); await p.waitForTimeout(1300);
  parts.push({ input: await sharp(await p.screenshot()).resize(cw, ch).toBuffer(), left: (i % cols) * (cw + 6), top: Math.floor(i / cols) * (ch + 6) }); }
await sharp({ create: { width: cols * (cw + 6), height: Math.ceil(pts.length / cols) * (ch + 6), channels: 3, background: '#f0f' } }).composite(parts).jpeg({ quality: 86 }).toFile(out); await b.close();
