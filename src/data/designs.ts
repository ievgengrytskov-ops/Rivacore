/** The five previews, used by the picker page and the vote bar. Not part of the final site. */
export const designs = [
  { id: 'v1', name: 'Survey Plan', text: 'A survey plan sheet. A real drone photo turns into a line plan drawn from it. Scroll and the flat plan rises into a 3D line model that draws every service in turn.' },
  { id: 'v2', name: 'Below Grade', text: 'The page digs down through soil, clay, gravel and rock. Scroll to push a radar cart across the ground: its profile appears, then the buried lines, the paint and flags above them, and their depth.' },
  { id: 'v3', name: 'Prairie Horizon', text: 'Full-screen photos that share one horizon line and very large serif type. The projects join into one long panorama from day to dusk, and the page ends under northern lights.' },
  { id: 'v4', name: 'Point Cloud', text: 'Dark by default. Scroll to drive a pickup through six sites, with coordinates, weather and a compass, until a drone turns the ground into a point cloud.' },
  { id: 'v5', name: 'Site Ready', text: 'The practical one. Choose “I need a survey” or “I need a locate”, tick the services, and the form is ready beside them on the first screen.' },
] as const;
