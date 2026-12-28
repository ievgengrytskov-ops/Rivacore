/** The five previews, used by the picker page and the vote bar. Not part of the final site. */
export const designs = [
  { id: 'v1', name: 'Survey Plan', text: 'A survey plan sheet. A real drone photo turns into a line plan drawn from it, and the services work as the legend.' },
  { id: 'v2', name: 'Below Grade', text: 'The page digs down through soil, clay, gravel and rock. Buried lines use the standard utility marking colours.' },
  { id: 'v3', name: 'Prairie Horizon', text: 'Full-screen photos that share one horizon line, very large serif type and few elements.' },
  { id: 'v4', name: 'Point Cloud', text: 'Dark by default. Scroll to drive a pickup through six sites, with coordinates, weather and a compass, until a drone turns the ground into a point cloud.' },
  { id: 'v5', name: 'Site Ready', text: 'The practical one. It opens with one choice, “I need a survey” or “I need a locate”, and leads straight to the form.' },
] as const;
