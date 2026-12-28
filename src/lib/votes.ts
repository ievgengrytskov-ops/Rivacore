// Votes for the design previews. The server part is worker/index.ts. Removed together with the previews once a design is chosen.
interface Tally { counts: Record<string, number>; mine: string[]; }
let ready = false;
const voterId = () => {
  try { return (localStorage.voter ??= crypto.randomUUID()) as string; } catch { return crypto.randomUUID(); } // private mode: the id lasts until the page is closed
};
export function initVotes() {
  if (ready) return; ready = true;
  const voter = voterId(), buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-vote]')], notes = [...document.querySelectorAll<HTMLElement>('[data-vote-note]')];
  const say = (t: string) => notes.forEach((n) => (n.textContent = t));
  const show = ({ counts, mine }: Tally) => {
    const top = Math.max(1, ...Object.values(counts));
    for (const b of buttons) {
      const d = b.dataset.vote!, on = mine.includes(d); b.hidden = false; b.setAttribute('aria-pressed', String(on));
      b.querySelector('[data-vote-label]')!.textContent = on ? b.dataset.on! : b.dataset.off!;
    }
    document.querySelectorAll<HTMLElement>('[data-count]').forEach((e) => { const n = counts[e.dataset.count!] ?? 0; e.textContent = `${n} ${n === 1 ? 'vote' : 'votes'}`; });
    document.querySelectorAll<HTMLElement>('[data-share]').forEach((e) => { e.hidden = false; e.style.setProperty('--share', String((counts[e.dataset.share!] ?? 0) / top)); });
  };
  const ask = async (init?: RequestInit) => {
    const r = await fetch(init ? '/api/votes' : `/api/votes?voter=${voter}`, { cache: 'no-store', ...init });
    if (!r.ok) throw new Error(String(r.status));
    show(await r.json());
  };
  const load = () => ask().then(() => say(''), () => say('Voting is not available right now.'));
  for (const b of buttons) b.addEventListener('click', async () => {
    if (b.getAttribute('aria-busy') === 'true') return;
    const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-busy', 'true');
    try { await ask({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ voter, design: b.dataset.vote, on }) }); say(''); }
    catch { say('Your vote was not saved. Please try again.'); }
    b.removeAttribute('aria-busy');
  });
  addEventListener('pageshow', (e) => { if (e.persisted) load(); });
  load();
}
