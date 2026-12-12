import {
  BuyerPresentationDeck,
  BuyerPresentationParams,
  ColorSwatchItem,
  ProposedCommercialStyle,
} from './buyerTrendPresentationService';
import { getSessionSecret } from './sessionSecrets';
import { presentationSynthesisService } from './presentationSynthesisService';

export interface EditorialPillar {
  num: string;
  title: string;
  detail: string;
}

export interface MaterialPlatformItem {
  title: string;
  gsmOrGauge: string;
  categories: string;
}

export interface DivisionIntroStory {
  divisionName: string;
  storyCountLabel: string;
  headline: string;
  subheadline: string;
  keyToMarket: string;
  bannerImageUrls: string[];
}

export interface DevelopmentPlanData {
  coreVolume: string[];
  fashionTest: string[];
  functionalCapsule: string[];
  nextGate: string;
}

export interface ResearchSourceItem {
  title: string;
  publisher: string;
  date: string;
  url: string;
  summary: string;
}

export interface EditorialDeckExtension {
  cover: {
    seasonBadge: string;
    title: string;
    subtitle: string;
    heroImageUrl: string;
    heroImagePrompt: string;
  };
  collectionIntent: {
    headline: string;
    summary: string;
    pillars: EditorialPillar[];
    disclaimerNote: string;
  };
  materialPlatforms: MaterialPlatformItem[];
  divisionIntros: DivisionIntroStory[];
  developmentPlan: DevelopmentPlanData;
  researchSources: {
    introNote: string;
    brandBenchmarksAnalyzed: string[];
    sources: ResearchSourceItem[];
    disclaimerNote: string;
  };
}

export type EditorialSlideDescriptor =
  | { kind: 'cover'; slideNumber: number; label: string }
  | { kind: 'intent'; slideNumber: number; label: string }
  | { kind: 'colour-materials'; slideNumber: number; label: string }
  | { kind: 'division-intro'; slideNumber: number; label: string; divisionIndex: number }
  | { kind: 'style'; slideNumber: number; label: string; styleIndex: number }
  | { kind: 'range-overview'; slideNumber: number; label: string }
  | { kind: 'development-plan'; slideNumber: number; label: string }
  | { kind: 'research-sources'; slideNumber: number; label: string };

export interface ExtendedBuyerPresentationDeck extends BuyerPresentationDeck {
  editorial?: EditorialDeckExtension;
  excludedEditorialSlides?: string[];
}

const DEFAULT_COVER_HERO = '/assets/website/market-paris.jpg';

const LOCAL_LOOKBOOK_IMAGES = [
  '/assets/website/market-uk.jpg',
  '/assets/website/market-usa.jpg',
  '/assets/website/market-germany.jpg',
  '/assets/website/market-paris.jpg',
  '/assets/website/market-korea.jpg',
  '/assets/website/category-jersey.jpg',
  '/assets/website/category-woven.jpg',
  '/assets/website/category-outerwear.jpg',
  '/assets/website/category-tailoring.jpg',
  '/assets/website/category-knitwear.jpg',
  '/assets/website/category-gymwear.jpg',
];

function isDualDepartment(department: string): boolean {
  const lower = (department || '').toLowerCase();
  return (
    (lower.includes('men') && (lower.includes('ladies') || lower.includes('women'))) ||
    lower.includes('+') ||
    lower.includes('&') ||
    lower.includes('both') ||
    lower.includes('multi') ||
    lower.includes('full')
  );
}

/**
 * Builds the ordered 15-20 slide sequence matching the Arina Global 20-slide sample format.
 */
export function buildEditorialSlideList(
  deck: ExtendedBuyerPresentationDeck
): EditorialSlideDescriptor[] {
  const slides: EditorialSlideDescriptor[] = [];
  let num = 1;

  slides.push({ kind: 'cover', slideNumber: num++, label: 'Cover' });
  slides.push({ kind: 'intent', slideNumber: num++, label: 'Concept Intent' });
  slides.push({ kind: 'colour-materials', slideNumber: num++, label: 'Colour & Materials' });

  const divisionIntros = deck.editorial?.divisionIntros || [];
  if (divisionIntros.length >= 2) {
    const firstDivName = divisionIntros[0].divisionName.toLowerCase();
    const firstGroupIndices: number[] = [];
    const secondGroupIndices: number[] = [];

    deck.styles.forEach((st, idx) => {
      const div = (st as any).division
        ? String((st as any).division).toLowerCase()
        : idx < Math.ceil(deck.styles.length / 2)
          ? firstDivName
          : divisionIntros[1].divisionName.toLowerCase();
      if (div.includes('men') && !div.includes('women')) {
        firstGroupIndices.push(idx);
      } else if (div.includes('ladies') || div.includes('women')) {
        secondGroupIndices.push(idx);
      } else if (idx < Math.ceil(deck.styles.length / 2)) {
        firstGroupIndices.push(idx);
      } else {
        secondGroupIndices.push(idx);
      }
    });

    slides.push({
      kind: 'division-intro',
      slideNumber: num++,
      label: divisionIntros[0].divisionName,
      divisionIndex: 0,
    });
    firstGroupIndices.forEach((styleIdx) => {
      const st = deck.styles[styleIdx];
      slides.push({
        kind: 'style',
        slideNumber: num++,
        label: st.styleCode || `Style ${styleIdx + 1}`,
        styleIndex: styleIdx,
      });
    });

    slides.push({
      kind: 'division-intro',
      slideNumber: num++,
      label: divisionIntros[1].divisionName,
      divisionIndex: 1,
    });
    secondGroupIndices.forEach((styleIdx) => {
      const st = deck.styles[styleIdx];
      slides.push({
        kind: 'style',
        slideNumber: num++,
        label: st.styleCode || `Style ${styleIdx + 1}`,
        styleIndex: styleIdx,
      });
    });
  } else {
    if (divisionIntros.length === 1) {
      slides.push({
        kind: 'division-intro',
        slideNumber: num++,
        label: divisionIntros[0].divisionName,
        divisionIndex: 0,
      });
    }
    deck.styles.forEach((st, idx) => {
      slides.push({
        kind: 'style',
        slideNumber: num++,
        label: st.styleCode || `Style ${idx + 1}`,
        styleIndex: idx,
      });
    });
  }

  slides.push({ kind: 'range-overview', slideNumber: num++, label: 'Range at a Glance' });
  slides.push({ kind: 'development-plan', slideNumber: num++, label: 'Development Plan' });
  slides.push({ kind: 'research-sources', slideNumber: num++, label: 'Research & Sources' });

  const excluded = new Set(deck.excludedEditorialSlides || []);
  return slides.filter(slide => !excluded.has(editorialSlideKey(slide)))
    .map((slide, index) => ({ ...slide, slideNumber: index + 1 }));
}

export function createEmptyPresentation(): ExtendedBuyerPresentationDeck {
  return {
    id: '',
    metadata: {
      buyerName: '', season: '', targetMarket: '', productCategory: '',
      priceTier: 'Mid-Market / Elevated', deckTitle: '', deckSubtitle: '',
      dateGenerated: '', companyName: 'ARINA GLOBAL SOURCING CO.',
      factoryUnits: '', leadDesigner: '', confidentiality: '',
    },
    slide1TrendConcept: { conceptTitle: '', targetBuyerContext: '', consumerInsight: '',
      macroDrivers: '', lifestyleShifts: '', textileDirection: '', keyThemes: [] },
    slide2ColorPalette: { storyTitle: '', storyDescription: '', palette: [] },
    slideFinalMoqLeadTime: { moqPerStyle: '', moqPerColorway: '', dyeLotMinimum: '',
      protoSamplingDays: '', fitApprovalDays: '', bulkProductionDays: '', commercialIncoterm: '',
      paymentTerms: '', dutyFreeAdvantage: '', complianceCertifications: [], factoryLocation: '' },
    styles: [],
    editorial: {
      cover: { seasonBadge: '', title: '', subtitle: '', heroImageUrl: '', heroImagePrompt: '' },
      collectionIntent: { headline: '', summary: '', pillars: [], disclaimerNote: '' },
      materialPlatforms: [], divisionIntros: [],
      developmentPlan: { coreVolume: [], fashionTest: [], functionalCapsule: [], nextGate: '' },
      researchSources: { introNote: '', brandBenchmarksAnalyzed: [], sources: [], disclaimerNote: '' },
    },
    excludedEditorialSlides: ['cover', 'intent', 'colour-materials', 'range-overview', 'development-plan', 'research-sources'],
  };
}

function editorialSlideKey(slide: EditorialSlideDescriptor): string {
  return slide.kind === 'division-intro' ? 'division-intro:' + slide.divisionIndex : slide.kind;
}

/** Delete the chosen editorial slide, retaining the remaining deck data and numbering. */
export function deleteEditorialSlide(deck: ExtendedBuyerPresentationDeck, index: number): ExtendedBuyerPresentationDeck {
  const slides = buildEditorialSlideList(deck);
  const selected = slides[index];
  if (!selected || slides.length <= 1) return deck;
  if (selected.kind === 'style') {
    return { ...deck, styles: deck.styles.filter((_, i) => i !== selected.styleIndex) };
  }
  return { ...deck, excludedEditorialSlides: [...(deck.excludedEditorialSlides || []), editorialSlideKey(selected)] };
}

function buildCuratedStyleCatalog(
  params: BuyerPresentationParams,
  count: number,
  dualDiv: boolean
): (ProposedCommercialStyle & { division: string; uspTagline: string; stylingNote: string; allocationTier: 'Core Volume' | 'Fashion Test' | 'Functional Capsule' })[] {
  const promptLower = (params.prompt || '').toLowerCase();
  const isSummer = params.season.toUpperCase().includes('SS') || promptLower.includes('summer') || promptLower.includes('resort');

  const mensCatalog = [
    {
      code: 'M01',
      name: 'Textured Everyday Polo',
      cat: 'MEN / KNIT POLO',
      usp: 'Everyday elevated core',
      fab: '100% organic cotton textured piqué · 230 GSM · 24/1 combed',
      comp: '100% GOTS Organic Combed Cotton',
      gsm: '230 GSM · 24/1 Piqué',
      fit: 'Relaxed regular fit / clean shoulder / easy hem',
      cons: '3-button tonal placket; knitted collar and cuffs; side vents; compact anti-twist finish.',
      styling: 'Pair with unstructured sand tailoring and clean trainers.',
      tier: 'Core Volume' as const,
      colors: [
        { name: 'Sage', pantoneCode: 'Pantone 16-0213 TCX', hex: '#7F9176' },
        { name: 'Chalk', pantoneCode: 'Pantone 11-0601 TCX', hex: '#F3EFE6' },
        { name: 'Ink', pantoneCode: 'Pantone 19-4024 TCX', hex: '#1F2937' },
      ],
      modelImg: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=800&q=80',
      prodImg: 'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=800&q=80',
    },
    {
      code: 'M02',
      name: 'Breton Block Stripe Tee',
      cat: 'MEN / JERSEY',
      usp: 'Commercial striped essential',
      fab: '100% organic cotton single jersey · 200 GSM · 24/1 compact',
      comp: '100% Organic Cotton Single Jersey',
      gsm: '200 GSM · 24/1 Compact',
      fit: 'Modern boxy fit / straight body / high crew neck',
      cons: 'Engineered navy/cream yarn-dyed stripe; 1×1 rib neck; twin-needle sleeve and hem.',
      styling: 'Style with easy pleated cotton trousers and a resort overshirt.',
      tier: 'Core Volume' as const,
      colors: [
        { name: 'Navy/Chalk', pantoneCode: 'Pantone 19-4024 TCX', hex: '#1D293B' },
        { name: 'Cocoa/Sand', pantoneCode: 'Pantone 18-1326 TCX', hex: '#7D634C' },
        { name: 'Olive/Ivory', pantoneCode: 'Pantone 17-0517 TCX', hex: '#6F7A5B' },
      ],
      modelImg: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
      prodImg: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
    },
    {
      code: 'M03',
      name: 'Linen Resort Camp Shirt',
      cat: 'MEN / LIGHT WOVEN',
      usp: 'Breathable city-to-coast shirt',
      fab: '55% linen / 45% cotton slub plain weave · 145 GSM',
      comp: '55% European Flax Linen, 45% Cotton',
      gsm: '145 GSM · Slub Weave',
      fit: 'Relaxed short-sleeve body / square hem',
      cons: 'Camp collar; single chest patch pocket; five-button front; narrow twin-needle hem.',
      styling: 'Wear open over a ribbed tank with relaxed tailored shorts.',
      tier: 'Core Volume' as const,
      colors: [
        { name: 'Dune', pantoneCode: 'Pantone 13-1012 TCX', hex: '#D8CCBB' },
        { name: 'Sea Salt', pantoneCode: 'Pantone 11-0105 TCX', hex: '#F4F1EA' },
        { name: 'Sky Blue', pantoneCode: 'Pantone 14-4112 TCX', hex: '#8EB2CE' },
      ],
      modelImg: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80',
      prodImg: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
    },
    {
      code: 'M04',
      name: 'Open-Stitch Resort Polo',
      cat: 'MEN / SWEATER / KNIT',
      usp: 'Fashion-led texture test',
      fab: '100% cotton engineered pointelle knit · 12 GG · approx. 240 GSM',
      comp: '100% Combed Cotton Pointelle',
      gsm: '240 GSM · 12GG Flat Knit',
      fit: 'Relaxed knitted fit / just below waist',
      cons: 'Airy geometric openwork; button-front polo; knitted collar; reinforced placket.',
      styling: 'Layer over a tonal vest with fluid wide-leg trousers.',
      tier: 'Fashion Test' as const,
      colors: [
        { name: 'Ecru', pantoneCode: 'Pantone 11-0604 TCX', hex: '#EFE9DC' },
        { name: 'Olive', pantoneCode: 'Pantone 17-0517 TCX', hex: '#697458' },
        { name: 'Cocoa', pantoneCode: 'Pantone 18-1326 TCX', hex: '#5D4838' },
      ],
      modelImg: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
      prodImg: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=800&q=80',
    },
    {
      code: 'M05',
      name: 'Botanical Resort Shirt',
      cat: 'MEN / PRINTED WOVEN',
      usp: 'Limited-capsule statement',
      fab: '100% responsibly sourced viscose plain weave · 120 GSM',
      comp: '100% LENZING ECOVERO Viscose',
      gsm: '120 GSM · Plain Weave',
      fit: 'Relaxed short sleeve / comfortable boxy drape',
      cons: 'Open camp collar; engineered leaf motif; matte buttons; soft-fused collar support.',
      styling: 'Ground the print with neutral drawstring trousers.',
      tier: 'Fashion Test' as const,
      colors: [
        { name: 'Sand/Olive', pantoneCode: 'Pantone 14-1112 TCX', hex: '#C6B79E' },
        { name: 'Ink/White', pantoneCode: 'Pantone 19-4024 TCX', hex: '#233142' },
        { name: 'Clay/Cream', pantoneCode: 'Pantone 16-1432 TCX', hex: '#B76D52' },
      ],
      modelImg: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
      prodImg: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
    },
    {
      code: 'M06',
      name: 'Lightweight Utility Shell',
      cat: 'MEN / SUMMER OUTERWEAR',
      usp: 'Climate-ready travel layer',
      fab: '100% recycled polyamide plain weave · 90 GSM · C0 DWR target',
      comp: '100% GRS Recycled Polyamide',
      gsm: '90 GSM · C0 DWR Shell',
      fit: 'Relaxed easy layer / lightweight unlined build',
      cons: 'Packaway hood; zip front; compact flap pocket; adjustable hem; test water repellency.',
      styling: 'Layer over a tee and tailored summer shorts.',
      tier: 'Functional Capsule' as const,
      colors: [
        { name: 'Olive', pantoneCode: 'Pantone 17-0517 TCX', hex: '#6A7559' },
        { name: 'Sky', pantoneCode: 'Pantone 14-4112 TCX', hex: '#8AA7BE' },
        { name: 'Ink', pantoneCode: 'Pantone 19-4024 TCX', hex: '#1F2937' },
      ],
      modelImg: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80',
      prodImg: '/assets/website/category-outerwear.jpg',
    },
  ];

  const ladiesCatalog = [
    {
      code: 'W01',
      name: 'Broderie Poplin Overshirt',
      cat: 'LADIES / EMBROIDERED WOVEN',
      usp: 'Romantic but wearable',
      fab: '100% cotton poplin with broderie anglaise · base 115 GSM',
      comp: '100% Combed Cotton Broderie Poplin',
      gsm: '115 GSM · Embroidered Poplin',
      fit: 'Relaxed cropped overshirt / softly dropped shoulder',
      cons: 'Allover floral eyelet; scalloped embroidered edges; narrow stand; shell-look buttons.',
      styling: 'Wear over a ribbed tank with wide-leg sage trousers.',
      tier: 'Core Volume' as const,
      colors: [
        { name: 'Chalk', pantoneCode: 'Pantone 11-0601 TCX', hex: '#F7F5EE' },
        { name: 'Pistachio', pantoneCode: 'Pantone 13-0324 TCX', hex: '#C6D4A7' },
        { name: 'Sky', pantoneCode: 'Pantone 14-4112 TCX', hex: '#8EB2CE' },
      ],
      modelImg: '/assets/presentation/style1/model.jpg',
      prodImg: '/assets/presentation/style1/product.jpg',
    },
    {
      code: 'W02',
      name: 'Soft Drape Halter Dress',
      cat: 'LADIES / DRESS',
      usp: 'Summer occasion to holiday',
      fab: '70% viscose / 30% lyocell plain weave · 135 GSM',
      comp: '70% LENZING Viscose, 30% Lyocell',
      gsm: '135 GSM · Fluid Plain Weave',
      fit: 'Fluid midi / gathered waist / bias-influenced drape',
      cons: 'Twisted halter neck; soft neck tie; refined side seam; light bodice lining.',
      styling: 'Pair with woven sandals and a small raffia shoulder bag.',
      tier: 'Fashion Test' as const,
      colors: [
        { name: 'Pistachio', pantoneCode: 'Pantone 13-0324 TCX', hex: '#B9C86C' },
        { name: 'Dune', pantoneCode: 'Pantone 13-1012 TCX', hex: '#DCCEBC' },
        { name: 'Terracotta', pantoneCode: 'Pantone 17-1444 TCX', hex: '#B75E45' },
      ],
      modelImg: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
      prodImg: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=800&q=80',
    },
    {
      code: 'W03',
      name: 'Botanical Scarf Midi Dress',
      cat: 'LADIES / PRINTED DRESS',
      usp: 'Soft statement print',
      fab: '100% lower-impact viscose woven · 125 GSM',
      comp: '100% LENZING ECOVERO Viscose',
      gsm: '125 GSM · Printed Drape',
      fit: 'Fluid midi / draped waist / soft A-line',
      cons: 'Scarf halter neckline; painterly botanical placement; neat invisible side zip.',
      styling: 'Dress up with heeled mules or down with flat sandals.',
      tier: 'Fashion Test' as const,
      colors: [
        { name: 'Sea-Glass', pantoneCode: 'Pantone 13-0215 TCX', hex: '#D8DEB9' },
        { name: 'Dune/Sky', pantoneCode: 'Pantone 14-4112 TCX', hex: '#A9B9C8' },
        { name: 'Clay Print', pantoneCode: 'Pantone 16-1432 TCX', hex: '#C67E66' },
      ],
      modelImg: 'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=800&q=80',
      prodImg: '/assets/website/category-woven.jpg',
    },
    {
      code: 'W04',
      name: 'Airy Cotton Summer Shirt',
      cat: 'LADIES / VOILE SHIRT',
      usp: 'Transseasonal airiness',
      fab: '70% organic cotton / 30% recycled polyamide voile · 95 GSM',
      comp: '70% Organic Cotton, 30% Recycled Polyamide',
      gsm: '95 GSM · Crisp Voile',
      fit: 'Oversized, lightweight / airy long sleeves',
      cons: 'Semi-sheer breathable handfeel; curved hem; shell-look front buttons; easy cuffs.',
      styling: 'Layer over a tonal vest with summer pull-on shorts.',
      tier: 'Core Volume' as const,
      colors: [
        { name: 'Sea Salt', pantoneCode: 'Pantone 11-0105 TCX', hex: '#F6F4ED' },
        { name: 'Sky Blue', pantoneCode: 'Pantone 14-4112 TCX', hex: '#90B2CE' },
        { name: 'Rose', pantoneCode: 'Pantone 14-1511 TCX', hex: '#D9A7AE' },
      ],
      modelImg: '/assets/website/market-paris.jpg',
      prodImg: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
    },
    {
      code: 'W05',
      name: 'Openwork Knit Shell',
      cat: 'LADIES / SWEATER / KNIT',
      usp: 'Fine-crafted tactile layer',
      fab: '100% cotton engineered openwork knit · 12 GG · approx. 215 GSM',
      comp: '100% Combed Cotton 12GG Pointelle',
      gsm: '215 GSM · 12GG Flat Knit',
      fit: 'Neat sleeveless shape / gently fitted',
      cons: 'Allover pointelle motif; clean rib neckline and armholes; stabilised side seams.',
      styling: 'Balance with a fluid satin-look midi skirt.',
      tier: 'Fashion Test' as const,
      colors: [
        { name: 'Ivory', pantoneCode: 'Pantone 11-0604 TCX', hex: '#F3EEE1' },
        { name: 'Cocoa', pantoneCode: 'Pantone 18-1326 TCX', hex: '#634A38' },
        { name: 'Sage', pantoneCode: 'Pantone 16-0213 TCX', hex: '#7E9176' },
      ],
      modelImg: '/assets/website/category-knitwear.jpg',
      prodImg: '/assets/website/category-jersey.jpg',
    },
    {
      code: 'W06',
      name: 'Lavender Ruched Co-ord',
      cat: 'LADIES / CO-ORD',
      usp: 'Test capsule for younger buyers',
      fab: '100% cotton fine poplin · top 125 GSM / skirt 140 GSM',
      comp: '100% Combed Cotton Fine Poplin',
      gsm: '125–140 GSM · Fine Poplin',
      fit: 'Cropped puff-sleeve top / easy tiered midi skirt',
      cons: 'Adjustable centre-front ruching; elasticated back; soft gathers; neat tier joins.',
      styling: 'Style together for summer; wear each piece separately.',
      tier: 'Fashion Test' as const,
      colors: [
        { name: 'Lavender', pantoneCode: 'Pantone 15-3716 TCX', hex: '#B7A4CA' },
        { name: 'Rose', pantoneCode: 'Pantone 14-1511 TCX', hex: '#D49EA5' },
        { name: 'Chalk', pantoneCode: 'Pantone 11-0601 TCX', hex: '#F5F2EA' },
      ],
      modelImg: '/assets/website/category-tailoring.jpg',
      prodImg: '/assets/website/category-gymwear.jpg',
    },
  ];

  // If prompt specifically emphasizes gymwear/activewear, prioritize active styles too
  if (promptLower.includes('gym') || promptLower.includes('active') || promptLower.includes('sport')) {
    ladiesCatalog[0] = {
      ...ladiesCatalog[0],
      name: 'Sculpted Zip Gym Jacket & Bra Set',
      cat: 'LADIES / ACTIVEWEAR',
      usp: 'High-recovery studio to street',
      fab: '78% recycled nylon / 22% elastane brushed interlock · 260 GSM',
      comp: '78% GRS Recycled Nylon, 22% Elastane',
      gsm: '260 GSM · 4-Way Stretch Interlock',
      fit: 'Contoured cropped jacket / supportive longline bra',
      cons: 'Flatlock chafe-free seams; high-density matte finish; tonal reverse-coil zipper.',
      styling: 'Wear as a coordinated 3-piece gym set with high-rise leggings.',
      modelImg: '/assets/website/category-gymwear.jpg',
      prodImg: '/assets/website/category-gymwear.jpg',
    };
  }

  const chosen: typeof mensCatalog = [];
  if (dualDiv) {
    const menCount = Math.ceil(count / 2);
    const womenCount = count - menCount;
    for (let i = 0; i < menCount; i++) {
      const base = mensCatalog[i % mensCatalog.length];
      chosen.push({ ...base, code: `M${String(i + 1).padStart(2, '0')}` });
    }
    for (let i = 0; i < womenCount; i++) {
      const base = ladiesCatalog[i % ladiesCatalog.length];
      chosen.push({ ...base, code: `W${String(i + 1).padStart(2, '0')}` });
    }
  } else {
    const isWomenOnly = /ladies|women/i.test(params.department || '');
    const pool = isWomenOnly ? ladiesCatalog : [...mensCatalog, ...ladiesCatalog];
    for (let i = 0; i < count; i++) {
      const base = pool[i % pool.length];
      chosen.push({ ...base, code: `${isWomenOnly ? 'W' : 'S'}${String(i + 1).padStart(2, '0')}` });
    }
  }

  return chosen.map((item, idx) => {
    const numStr = String(idx + 1).padStart(2, '0');
    return {
      styleNumber: `AGS-${params.season}-${item.code}`,
      styleCode: item.code,
      division: item.cat.startsWith('MEN') ? 'Menswear' : 'Ladieswear',
      commercialName: item.name,
      category: item.cat,
      uspTagline: item.usp,
      silhouette: params.fitPreference || item.fit,
      keySellingPoints: [
        item.usp,
        `${item.fab} — calibrated for ${params.buyerName} (${params.targetMarket})`,
        `Target block: ${item.fit}`,
      ],
      constructionDetails: item.cons,
      fabricComposition: params.preferredMaterials || item.fab,
      fabricGsmOrGauge: item.gsm,
      estimatedFobPriceUSD: params.targetFOBPrice || `Target costing on ${params.priceTier}`,
      targetRetailBenchmark: params.targetRetailPrice || (isSummer ? '£32 – £58 / €38 – €68' : '£45 – £85 / €55 – €98'),
      designRationale: item.styling,
      stylingNote: item.styling,
      allocationTier: item.tier,
      colorways: item.colors,
      modelPhotoUrl: item.modelImg,
      productPhotoUrl: item.prodImg,
      detailFabricPhotoUrl: LOCAL_LOOKBOOK_IMAGES[(idx + 2) % LOCAL_LOOKBOOK_IMAGES.length],
      detailHemPhotoUrl: LOCAL_LOOKBOOK_IMAGES[(idx + 5) % LOCAL_LOOKBOOK_IMAGES.length],
      visualSource: 'illustrative-reference',
    };
  });
}

class EditorialDeckService {
  synthesizeEditorialDeck(params: BuyerPresentationParams): ExtendedBuyerPresentationDeck {
    const slideCount = Math.min(20, Math.max(15, params.targetSlideCount || 20));
    const dualDiv = isDualDepartment(params.department || 'Menswear + Ladieswear');
    const framingCount = dualDiv ? 8 : 7;
    const styleCount = Math.max(7, slideCount - framingCount);

    const styles = buildCuratedStyleCatalog(params, styleCount, dualDiv);
    const menStyles = styles.filter((s) => (s.division || '').toLowerCase().includes('men'));
    const womenStyles = styles.filter((s) => !(s.division || '').toLowerCase().includes('men'));

    const palette8: ColorSwatchItem[] = [
      { name: 'Chalk', pantoneCode: 'Pantone 11-0601 TCX', hexCode: '#F2EFE6', role: 'Commercial Neutral', appealRationale: 'Warm crisp ivory anchor' },
      { name: 'Dune', pantoneCode: 'Pantone 13-1012 TCX', hexCode: '#DFD0BC', role: 'Commercial Neutral', appealRationale: 'Sun-washed linen sand' },
      { name: 'Sage', pantoneCode: 'Pantone 16-0213 TCX', hexCode: '#7B8F74', role: 'Core Base', appealRationale: 'Botanical olive-sage core' },
      { name: 'Sky Blue', pantoneCode: 'Pantone 14-4112 TCX', hexCode: '#92B4CE', role: 'Seasonal Accent', appealRationale: 'Airy coastal shirting blue' },
      { name: 'Ink Navy', pantoneCode: 'Pantone 19-4024 TCX', hexCode: '#1C283B', role: 'Core Base', appealRationale: 'Deep commercial dark anchor' },
      { name: 'Terracotta', pantoneCode: 'Pantone 17-1444 TCX', hexCode: '#B65D45', role: 'Seasonal Accent', appealRationale: 'Warm Mediterranean clay' },
      { name: 'Lavender', pantoneCode: 'Pantone 15-3716 TCX', hexCode: '#B8A6C9', role: 'Highlight Trim', appealRationale: 'Soft botanical feminine accent' },
      { name: 'Pistachio', pantoneCode: 'Pantone 13-0324 TCX', hexCode: '#C5D3A2', role: 'Highlight Trim', appealRationale: 'Fresh citrus-herb highlight' },
    ];

    const materialPlatforms: MaterialPlatformItem[] = [
      { title: 'Compact Cotton', gsmOrGauge: '200–240 GSM', categories: 'Jersey / piqué / easy cores' },
      { title: 'Linen & Slub', gsmOrGauge: '125–180 GSM', categories: 'Camp shirts / summer separates' },
      { title: 'Airy Wovens', gsmOrGauge: '95–135 GSM', categories: 'Voile / viscose / lyocell' },
      { title: 'Openwork Knits', gsmOrGauge: '12–14 GG', categories: 'Pointelle / engineered texture' },
    ];

    const divisionIntros: DivisionIntroStory[] = dualDiv
      ? [
          {
            divisionName: `MENSWEAR / ${String(menStyles.length).padStart(2, '0')} PRODUCT STORIES`,
            storyCountLabel: `${menStyles.length} Styles`,
            headline: 'Modern leisure, lightly tailored.',
            subheadline: 'Textured polos, yarn-dyed jersey, resort shirting and a practical summer layer.',
            keyToMarket: 'Elevated but accessible · high repeat-wear value · relaxed block language',
            bannerImageUrls: menStyles.slice(0, 3).map((s) => s.modelPhotoUrl),
          },
          {
            divisionName: `LADIESWEAR / ${String(womenStyles.length).padStart(2, '0')} PRODUCT STORIES`,
            storyCountLabel: `${womenStyles.length} Styles`,
            headline: 'Airy romance meets new ease.',
            subheadline: 'Lightweight cotton, graceful fluidity, pointelle texture and versatile soft co-ordinates.',
            keyToMarket: 'Effortless summer occasion-to-day · airy layering · refined fabric drape',
            bannerImageUrls: womenStyles.slice(0, 3).map((s) => s.modelPhotoUrl),
          },
        ]
      : [
          {
            divisionName: `${(params.department || 'APPAREL').toUpperCase()} / ${String(styles.length).padStart(2, '0')} PRODUCT STORIES`,
            storyCountLabel: `${styles.length} Styles`,
            headline: 'Considered seasonal proportions.',
            subheadline: `Tailored around ${params.prompt || params.productCategory} for ${params.buyerName}.`,
            keyToMarket: `Aligned to ${params.targetMarket} ${params.priceTier} retail benchmarks`,
            bannerImageUrls: styles.slice(0, 3).map((s) => s.modelPhotoUrl),
          },
        ];

    const coreList = styles.filter((s) => s.allocationTier === 'Core Volume').map((s) => `${s.styleCode} ${s.commercialName}`);
    const testList = styles.filter((s) => s.allocationTier === 'Fashion Test').map((s) => `${s.styleCode} ${s.commercialName}`);
    const capList = styles.filter((s) => s.allocationTier === 'Functional Capsule').map((s) => `${s.styleCode} ${s.commercialName}`);

    const focusHeadline = params.prompt?.trim()
      ? params.prompt.trim().slice(0, 68)
      : `Modern ${params.targetMarket} ${params.season} Collection`;

    return {
      id: `editorial-${Date.now()}`,
      metadata: {
        buyerName: params.buyerName || 'UK & EU High-Street Buyer',
        season: params.season || 'SS28',
        targetMarket: params.targetMarket || 'UK & EU',
        productCategory: params.productCategory || 'Full Collection',
        priceTier: params.priceTier,
        deckTitle: `${params.season} / ${focusHeadline.toUpperCase()}`,
        deckSubtitle: `${(params.department || 'MENSWEAR + LADIESWEAR').toUpperCase()}  •  ${params.targetMarket.toUpperCase()} HIGH-STREET / ${params.priceTier.toUpperCase()}`,
        dateGenerated: new Date().toISOString().split('T')[0],
        companyName: 'Arina Global Sourcing Co.',
        factoryUnits: 'Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka',
        leadDesigner: 'Senior Apparel Merchandising & Design Desk',
        confidentiality: 'BUYER CONCEPT · ARINA GLOBAL SOURCING CO.',
        department: params.department,
        targetRetailPrice: params.targetRetailPrice,
        targetFOBPrice: params.targetFOBPrice,
        customerRequirements: params.customerRequirements,
        targetSlideCount: slideCount,
        providerLabel: 'Calibrated Editorial Template',
      },
      slide1TrendConcept: {
        conceptTitle: 'Everyday pieces. A fresh seasonal state of mind.',
        targetBuyerContext: `Prepared for ${params.buyerName} (${params.targetMarket})`,
        consumerInsight:
          `A considered ${params.season} proposal shaped by international runway signals and retail assortments across Zara, Mango, COS, Massimo Dutti, H&M, Next, and M&S: airy fabrics, refined leisure, tactile surfaces, and versatile layering.`,
        macroDrivers: 'Balanced core volume with selective fashion-forward capsules.',
        lifestyleShifts: 'Product that travels cleanly from city weekday to coastal weekend.',
        textileDirection: 'Organic cotton piqué, pointelle knits, broderie poplin, and linen-cotton slubs.',
        keyThemes: ['Breathable Texture', 'Relaxed Refinement', 'Collection Versatility', 'Commercial Colour'],
      },
      slide2ColorPalette: {
        storyTitle: 'Sun-washed neutrals. Botanical accents.',
        storyDescription: 'Balanced merchandising colour story bridging commercial core bases and seasonal highlights.',
        palette: palette8,
      },
      styles,
      slideFinalMoqLeadTime: {
        moqPerStyle: '800–1,200 pcs per style (negotiable for trial capsules)',
        moqPerColorway: '400–600 pcs per colourway',
        dyeLotMinimum: '150 kg / colour',
        protoSamplingDays: '7–12 days',
        fitApprovalDays: '10–14 days',
        bulkProductionDays: '45–75 days post-PP approval',
        commercialIncoterm: 'FOB Chattagong / Dhaka',
        paymentTerms: 'L/C at sight / 60–90 days · TT available',
        dutyFreeAdvantage: 'Verify UK DCTS / EU EBA origin eligibility per fabric source',
        complianceCertifications: ['OEKO-TEX Standard 100', 'GOTS Organic', 'BSCI Grade A', 'WRAP Gold'],
        factoryLocation: 'Ashulia & DEPZ Dhaka Partner Units, Bangladesh',
      },
      editorial: {
        cover: {
          seasonBadge: `${params.season} / ${focusHeadline}`,
          title: 'Everyday pieces. Refined commercial sourcing.',
          subtitle: `${(params.department || 'MENSWEAR + LADIESWEAR').toUpperCase()}  •  ${params.targetMarket.toUpperCase()} HIGH-STREET`,
          heroImageUrl: DEFAULT_COVER_HERO,
          heroImagePrompt: `Editorial high-fashion group campaign shot for ${params.season} ${params.department} featuring models wearing ${params.preferredMaterials || 'breathable cotton piqué, linen-cotton camp shirts, airy summer wovens, and fine-gauge knits'} in warm sunlit European street setting`,
        },
        collectionIntent: {
          headline: 'Everyday pieces. A summer state of mind.',
          summary: `A considered ${params.season} proposal shaped by international runway signals and retail market analysis: airy fabrics, refined leisure, tactile surfaces and versatile seasonal layers${params.prompt ? ` tailored to "${params.prompt.trim()}"` : ''}.`,
          pillars: [
            { num: '01', title: 'BREATHABLE TEXTURE', detail: 'Organic cotton piqué, pointelle, broderie and linen-cotton slubs.' },
            { num: '02', title: 'RELAXED REFINEMENT', detail: 'Clean block choices, soft tailoring and less restrictive fits.' },
            { num: '03', title: 'VERSATILITY', detail: 'Product that travels cleanly from city weekday to weekend.' },
            { num: '04', title: 'COMMERCIAL COLOUR', detail: 'Warm neutrals offset by soft botanicals, sky blue and lavender.' },
          ],
          disclaimerNote: 'Trend direction, not a confirmed forecast. Fabric weights and details are development targets.',
        },
        materialPlatforms,
        divisionIntros,
        developmentPlan: {
          coreVolume: coreList.length ? coreList : ['Core essential silhouettes from this collection'],
          fashionTest: testList.length ? testList : ['Selective seasonal texture & print test pieces'],
          functionalCapsule: capList.length
            ? [...capList, 'Multi-season layering', 'Commercial fabric & performance validation']
            : ['Multi-season layering', 'Commercial fabric testing', 'Performance claims validation'],
          nextGate: 'Confirm customer brief → sample size set → fit blocks → fabric lab testing → costing → salesman samples.',
        },
        researchSources: {
          introNote: `A concept-led commercial interpretation as of ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, benchmarking international fashion retailers and runway signals.`,
          brandBenchmarksAnalyzed: ['Zara (Inditex)', 'Mango', 'COS', 'Massimo Dutti', 'Next UK', 'H&M', 'Marks & Spencer', 'Reiss'],
          sources: [
            {
              title: 'Forecut · Global Apparel Trend & Assortment Report',
              publisher: 'Forecut',
              date: '2026',
              url: 'https://forecut.in/global-trend-report.html',
              summary: 'Rising silhouette, tactile knitwear, and relaxed tailoring signals across European high-street tiers.',
            },
            {
              title: 'Vogue · Ready-to-Wear Runway Signals',
              publisher: 'Vogue Runway',
              date: '2026',
              url: 'https://www.vogue.com/fashion-shows',
              summary: 'Womenswear & menswear fabric fluidity, open-stitch knits, and botanical palette direction.',
            },
            {
              title: 'FashionUnited · Seasonal Fabrics & Materials Digest',
              publisher: 'FashionUnited',
              date: '2026',
              url: 'https://fashionunited.com',
              summary: 'Lower-impact viscose, organic cotton compact jersey, and European flax linen blend adoption.',
            },
            {
              title: 'Trendalytics · Retail Market Assortment Recap',
              publisher: 'Trendalytics',
              date: '2026',
              url: 'https://trendalytics.co',
              summary: 'Sell-through momentum across breathable resort shirting, camp-collar polos, and co-ords.',
            },
          ],
          disclaimerNote:
            'All model/product visuals in this deck are illustrative or AI-generated concepts, not retailer imagery. Fabric compositions, weights, gauge and construction choices require supplier verification, fitting and costing before buyer commitment.',
        },
      },
    };
  }

  async generateEditorialDeckWithAi(params: BuyerPresentationParams): Promise<ExtendedBuyerPresentationDeck> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const geminiKey = getSessionSecret('secure_gemini_api_key');
    if (geminiKey?.trim()) headers['x-gemini-api-key'] = geminiKey.trim();
    const openAiKey = getSessionSecret('secure_openai_api_key');
    if (openAiKey?.trim()) headers['x-openai-api-key'] = openAiKey.trim();

    const res = await fetch('/api/ai/editorial-buyer-deck', {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.success || !json?.data) {
      throw new Error(json?.message || json?.error || `Editorial AI generation failed (HTTP ${res.status})`);
    }

    return this.adaptEditorialApiResponse(json.data, params, json.groundedResearchCount || 0);
  }

  /**
   * Builds a copy-ready 15-20 slide research + structured JSON prompt for ChatGPT or Gemini web accounts.
   */
  buildWebLlmEditorialPrompt(params: BuyerPresentationParams): string {
    const slideCount = Math.min(20, Math.max(15, params.targetSlideCount || 20));
    const dualDiv = isDualDepartment(params.department || 'Menswear + Ladieswear');
    const framingCount = dualDiv ? 8 : 7;
    const styleCount = Math.max(7, slideCount - framingCount);

    return [
      `You are Senior Creative Director & Merchandising Strategist at Arina Global Sourcing Co. (Dhaka, Bangladesh).`,
      `Research international fashion brands (Zara, Mango, COS, Massimo Dutti, H&M, Next UK, M&S, Reiss, Nordstrom, Uniqlo) and retail market assortments, then generate a ${slideCount}-slide editorial Buyer Proposal Deck.`,
      ``,
      `BUYER BRIEF:`,
      `- Buyer / Customer: ${params.buyerName}`,
      `- Season: ${params.season} | Market: ${params.targetMarket} | Price Tier: ${params.priceTier}`,
      `- Department: ${params.department || 'Menswear + Ladieswear'} | Category: ${params.productCategory}`,
      `- Preferred Materials: ${params.preferredMaterials || 'Commercial knit/woven/sweater mill options'}`,
      `- Preferred Colors: ${params.preferredColors || 'Balanced commercial core + seasonal accents'}`,
      `- Fit / Silhouette Focus: ${params.fitPreference || 'Modern relaxed & elevated retail blocks'}`,
      `- Specific Creative Brief: ${params.prompt || 'Commercial retail-ready collection balanced across core volume, fashion test, and functional capsule'}`,
      ``,
      `Respond with ONE strict JSON code block containing:`,
      `{`,
      `  "metadata": { "deckTitle": "...", "deckSubtitle": "...", "buyerName": "${params.buyerName}", "season": "${params.season}", "targetMarket": "${params.targetMarket}" },`,
      `  "cover": { "seasonBadge": "${params.season} / EDITORIAL BUYER DECK", "title": "3-6 word headline", "subtitle": "..." },`,
      `  "collectionIntent": { "headline": "...", "summary": "2 sentences", "pillars": [{ "num": "01", "title": "...", "detail": "..." }] }, // 4 pillars`,
      `  "colourAndMaterials": { "storyHeadline": "...", "palette": [{ "name": "...", "pantoneCode": "Pantone XX-XXXX TCX", "hexCode": "#...", "role": "Core Base", "appealRationale": "..." }], "materialPlatforms": [{ "title": "...", "gsmOrGauge": "...", "categories": "..." }] }, // 8 colors, 4 platforms`,
      `  "divisionIntros": [{ "divisionName": "...", "storyCountLabel": "...", "headline": "...", "subheadline": "...", "keyToMarket": "..." }], // ${dualDiv ? '2 items (Menswear & Ladieswear)' : '1 item'}`,
      `  "commercialStyles": [{ "styleNumber": "AGS-${params.season}-M01", "styleCode": "M01", "division": "Menswear", "commercialName": "...", "category": "...", "uspTagline": "...", "fabricationTarget": "...", "fabricGsmOrGauge": "...", "fitBlock": "...", "keyConstruction": "...", "proposedColorways": [{ "name": "...", "pantoneCode": "...", "hex": "#..." }], "stylingNote": "...", "allocationTier": "Core Volume", "estimatedFobPriceUSD": "$...", "targetRetailBenchmark": "£/€..." }], // EXACTLY ${styleCount} styles`,
      `  "developmentPlan": { "coreVolume": ["..."], "fashionTest": ["..."], "functionalCapsule": ["..."], "nextGate": "..." },`,
      `  "researchSources": { "introNote": "...", "brandBenchmarksAnalyzed": ["Zara", "Mango", "COS", "M&S", "Next UK", "H&M"], "sources": [{ "title": "...", "publisher": "...", "date": "2026", "url": "https://...", "summary": "..." }] }`,
      `}`,
    ].join('\n');
  }

  /**
   * Parses pasted output from ChatGPT (chatgpt.com) or Gemini (gemini.google.com) — either
   * full editorial JSON, a styles JSON array, or plain Markdown/text — into a complete 15-20 slide editorial deck.
   */
  parseWebLlmEditorialResponse(
    rawText: string,
    params: BuyerPresentationParams
  ): ExtendedBuyerPresentationDeck {
    const cleaned = (rawText || '').trim();
    if (!cleaned) {
      throw new Error('Paste a response from ChatGPT or Gemini first.');
    }

    // Extract JSON from ```json ... ``` fenced block or raw braces
    const fencedMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const jsonCandidate = fencedMatch ? fencedMatch[1].trim() : cleaned;

    let parsedJson: any = null;
    try {
      const startObj = jsonCandidate.indexOf('{');
      const startArr = jsonCandidate.indexOf('[');
      if (startObj !== -1 && (startArr === -1 || startObj < startArr)) {
        const endObj = jsonCandidate.lastIndexOf('}');
        if (endObj > startObj) parsedJson = JSON.parse(jsonCandidate.slice(startObj, endObj + 1));
      } else if (startArr !== -1) {
        const endArr = jsonCandidate.lastIndexOf(']');
        if (endArr > startArr) parsedJson = JSON.parse(jsonCandidate.slice(startArr, endArr + 1));
      }
    } catch {
      parsedJson = null;
    }

    // 1. Full editorial JSON schema match
    if (
      parsedJson &&
      !Array.isArray(parsedJson) &&
      (Array.isArray(parsedJson.commercialStyles) || parsedJson.cover || parsedJson.collectionIntent)
    ) {
      const adapted = this.adaptEditorialApiResponse(
        parsedJson,
        params,
        Array.isArray(parsedJson?.researchSources?.sources) ? parsedJson.researchSources.sources.length : 0
      );
      return {
        ...adapted,
        metadata: {
          ...adapted.metadata,
          trendResearchNote: 'Imported from personal ChatGPT / Gemini web session.',
        },
      };
    }

    // 2. Flat styles JSON array / legacy ChatGPT JSON format OR plain Markdown bullet text
    const fallback = this.synthesizeEditorialDeck({ ...params, prompt: params.prompt || cleaned.slice(0, 300) });
    const legacyParsed = presentationSynthesisService.parseChatGptJson(cleaned);
    const synthesizedSlides = legacyParsed
      ? presentationSynthesisService.convertPayloadToSlides(
          legacyParsed,
          params.season,
          params.department || params.buyerName
        )
      : presentationSynthesisService.synthesizeCollectionFromPrompt(
          cleaned,
          params.season,
          params.department || params.buyerName,
          params.productCategory,
          fallback.styles.length
        );

    const enrichedStyles: ProposedCommercialStyle[] = fallback.styles.map((fb, idx) => {
      const matched = synthesizedSlides[idx];
      if (!matched) return fb;
      return {
        ...fb,
        commercialName: matched.productName || fb.commercialName,
        category: matched.category || fb.category,
        silhouette: matched.fit || fb.silhouette,
        constructionDetails: matched.details || fb.constructionDetails,
        fabricComposition: matched.fabrication || fb.fabricComposition,
        colorways:
          Array.isArray(matched.colorOptions) && matched.colorOptions.length > 0
            ? matched.colorOptions.map((c, ci) => ({
                name: c.name,
                pantoneCode: fb.colorways[ci]?.pantoneCode || 'Verify Pantone TCX',
                hex: c.hex,
              }))
            : fb.colorways,
      };
    });

    return {
      ...fallback,
      metadata: {
        ...fallback.metadata,
        trendResearchNote: 'Imported from pasted ChatGPT / Gemini response into editorial deck.',
      },
      styles: enrichedStyles,
    };
  }

  private adaptEditorialApiResponse(
    raw: any,
    params: BuyerPresentationParams,
    groundedResearchCount: number
  ): ExtendedBuyerPresentationDeck {
    const fallback = this.synthesizeEditorialDeck(params);
    const rawStyles: any[] = Array.isArray(raw?.commercialStyles) ? raw.commercialStyles : [];

    const mergeStyle = (rs: any, fb: ProposedCommercialStyle): ProposedCommercialStyle => {
      const rawColors: any[] = Array.isArray(rs?.proposedColorways) ? rs.proposedColorways : [];
      return {
        ...fb,
        styleNumber: rs.styleNumber || fb.styleNumber,
        styleCode: rs.styleCode || fb.styleCode,
        division: rs.division || fb.division,
        commercialName: rs.commercialName || fb.commercialName,
        category: rs.category || fb.category,
        uspTagline: rs.uspTagline || fb.uspTagline,
        silhouette: rs.fitBlock || rs.silhouette || fb.silhouette,
        constructionDetails: rs.keyConstruction || fb.constructionDetails,
        fabricComposition: rs.fabricationTarget || rs.fabricComposition || fb.fabricComposition,
        fabricGsmOrGauge: rs.fabricGsmOrGauge || fb.fabricGsmOrGauge,
        estimatedFobPriceUSD: rs.estimatedFobPriceUSD || fb.estimatedFobPriceUSD,
        targetRetailBenchmark: rs.targetRetailBenchmark || fb.targetRetailBenchmark,
        designRationale: rs.stylingNote || fb.designRationale,
        stylingNote: rs.stylingNote || fb.stylingNote,
        allocationTier: rs.allocationTier || fb.allocationTier,
        colorways:
          rawColors.length > 0
            ? rawColors.map((c) => ({
                name: c.name || 'Neutral',
                pantoneCode: c.pantoneCode || 'Verify Pantone TCX',
                hex: c.hex || '#CBD5E1',
              }))
            : fb.colorways,
      };
    };

    const mappedStyles: ProposedCommercialStyle[] =
      rawStyles.length > 0
        ? fallback.styles.map((fb, idx) => (rawStyles[idx] ? mergeStyle(rawStyles[idx], fb) : fb))
        : fallback.styles;

    const rawPalette: any[] = Array.isArray(raw?.colourAndMaterials?.palette)
      ? raw.colourAndMaterials.palette
      : [];
    const palette: ColorSwatchItem[] =
      rawPalette.length > 0
        ? rawPalette.slice(0, 8).map((c, idx) => ({
            name: c.name || fallback.slide2ColorPalette.palette[idx % 8].name,
            pantoneCode: c.pantoneCode || 'Verify TCX',
            hexCode: c.hexCode || '#CBD5E1',
            role: c.role || 'Seasonal Accent',
            appealRationale: c.appealRationale || 'Commercial seasonal tone',
          }))
        : fallback.slide2ColorPalette.palette;

    const rawPlatforms: any[] = Array.isArray(raw?.colourAndMaterials?.materialPlatforms)
      ? raw.colourAndMaterials.materialPlatforms
      : [];
    const materialPlatforms: MaterialPlatformItem[] =
      rawPlatforms.length > 0
        ? rawPlatforms.slice(0, 4).map((m) => ({
            title: m.title || 'Material Platform',
            gsmOrGauge: m.gsmOrGauge || '150–240 GSM',
            categories: m.categories || 'Core & seasonal silhouettes',
          }))
        : fallback.editorial!.materialPlatforms;

    const rawDivs: any[] = Array.isArray(raw?.divisionIntros) ? raw.divisionIntros : [];
    const divisionIntros: DivisionIntroStory[] =
      rawDivs.length > 0
        ? rawDivs.map((d, dIdx) => ({
            divisionName: d.divisionName || fallback.editorial!.divisionIntros[dIdx]?.divisionName || 'COLLECTION STORY',
            storyCountLabel: d.storyCountLabel || `${Math.ceil(mappedStyles.length / rawDivs.length)} Styles`,
            headline: d.headline || 'Considered seasonal dressing.',
            subheadline: d.subheadline || '',
            keyToMarket: d.keyToMarket || '',
            bannerImageUrls:
              fallback.editorial!.divisionIntros[dIdx]?.bannerImageUrls ||
              mappedStyles.slice(0, 3).map((s) => s.modelPhotoUrl),
          }))
        : fallback.editorial!.divisionIntros;

    const rawSources: any[] = Array.isArray(raw?.researchSources?.sources)
      ? raw.researchSources.sources
      : [];

    return {
      ...fallback,
      metadata: {
        ...fallback.metadata,
        deckTitle: raw?.metadata?.deckTitle || fallback.metadata.deckTitle,
        deckSubtitle: raw?.metadata?.deckSubtitle || fallback.metadata.deckSubtitle,
        trendResearchNote:
          groundedResearchCount > 0
            ? `Grounded with ${groundedResearchCount} live web fashion & retail sources.`
            : 'AI-synthesized international brand & retail benchmark analysis.',
      },
      slide2ColorPalette: {
        storyTitle: raw?.colourAndMaterials?.storyHeadline || fallback.slide2ColorPalette.storyTitle,
        storyDescription: fallback.slide2ColorPalette.storyDescription,
        palette,
      },
      styles: mappedStyles,
      editorial: {
        cover: {
          seasonBadge: raw?.cover?.seasonBadge || fallback.editorial!.cover.seasonBadge,
          title: raw?.cover?.title || fallback.editorial!.cover.title,
          subtitle: raw?.cover?.subtitle || fallback.editorial!.cover.subtitle,
          heroImageUrl: fallback.editorial!.cover.heroImageUrl,
          heroImagePrompt: raw?.cover?.heroImagePrompt || fallback.editorial!.cover.heroImagePrompt,
        },
        collectionIntent: {
          headline: raw?.collectionIntent?.headline || fallback.editorial!.collectionIntent.headline,
          summary: raw?.collectionIntent?.summary || fallback.editorial!.collectionIntent.summary,
          pillars:
            Array.isArray(raw?.collectionIntent?.pillars) && raw.collectionIntent.pillars.length > 0
              ? raw.collectionIntent.pillars.slice(0, 4)
              : fallback.editorial!.collectionIntent.pillars,
          disclaimerNote: fallback.editorial!.collectionIntent.disclaimerNote,
        },
        materialPlatforms,
        divisionIntros,
        developmentPlan: raw?.developmentPlan?.coreVolume
          ? {
              coreVolume: raw.developmentPlan.coreVolume || fallback.editorial!.developmentPlan.coreVolume,
              fashionTest: raw.developmentPlan.fashionTest || fallback.editorial!.developmentPlan.fashionTest,
              functionalCapsule:
                raw.developmentPlan.functionalCapsule || fallback.editorial!.developmentPlan.functionalCapsule,
              nextGate: raw.developmentPlan.nextGate || fallback.editorial!.developmentPlan.nextGate,
            }
          : fallback.editorial!.developmentPlan,
        researchSources: {
          introNote: raw?.researchSources?.introNote || fallback.editorial!.researchSources.introNote,
          brandBenchmarksAnalyzed:
            Array.isArray(raw?.researchSources?.brandBenchmarksAnalyzed) &&
            raw.researchSources.brandBenchmarksAnalyzed.length > 0
              ? raw.researchSources.brandBenchmarksAnalyzed
              : fallback.editorial!.researchSources.brandBenchmarksAnalyzed,
          sources:
            rawSources.length > 0
              ? rawSources.map((s) => ({
                  title: s.title || 'Retail & Runway Reference',
                  publisher: s.publisher || 'Industry Source',
                  date: s.date || '2026',
                  url: s.url || 'https://vogue.com',
                  summary: s.summary || '',
                }))
              : fallback.editorial!.researchSources.sources,
          disclaimerNote: fallback.editorial!.researchSources.disclaimerNote,
        },
      },
    };
  }
}

export const editorialDeckService = new EditorialDeckService();
