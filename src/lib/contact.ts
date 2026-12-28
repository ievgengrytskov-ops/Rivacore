declare global { interface Window { __needs?: Record<string, string> } }
const MIN_FILL_MS = 2500; // bots submit instantly, people do not
export function initContact() {
  const forms = [...document.querySelectorAll<HTMLFormElement>('form[data-contact]')];
  const applyNeed = (need: string | null) => {
    const label = need && window.__needs?.[need];
    if (!label) return;
    for (const f of forms) {
      f.querySelector<HTMLInputElement>('[data-need]')!.value = label;
      const line = f.querySelector<HTMLElement>('[data-need-line]')!;
      line.textContent = label; line.hidden = false;
    }
    document.querySelectorAll<HTMLElement>('[data-pick]').forEach((a) => a.toggleAttribute('data-on', a.dataset.pick === need));
  };
  applyNeed(new URLSearchParams(location.search).get('need'));
  document.querySelectorAll<HTMLElement>('[data-pick]').forEach((a) => a.addEventListener('click', () => {
    applyNeed(a.dataset.pick ?? null);
    setTimeout(() => forms[0]?.querySelector<HTMLInputElement>('[name=first_name]')?.focus({ preventScroll: true }), 50);
  }));
  for (const f of forms) {
    const start = Date.now();
    const status = f.querySelector<HTMLElement>('.cf-status')!, btn = f.querySelector<HTMLButtonElement>('.cf-send')!;
    const say = (msg: string, state: string) => { status.textContent = msg; status.dataset.state = state; status.focus(); };
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (f.dataset.ready !== 'yes') return say(f.dataset.notready!, 'error');
      const data = new FormData(f);
      if (data.get('botcheck') || Date.now() - start < MIN_FILL_MS) return say(f.dataset.error!, 'error');
      const text = btn.textContent; btn.disabled = true; btn.textContent = f.dataset.sending!;
      try {
        const res = await fetch(f.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        const out = await res.json();
        if (!res.ok || !out.success) throw new Error(out.message);
        f.reset(); say(f.dataset.success!, 'ok');
      } catch { say(f.dataset.error!, 'error'); }
      finally { btn.disabled = false; btn.textContent = text; }
    });
  }
}
