import type { PageKey, Need } from './site';
import { aboutPage } from './inner-pages';
type Manager = (typeof aboutPage.managers)[number];
const who = (...names: Manager['name'][]) => names.map((n) => aboutPage.managers.find((m) => m.name === n)!);
/** Who answers for what, by the roles listed on the About page. */
const surveys = who('Martin Formela'), locates = who('Brayden Malvern', 'Sukh Mahal');
export const contacts = { title: 'Write directly to', of: (page: PageKey) => (page === 'services' ? surveys : page === 'locating' ? locates : [...surveys, ...locates]) };
/** What the form starts with on a page about one kind of work. */
export const startNeed: Partial<Record<PageKey, Need>> = { services: 'survey', locating: 'locate' };
