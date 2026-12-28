import { pages, type PageKey } from '../data/site';
/** Pages that exist in every variant during stage 2. The rest is built once a design is chosen. */
const READY: PageKey[] = ['home', 'locating', 'projects'];
export function href(base: string, page: PageKey): string {
  if (!READY.includes(page)) return `/stage-4#${page}`;
  return `${base}/${pages[page].path}`;
}
export const contactHref = (base: string, page: PageKey) => (page === 'home' || page === 'locating' ? '#contact' : `${base}/#contact`);
