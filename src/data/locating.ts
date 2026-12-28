/** Colour code from the legend on the current site. */
export type Utility = 'electric' | 'gas' | 'comms' | 'water' | 'reclaimed' | 'sewer' | 'survey' | 'excavation' | 'oil';
export const legend: { id: Utility; name: string; colour: string }[] = [
  { id: 'electric', name: 'Electric', colour: '#D7263D' },
  { id: 'gas', name: 'Gas, Oil, Steam, Petroleum', colour: '#FFD60A' },
  { id: 'comms', name: 'Communication, TV', colour: '#F28C0F' },
  { id: 'water', name: 'Potable Water', colour: '#2A8FE0' },
  { id: 'reclaimed', name: 'Reclaimed Water', colour: '#8A3FA0' },
  { id: 'sewer', name: 'Sewer or Drain Lines', colour: '#1FA35C' },
  { id: 'survey', name: 'Temporary Surveys', colour: '#E0218A' },
  { id: 'excavation', name: 'Proposed Excavation', colour: '#FFFFFF' },
  { id: 'oil', name: 'Oil', colour: '#000000' },
];
export const legendTitle = 'Utility Type Legend';
export const locating = {
  h1: 'Utility Locating',
  intro: [
    'Before any ground is broken, knowing what lies beneath is critical. At Rivacore, we specialize in accurate, timely utility locates that help protect your team, your project, and the surrounding infrastructure.',
    'Our locate services are designed to identify and mark underground utilities—including gas, water, sewer, electrical, and communication lines—ensuring safe digging and compliance with local regulations.',
  ],
  public: {
    title: 'Public Utility Locating',
    text: 'Rivacore provides professional utility locating services across Canada, specializing in identifying and marking underground infrastructure registered with provincial systems like OneCall, ClickBeforeYouDig, and Info-Excavation.',
    lead: 'We locate public utilities such as:',
    items: [
      { text: 'Gas and oil pipelines', lines: ['gas'] }, { text: 'Water and sewer systems', lines: ['water', 'sewer'] },
      { text: 'Electrical lines', lines: ['electric'] }, { text: 'Communication cables', lines: ['comms'] },
    ] as { text: string; lines: Utility[] }[],
  },
  private: {
    title: 'Private Utility Locating',
    text: "Public locates only cover infrastructure registered with provincial systems, but many underground utilities aren't included. We identify and mark buried lines and systems that fall outside the scope.",
    lead: 'We locate private utilities such as:',
    items: [
      { text: 'Private electrical lines', lines: ['electric'] }, { text: 'Gas lines between buildings', lines: ['gas'] },
      { text: 'Unregistered pipelines or conduits', lines: [] }, { text: 'Underground tanks and other hidden infrastructure', lines: [] },
      { text: 'Water leak detection and sewer lateral tracking', lines: ['water', 'sewer'] },
    ] as { text: string; lines: Utility[] }[],
  },
  compare: { title: 'Before & After', before: 'Before', after: 'After' },
};
