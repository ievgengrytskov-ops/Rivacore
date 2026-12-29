import type { ServiceId } from './home';
import { servicesPage, dronePage } from './inner-pages';
import { locating } from './locating';
/** Sites of the drive on the Point Cloud home page. Positions and weather are illustrative and the page says so; none of them is a Rivacore project. */
export interface Stop { service: ServiceId; area: string; lat: number; lon: number; elev: number; temp: number; sky: string; wind: number; heading: number; }
export const stops: Stop[] = [
  { service: 'construction', area: 'Winnipeg area, Manitoba', lat: 49.8951, lon: -97.1384, elev: 232, temp: 24, sky: 'Summer, clear', wind: 12, heading: 8 },
  { service: 'marking', area: 'Portage la Prairie area, Manitoba', lat: 49.9728, lon: -98.2926, elev: 261, temp: 7, sky: 'Autumn, rain', wind: 28, heading: 342 },
  { service: 'topo', area: 'Brandon area, Manitoba', lat: 49.8485, lon: -99.9501, elev: 409, temp: -9, sky: 'First snow, dusk', wind: 19, heading: 20 },
  { service: 'pipeline', area: 'Northern Manitoba', lat: 55.7435, lon: -97.8558, elev: 205, temp: -31, sky: 'Blizzard', wind: 54, heading: 352 },
  { service: 'pipeline', area: 'Interlake, Manitoba', lat: 51.6312, lon: -98.0147, elev: 254, temp: 3, sky: 'Spring thaw, sunrise', wind: 8, heading: 14 },
  { service: 'drone', area: 'Riding Mountain area, Manitoba', lat: 50.6608, lon: -99.9712, elev: 612, temp: 21, sky: 'Golden hour', wind: 11, heading: 0 },
];
const sentence = (t: string, i: number) => t.split(/(?<=\.)\s/)[i]!;
/** One sentence per service, taken word for word from the matching page. */
export const blurb: Partial<Record<ServiceId, string>> = {
  construction: sentence(servicesPage.text[1], 1),
  marking: locating.intro[1]!,
  topo: sentence(servicesPage.text[1], 0),
  pipeline: sentence(servicesPage.text[0], 1),
  drone: sentence(dronePage.intro[1], 1),
};
export const hud = {
  lat: 'Latitude', lon: 'Longitude', elev: 'Elevation', site: 'Site', wind: 'Wind', skip: 'Skip to services', sites: 'Sites', nearest: 'Nearest line', offset: 'Offset',
  hints: { point: 'Click the ground to store a point', lens: 'Move over the road to see below it', scan: 'Keep scrolling to scan the terrain', lamp: 'Move to light the ground', cloud: 'Move to look around' }, from: 'From',
  note: 'Illustration. Coordinates, weather and measurements are simulated.',
};
