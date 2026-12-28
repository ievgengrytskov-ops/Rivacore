import type { PhotoId } from './photos';
export const projects = { h1: 'Projects', mapTitle: 'Across Canada', clientsTitle: 'Clients', all: 'All projects' };
/** Order follows the gallery on the current site. Two photos have no title there: the owner still has to name them. */
export const gallery: { photo: PhotoId; title?: string; notes?: string[] }[] = [
  { photo: 'air-canada-park', title: 'Air Canada Park' },
  { photo: 'lynn-lake-1', title: 'Lynn Lake Gold Mine' },
  { photo: 'red-river-locate', title: 'Red River Exhibition Grounds Locate', notes: ['Calculated 26,835.09 ft', 'Located Electric, Communication, TV, Gas, Oil, Steam, and Petroleum'] },
  { photo: 'pipeline-sunset', title: 'Wolf Midstream Pipeline' },
  { photo: 'aviation-1', title: 'Aviation Museum' },
  { photo: 'nzenman', title: "Nzen'man' Birdsnest Centre" },
  { photo: 'mmtp', title: 'The Manitoba-Minnesota Transmission Project (MMTP)' },
  { photo: 'cattails' },
  { photo: 'graymont', title: 'Graymont Faulkner Plant' },
  { photo: 'lynn-lake-2', title: 'Lynn Lake Gold Mine' },
  { photo: 'sage-creek-1', title: 'Sage Creek School' },
  { photo: 'total-station' },
  { photo: 'peat-moss', title: 'Peat Moss Plant' },
  { photo: 'sage-creek-2', title: 'Sage Creek School' },
  { photo: 'aviation-2', title: 'Aviation Museum' },
];
/** Marker positions on the map, measured on the live Wix page as a share of map width and height. */
export const pins: [number, number][] = [[0.1526,0.5982],[0.2983,0.7005],[0.163,0.5668],[0.163,0.6295],[0.4763,0.8243],[0.3908,0.4101],[0.2832,0.6081],[0.311,0.5982],[0.2983,0.5668],[0.2231,0.6081],[0.0798,0.5553],[0.0994,0.5239],[0.3526,0.6295],[0.3387,0.6708],[0.2416,0.6625],[0.4289,0.7417],[0.3746,0.2649],[0.6231,0.514],[0.2983,0.6394]];
export const clients = [
  { id: 'client-seko', alt: 'Seko Construction logo' }, { id: 'client-nasta', alt: 'Nasta Construction logo' }, { id: 'client-ernst-hansch', alt: 'Ernst Hansch Construction logo' },
  { id: 'client-bird', alt: 'Bird logo' }, { id: 'client-alamos-gold', alt: 'Alamos Gold logo' }, { id: 'client-con-pro', alt: 'Con-Pro Industries logo' },
  { id: 'client-tractus', alt: 'Tractus logo' }, { id: 'client-aecom', alt: 'AECOM logo' }, { id: 'client-almita', alt: 'Almita logo' },
  { id: 'client-forbes', alt: 'Forbes logo' }, { id: 'client-aecon', alt: 'Aecon logo' }, { id: 'client-penn-co', alt: 'Penn-Co logo' },
];
