// How long the V4 scene takes to start: node scripts/v4compile.mjs
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.on('console', (m) => console.log(m.type(), m.text().slice(0, 1500))); p.on('pageerror', (e) => console.log('ERR', e.message));
const t = Date.now(); await p.goto('http://127.0.0.1:4321/v4/');
const r = await p.waitForFunction(() => document.querySelector('[data-trip][data-live]') || document.documentElement.classList.contains('no-gl'), null, { timeout: 55000, polling: 100 }).then(() => 'started', () => 'NOT started');
const t1 = Date.now() - t; await p.mouse.move(5, 5); await p.mouse.move(9, 9); await p.waitForSelector('[data-ready]', { timeout: 30000 }).catch(() => console.log('not all scenes ready')); console.log(r, t1, 'ms, all scenes', Date.now() - t, 'ms', await p.evaluate(() => document.documentElement.className)); await b.close();
