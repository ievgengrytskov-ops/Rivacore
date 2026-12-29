import type { PhotoId } from './photos';
export const SITE_URL = 'https://www.rivacore.com';
export const site = {
  name: 'Rivacore',
  googleVerification: 'dj_kd41zSaEkJyAG5ffmqZ2p7Ynhn3hIP1WmgM2sM2I',
  taglineLines: ['Survey before building.', 'Locate before digging.'],
  taglineCta: 'Connect with Rivacore today.',
};

export type PageKey = 'home' | 'services' | 'locating' | 'drone' | 'projects' | 'indigenous' | 'about';
export const pages: Record<PageKey, { path: string; title: string; description: string }> = {
  home: { path: '', title: 'Rivacore | Construction Surveys and Utility Locating', description: 'Rivacore is a trusted construction survey and utility locating company based in Manitoba. Providing highest quality service across Canada with industry-leading turnaround times and building trust through reliability and precision.' },
  services: { path: 'services', title: 'Construction Survey | Rivacore', description: 'Construction and topographic surveys including bathymetry, pipeline and transmission line surveys. Delivered by safety trained crews for precise results. Contact us today.' },
  locating: { path: 'utility-locating', title: 'Utility Locating | Rivacore', description: 'Public and private utility locating electrical and gas lines, pipelines, and underground utilities. Locating in Manitoba, Ontario, Alberta, and Saskatchewan.' },
  // Wix has no description for /drone. Written from the page text only.
  drone: { path: 'drone', title: 'Drone | Rivacore', description: 'Aerial surveys with the DJI Matrice 400 RTK, Zenmuse L2 LiDAR and Zenmuse H30T: photogrammetry, LiDAR and thermal imaging for construction, civil, and land development projects.' },
  projects: { path: 'projects', title: 'Projects | Rivacore', description: 'Surveying and utility locating across Canada - our projects range from small site jobs to major infrastructure tasks. From precise construction surveys to accurate underground utility locating, we work with diverse clients, including large companies to deliver timely and professional results.' },
  indigenous: { path: 'indigenous-relations', title: 'Indigenous | Rivacore', description: 'As a proudly Métis-owned, operated, and managed company, Rivacore draws upon our deep-rooted connections with The Manitoba Metis Federation, and Indigenous communities to deliver exceptional services and contribute to positive change.' },
  about: { path: 'about', title: 'About | Rivacore', description: 'Construction Survey and Utility Locating company servicing Manitoba, Alberta, Ontario, SK, and BC' },
};

export type NavItem = { label: string; page: PageKey; children?: NavItem[] };
export const nav: NavItem[] = [
  { label: 'Home', page: 'home' },
  { label: 'Services', page: 'services', children: [
    { label: 'Construction Survey', page: 'services' }, { label: 'Utility Locating', page: 'locating' }, { label: 'Drone', page: 'drone' } ] },
  { label: 'Projects', page: 'projects' },
  { label: 'Indigenous', page: 'indigenous' },
  { label: 'About', page: 'about' },
];
/** Photo for link previews in messengers and social networks. */
export const ogPhoto: Record<PageKey, PhotoId> = { home: 'trucks', services: 'construction-survey', locating: 'red-river-locate', drone: 'drone-flight', projects: 'mmtp', indigenous: 'panel-mmf', about: 'trucks' };
export const notFound = { title: 'Page not found', text: 'There is no page at this address.', back: 'Go to the home page' };
export const flatNav: NavItem[] = nav.flatMap((n) => n.children ?? [n]);

/** at: place on the map picture, worked out from its projection (Lambert, fitted to the province corners). */
export const offices: { name: string; street: string; city: string; region: string; postal: string; at: [number, number] }[] = [
  { name: 'Head Office', street: 'Unit 1, 27016 Dugald Rd', city: 'Dugald', region: 'MB', postal: 'R0E 0K0', at: [0.3067, 0.704] },
  { name: 'Ontario Office', street: '25 Sorbonne Dr', city: 'Brampton', region: 'ON', postal: 'L6P 1Z3', at: [0.4889, 0.8049] },
  { name: 'Alberta Office', street: '100 Anderson Rd SE', city: 'Calgary', region: 'AB', postal: 'T2J 3V1', at: [0.1509, 0.6458] },
  { name: 'Saskatchewan Office', street: '609 Antler Ave', city: 'Gainsborough', region: 'SK', postal: 'S0C 0Z0', at: [0.2621, 0.7144] },
  { name: 'British Columbia Office', street: '9512 259 Road', city: 'Fort St. John', region: 'BC', postal: 'V1J 8J9', at: [0.1226, 0.5167] },
];

export const officesTitle = 'Offices';
export const mapLink = (o: (typeof offices)[number]) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.street}, ${o.city}, ${o.region} ${o.postal}, Canada`)}`;

export const partners = [
  { id: 'ccib', alt: 'Canadian Council for Indigenous Business (CCIB) logo' },
  { id: 'isn', alt: 'ISN logo' },
  { id: 'mmf', alt: 'Manitoba Métis Federation logo' },
  { id: 'mhca', alt: 'Manitoba Heavy Construction Association logo' },
];

export const form = {
  title: 'Contact us', submit: 'Submit', need: 'What do you need?',
  fields: { first: 'First name', last: 'Last name', email: 'Email', company: 'Company name', message: 'Write a message' },
  sending: 'Sending…',
  success: 'Thank you. Your message has been sent.',
  error: 'Your message was not sent. Please check your connection and try again.',
  notConfigured: 'The form is not connected yet, so nothing was sent.',
};
export type Need = 'survey' | 'locate';
export const needs: Record<Need, string> = { survey: 'I need a survey', locate: 'I need a locate' };
