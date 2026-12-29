// Form states, keyboard focus, menus, reduced motion and no-JavaScript view.
import { chromium } from 'playwright-core'; const U = `http://127.0.0.1:${process.env.PORT ?? 4321}`; const b = await chromium.launch({ channel: 'chrome' }); const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const only = process.argv.slice(2); for (const v of only.length ? only : ['v1', 'v2', 'v3', 'v4', 'v5']) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto(`${U}/${v}/`);
  await p.click('.menu summary, .tb-menu summary'); await p.waitForTimeout(100);
  const m = await p.evaluate(() => { const l = [...document.querySelectorAll('details[open] nav a')]; return [l.length, l.every((a) => { const r = a.getBoundingClientRect(); return r.width && r.left >= 0 && r.right <= innerWidth && r.height >= 24; })]; }); ok(m[0] >= 7 && m[1], `${v} menu ${m}`);
  await p.screenshot({ path: `reports/shots/${v}-menu.jpg`, type: 'jpeg' }); await p.close();
  const d = await b.newPage({ viewport: { width: 1440, height: 900 } }); await d.goto(`${U}/${v}/`);
  let n = 0, noRing = []; for (let i = 0; i < 45; i++) { await d.keyboard.press('Tab'); const r = await d.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e); return [e.tagName + ' ' + (e.innerText || e.name || '').slice(0, 20), s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2]; }); if (!r) break; n++; if (!r[1] && !r[0].startsWith('VIDEO')) noRing.push(r[0]); } ok(!noRing.length, `${v} no focus ring: ${noRing}`);
  await d.fill('[name=first_name]', 'Test'); await d.fill('[name=email]', 'test@example.com'); await d.fill('[name=message]', 'Test'); await d.click('.cf-send'); const s1 = await d.textContent('.cf-status'); ok(/not connected/.test(s1), `${v} no-key message: ${s1}`);
  // pretend a key exists; the service is mocked, nothing leaves this computer
  let sent = 0, reply = true; await d.route('https://api.web3forms.com/**', (r) => { sent++; return reply ? r.fulfill({ json: { success: true } }) : r.abort(); });
  await d.evaluate(() => (document.querySelector('form').dataset.ready = 'yes')); await d.waitForTimeout(2600); await d.click('.cf-send'); await d.waitForTimeout(300); ok(/has been sent/.test(await d.textContent('.cf-status')), `${v} success state`);
  reply = false; await d.fill('[name=first_name]', 'T'); await d.fill('[name=email]', 'a@example.com'); await d.fill('[name=message]', 'x'); await d.click('.cf-send'); await d.waitForTimeout(300); ok(/was not sent/.test(await d.textContent('.cf-status')) && (await d.inputValue('[name=message]')) === 'x', `${v} error state keeps text`); ok(sent === 2, `${v} requests ${sent}`); await d.close();
  const c = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } }); const j = await c.newPage(); await j.goto(`${U}/${v}/`); await j.screenshot({ path: `reports/shots/${v}-nojs.jpg`, type: 'jpeg', quality: 70 }); for (const t of ['Who we are', 'Subsurface Utility Mapping', 'Brampton']) ok(await j.getByText(t).filter({ visible: true }).count(), `${v} no-JS hidden: ${t}`); await c.close();
  console.log(v, 'focus stops', n);
}
if (!only.length || only.includes('v5')) { const p = await b.newPage(), form = () => p.evaluate(() => { const f = new FormData(document.querySelector('form')); return `${f.get('request')} / ${f.get('services')}`; });
  await p.goto(`${U}/v5/`); await p.click('[data-choose=locate]'); await p.waitForTimeout(900); await p.click('.locate label:nth-of-type(3)'); ok((await form()) === 'I need a locate / Ground Penetrating Radar (GPR)', `v5 request: ${await form()}`);
  await p.click('[data-choose=survey]'); await p.waitForTimeout(900); ok((await form()) === 'I need a survey / ', `v5 changed request: ${await form()}`); await p.goto(`${U}/v5/?need=survey#contact`); ok((await form()).startsWith('I need a survey'), 'v5 choice from URL'); }
await b.close(); console.log(bad.length ? 'PROBLEMS\n' + bad.join('\n') : 'behaviour: all passed');
