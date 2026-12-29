import { pages, type PageKey } from '../data/site';
export const href = (page: PageKey) => `/${pages[page].path}`;
/** "Lynn Lake Gold Mine" → "lynn-lake-gold-mine" */
export const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
