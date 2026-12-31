export interface GlazeOption {
  id: 'chalk' | 'oat' | 'clay';
  label: string;
  swatchHex: string;
}

export interface BrandProduct {
  id: string;
  name: string;
  subtitle: string;
  category: string;
  price: number;
  image: string;
  dimensions: string;
  edition: string;
}

export interface CraftChapter {
  id: string;
  index: string;
  stageLabel: string;
  reading: string;
  title: string;
  subtitle: string;
  body: string;
  metric: string;
  image: string;
  imageAlt: string;
}

export const GLAZE_OPTIONS: readonly GlazeOption[] = [
  { id: 'chalk', label: 'Chalk Matte', swatchHex: '#f1ede4' },
  { id: 'oat', label: 'Warm Oat', swatchHex: '#d5c7b2' },
  { id: 'clay', label: 'Iron Clay', swatchHex: '#8d5139' },
];

export const BRAND_PRODUCTS: readonly BrandProduct[] = [
  {
    id: 'kura-carafe',
    name: 'Kura Pouring Carafe',
    subtitle: 'Hand-thrown stoneware · 950 ml',
    category: 'Vessels',
    price: 4200,
    image: '/brand/product-vessel.jpg',
    dimensions: 'Ø 11 cm × H 24 cm',
    edition: 'Batch 14',
  },
  {
    id: 'sola-dinner-set',
    name: 'Sola 8-Piece Table Set',
    subtitle: 'Dinner, side plates & deep bowls',
    category: 'Tableware',
    price: 12800,
    image: '/brand/product-dinnerware.jpg',
    dimensions: '27 cm / 21 cm / 17 cm',
    edition: 'Signature',
  },
  {
    id: 'alva-serving-platter',
    name: 'Alva Low Platter',
    subtitle: 'Raw foot-ring, satin mineral interior',
    category: 'Tableware',
    price: 5400,
    image: '/brand/hero-tableware.jpg',
    dimensions: 'Ø 34 cm × H 3.5 cm',
    edition: 'Batch 09',
  },
  {
    id: 'mira-tea-vessel',
    name: 'Mira Wheel-Thrown Vase',
    subtitle: 'Unbleached grogged clay exterior',
    category: 'Objects',
    price: 6900,
    image: '/brand/craft-kiln.jpg',
    dimensions: 'Ø 14 cm × H 29 cm',
    edition: 'Numbered',
  },
];

export const CRAFT_CHAPTERS: readonly CraftChapter[] = [
  {
    id: 'clay',
    index: '01',
    stageLabel: 'Raw Earth',
    reading: '22°C',
    title: 'Single-Origin Clay',
    subtitle: 'Iron-rich stoneware dug within 60 km of our studio.',
    body: 'Every batch begins with washed river stoneware blended with fine volcanic grog for quiet tactile grain that deepens over decades of daily use.',
    metric: '100% Lead-Free Mineral Clay',
    image: '/brand/product-vessel.jpg',
    imageAlt: 'Raw hand-thrown Soraia mineral stoneware carafe in soft daylight',
  },
  {
    id: 'wheel',
    index: '02',
    stageLabel: 'Wheel & Form',
    reading: '168 hrs',
    title: 'Slow Wheel Throwing',
    subtitle: 'Balanced rim weight. Zero industrial molds.',
    body: 'Small teams of ceramicists throw, trim, and air-cure each silhouette over seven days—leaving subtle rings of hand pressure inside every vessel.',
    metric: '7 Days Natural Air Curing',
    image: '/brand/craft-kiln.jpg',
    imageAlt: 'Ceramic artisan hands shaping a stoneware vessel on a wheel',
  },
  {
    id: 'firing',
    index: '03',
    stageLabel: 'Kiln Fire',
    reading: '1,280°C',
    title: 'Reduction Kiln Firing',
    subtitle: 'Fired to vitrification for restaurant-grade durability.',
    body: 'Thirty-six hours at 1,280°C locks each matte mineral glaze into the clay body, yielding non-porous stoneware built for both quiet homes and busy dining rooms.',
    metric: '1,280°C High-Fire Finish',
    image: '/brand/product-dinnerware.jpg',
    imageAlt: 'High-fired matte stoneware dinner plates and bowls stacked carefully',
  },
];

export const MARQUEE_ITEMS: readonly { id: string; label: string }[] = [
  { id: 'a1', label: 'Hand-thrown stoneware' },
  { id: 'a2', label: 'Small-batch editions' },
  { id: 'a3', label: 'Dishwasher & oven safe' },
  { id: 'a4', label: 'Carbon-neutral shipping' },
  { id: 'a5', label: 'Lead-free mineral glazes' },
  { id: 'b1', label: 'Hand-thrown stoneware' },
  { id: 'b2', label: 'Small-batch editions' },
  { id: 'b3', label: 'Dishwasher & oven safe' },
  { id: 'b4', label: 'Carbon-neutral shipping' },
  { id: 'b5', label: 'Lead-free mineral glazes' },
];

export const PRESS_QUOTES: readonly { id: string; source: string; quote: string }[] = [
  {
    id: 'kinfolk',
    source: 'Architectural Digest',
    quote: '“Proof that everyday stoneware can carry the calm presence of gallery sculpture.”',
  },
  {
    id: 'monocle',
    source: 'Monocle Design',
    quote: '“Soraia brings rare material restraint—weight, rim feel, and glaze maturity executed without excess.”',
  },
  {
    id: 'wallpaper',
    source: 'Wallpaper*',
    quote: '“The Kura carafe is the single piece on our table that guests pick up before pouring.”',
  },
];
