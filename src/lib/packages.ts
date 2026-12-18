// Every bookable package is one entry here. A package page lives at
// /<slug> (/de/<slug>, …) and is rendered from the message namespace `ns`,
// which has the same shape for every package: meta, hero, agenda, pricing,
// includes. Soil and Soul predates the registry, so its namespace is the root.
/** Package themes, in menu order. A third one (wellbeing) is added here once it has a partner. */
export const THEMES = ['culinary', 'active'] as const;
export type Theme = (typeof THEMES)[number];

export interface PackageDef {
  slug: string;
  theme: Theme; // groups the package in the menu and on the homepage (home.packages.themes.<theme>)
  /** content not final yet: shows a "preview" note on the page */
  draft?: boolean;
  /** route map section (src/lib/maps), shown right after the hero */
  map?: 'parenzana' | 'hikeBike';
  ns: string; // '' = root namespace (hero, agenda, …)
  cardKey: string; // home.packages.cards.<cardKey>
  image: string; // package card image, and the hero unless heroImage is set
  heroImage?: string;
  inset: string; // second photo on the /packages spread
  dayImages: { src: string; alt: string }[];
  /** fixed open dates (ISO, arrival → departure); turns on the dated pricing layout */
  dates?: { from: string; to: string; guaranteed?: boolean }[];
  /** extra Soil-and-Soul-only sections (hosts, destinations) */
  full?: boolean;
  /** turns on the accommodation + why sections, from the package's own namespace; [main, accent] photo per reason */
  whyLayers?: { main: string; accent: string }[];
}

export const PACKAGES: PackageDef[] = [
  {
    slug: 'soil-and-soul',
    ns: '',
    theme: 'culinary',
    cardKey: 'soilAndSoul',
    image: '/images/agenda/day3.png',
    heroImage: '/images/kotli/houses-overview.jpg',
    inset: '/images/agenda/day2.jpg',
    full: true,
    dayImages: [
      { src: '/images/agenda/day1.jpg', alt: 'Arrival in Kotli' },
      { src: '/images/agenda/day2.jpg', alt: 'Truffle hunt with the Karlić family' },
      { src: '/images/agenda/day3.png', alt: 'Olive oil and wine at sunset' },
      { src: '/images/agenda/day4.jpg', alt: 'Michelin dinner in Rovinj' },
      { src: '/images/agenda/day5.avif', alt: 'Farewell morning on the terrace' },
    ],
  },
  {
    slug: 'winter-truffles',
    ns: 'winter',
    theme: 'culinary',
    cardKey: 'winter',
    image: '/images/kotli/interior-fireplace.jpg',
    inset: '/images/hosts/vineyard.jpg',
    whyLayers: [
      { main: '/images/hosts/host-1.png', accent: '/images/destinations/motovun-hilltop.jpg' },
      { main: '/images/hosts/vineyard.jpg', accent: '/images/hosts/host-2.png' },
      { main: '/images/kotli/interior-fireplace.jpg', accent: '/images/kotli/interior-dining.jpg' },
      { main: '/images/destinations/hum-b.jpg', accent: '/images/destinations/motovun-a.jpg' },
      { main: '/images/kotli/houses-overview.jpg', accent: '/images/kotli/river-mill.jpg' },
    ],
    dayImages: [
      { src: '/images/kotli/interior-fireplace.jpg', alt: 'Fireplace in a Kotli stone house' },
      { src: '/images/hosts/host-1.png', alt: 'Truffle lunch with the Karlić family' },
      { src: '/images/destinations/hum-b.jpg', alt: 'Hum, the smallest town in the world' },
    ],
    dates: [
      { from: '2026-11-27', to: '2026-11-29' },
      { from: '2026-12-11', to: '2026-12-13' },
      { from: '2026-12-18', to: '2026-12-20' },
      { from: '2027-01-15', to: '2027-01-17', guaranteed: true },
      { from: '2027-01-29', to: '2027-01-31' },
      { from: '2027-02-12', to: '2027-02-14', guaranteed: true },
      { from: '2027-02-26', to: '2027-02-28' },
      { from: '2027-03-12', to: '2027-03-14' },
    ],
  },
  {
    slug: 'wine-istria',
    ns: 'wine',
    theme: 'culinary',
    draft: true,
    cardKey: 'wine',
    image: '/images/hosts/vineyard.jpg',
    inset: '/images/kotli/stone-tables.jpg',
    whyLayers: [
      { main: '/images/hosts/vineyard.jpg', accent: '/images/agenda/day3.png' },
      { main: '/images/destinations/motovun-hilltop.jpg', accent: '/images/hosts/host-2.png' },
      { main: '/images/hosts/host-1.png', accent: '/images/destinations/hum-b.jpg' },
      { main: '/images/hosts/truffle-hunt.jpg', accent: '/images/hosts/olive-oil.jpg' },
      { main: '/images/kotli/houses-overview.jpg', accent: '/images/kotli/village-street.jpg' },
    ],
    dayImages: [
      { src: '/images/kotli/terrace.jpg', alt: 'Welcome aperitif on the terrace in Kotli' },
      { src: '/images/hosts/vineyard.jpg', alt: 'Malvazija vineyards at Kozlović' },
      { src: '/images/destinations/motovun-d.jpg', alt: 'The hills of northern Istria' },
      { src: '/images/agenda/day3.png', alt: 'A tasting at golden hour' },
      { src: '/images/kotli/stone-tables.jpg', alt: 'Farewell morning in Kotli' },
    ],
  },
  {
    slug: 'hike-and-bike',
    ns: 'hikeBike',
    theme: 'active',
    draft: true,
    map: 'hikeBike',
    cardKey: 'hikeBike',
    image: '/images/kotli/river-mill.jpg',
    heroImage: '/images/destinations/motovun-b.jpg',
    inset: '/images/destinations/motovun-a.jpg',
    whyLayers: [
      { main: '/images/destinations/motovun-d.jpg', accent: '/images/destinations/motovun-a.jpg' },
      { main: '/images/destinations/motovun-e.jpg', accent: '/images/destinations/motovun-b.jpg' },
      { main: '/images/kotli/river-mill.jpg', accent: '/images/kotli-gallery/1-5.jpg' },
      { main: '/images/kotli/stone-tables.jpg', accent: '/images/kotli/village-street.jpg' },
      { main: '/images/kotli/houses-overview.jpg', accent: '/images/kotli-gallery/4.jpg' },
    ],
    dayImages: [
      { src: '/images/kotli/terrace.jpg', alt: 'The terrace in Kotli' },
      // Placeholder: Unsplash stock (unsplash.com/photos/LLioHdQf_78), not taken in Istria. Swap for a real Parenzana photo.
      { src: '/images/stock/ebike-forest.jpg', alt: 'A rider with an e-bike in the woods' },
      { src: '/images/kotli/river-mill.jpg', alt: 'The Mirna and the waterfalls at Kotli' },
      { src: '/images/kotli-gallery/8-6.jpg', alt: 'A stone house in Kotli in the morning' },
    ],
  },
];

/**
 * Parked for later (longer bike tour, longer hike): content stays in the message files
 * (namespaces bike, hiking) but nothing is routed or listed. Move an entry back into
 * PACKAGES to publish it again.
 */
export const PARKED_PACKAGES: PackageDef[] = [
  {
    slug: 'parenzana-bike',
    ns: 'bike',
    theme: 'active',
    draft: true,
    map: 'parenzana',
    cardKey: 'bike',
    // No Parenzana photos yet: placeholders from the hilltop towns along the route.
    image: '/images/destinations/motovun-d.jpg',
    inset: '/images/destinations/motovun-b.jpg',
    whyLayers: [
      { main: '/images/destinations/motovun-a.jpg', accent: '/images/destinations/motovun-c.jpg' },
      { main: '/images/destinations/motovun-e.jpg', accent: '/images/destinations/hum-c.jpg' },
      { main: '/images/destinations/motovun-b.jpg', accent: '/images/hosts/vineyard.jpg' },
      { main: '/images/destinations/motovun-a-v2.jpg', accent: '/images/destinations/hum-d.jpg' },
      { main: '/images/kotli/houses-overview.jpg', accent: '/images/kotli/interior-dining.jpg' },
    ],
    dayImages: [
      { src: '/images/kotli/river-mill.jpg', alt: 'The Mirna river in Kotli' },
      { src: '/images/destinations/motovun-a.jpg', alt: 'Motovun above the Parenzana' },
      { src: '/images/destinations/motovun-d.jpg', alt: 'The hills of northern Istria' },
      { src: '/images/kotli/terrace.jpg', alt: 'Breakfast on the terrace in Kotli' },
    ],
  },
  {
    slug: 'hiking-istria',
    ns: 'hiking',
    theme: 'active',
    draft: true,
    cardKey: 'hiking',
    image: '/images/kotli/river-mill.jpg',
    inset: '/images/destinations/hum-b.jpg',
    whyLayers: [
      { main: '/images/kotli/river-mill.jpg', accent: '/images/kotli/village-street.jpg' },
      { main: '/images/destinations/hum-stone.jpg', accent: '/images/destinations/hum-c.jpg' },
      { main: '/images/destinations/motovun-b.jpg', accent: '/images/destinations/motovun-c.jpg' },
      { main: '/images/destinations/hum-a-v2.jpg', accent: '/images/hosts/vineyard.jpg' },
      { main: '/images/kotli/houses-overview.jpg', accent: '/images/kotli/stone-tables.jpg' },
    ],
    dayImages: [
      { src: '/images/kotli/river-mill.jpg', alt: 'The Mirna and the waterfalls next to Kotli' },
      { src: '/images/destinations/hum-a.jpg', alt: 'The hills of inland Istria' },
      { src: '/images/destinations/motovun-a.jpg', alt: 'Motovun above the Parenzana trail' },
      { src: '/images/kotli/terrace.jpg', alt: 'Breakfast on the terrace in Kotli' },
    ],
  },
];

export const packageBySlug = (slug: string) => PACKAGES.find((p) => p.slug === slug);

/** Namespace helper: tNs('', 'agenda') → 'agenda', tNs('winter', 'agenda') → 'winter.agenda' */
export const tNs = (ns: string | undefined, key: string) => (ns ? `${ns}.${key}` : key);
