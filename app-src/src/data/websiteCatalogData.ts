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
  {"id":"denim","index":"07 / Durable style","eyebrow":"Denim Development","title":"Denim","summary":"Versatile denim apparel, from classic jeans to modern jackets and everyday essentials.","photoSrc":"data:image/webp;base64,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","photoAlt":"Illustrative denim model look, trucker jacket and straight-leg jeans","photoLabel":"Model look + product view","departmentScope":"Menswear · Ladieswear · Kidswear","typicalFabrications":["Rigid cotton denim","Stretch cotton denim","Lightweight denim and chambray","Recycled cotton blends, subject to availability"],"sampleLeadTime":"Confirmed after design and wash review","bulkLeadTime":"Confirmed after fabric, wash and capacity review","keyConstructions":["Jeans, jackets, skirts, shorts and denim shirts","Wash development and shade-band approval","Seam strength, shrinkage and colourfastness testing"],"certifications":["Requirements verified with selected supplier"],"swatches":[{"name":"Indigo","hex":"#24465f"},{"name":"Mid Blue","hex":"#537b95"},{"name":"Washed Black","hex":"#333638"},{"name":"Ecru","hex":"#e1d9ca"}],"relatedSlideIds":[]},
  {"id":"lifestyle-essentials","index":"08 / Versatile essentials","eyebrow":"Accessories, Home Textiles & Handicrafts","title":"Cap, Towel, Bedsheet & Handicraft","summary":"Caps, towels, bedsheets and handcrafted items for lifestyle, hospitality and retail programs.","photoSrc":"data:image/webp;base64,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","photoAlt":"Illustrative cap, folded towels, bedding and woven handcrafted baskets","photoLabel":"Lifestyle look + product view","departmentScope":"Accessories · Home textiles · Handicrafts","typicalFabrications":["Cotton twill and canvas caps","Cotton terry and waffle towels","Cotton and blended woven bedsheets","Jute, seagrass and woven handicraft options"],"sampleLeadTime":"Confirmed by product specification","bulkLeadTime":"Confirmed by quantity, materials and supplier capacity","keyConstructions":["Cap embroidery, panels and adjustable closures","Towel GSM, absorbency and edge finishing","Bedding dimensions, thread count and finishing","Handicraft dimensions, material and packaging requirements"],"certifications":["Requirements verified with selected supplier"],"swatches":[{"name":"Natural","hex":"#e8ddc9"},{"name":"Sand","hex":"#c7b59c"},{"name":"Forest","hex":"#365747"},{"name":"White","hex":"#f7f5ee"}],"relatedSlideIds":[]},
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
