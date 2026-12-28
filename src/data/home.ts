import type { PageKey } from './site';
export type ServiceId = 'construction' | 'marking' | 'subsurface' | 'gpr' | 'topo' | 'pipeline' | 'drone' | 'gis';
export const home = {
  h1: 'Surveys & Locates',
  who: { title: 'Who we are', text: [
    'Rivacore is a proud Canadian-owned team of construction surveyors and utility-locating professionals providing services across Canada.',
    'We are dedicated to delivering the highest quality service with industry-leading turnaround times and building trust through reliability and precision.',
    'We take pride in our culture of continuous growth, where ongoing training empowers our teams and ensures excellence on every project.' ] },
};
export const services: { id: ServiceId; name: string; page: PageKey; kind: 'survey' | 'locate'; zone: 'air' | 'ground' | 'below' }[] = [
  { id: 'construction', name: 'Construction Surveys', page: 'services', kind: 'survey', zone: 'ground' },
  { id: 'marking', name: 'Utility Marking & Verification', page: 'locating', kind: 'locate', zone: 'below' },
  { id: 'subsurface', name: 'Subsurface Utility Mapping', page: 'locating', kind: 'locate', zone: 'below' },
  { id: 'gpr', name: 'Ground Penetrating Radar (GPR)', page: 'locating', kind: 'locate', zone: 'below' },
  { id: 'topo', name: 'Topographic & Heavy Civil Surveys', page: 'services', kind: 'survey', zone: 'ground' },
  { id: 'pipeline', name: 'Pipeline & Transmission Line Surveys', page: 'services', kind: 'survey', zone: 'ground' },
  { id: 'drone', name: 'Drone & LiDAR Mapping', page: 'drone', kind: 'survey', zone: 'air' },
  { id: 'gis', name: 'GIS & Depth of Cover Analysis', page: 'locating', kind: 'locate', zone: 'below' },
];
