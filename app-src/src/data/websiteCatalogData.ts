export interface MarketInspirationItem {
  id: string;
  title: string;
  region: string;
  caption: string;
  description: string;
  src: string;
  alt: string;
  focusCategories: string[];
}

export interface ProductCategorySpec {
  id: string;
  index: string;
  eyebrow: string;
  title: string;
  summary: string;
  photoSrc: string;
  photoAlt: string;
  photoLabel: string;
  departmentScope: string;
  typicalFabrications: string[];
  sampleLeadTime: string;
  bulkLeadTime: string;
  keyConstructions: string[];
  certifications: string[];
  swatches: { name: string; hex: string }[];
  relatedSlideIds: string[];
}

export interface ServiceOffering {
  num: string;
  title: string;
  description: string;
  deliverables: string[];
}

export interface SustainabilityPillar {
  title: string;
  description: string;
  metric: string;
}

export interface PortalFeaturePreview {
  id: string;
  label: string;
  badge: string;
  title: string;
  description: string;
  highlights: string[];
  sampleMetrics: { label: string; value: string }[];
}

export const MARKET_INSPIRATIONS: MarketInspirationItem[] = [
  {
    id: 'uk',
    title: 'UK Fashion',
    region: 'London',
    caption: 'London / Considered everyday dressing',
    description:
      'Refined everyday layers balancing clean tailoring, mercerised jersey, and transeasonal outerwear engineered for UK high-street benchmarks.',
    src: '/assets/website/market-uk.jpg',
    alt: 'Fashion models walking together near the River Thames in London',
    focusCategories: ['Jersey & knits', 'Outerwear', 'Tailoring'],
  },
  {
    id: 'usa',
    title: 'USA Fashion',
    region: 'New York',
    caption: 'New York / Contemporary city layers',
    description:
      'Heavyweight organic jersey, relaxed resort shirts, and durable cotton twill overshirts developed for North American multi-channel brands.',
    src: '/assets/website/market-usa.jpg',
    alt: 'Fashion models walking together on a New York City street',
    focusCategories: ['Jersey & knits', 'Light woven apparel', 'Gymwear'],
  },
  {
    id: 'germany',
    title: 'Germany Fashion',
    region: 'Berlin',
    caption: 'Berlin / Minimal everyday tailoring',
    description:
      'Precision-graded blazers, structured knitwear, and OEKO-TEX certified essentials built around durability, fit consistency, and clean construction.',
    src: '/assets/website/market-germany.jpg',
    alt: 'Fashion models walking together on a Berlin street',
    focusCategories: ['Tailoring', 'Knitwear', 'Light woven apparel'],
  },
  {
    id: 'paris',
    title: 'Paris Fashion',
    region: 'Paris',
    caption: 'Paris / Refined seasonal dressing',
    description:
      'Fluid woven blouses, fine-gauge cotton-silk knits, and elevated detailing coordinated from initial lab-dip through pre-production approval.',
    src: '/assets/website/market-paris.jpg',
    alt: 'Fashion models walking together on a Paris boulevard',
    focusCategories: ['Light woven apparel', 'Knitwear', 'Tailoring'],
  },
  {
    id: 'korea',
    title: 'Korea Fashion',
    region: 'Seoul',
    caption: 'Seoul / Modern street styling',
    description:
      'Boxy proportions, structured utility silhouettes, and expressive knit textures developed with agile sampling and tight T&A milestone control.',
    src: '/assets/website/market-korea.jpg',
    alt: 'Fashion models walking together on a Seoul street',
    focusCategories: ['Outerwear', 'Gymwear', 'Knitwear'],
  },
];

export const PRODUCT_CATEGORIES: ProductCategorySpec[] = [
  {
    id: 'jersey',
    index: '01 / Soft structure',
    eyebrow: 'Circular Knit Program',
    title: 'Jersey & knits',
    summary: 'Jersey tops, dresses, and comfortable everyday layers.',
    photoSrc: '/assets/website/category-jersey.jpg',
    photoAlt: 'Model wearing a sage-green jersey top beside the matching top displayed on a hanger',
    photoLabel: 'Model look + product view',
    departmentScope: 'Ladieswear · Menswear · Kidswear',
    typicalFabrications: [
      '100% GOTS Organic Combed Cotton Single Jersey',
      'Cotton / Elastane (95/5) Compact Stretch Jersey',
      'Heavyweight French Terry & Loopback Fleece',
      'Cotton Piqué & Mercerised Interlock',
    ],
    sampleLeadTime: '7 – 12 days (Proto / Fit)',
    bulkLeadTime: '45 – 60 days post-PP approval',
    keyConstructions: [
      '1x1 bound rib neckbands & twin-needle clean hems',
      'Enzyme & silicon bio-polish washes for low pilling',
      'Side split vents, garment-dyed & pigment wash options',
    ],
    certifications: ['GOTS Organic', 'OEKO-TEX Standard 100', 'BCI Cotton'],
    swatches: [
      { name: 'Sage Leaf', hex: '#7F9478' },
      { name: 'Chalk White', hex: '#F6F5F0' },
      { name: 'Washed Charcoal', hex: '#3B3D40' },
      { name: 'Dusty Rose', hex: '#D1999E' },
    ],
    relatedSlideIds: ['slide-style-03', 'slide-style-05'],
  },
  {
    id: 'woven',
    index: '02 / Easy movement',
    eyebrow: 'Light Woven Program',
    title: 'Light woven apparel',
    summary: 'Woven shirts, dresses, and lightweight wardrobe pieces.',
    photoSrc: '/assets/website/category-woven.jpg',
    photoAlt: 'Model wearing a rust-colored woven blouse beside the matching blouse displayed on a hanger',
    photoLabel: 'Model look + product view',
    departmentScope: 'Ladieswear · Menswear',
    typicalFabrications: [
      '55% European Flax Linen / 45% Cotton Slub',
      '100% Cotton Poplin, Voile & Broderie Anglaise Eyelet',
      'LENZING™ ECOVERO™ Viscose & Tencel™ Lyocell Twill',
      'Yarn-Dyed Chambray & Seersucker Checks',
    ],
    sampleLeadTime: '10 – 14 days (Proto / Salesman)',
    bulkLeadTime: '60 – 75 days (local or nominated mill fabric)',
    keyConstructions: [
      'French seams, single-needle clean topstitching & peplum gathers',
      'Real corozo nut, mother-of-pearl, and DTM dyed buttons',
      'Precision embroidery placement & shrinkage pre-testing',
    ],
    certifications: ['OEKO-TEX Standard 100', 'LENZING ECOVERO', 'BSCI Grade A'],
    swatches: [
      { name: 'Terracotta Rust', hex: '#B95E45' },
      { name: 'Natural Flax', hex: '#E0D8CB' },
      { name: 'Off-White Eyelet', hex: '#F7F6F2' },
      { name: 'Sea Foam', hex: '#9BB4B5' },
    ],
    relatedSlideIds: ['slide-style-01', 'slide-style-07'],
  },
  {
    id: 'outerwear',
    index: '03 / Built to layer',
    eyebrow: 'Outerwear & Utility',
    title: 'Outerwear',
    summary: 'Light jackets and considered outer layers for changing seasons.',
    photoSrc: '/assets/website/category-outerwear.jpg',
    photoAlt: 'Model wearing a pale blue-grey utility jacket beside the matching jacket displayed on a hanger',
    photoLabel: 'Model look + product view',
    departmentScope: 'Menswear · Ladieswear · Unisex',
    typicalFabrications: [
      '100% Cotton Peached Twill & Broken Twill Canvas',
      'Recycled Nylon / Cotton Water-Repellent Gabardine',
      'Heavy Milano-Rib Structured Overshirt Knit',
      'Bonded Softshell & Lightweight Quilted Ripstop',
    ],
    sampleLeadTime: '12 – 18 days',
    bulkLeadTime: '75 – 90 days (incl. nominated trims & testing)',
    keyConstructions: [
      'Two-way YKK metal zippers, concealed plackets & storm flaps',
      'Felled seams, bellowed patch pockets & adjustable cuffs',
      'PFC-free DWR finish & custom woven brand hardware',
    ],
    certifications: ['GRS Recycled', 'WRAP Gold', 'Accord / RSC Audited'],
    swatches: [
      { name: 'Slate Mist', hex: '#94A6B4' },
      { name: 'Mineral Khaki', hex: '#585F4D' },
      { name: 'Dark Navy', hex: '#1C2534' },
      { name: 'Sand Ecru', hex: '#E3DCCF' },
    ],
    relatedSlideIds: ['slide-style-10'],
  },
  {
    id: 'tailoring',
    index: '04 / Refined detail',
    eyebrow: 'Structured Tailoring',
    title: 'Tailoring',
    summary: 'Structured jackets and polished tailored clothing.',
    photoSrc: '/assets/website/category-tailoring.jpg',
    photoAlt: 'Model wearing a sand-colored tailored blazer beside the matching blazer displayed on a hanger',
    photoLabel: 'Model look + product view',
    departmentScope: 'Ladieswear · Menswear',
    typicalFabrications: [
      'Polyester / Viscose / Elastane Bi-Stretch Suiting',
      'Linen-Blend Unstructured Summer Tailoring',
      'Recycled Poly Twill with Bemberg/Polyester Lining',
      'Brushed Wool-Touch Herringbone & Check',
    ],
    sampleLeadTime: '14 – 21 days (Pattern + Fit)',
    bulkLeadTime: '75 – 90 days',
    keyConstructions: [
      'Fused chest canvas, clean shoulder pads & notch lapel roll',
      'Piped internal seams, welt pockets & functional cuff vents',
      'Gerber AccuMark / Lectra CAD grading across full size runs',
    ],
    certifications: ['RCS / GRS', 'OEKO-TEX Standard 100', 'BSCI Compliant'],
    swatches: [
      { name: 'Warm Sand', hex: '#D8C7B2' },
      { name: 'Espresso', hex: '#2F241C' },
      { name: 'Vintage Navy', hex: '#212E40' },
      { name: 'Stone Grey', hex: '#9A9D9E' },
    ],
    relatedSlideIds: ['slide-style-09'],
  },
  {
    id: 'knitwear',
    index: '05 / Crafted texture',
    eyebrow: 'Flatbed Sweater Knit',
    title: 'Knitwear',
    summary: 'Textured sweaters and soft knit layers for lasting comfort.',
    photoSrc: '/assets/website/category-knitwear.jpg',
    photoAlt: 'Model wearing a forest-green cable-knit sweater beside the matching sweater displayed on a hanger',
    photoLabel: 'Model look + product view',
    departmentScope: 'Ladieswear · Menswear · Unisex',
    typicalFabrications: [
      '100% Combed BCI Cotton (5GG, 7GG, 12GG, 14GG)',
      '85% Cotton / 15% Linen Pointelle & Cable Knits',
      '70% Cotton / 30% Silk Fine-Gauge 16GG',
      'Recycled Polyester / Acrylic / Wool Blends',
    ],
    sampleLeadTime: '10 – 16 days (Shima Seiki / Stoll programming)',
    bulkLeadTime: '75 – 105 days (incl. yarn dyeing)',
    keyConstructions: [
      'Fully fashioned raglan & armhole narrowing',
      'Pointelle open stitches, cable twists & Milano rib collars',
      'Linked seams, anti-shrinkage steam finishing & weight control',
    ],
    certifications: ['OEKO-TEX Standard 100', 'BCI / Organic Cotton', 'Sedex / WRAP'],
    swatches: [
      { name: 'Forest Evergreen', hex: '#274536' },
      { name: 'Buttermilk', hex: '#F7EEDC' },
      { name: 'Dune Sand', hex: '#E2D5C3' },
      { name: 'Slate Navy', hex: '#263345' },
    ],
    relatedSlideIds: ['slide-style-02', 'slide-style-04', 'slide-style-06', 'slide-style-08'],
  },
  {
    id: 'gymwear',
    index: '06 / Active movement',
    eyebrow: 'Active & Performance Program',
    title: 'Gymwear',
    summary: 'Coordinated active sets, sculpted leggings, sports bras, and performance zip jackets.',
    photoSrc: '/assets/website/category-gymwear.jpg',
    photoAlt: 'Model wearing a forest-green gymwear jacket, sports bra, and leggings beside the matching three-piece set',
    photoLabel: 'Model look + product view',
    departmentScope: 'Ladieswear · Menswear · Activewear',
    typicalFabrications: [
      'Recycled Nylon / Elastane (78/22) Brushed Interlock',
      'Polyester / Spandex 4-Way Stretch Moisture-Wicking Knit',
      'Seamless Ribbed Nylon Compression Jersey',
      'Breathable Scuba & French Terry Performance Layers',
    ],
    sampleLeadTime: '10 – 15 days (Fit / Stretch Recovery)',
    bulkLeadTime: '60 – 75 days (incl. colourfastness & sweat testing)',
    keyConstructions: [
      'Flatlock chafe-free seams & ergonomic contoured gussets',
      'High-rise sculpted waistbands & removable moulded bra cups',
      '4-way stretch recovery, squat-proof opacity & moisture management',
    ],
    certifications: ['GRS Recycled', 'OEKO-TEX Standard 100', 'BSCI Grade A'],
    swatches: [
      { name: 'Deep Pine', hex: '#264234' },
      { name: 'Obsidian Black', hex: '#1F2224' },
      { name: 'Slate Mist', hex: '#6F7D85' },
      { name: 'Oatmeal', hex: '#DDD6CA' },
    ],
    relatedSlideIds: ['slide-style-08'],
  },
];

export const SERVICE_OFFERINGS: ServiceOffering[] = [
  {
    num: '01',
    title: 'Apparel product development',
    description:
      'Turn design direction into clear garment specifications, fabric and trim options, samples, and development milestones.',
    deliverables: ['Tech pack & POM parsing', 'Fabric & trim sourcing', 'Proto, fit & PP sample tracking'],
  },
  {
    num: '02',
    title: 'Garment merchandising & costing',
    description:
      'Coordinate measurements, consumption, FOB costing details, buyer comments, and decisions that keep each apparel range aligned.',
    deliverables: ['Knit, woven & sweater consumption', 'FOB costing sheets', 'Buyer quotation decks'],
  },
  {
    num: '03',
    title: 'Apparel sourcing & supplier coordination',
    description:
      'Review product requirements, identify suitable sourcing options, and keep communication moving between brands and suppliers.',
    deliverables: ['Audited Bangladesh factory matching', 'Lab-dip & trim approvals', 'Compliance verification'],
  },
  {
    num: '04',
    title: 'Production planning & follow-up',
    description:
      'Track time-and-action milestones, raise potential delays early, and coordinate quality follow-up through shipment planning.',
    deliverables: ['T&A milestone calendars', 'Inline & final AQL inspection logs', 'Export & shipping docs'],
  },
];

export const SUSTAINABILITY_PILLARS: SustainabilityPillar[] = [
  {
    title: 'Material awareness',
    description: 'Discuss material alternatives and product longevity at the start.',
    metric: 'GOTS · BCI · LENZING · GRS',
  },
  {
    title: 'Supplier dialogue',
    description: 'Encourage clear expectations and open communication with partners.',
    metric: 'BSCI · WRAP · Sedex · Accord/RSC',
  },
  {
    title: 'Informed decisions',
    description: 'Keep supporting information in view as product choices are made.',
    metric: 'Traceable BOM & Test Reports',
  },
];

export const PORTAL_FEATURE_PREVIEWS: PortalFeaturePreview[] = [
  {
    id: 'costing',
    label: 'Costing & Consumption',
    badge: 'Knit · Woven · Sweater',
    title: 'Precision fabric consumption & transparent FOB costing.',
    description:
      'Calculate per-piece fabric requirements with marker width optimization, sweater yarn weights, and itemized FOB cost sheets before sending buyer quotations.',
    highlights: [
      'Automatic size-wise & colour-wise bulk fabric demand matrix',
      'Sweater gauge (3GG–16GG) yarn weight & wastage engine',
      'Structured FOB breakdown with fabric, trims, CM, wash & uplift',
    ],
    sampleMetrics: [
      { label: 'Active Costing Templates', value: '3 Depts' },
      { label: 'Marker Width Check', value: 'CAD Ready' },
      { label: 'Quote Export', value: 'PDF / PPTX' },
    ],
  },
  {
    id: 'development',
    label: 'CAD & Tech Packs',
    badge: 'POM & Pattern Grading',
    title: 'Structured measurement charts, CAD markers & style libraries.',
    description:
      'Import buyer measurement charts, validate POM tolerances, review pattern grading rules, and keep every style photo and fabric swatch linked to the buyer brief.',
    highlights: [
      'Measurement chart upload & POM spec parser',
      'Fabric & yarn libraries with MOQ, shrinkage & supplier specs',
      'Buyer-linked style repository with colourway swatches',
    ],
    sampleMetrics: [
      { label: 'CAD Gateway', value: 'AccuMark / Lectra' },
      { label: 'Fabric Swatches', value: 'KG / MTR / YDS' },
      { label: 'Approval Flow', value: 'Proto → PP → TOP' },
    ],
  },
  {
    id: 'proposals',
    label: 'Proposals & T&A',
    badge: 'Buyer Decks & Production',
    title: 'Buyer-ready seasonal proposals & time-and-action visibility.',
    description:
      'Assemble multi-slide buyer proposal decks in PDF or PowerPoint, track production T&A milestones by lead-time template, and log AQL inspections and shipping documents.',
    highlights: [
      '60-to-120-day template T&A schedules with At-Risk alerts',
      'Presentation library with downloadable PDF & PPTX decks',
      'Inline/final inspection reports and commercial shipping checklist',
    ],
    sampleMetrics: [
      { label: 'T&A Templates', value: '60 – 120 Days' },
      { label: 'Deck Formats', value: 'PDF & PPTX' },
      { label: 'Compliance Pack', value: '6 Standards' },
    ],
  },
];
