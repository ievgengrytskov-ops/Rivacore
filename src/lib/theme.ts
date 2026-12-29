let ready = false;
export function initTheme() {
  if (ready) return; ready = true;
  const root = document.documentElement, buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')], meta = document.querySelector<HTMLMetaElement>('meta[name=theme-color]');
  const sync = () => { if (meta) meta.content = getComputedStyle(document.body).backgroundColor; };
  const flip = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(root.dataset.themeKey!, root.dataset.theme); } catch { /* private mode: the choice lasts until the page is closed */ }
    sync();
  };
  for (const b of buttons) {
    b.hidden = false;
    b.addEventListener('click', () => { if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(flip); else flip(); });
  }
  requestAnimationFrame(() => setTimeout(sync)); // after the first layout, not in the middle of loading
}
