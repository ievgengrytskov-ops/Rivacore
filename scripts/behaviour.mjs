// Form states, keyboard focus, menus, reduced motion and no-JavaScript view.
import { chromium } from 'playwright-core'; const U = 'http://127.0.0.1:4321'; const b = await chromium.launch({ channel: 'chrome' }); const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const FIRST = { '': ['Who we are', 'Subsurface Utility Mapping'], services: ['Bathymetric', 'DJI Matrice 400'], 'utility-locating': ['Private'], drone: ['Thermal imaging', 'cut/fill analysis'], projects: ['Graymont Faulkner Plant'], 'indigenous-relations': ['Notable projects'], about: ['Colin Rivard', 'Health & Safety'] };
await Promise.all(Object.entries(FIRST).map(async ([q, texts]) => { const v = q || 'home';
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto(`${U}/${q}`);
  await p.click('.menu summary'); await p.waitForTimeout(100);
  const m = await p.evaluate(() => { const l = [...document.querySelectorAll('details[open] nav a')]; return [l.length, l.every((a) => { const r = a.getBoundingClientRect(); return r.width && r.left >= 0 && r.right <= innerWidth && r.height >= 24; })]; }); ok(m[0] >= 7 && m[1], `${v} menu ${m}`);
  await p.screenshot({ path: `reports/shots/${v}-menu.jpg`, type: 'jpeg' }); await p.close();
  const d = await b.newPage({ viewport: { width: 1440, height: 900 } }); await d.goto(`${U}/${q}`);
  let n = 0, noRing = []; for (let i = 0; i < 45; i++) { await d.keyboard.press('Tab'); const r = await d.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e); return [e.tagName + ' ' + (e.innerText || e.name || '').slice(0, 20), s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2]; }); if (!r) break; n++; if (!r[1] && !r[0].startsWith('VIDEO')) noRing.push(r[0]); } ok(!noRing.length, `${v} no focus ring: ${noRing}`);
  await d.fill('[name=first_name]', 'Test'); await d.fill('[name=email]', 'test@example.com'); await d.fill('[name=message]', 'Test'); await d.click('.cf-send'); const s1 = await d.textContent('.cf-status'); ok(/not connected/.test(s1), `${v} no-key message: ${s1}`);
  // pretend a key exists; the service is mocked, nothing leaves this computer
  let sent = 0, reply = true; await d.route('https://api.web3forms.com/**', (r) => { sent++; return reply ? r.fulfill({ json: { success: true } }) : r.abort(); });
  await d.evaluate(() => (document.querySelector('form').dataset.ready = 'yes')); await d.waitForTimeout(2600); await d.click('.cf-send'); await d.waitForTimeout(300); ok(/has been sent/.test(await d.textContent('.cf-status')), `${v} success state`);
  reply = false; await d.fill('[name=first_name]', 'T'); await d.fill('[name=email]', 'a@example.com'); await d.fill('[name=message]', 'x'); await d.click('.cf-send'); await d.waitForTimeout(300); ok(/was not sent/.test(await d.textContent('.cf-status')) && (await d.inputValue('[name=message]')) === 'x', `${v} error state keeps text`); ok(sent === 2, `${v} requests ${sent}`); await d.close();
  const c = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } }); const j = await c.newPage(); await j.goto(`${U}/${q}`); await j.screenshot({ path: `reports/shots/${v}-nojs.jpg`, type: 'jpeg', quality: 70 }); for (const t of [...texts, 'Brampton']) ok(await j.getByText(t).first().isVisible(), `${v} no-JS hidden: ${t}`); await c.close();
  console.log(v, 'focus stops', n);
}));
const p = await b.newPage({ viewport: { width: 1440, height: 900 } }), need = () => p.evaluate(() => document.querySelector('[name=request]:checked')?.value ?? '');
await p.goto(`${U}/`); await p.click('[data-pick=locate] >> visible=true'); ok(/locate/.test(await need()), 'choice on the first screen reaches the form: ' + (await need()));
await p.goto(`${U}/services`); ok(/survey/.test(await need()), 'services starts with survey'); await p.goto(`${U}/utility-locating`); ok(/locate/.test(await need()), 'locating starts with locate');
const m = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } }), r = await m.newPage(); await r.goto(`${U}/services`); ok(await r.getByText('DJI Matrice 400').first().isVisible(), 'reduced motion: list with links'); await r.screenshot({ path: 'reports/shots/calm-services.jpg', type: 'jpeg', fullPage: true, quality: 60 });
await b.close(); console.log(bad.length ? 'PROBLEMS\n' + bad.join('\n') : 'behaviour: all passed');
