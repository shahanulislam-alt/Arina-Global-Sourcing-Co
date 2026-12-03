import {
  SixPageTrendPresentation,
  TargetMarketRegion,
  PresentationSeason,
  TargetDivision,
  CommercialStyleSpec,
  ColorPaletteItem,
} from '../types';
import { generateStandaloneProductSvg, generateEditorialModelSvg } from './styleVisualAssets';
import { getSessionSecret } from './sessionSecrets';

const STORAGE_KEY = 'arina_trend_presentation_v2';

// ----------------------------------------------------------------------
// Curated Benchmark 6-Page Presentations for Arina Global Sourcing Co.
// ----------------------------------------------------------------------

export const UK_AW27_LADIES_KNITWEAR: SixPageTrendPresentation = {
  id: 'pres-uk-aw27-ld-knit',
  metadata: {
    targetMarket: 'UK',
    season: 'AW27',
    division: 'Ladies',
    productCategory: 'Elevated Heavyweight Knitwear & Heritage Textures',
    deckTitle: 'The Tactile Sanctuary: Autumn/Winter 2027 Knitwear Direction',
    deckSubtitle: 'Commercial Sourcing Proposal for Leading UK Department Stores & Premium High Street Brands',
    clientTargetProfile: 'UK High-Street & Premium Retailers (Marks & Spencer, Next, COS UK, Reiss, Jigsaw)',
    companyName: 'Arina Global Sourcing Co.',
    factoryUnits: 'Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka',
    leadMerchandiser: 'Tanjilur Rahman, Global Merchandising & Sourcing Director',
    dateGenerated: '2026-11-10',
    confidentiality: 'Strictly Confidential · Buyer Pitch Deck & Production Capacity Allocation',
  },
  moodAndColorDirection: {
    macroeconomicDrivers:
      'UK retail faces sustained demand for durable cost-per-wear value alongside tightening EPR (Extended Producer Responsibility) packaging and textile mandates. British consumers prioritize emotional tactile comfort over fleeting novelty, driven by energy-conscious home living and outdoor lifestyle weekend leisure. Retailers require OEKO-TEX Step and GOTS compliant low-carbon yarns with verifiable recycled protein content.',
    consumerLifestyleShifts:
      '"Warm Minimalism" and "Subtle Heritage": Moving away from flat fast-fashion synthetics toward textured rib varieties, brushed superfine alpacas, and recycled wool blends. Silhouette trends favor boxy dropped shoulders, ribbed mock chimneys, and modular layering cardigans suitable for temperate, wet British weather.',
    fabricAndTextileDirections:
      '7GG and 5GG Shima Seiki computer knits using 2/16 Nm to 2/28 Nm spun yarns. 60% BCI Combed Cotton / 30% Recycled Lambswool / 10% Polyamide (for shape retention and recovery). Low-tension half-cardigan ribs, fisherman tuck stitches, and tubular anti-roll hems with OEKO-TEX Standard 100 Class 1 certifications.',
    colorStoryTitle: 'Highland Mist & Heathered Ember Palette',
    palette: [
      {
        id: 'col-01',
        name: 'Misty Scottish Heather',
        pantoneCode: 'Pantone 18-3513 TCX',
        hexCode: '#6B5876',
        usageRole: 'Seasonal Accent',
        description: 'Muted botanical dusk hue giving sophisticated depth to rib pullovers and brushed cable knits.',
      },
      {
        id: 'col-02',
        name: 'Brushed Cley Oat',
        pantoneCode: 'Pantone 13-0401 TCX',
        hexCode: '#D8D4C7',
        usageRole: 'Core Base',
        description: 'Warm unbleached ecru yarn creating timeless commercial volume across base cardigans.',
      },
      {
        id: 'col-03',
        name: 'London Wet Slate',
        pantoneCode: 'Pantone 19-3908 TCX',
        hexCode: '#383D48',
        usageRole: 'Commercial Neutral',
        description: 'Deep mineral graphite anchor providing dependable high-volume sell-through.',
      },
      {
        id: 'col-04',
        name: 'Forest Thicket Green',
        pantoneCode: 'Pantone 19-5511 TCX',
        hexCode: '#2B4336',
        usageRole: 'Core Base',
        description: 'Subtle woodland evergreen with rich undertones that replace harsh black in winter assortments.',
      },
      {
        id: 'col-05',
        name: 'Spiced Spurn Terracotta',
        pantoneCode: 'Pantone 17-1444 TCX',
        hexCode: '#B85D43',
        usageRole: 'Highlight Trim',
        description: 'Cozy warming ember orange for tipping, inner neck contrasts, and statement chunky pullovers.',
      },
      {
        id: 'col-06',
        name: 'North Sea Glaze',
        pantoneCode: 'Pantone 16-4414 TCX',
        hexCode: '#7798AB',
        usageRole: 'Seasonal Accent',
        description: 'Crisp coastal blue-grey offering transitional brightness for early Autumn drop deliveries.',
      },
    ],
  },
  commercialStyles: [
    {
      styleNumber: 'AGS-AW27-KN01',
      commercialName: 'Chunky Shaker-Rib Relaxed Mock-Neck Pullover',
      category: 'Heavyweight Knitwear',
      silhouette: 'Boxy Relaxed Silhouette with Forward Side Slits & Drop Shoulder',
      technicalFabrication: {
        composition: '65% BCI Combed Cotton, 25% RWS Recycled Wool, 10% Recycled Nylon',
        fabricWeaveOrKnit: '5GG Full Shaker Rib with Fully Fashioned Armhole Narrowing',
        weightGsmOrGauge: '520 GSM (5GG Heavyweight Knit)',
        yarnCountOrFinish: '2/16 Nm 3-ply core-spun yarn with bio-enzyme silicone softening finish',
        certifications: ['OEKO-TEX Standard 100', 'Responsible Wool Standard (RWS)', 'BCI Cotton'],
      },
      fitBlockAndSizing: {
        fitBlockName: 'UK Relaxed Boxy Block (ARINA-UK-W01)',
        sizingScale: 'XS - XXL (UK 6 - 18 / Dual Sizing: 8-10, 12-14, 16-18)',
        targetMeasurementsSample: 'Size M / UK 12: Half Chest 58cm, Body Length 64cm, Sleeve Overarm 74cm, Neck Height 5.5cm',
        gradingRatioSummary: 'Chest grade: 5.0cm per size; Length grade: 1.5cm; Sleeve length grade: 1.0cm',
      },
      keyDetailsAndConstruction: {
        seamAndStitchSpecs: 'Full linking on 5GG linking machine with matching yarn; 1x1 tubular rib neck trim with elastane core',
        necklineOrCollar: 'Double-layer mock funnel collar with concealed self-yarn interior knit tape',
        sleeveAndCuff: 'Wide articulated raglan sleeve into 8cm fold-back 1x1 rib cuff with Lycra thread plating',
        closureAndHardware: 'Pull-on construction with reinforced inner neck twill tape',
        hemsAndFinishing: 'Tubular bound bottom hem with 6cm side vents and bartack reinforcement',
        testingAndQualityBenchmarks: [
          'ISO 12945-2 Martindale Pilling Resistance: Grade 4 after 2,000 revs',
          'AATCC 135 Dimensional Stability: Length < 3.0%, Width < 3.0% after 5 washes',
          'Formaldehyde content < 16 ppm (UK CPSR / REACH compliant)',
        ],
      },
      aiImagePrompts: {
        cleanFlatSketchPrompt:
          'Technical flat garment sketch of a women’s chunky shaker-rib mock-neck pullover, front and back flatlay view, clean black technical vector line drawing on pure white background, showing drop-shoulder seams, 5GG shaker rib texture, side hem vents, and 1x1 rib cuffs, no human body, minimal architectural CAD style --ar 3:4',
        editorialLifestylePrompt:
          'Editorial campaign photography of a chic British woman wearing a chunky oatmeal shaker-rib mock-neck knit sweater, standing on a cobblestone mews street in Kensington London during Autumn, soft cinematic daylight, 85mm medium format f/1.8 lens, high-end British Vogue aesthetic, relaxed elegant tailoring, warm textural knit depth --ar 4:5',
      },
    },
    {
      styleNumber: 'AGS-AW27-KN02',
      commercialName: 'Cocoon Wrap V-Neck Cardigan with Horn Toggles',
      category: 'Midweight Knitwear',
      silhouette: 'Generous Cocoon Fit with Deep V-Neckline and Dropped Armhole',
      technicalFabrication: {
        composition: '70% GOTS Organic Cotton, 30% Responsible Mohair Blend',
        fabricWeaveOrKnit: '7GG Fisherman Tuck Rib with Brushed Cloud Finish',
        weightGsmOrGauge: '380 GSM (7GG Mid-to-Heavy Gauge)',
        yarnCountOrFinish: '2/24 Nm lightly brushed boucle slub yarn for cloud-soft handfeel',
        certifications: ['GOTS Certified Organic', 'Responsible Mohair Standard (RMS)', 'ZDHC MRSL Level 3'],
      },
      fitBlockAndSizing: {
        fitBlockName: 'UK Cocoon Knit Block (ARINA-UK-W02)',
        sizingScale: 'XS - XXL (UK 6 - 18)',
        targetMeasurementsSample: 'Size M / UK 12: Half Chest 61cm, Front Length 68cm, V-Neck Drop 24cm, Armhole Straight 26cm',
        gradingRatioSummary: 'Chest grade: 5.0cm per size; Length grade: 2.0cm; Neck drop grade: 0.8cm',
      },
      keyDetailsAndConstruction: {
        seamAndStitchSpecs: 'Linked seams throughout with nylon thread reinforcement along front button placket; 12 SPI linking',
        necklineOrCollar: 'Deep mitered V-neck with continuous 4.5cm knitted placket',
        sleeveAndCuff: 'Balloon sleeve with dramatic wrist gathering into 6cm ribbed cuff',
        closureAndHardware: 'Four 28mm genuine sustainably harvested horn buttons with cross-stitch attachment and reinforcement backing buttons',
        hemsAndFinishing: 'Clean tubular cast-off hem with interior grossgrain stabilizer ribbon along button placket',
        testingAndQualityBenchmarks: [
          'Button pull test strength > 90 Newtons (BS 7907 UK standard)',
          'Dry and wet rub fastness: Grade 4-5 (ISO 105-X12)',
          'Bursting strength > 280 kPa (ISO 13938-2)',
        ],
      },
      aiImagePrompts: {
        cleanFlatSketchPrompt:
          'Technical flat garment sketch of a women’s oversized cocoon V-neck cardigan, front view and rear view, clean black vector CAD lines on crisp white background, showing 4 horn buttons, front patch pockets, fisherman tuck rib texture, and balloon sleeve cuff gathering, professional fashion CAD technical drawing --ar 3:4',
        editorialLifestylePrompt:
          'Editorial lookbook photography of a female model wearing an oversized textured heather-grey cocoon cardigan over wide-leg trousers, walking along the Southbank near Tate Modern London on an overcast Autumn afternoon, subtle breeze, soft diffused lighting, Hasselblad H6D-100c medium format camera, British Harper’s Bazaar styling --ar 4:5',
      },
    },
    {
      styleNumber: 'AGS-AW27-KN03',
      commercialName: 'Fine-Gauge Merino Blend Second-Skin Rollneck',
      category: 'Layering Fine Knit',
      silhouette: 'Sleek Slim Fit Base Layer with Extra-Long Sleeves for Ruched Wrist Styling',
      technicalFabrication: {
        composition: '85% Superfine Merino Wool (19.5 Micron), 15% Silk Filament',
        fabricWeaveOrKnit: '14GG Fully Fashioned Plain Jersey Knit',
        weightGsmOrGauge: '190 GSM (14GG Fine Gauge)',
        yarnCountOrFinish: '2/48 Nm worsted spun silk-merino blend with anti-pilling compact treatment',
        certifications: ['Woolmark Blend Certified', 'OEKO-TEX Step', 'Accord / RSC Cleared Manufacturing'],
      },
      fitBlockAndSizing: {
        fitBlockName: 'UK Second-Skin Knit Block (ARINA-UK-W03)',
        sizingScale: 'XS - XL (UK 6 - 16)',
        targetMeasurementsSample: 'Size M / UK 12: Half Chest 43cm (high recovery), Body Length 62cm, Sleeve Length 66cm, Collar Height 14cm',
        gradingRatioSummary: 'Chest grade: 4.0cm per size; Length grade: 1.0cm; Sleeve length grade: 0.8cm',
      },
      keyDetailsAndConstruction: {
        seamAndStitchSpecs: 'Fine 14GG cup-seaming with ultra-soft core thread to prevent skin chafing; 14-16 SPI linking',
        necklineOrCollar: '1x1 seamless circular-knit rollneck collar with 100% elastic recovery',
        sleeveAndCuff: 'Elongated set-in sleeves with 2-needle blind hem finish',
        closureAndHardware: 'Seamless pull-over construction, tagless thermal transfer care label',
        hemsAndFinishing: 'Blind-stitched micro bottom hem that tucks smoothly into high-waisted denim or tailored skirts without bulk',
        testingAndQualityBenchmarks: [
          'Washable Wool standard (Machine wash wool program at 30°C compliant)',
          'Dimensional change after washing < 2.5%',
          'Zero skin scratch index (fiber comfort factor > 98%)',
        ],
      },
      aiImagePrompts: {
        cleanFlatSketchPrompt:
          'Technical flat garment sketch of a women’s fine-gauge second-skin rollneck turtleneck top, front and back CAD sketch, clean crisp minimalist technical line drawing on white background, showing fully fashioned armhole darting, seamless rollneck, and elongated sleeves, zero shading, high precision fashion CAD spec --ar 3:4',
        editorialLifestylePrompt:
          'Editorial beauty and fashion portrait of a model wearing a slim fine-knit slate blue rollneck sweater under a tailored wool trench coat, natural makeup, London brick townhouse background, dramatic golden hour side light, shot on 35mm film aesthetic, sharp focus on silky knit texture --ar 4:5',
      },
    },
    {
      styleNumber: 'AGS-AW27-KN04',
      commercialName: 'Architectural Heritage Cable Split-Hem Tunic',
      category: 'Statement Knitwear',
      silhouette: 'Longline Tunic with Graphic Asymmetric Heritage Cables & High Hip Slits',
      technicalFabrication: {
        composition: '55% Recycled Cotton, 35% Recycled Polyester, 10% Yak Wool',
        fabricWeaveOrKnit: '7GG Engineered Jacquard Cable Array with Moss Stitch Ground',
        weightGsmOrGauge: '460 GSM (7GG Engineered Cable)',
        yarnCountOrFinish: '2/18 Nm slub-air textured recycled yarn with brushed thermal nap',
        certifications: ['Global Recycled Standard (GRS)', 'Oeko-Tex Standard 100 Class 1', 'Higg FEM 88 Verified'],
      },
      fitBlockAndSizing: {
        fitBlockName: 'UK Tunic Knit Block (ARINA-UK-W04)',
        sizingScale: 'XS - XXL (UK 6 - 18)',
        targetMeasurementsSample: 'Size M / UK 12: Half Chest 56cm, Back Length 76cm, Front Length 72cm, Side Slit Height 22cm',
        gradingRatioSummary: 'Chest grade: 4.5cm per size; Length grade: 2.0cm; Slit height grade: 1.0cm',
      },
      keyDetailsAndConstruction: {
        seamAndStitchSpecs: 'Stoll computerized flat-bed knitting with zero-waste engineered panel shaping; reinforced shoulder seams with cotton stay-tape',
        necklineOrCollar: 'Clean boat-neck rim with cast-off rolled edge',
        sleeveAndCuff: 'Straight relaxed sleeve with engineered cable panel running down outer forearm',
        closureAndHardware: 'Pull-on design with internal loop hangers for retail merchandising display',
        hemsAndFinishing: 'High 22cm stepped side slits with double-needle ribbed binding',
        testingAndQualityBenchmarks: [
          'Tear strength > 450 N (ISO 13937-2)',
          'Colorfastness to light: Grade 5 (ISO 105-B02)',
          'Heavy metals & Azo dyes: Non-detectable (OEKO-TEX Class 1 certification)',
        ],
      },
      aiImagePrompts: {
        cleanFlatSketchPrompt:
          'Technical flat garment sketch of a women’s longline cable knit tunic sweater, stepped high-low hem with deep side slits, boat neckline, detailed cable knit pattern placement front and back, vector line art on white background, black CAD lines with seam notations, professional tech pack flat sketch --ar 3:4',
        editorialLifestylePrompt:
          'Editorial high-fashion lookbook photograph of a British model wearing an architectural cream-colored cable knit tunic sweater with deep side slits over tailored wide trousers, standing in an art gallery courtyard in Central London, cinematic muted lighting, 50mm f/1.4 lens, clean contemporary British luxury mood --ar 4:5',
      },
    },
  ],
};

export const SS27_COASTAL_ESSENTIALS: SixPageTrendPresentation = {
  id: 'pres-ss27-coastal-menswear',
  metadata: {
    targetMarket: 'UK',
    season: 'SS27',
    division: "Men's",
    productCategory: 'Knitwear',
    deckTitle: 'SS27 Coastal Essentials: Refined Menswear Knitwear',
    deckSubtitle: 'Commercial Sourcing Proposal for Leading UK High-Street & Department Stores',
    clientTargetProfile: 'UK High-Street & Department Stores (Marks & Spencer, Next, Reiss, COS UK, John Lewis)',
    companyName: 'Arina Global Sourcing Co.',
    factoryUnits: 'Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka',
    leadMerchandiser: 'Tanjilur Rahman, Global Merchandising & Sourcing Director',
    dateGenerated: '2027-01-15',
    confidentiality: 'Strictly Confidential · Buyer Pitch Deck & Production Capacity Allocation',
  },
  moodAndColorDirection: {
    macroeconomicDrivers:
      'UK retail faces sustained demand for durable cost-per-wear value alongside tightening EPR packaging and textile mandates. British menswear consumers prioritize breathable natural luxury, tactile knit textures, and clean coastal minimalist styling that effortlessly transitions from remote work to summer travel.',
    consumerLifestyleShifts:
      '"Warm Minimalism" and "Coastal Form": Relaxed camp-collar knit shirts, open-stitch resort polos, and heavyweight clean-finished jersey tees replacing structured synthetic layers. Silhouettes emphasize dropped shoulders, boxy relaxed torsos, and breathable pointelle open stitches.',
    fabricAndTextileDirections:
      '14GG and 12GG fine-gauge combed cotton, 100% GOTS organic cotton pique (210 GSM), linen-cotton blend knitted jersey (180 GSM), and breathable open pointelle tuck stitches with OEKO-TEX Standard 100 Class 1 certifications.',
    colorStoryTitle: 'Coastal Form: Dune, Sage & Sun-Bleached Neutrals',
    palette: [
      {
        id: 'col-cs-1',
        name: 'Coastal Sage',
        pantoneCode: 'Pantone 16-5807 TCX',
        hexCode: '#638271',
        usageRole: 'Seasonal Accent',
        description: 'Muted marine botanical sage providing sophisticated seasonal depth across resort polo knits.',
      },
      {
        id: 'col-cs-2',
        name: 'Dune Ecru',
        pantoneCode: 'Pantone 12-0703 TCX',
        hexCode: '#E7E1D3',
        usageRole: 'Core Base',
        description: 'Warm unbleached natural cotton base for breathable summer base-layers.',
      },
      {
        id: 'col-cs-3',
        name: 'Warm Sandstone',
        pantoneCode: 'Pantone 15-1216 TCX',
        hexCode: '#BFA383',
        usageRole: 'Core Base',
        description: 'Earthy golden sand tone anchoring resort overshirts and textured waffle stitches.',
      },
      {
        id: 'col-cs-4',
        name: 'Deep Marine Navy',
        pantoneCode: 'Pantone 19-4024 TCX',
        hexCode: '#1E2A38',
        usageRole: 'Commercial Neutral',
        description: 'Deep maritime navy offering dependable volume commercial sell-through.',
      },
      {
        id: 'col-cs-5',
        name: 'Terracotta Sun',
        pantoneCode: 'Pantone 17-1436 TCX',
        hexCode: '#BA7C5D',
        usageRole: 'Highlight Trim',
        description: 'Sun-baked Mediterranean terracotta for collar tippings and statement summer sweaters.',
      },
      {
        id: 'col-cs-6',
        name: 'Washed Chalk',
        pantoneCode: 'Pantone 11-0601 TCX',
        hexCode: '#F4F3EE',
        usageRole: 'Core Base',
        description: 'Crisp sun-bleached chalk white for effortless high-street retail assortment balance.',
      },
    ],
  },
  commercialStyles: [
    {
      styleNumber: 'AGS-SS27-KM01',
      commercialName: 'Open-Knit Textured Resort Camp-Collar Polo',
      category: 'Resort Knitwear',
      silhouette: 'Relaxed Boxy Fit with Open Camp Collar and Side Hem Vents',
      standaloneProductImage: generateStandaloneProductSvg({
        styleCode: 'AGS-SS27-KM01',
        garmentName: 'Open-Knit Resort Camp-Collar Polo',
        category: 'Knitwear',
        primaryColor: '#638271',
        secondaryColor: '#E7E1D3',
        fabricText: '100% BCI Combed Cotton · 12GG Open Pointelle · 220 GSM',
        isKnit: true,
      }),
      modelWearingProductImage: generateEditorialModelSvg({
        styleCode: 'AGS-SS27-KM01',
        garmentName: 'Open-Knit Resort Camp-Collar Polo',
        modelGender: 'men',
        settingTitle: 'Cornish Coast & St Ives Terrace, UK',
        primaryColor: '#638271',
        accentColor: '#E7E1D3',
        seasonBadge: 'SS27 MENSWEAR',
      }),
      technicalFabrication: {
        composition: '100% BCI Combed Long-Staple Cotton',
        fabricWeaveOrKnit: '12GG Engineered Open-Mesh Pointelle & Drop-Stitch Rib',
        weightGsmOrGauge: '220 GSM (12GG Mid-Gauge Summer Knit)',
        yarnCountOrFinish: '2/32 Nm compact ring-spun yarn with bio-polish enzyme finish',
        certifications: ['BCI Cotton', 'OEKO-TEX Standard 100 Class 1', 'SEDEX SMETA 4-Pillar Factory'],
      },
      fitBlockAndSizing: {
        fitBlockName: 'UK Men’s Relaxed Resort Block (ARINA-UK-M01)',
        sizingScale: 'XS - XXL (UK 36 - 46 / Dual Size: S/M, L/XL)',
        targetMeasurementsSample: 'Size M / UK 38-40: Half Chest 57cm, Body Length 70cm, Shoulder Width 48cm, Sleeve Length 24cm',
        gradingRatioSummary: 'Chest grade: 5.0cm per size; Body length grade: 1.5cm; Sleeve length grade: 0.5cm',
      },
      keyDetailsAndConstruction: {
        seamAndStitchSpecs: 'Full fashion linking on 12GG Stoll flat-bed machines; 12 SPI armhole and shoulder linking',
        necklineOrCollar: 'One-piece self-knit camp collar with clean cast-off edge and reinforced interior neckline band',
        sleeveAndCuff: 'Set-in relaxed sleeves with 3.5cm 1x1 ribbed tubular cuff',
        closureAndHardware: 'Three genuine 18mm matte mother-of-pearl buttons with cross-stitching',
        hemsAndFinishing: 'Tubular ribbed bottom hem with 5cm reinforced side vents for over-trouser draping',
        testingAndQualityBenchmarks: [
          'ISO 12945-2 Martindale Pilling Resistance: Grade 4 after 2,000 revs',
          'AATCC 135 Dimensional Stability: Length < 3.0%, Width < 3.0% after 5 washes',
          'Spirality / Torque after wash: < 2.5% compliant with UK department store criteria',
        ],
      },
      aiImagePrompts: {
        cleanFlatSketchPrompt:
          'Technical flat garment sketch of a men’s open-knit resort camp-collar polo shirt, front and back CAD sketch, clean vector technical drawing on white background, showing open pointelle knit texture, 3 mother-of-pearl buttons, and side hem vents, professional menswear fashion CAD --ar 3:4',
        editorialLifestylePrompt:
          'Editorial fashion lookbook photograph of a British male model wearing an open-knit sage green camp-collar summer polo shirt, sitting on a weathered stone balustrade overlooking a coastal bay in St Ives, bright natural sunlight, 85mm f/1.8 lens, high-end British GQ aesthetic --ar 4:5',
      },
    },
    {
      styleNumber: 'AGS-SS27-KM02',
      commercialName: 'Heavyweight 260 GSM Relaxed Drop-Shoulder Boxy Tee',
      category: 'Core Jersey',
      silhouette: 'Boxy Drop-Shoulder Silhouette with High Rib Crewneck',
      standaloneProductImage: generateStandaloneProductSvg({
        styleCode: 'AGS-SS27-KM02',
        garmentName: 'Heavyweight 260 GSM Relaxed Boxy Tee',
        category: 'Jersey Knit',
        primaryColor: '#BFA383',
        secondaryColor: '#F4F3EE',
        fabricText: '100% GOTS Organic Cotton Single Jersey · 260 GSM',
        isKnit: true,
      }),
      modelWearingProductImage: generateEditorialModelSvg({
        styleCode: 'AGS-SS27-KM02',
        garmentName: 'Heavyweight 260 GSM Relaxed Boxy Tee',
        modelGender: 'men',
        settingTitle: 'Hackney East London Architecture, UK',
        primaryColor: '#BFA383',
        accentColor: '#F4F3EE',
        seasonBadge: 'SS27 MENSWEAR',
      }),
      technicalFabrication: {
        composition: '100% GOTS Certified Organic Combed Cotton',
        fabricWeaveOrKnit: '24/1 Ne High-Density Single Jersey with Silicone Softener',
        weightGsmOrGauge: '260 GSM (Heavyweight Clean Surface Jersey)',
        yarnCountOrFinish: 'Combed compact ring-spun yarn, reactive dyed, pre-shrunk wash',
        certifications: ['GOTS Certified Organic', 'OEKO-TEX Step', 'Accord / RSC Bangladesh Cleared'],
      },
      fitBlockAndSizing: {
        fitBlockName: 'UK Streetwear Boxy Block (ARINA-UK-M02)',
        sizingScale: 'XS - XXL (UK 36 - 46)',
        targetMeasurementsSample: 'Size M: Half Chest 59cm, Body Length 72cm, Drop Shoulder Drop 6cm, Sleeve Length 25cm',
        gradingRatioSummary: 'Chest grade: 5.0cm per size; Body length grade: 1.5cm; Sleeve length grade: 0.5cm',
      },
      keyDetailsAndConstruction: {
        seamAndStitchSpecs: '4-thread overlock with twin-needle chainstitch topstitch at neck and armholes; 12 SPI',
        necklineOrCollar: 'Dense 2.8cm 1x1 rib collar with 5% Lycra core for zero collar sag after laundering',
        sleeveAndCuff: 'Drop shoulder sleeve with 2.5cm twin needle hem',
        closureAndHardware: 'Pull-on construction, satin woven neck label with heat-seal care instructions',
        hemsAndFinishing: 'Straight bottom hem with 2.5cm blind coverstitch finish',
        testingAndQualityBenchmarks: [
          'Wash shrinkage < 3.0% (AATCC 135 / ISO 6330 at 40°C)',
          'Bursting strength > 380 kPa (ISO 13938-2)',
          'Color fastness to perspiration: Grade 4-5 (ISO 105-E04)',
        ],
      },
      aiImagePrompts: {
        cleanFlatSketchPrompt:
          'Technical flat garment sketch of a men’s heavyweight 260 GSM boxy crewneck t-shirt, front and back view, clean black CAD line drawing on pure white background, showing drop-shoulder seams, chunky 1x1 rib neck collar, and clean twin-needle hems, professional tech pack flat sketch --ar 3:4',
        editorialLifestylePrompt:
          'Editorial streetwear photography of a young male model wearing an oversized sand-colored heavyweight cotton t-shirt and ecru relaxed linen trousers, walking through London’s Barbican estate, architectural brutalist concrete background, crisp afternoon light, high-fashion campaign styling --ar 4:5',
      },
    },
    {
      styleNumber: 'AGS-SS27-KM03',
      commercialName: 'Linen-Cotton Blend Buttonless Johnny-Collar Knit Polo',
      category: 'Elevated Knitwear',
      silhouette: 'Modern Tailored Fit with Continuous V-Placket and Rib Waistband',
      standaloneProductImage: generateStandaloneProductSvg({
        styleCode: 'AGS-SS27-KM03',
        garmentName: 'Linen-Cotton Buttonless Johnny-Collar Polo',
        category: 'Knitwear',
        primaryColor: '#1E2A38',
        secondaryColor: '#BFA383',
        fabricText: '55% French Linen, 45% Combed Cotton · 14GG · 190 GSM',
        isKnit: true,
      }),
      modelWearingProductImage: generateEditorialModelSvg({
        styleCode: 'AGS-SS27-KM03',
        garmentName: 'Linen-Cotton Buttonless Johnny-Collar Polo',
        modelGender: 'men',
        settingTitle: 'Mayfair Gallery Garden, London',
        primaryColor: '#1E2A38',
        accentColor: '#BFA383',
        seasonBadge: 'SS27 MENSWEAR',
      }),
      technicalFabrication: {
        composition: '55% European Flax Certified Linen, 45% Long-Staple Combed Cotton',
        fabricWeaveOrKnit: '14GG Fine-Gauge Plain Jersey Knit with Slub Texture',
        weightGsmOrGauge: '190 GSM (14GG Fine Gauge)',
        yarnCountOrFinish: '2/40 Nm intimate blended yarn with natural slub yarn structure and bio-softening wash',
        certifications: ['European Flax Certified', 'OEKO-TEX Standard 100', 'ZDHC MRSL Level 3'],
      },
      fitBlockAndSizing: {
        fitBlockName: 'UK Tailored Knit Block (ARINA-UK-M03)',
        sizingScale: 'XS - XXL (UK 36 - 46)',
        targetMeasurementsSample: 'Size M: Half Chest 53cm, Body Length 68cm, V-Neck Drop 14cm, Sleeve Length 23cm',
        gradingRatioSummary: 'Chest grade: 4.0cm per size; Body length grade: 1.2cm; Sleeve length grade: 0.5cm',
      },
      keyDetailsAndConstruction: {
        seamAndStitchSpecs: 'Full fashion armhole narrowing; 14 SPI precision cup-seaming; 1x1 rib trims',
        necklineOrCollar: 'Seamless buttonless Johnny collar with continuous 3.0cm fully fashioned V-placket',
        sleeveAndCuff: 'Set-in sleeves with 5cm 1x1 ribbed cuff containing Lycra elastane core',
        closureAndHardware: 'Pull-over buttonless design',
        hemsAndFinishing: '6cm ribbed waistband designed to sit cleanly on trouser waistline without riding up',
        testingAndQualityBenchmarks: [
          'Martindale abrasion > 20,000 cycles without yarn severance',
          'Color fastness to dry cleaning: Grade 4-5 (ISO 105-D01)',
          'Fiber purity tested via FTIR analysis (Zero synthetic contamination)',
        ],
      },
      aiImagePrompts: {
        cleanFlatSketchPrompt:
          'Technical flat garment sketch of a men’s fine-gauge buttonless Johnny-collar knit polo, front and rear CAD sketch, minimalist technical vector line drawing on white background, showing V-neck placket, ribbed cuffs and waistband, clean precision fashion tech pack --ar 3:4',
        editorialLifestylePrompt:
          'Editorial portrait photography of a sophisticated male model wearing a midnight navy fine-gauge linen knit polo shirt tucked into tailored cream trousers, standing in an art gallery courtyard, soft cinematic daylight, 50mm f/1.4 lens, refined luxury menswear editorial lookbook --ar 4:5',
      },
    },
    {
      styleNumber: 'AGS-SS27-KM04',
      commercialName: 'Textured Waffle-Stitch Relaxed Summer Overshirt',
      category: 'Transitional Layering',
      silhouette: 'Boxy Layering Overshirt with Dual Patch Pockets and Straight Hem',
      standaloneProductImage: generateStandaloneProductSvg({
        styleCode: 'AGS-SS27-KM04',
        garmentName: 'Textured Waffle-Stitch Summer Overshirt',
        category: 'Layering Knit',
        primaryColor: '#BA7C5D',
        secondaryColor: '#E7E1D3',
        fabricText: '100% GOTS Organic Cotton · 7GG Waffle Knit · 340 GSM',
        isKnit: true,
      }),
      modelWearingProductImage: generateEditorialModelSvg({
        styleCode: 'AGS-SS27-KM04',
        garmentName: 'Textured Waffle-Stitch Summer Overshirt',
        modelGender: 'men',
        settingTitle: 'Dover White Cliffs Coastal Pavilion, UK',
        primaryColor: '#BA7C5D',
        accentColor: '#E7E1D3',
        seasonBadge: 'SS27 MENSWEAR',
      }),
      technicalFabrication: {
        composition: '100% GOTS Certified Organic Cotton',
        fabricWeaveOrKnit: '7GG Engineered 3D Honeycomb Waffle Tuck Stitch',
        weightGsmOrGauge: '340 GSM (7GG Mid-Heavy Texture)',
        yarnCountOrFinish: '2/20 Nm combed ring-spun slub yarn with garment enzyme wash',
        certifications: ['GOTS Certified Organic', 'Global Recycled Standard (GRS trims)', 'Higg FEM 88 Verified'],
      },
      fitBlockAndSizing: {
        fitBlockName: 'UK Overshirt Shacket Block (ARINA-UK-M04)',
        sizingScale: 'S - XXL (UK 38 - 46)',
        targetMeasurementsSample: 'Size M: Half Chest 60cm, Body Length 73cm, Shoulder Width 50cm, Sleeve Length 63cm',
        gradingRatioSummary: 'Chest grade: 5.0cm per size; Body length grade: 1.5cm; Sleeve length grade: 1.0cm',
      },
      keyDetailsAndConstruction: {
        seamAndStitchSpecs: 'Double-needle chainstitched stress seams; 10 SPI linking; reinforced internal collar stand',
        necklineOrCollar: 'Spread shirt collar with internal cotton poplin stand for structural integrity',
        sleeveAndCuff: 'Full-length sleeves with 2-button adjustable cuffs and sleeve placket',
        closureAndHardware: 'Five 24mm matte corozo nut buttons with engraved edge detailing',
        hemsAndFinishing: 'Dual 14cm x 16cm chest patch pockets with mitred corners; straight hem with side split vents',
        testingAndQualityBenchmarks: [
          'Button attachment tensile force > 100 Newtons',
          'Tear strength > 420 N (ISO 13937-2)',
          'Dimensional stability after laundering: < 2.5% lengthwise',
        ],
      },
      aiImagePrompts: {
        cleanFlatSketchPrompt:
          'Technical flat garment sketch of a men’s waffle-stitch button-up summer overshirt, front and back CAD sketch, clean technical vector line drawing on pure white background, showing 3D honeycomb waffle texture, dual chest patch pockets, corozo buttons, and straight hem, professional fashion tech pack --ar 3:4',
        editorialLifestylePrompt:
          'Editorial campaign photography of a male model wearing an unbuttoned terracotta waffle overshirt over a white organic tee, standing on a sun-drenched coastal boardwalk, sea breeze, warm golden hour sunlight, Hasselblad medium format camera, British Vogue Man styling --ar 4:5',
      },
    },
  ],
};

export const RESORT_LINEN_EDIT: SixPageTrendPresentation = {
  id: 'pres-ss27-resort-linen-womenswear',
  metadata: {
    targetMarket: 'Europe',
    season: 'SS27',
    division: "Ladies",
    productCategory: 'Woven',
    deckTitle: 'Resort Linen Edit: Spring/Summer 2027 Womenswear',
    deckSubtitle: 'Commercial Merchandising Proposal for European & UK Luxury High-Street Buyers',
    clientTargetProfile: 'European Luxury High-Street (Massimo Dutti, Mango, Sandro, Maje, Arket)',
    companyName: 'Arina Global Sourcing Co.',
    factoryUnits: 'Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka',
    leadMerchandiser: 'Tanjilur Rahman, Global Merchandising & Sourcing Director',
    dateGenerated: '2027-01-20',
    confidentiality: 'Strictly Confidential · Production Sourcing Proposal',
  },
  moodAndColorDirection: {
    macroeconomicDrivers:
      'European consumers demand certified traceability from seed to garment, driving surging retail interest in Normandy French flax and GOTS organic cotton. Retailers require OEKO-TEX Standard 100 Class 1, low-impact garment enzyme washes, and natural bio-degradable corozo button closures.',
    consumerLifestyleShifts:
      '"Sunlit Horizon" and "Effortless Provençal Ease": Flowing relaxed shirting, fluid tiered maxi lengths, and tailored pleats replacing restrictive formal wear. Soft earthy terracottas balanced with unbleached natural flax and soft Aegean sky blues.',
    fabricAndTextileDirections:
      '100% Normandy Certified Flax Linen (175 GSM enzyme washed), 100% GOTS Organic Cotton Voile (110 GSM), and Linen-Tencel fluid twills (195 GSM) woven in high-density European looms with zero harsh chlorine bleaches.',
    colorStoryTitle: 'Sunlit Horizon: French Linen, Terracotta & Aegean Sky',
    palette: [
      {
        id: 'col-rl-1',
        name: 'Natural French Flax',
        pantoneCode: 'Pantone 14-1108 TCX',
        hexCode: '#D8CAB4',
        usageRole: 'Core Base',
        description: 'Unbleached natural linen fiber hue creating effortless European resort luxury.',
      },
      {
        id: 'col-rl-2',
        name: 'Terracotta Amber',
        pantoneCode: 'Pantone 17-1336 TCX',
        hexCode: '#B86B53',
        usageRole: 'Seasonal Accent',
        description: 'Sun-warmed terracotta bringing Mediterranean warmth to linen shirting.',
      },
      {
        id: 'col-rl-3',
        name: 'Aegean Sea Mist',
        pantoneCode: 'Pantone 15-4312 TCX',
        hexCode: '#7FA8C6',
        usageRole: 'Seasonal Accent',
        description: 'Breezy coastal blue providing refreshing contrast across resort dresses.',
      },
      {
        id: 'col-rl-4',
        name: 'Olive Grove',
        pantoneCode: 'Pantone 18-0422 TCX',
        hexCode: '#5B6E55',
        usageRole: 'Commercial Neutral',
        description: 'Muted olive foliage shade anchoring wide-leg trousers and summer outerwear.',
      },
      {
        id: 'col-rl-5',
        name: 'Soft Cream Voile',
        pantoneCode: 'Pantone 11-0604 TCX',
        hexCode: '#FAF4EA',
        usageRole: 'Core Base',
        description: 'Delicate airy cream for tiered summer dresses and lightweight shirting.',
      },
      {
        id: 'col-rl-6',
        name: 'Espresso Mineral',
        pantoneCode: 'Pantone 19-1218 TCX',
        hexCode: '#392C27',
        usageRole: 'Commercial Neutral',
        description: 'Rich dark espresso for tailored utility belts and contrast button hardware.',
      },
    ],
  },
  commercialStyles: [
    {
      styleNumber: 'AGS-SS27-WL01',
      commercialName: 'Relaxed French Linen Camp-Collar Resort Shirt',
      category: 'Resort Shirting',
      silhouette: 'Relaxed Dropped Shoulder with Open Camp Collar and Side Splits',
      standaloneProductImage: generateStandaloneProductSvg({
        styleCode: 'AGS-SS27-WL01',
        garmentName: 'French Linen Camp-Collar Resort Shirt',
        category: 'Woven Linen',
        primaryColor: '#D8CAB4',
        secondaryColor: '#B86B53',
        fabricText: '100% Normandy Certified Flax Linen · 175 GSM Enzyme Washed',
        isKnit: false,
      }),
      modelWearingProductImage: generateEditorialModelSvg({
        styleCode: 'AGS-SS27-WL01',
        garmentName: 'French Linen Camp-Collar Resort Shirt',
        modelGender: 'women',
        settingTitle: 'Cap d’Antibes Villa Terrace, France',
        primaryColor: '#D8CAB4',
        accentColor: '#B86B53',
        seasonBadge: 'SS27 WOMENSWEAR',
      }),
      technicalFabrication: {
        composition: '100% Certified European Flax Linen',
        fabricWeaveOrKnit: 'Plain Weave Woven 175 GSM with Pre-Shrunk Bio-Enzyme Tumble Wash',
        weightGsmOrGauge: '175 GSM (Breathable Summer Woven)',
        yarnCountOrFinish: '14s Ne Wet-Spun Linen Yarn with Soft Touch Aero Finish',
        certifications: ['European Flax Certified', 'OEKO-TEX Standard 100', 'GOTS Approved Dyes'],
      },
      fitBlockAndSizing: {
        fitBlockName: 'EU Women’s Relaxed Linen Block (ARINA-EU-W01)',
        sizingScale: 'XS - XXL (EU 34 - 44 / UK 6 - 16)',
        targetMeasurementsSample: 'Size M / EU 38: Half Chest 58cm, Body Length 68cm, Shoulder Drop 5cm, Sleeve Length 26cm',
        gradingRatioSummary: 'Chest grade: 4.5cm per size; Body length grade: 1.2cm; Sleeve grade: 0.5cm',
      },
      keyDetailsAndConstruction: {
        seamAndStitchSpecs: 'French seams throughout inside armholes and side seams for zero fraying; 14 SPI single needle tailoring',
        necklineOrCollar: 'One-piece camp collar with fusible interlining on under-collar for crisp roll',
        sleeveAndCuff: 'Elbow-length wide short sleeve with 3cm turned cuff and bartack tacking',
        closureAndHardware: 'Five 16mm natural mother-of-pearl buttons with cross-stitch thread wrap',
        hemsAndFinishing: 'Slightly curved shirttail hem with 6cm side splits and reinforced gusset triangles',
        testingAndQualityBenchmarks: [
          'Seam slippage resistance: < 3mm at 120 N load (ISO 13936-1)',
          'Tear strength: Warp > 35N, Weft > 30N (ISO 13937-1)',
          'Dimensional stability to washing: < 2.0% length and width',
        ],
      },
      aiImagePrompts: {
        cleanFlatSketchPrompt:
          'Technical flat garment sketch of a women’s relaxed French linen camp-collar short-sleeve shirt, front and back CAD sketch, clean black vector line drawing on pure white background, showing open collar, mother-of-pearl buttons, and side splits, fashion CAD tech pack specification --ar 3:4',
        editorialLifestylePrompt:
          'Editorial campaign photography of a female model wearing an unbuttoned natural flax linen short-sleeve shirt over a linen bralette and matching wide-leg trousers, standing on a sunlit terrace overlooking the Mediterranean in Cannes, gentle sea breeze, Hasselblad 100MP camera, French Vogue resort styling --ar 4:5',
      },
    },
    {
      styleNumber: 'AGS-SS27-WL02',
      commercialName: 'Fluid Tiered Organic Cotton Voile Maxi Dress',
      category: 'Resort Dresses',
      silhouette: 'Tiered A-Line Maxi Dress with Delicate Gathered Flounces and V-Neckline',
      standaloneProductImage: generateStandaloneProductSvg({
        styleCode: 'AGS-SS27-WL02',
        garmentName: 'Tiered Organic Cotton Voile Maxi Dress',
        category: 'Woven Voile',
        primaryColor: '#FAF4EA',
        secondaryColor: '#7FA8C6',
        fabricText: '100% GOTS Organic Cotton Voile · 110 GSM Ultra-Light',
        isKnit: false,
      }),
      modelWearingProductImage: generateEditorialModelSvg({
        styleCode: 'AGS-SS27-WL02',
        garmentName: 'Tiered Organic Cotton Voile Maxi Dress',
        modelGender: 'women',
        settingTitle: 'Santorini Cliffside Whitewashed Terrace, Greece',
        primaryColor: '#FAF4EA',
        accentColor: '#7FA8C6',
        seasonBadge: 'SS27 WOMENSWEAR',
      }),
      technicalFabrication: {
        composition: '100% GOTS Certified Organic Cotton',
        fabricWeaveOrKnit: 'Plain Weave Sheer Voile with Lightweight 100% Cotton Lawn Slip Lining',
        weightGsmOrGauge: '110 GSM (Ultra-Lightweight Voile)',
        yarnCountOrFinish: '80/1 Ne Superfine Combed Compact Voile with Soft Cloud Wash',
        certifications: ['GOTS Certified Organic', 'OEKO-TEX Standard 100 Class 1', 'Fair Trade Certified'],
      },
      fitBlockAndSizing: {
        fitBlockName: 'EU Maxi Dress Block (ARINA-EU-W02)',
        sizingScale: 'XS - XL (EU 34 - 42)',
        targetMeasurementsSample: 'Size M / EU 38: Half Bust 49cm, Waist (relaxed) 46cm, Total Dress Length 132cm, Hem Sweep 280cm',
        gradingRatioSummary: 'Bust grade: 4.0cm per size; Length grade: 2.0cm; Hem sweep grade: 12cm',
      },
      keyDetailsAndConstruction: {
        seamAndStitchSpecs: 'Enclosed baby French seams; 16 SPI fine needle stitching to prevent fabric puckering',
        necklineOrCollar: 'Clean narrow binding along V-neckline with delicate self-fabric rouleau ties',
        sleeveAndCuff: 'Sleeveless armholes finished with bias-cut self-voile binding',
        closureAndHardware: 'Concealed YKK invisible zipper at left side seam with hook-and-eye top closure',
        hemsAndFinishing: 'Three tiered gathered panels with micro-rolled hem finishing',
        testingAndQualityBenchmarks: [
          'Color fastness to washing: Grade 4-5 (ISO 105-C06)',
          'Tear strength compliant with luxury high-street specifications',
          'Zero formaldehyde, zero aromatic amines (REACH compliant)',
        ],
      },
      aiImagePrompts: {
        cleanFlatSketchPrompt:
          'Technical flat garment sketch of a women’s tiered cotton voile maxi dress, front and back CAD sketch, clean vector line art on pure white background, showing delicate V-neck, 3 gathered tiered skirts, and self-fabric ties, professional fashion CAD technical drawing --ar 3:4',
        editorialLifestylePrompt:
          'Editorial fashion lookbook photograph of a female model wearing an airy tiered off-white cotton voile maxi dress walking barefoot along a sun-drenched stone pathway in Santorini, wind catching the voluminous tiers, golden Mediterranean sunset, 35mm film aesthetic, luxury resort editorial --ar 4:5',
      },
    },
    {
      styleNumber: 'AGS-SS27-WL03',
      commercialName: 'High-Waisted Wide-Leg Pleated Linen Trouser',
      category: 'Tailored Bottoms',
      silhouette: 'High-Waisted Wide-Leg Silhouette with Double Front Pleats and Slash Pockets',
      standaloneProductImage: generateStandaloneProductSvg({
        styleCode: 'AGS-SS27-WL03',
        garmentName: 'High-Waisted Pleated Linen Trouser',
        category: 'Tailored Woven',
        primaryColor: '#5B6E55',
        secondaryColor: '#D8CAB4',
        fabricText: '100% Normandy Flax Linen · 240 GSM Mid-Weight Tailoring',
        isKnit: false,
      }),
      modelWearingProductImage: generateEditorialModelSvg({
        styleCode: 'AGS-SS27-WL03',
        garmentName: 'High-Waisted Pleated Linen Trouser',
        modelGender: 'women',
        settingTitle: 'Milan Historic Brera District, Italy',
        primaryColor: '#5B6E55',
        accentColor: '#D8CAB4',
        seasonBadge: 'SS27 WOMENSWEAR',
      }),
      technicalFabrication: {
        composition: '100% Normandy Flax Linen',
        fabricWeaveOrKnit: '2/1 Left Hand Twill Weave with Crisp Tailoring Handfeel',
        weightGsmOrGauge: '240 GSM (Mid-to-Heavy Tailored Linen)',
        yarnCountOrFinish: '2/24s Linen Yarn with Natural Drape & Anti-Crease Bio-Silicone Finish',
        certifications: ['European Flax Certified', 'OEKO-TEX Step', 'Accord Cleared Factory'],
      },
      fitBlockAndSizing: {
        fitBlockName: 'EU High-Waist Trouser Block (ARINA-EU-W03)',
        sizingScale: 'EU 34 - 44 (UK 6 - 16)',
        targetMeasurementsSample: 'Size M / EU 38: Half Waist 37cm, Half Hip 52cm, Inseam Length 79cm, Leg Opening 31cm',
        gradingRatioSummary: 'Waist grade: 3.5cm per size; Hip grade: 4.0cm; Inseam grade: 1.0cm',
      },
      keyDetailsAndConstruction: {
        seamAndStitchSpecs: 'Bound interior seams with lightweight cotton bias tape; 12 SPI precision trouser stitching',
        necklineOrCollar: 'Structured 4cm contoured waistband with interior shirt-grip grosgrain waistband curtain',
        sleeveAndCuff: 'N/A (Trousers)',
        closureAndHardware: 'Extended waistband tab with concealed dual trouser hook-and-bar and YKK brass zipper fly',
        hemsAndFinishing: 'Wide 5cm blind-stitched hem allowance allowing custom tailoring adjustments',
        testingAndQualityBenchmarks: [
          'Tensile strength: Warp > 500N, Weft > 450N (ISO 13934-1)',
          'Pilling resistance: Grade 4 after 5,000 cycles',
          'Fastness to dry rub: Grade 4-5 (ISO 105-X12)',
        ],
      },
      aiImagePrompts: {
        cleanFlatSketchPrompt:
          'Technical flat garment sketch of women’s high-waisted wide-leg pleated linen trousers, front and back CAD sketch, clean technical vector line drawing on pure white background, showing double front pleats, slash pockets, and wide cuffs, professional fashion CAD spec --ar 3:4',
        editorialLifestylePrompt:
          'Editorial street-style photograph of a chic woman wearing high-waisted olive green wide-leg linen trousers with a tucked white silk camisole, crossing a sunlit piazza in Milan, elegant fluid drape, sharp focus on fabric texture, Italian Vogue aesthetic --ar 4:5',
      },
    },
    {
      styleNumber: 'AGS-SS27-WL04',
      commercialName: 'Fine-Gauge Pointelle Ribbed Summer Cardigan',
      category: 'Resort Knitwear',
      silhouette: 'Fitted Cropped Silhouette with Mother-of-Pearl Button Placket',
      standaloneProductImage: generateStandaloneProductSvg({
        styleCode: 'AGS-SS27-WL04',
        garmentName: 'Fine-Gauge Pointelle Summer Cardigan',
        category: 'Fine Knitwear',
        primaryColor: '#B86B53',
        secondaryColor: '#FAF4EA',
        fabricText: '80% Organic Cotton, 20% Silk Filament · 14GG · 190 GSM',
        isKnit: true,
      }),
      modelWearingProductImage: generateEditorialModelSvg({
        styleCode: 'AGS-SS27-WL04',
        garmentName: 'Fine-Gauge Pointelle Summer Cardigan',
        modelGender: 'women',
        settingTitle: 'Portofino Harbor Balcony, Italy',
        primaryColor: '#B86B53',
        accentColor: '#FAF4EA',
        seasonBadge: 'SS27 WOMENSWEAR',
      }),
      technicalFabrication: {
        composition: '80% GOTS Certified Organic Cotton, 20% Mulberry Silk Filament',
        fabricWeaveOrKnit: '14GG Computerized Pointelle Drop-Stitch Rib',
        weightGsmOrGauge: '190 GSM (14GG Fine Gauge)',
        yarnCountOrFinish: '2/48 Nm worsted spun silk-cotton blend with silky cool-touch handfeel',
        certifications: ['GOTS Organic Cotton', 'OEKO-TEX Standard 100 Class 1', 'ZDHC MRSL Level 3'],
      },
      fitBlockAndSizing: {
        fitBlockName: 'EU Slim Cropped Knit Block (ARINA-EU-W04)',
        sizingScale: 'XS - XL (EU 34 - 42)',
        targetMeasurementsSample: 'Size M / EU 38: Half Chest 45cm, Body Length 50cm, Sleeve Length 60cm, Neck Drop 16cm',
        gradingRatioSummary: 'Chest grade: 4.0cm per size; Length grade: 1.0cm; Sleeve grade: 0.8cm',
      },
      keyDetailsAndConstruction: {
        seamAndStitchSpecs: 'Fine 14GG precision linking with matching silk-core yarn; 14-16 SPI linking throughout',
        necklineOrCollar: 'Tubular rib scooped crew neckline with fine cast-off rim',
        sleeveAndCuff: 'Elongated slim sleeves with 7cm 1x1 ribbed tubular cuffs',
        closureAndHardware: 'Seven genuine 12mm carved mother-of-pearl buttons along self-knit placket',
        hemsAndFinishing: 'Scalloped pointelle cast-off bottom hem with delicate edge detailing',
        testingAndQualityBenchmarks: [
          'Bursting strength > 290 kPa (ISO 13938-2)',
          'Dry and wet rub fastness: Grade 4-5',
          'Zero skin scratch index (100% skin contact comfort)',
        ],
      },
      aiImagePrompts: {
        cleanFlatSketchPrompt:
          'Technical flat garment sketch of a women’s fine-gauge pointelle ribbed knit cropped cardigan, front and back CAD sketch, clean vector line drawing on pure white background, showing delicate openwork pointelle texture, 7 mother-of-pearl buttons, and scalloped hem, fashion CAD tech pack --ar 3:4',
        editorialLifestylePrompt:
          'Editorial beauty and fashion portrait of a model wearing a terracotta pointelle knit buttoned cardigan, sitting at a sunlit harbor cafe in Portofino Italy, warm diffused coastal lighting, soft shadows, sharp focus on silky pointelle knit texture, Italian Harper’s Bazaar lookbook --ar 4:5',
      },
    },
  ],
};

// ----------------------------------------------------------------------
// Preset Repository for Global Markets
// ----------------------------------------------------------------------

export const PRESET_COLLECTIONS: Record<string, SixPageTrendPresentation> = {
  'SS27-Coastal-Essentials': SS27_COASTAL_ESSENTIALS,
  'Resort-Linen-Edit': RESORT_LINEN_EDIT,
  'UK-AW27-Ladies-Knitwear': UK_AW27_LADIES_KNITWEAR,
  'USA-SS28-Mens-Outerwear': {
    id: 'pres-usa-ss28-mn-out',
    metadata: {
      targetMarket: 'USA',
      season: 'SS28',
      division: "Men's",
      productCategory: 'Lightweight Technical Outerwear & Utility Windbreakers',
      deckTitle: 'Trans-Urban Velocity: Spring/Summer 2028 Men’s Outerwear',
      deckSubtitle: 'Commercial Technical Sourcing Proposal for North American Outdoor & Active Lifestyle Retailers',
      clientTargetProfile: 'US Retailers & Department Stores (Target All-in-Motion, Nordstrom, REI, GAP, Banana Republic)',
      companyName: 'Arina Global Sourcing Co.',
      factoryUnits: 'Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka',
      leadMerchandiser: 'Kazi Farhan, VP North America Accounts & Technical Sourcing',
      dateGenerated: '2026-11-10',
      confidentiality: 'Commercial Buyer Pitch & Production Sourcing Deck',
    },
    moodAndColorDirection: {
      macroeconomicDrivers:
        'US market demand for "Gorpcore" functional crossover styles remains elevated. Consumers demand PFC-free durable water repellency (C0 DWR), high breathability for humid summer rainstorms, and packability for hybrid urban-to-trail travel. Retailers prioritize compliance with California Prop 65 and PFAS phaseout bans, requiring full supply chain transparency.',
      consumerLifestyleShifts:
        '"Stealth Utility" and "Active Commute": Sleek minimal silhouettes with concealed zip pockets, laser-cut ventilation under arms, and ultra-matte mechanical stretch fabrics replacing crinkly noisy nylon. Neutral core palette accented with mineral desert hues.',
      fabricAndTextileDirections:
        '50D Recycled Ripstop Polyester with microporous breathable laminate (WP 8,000mm / MVP 5,000g/m²/24hr). PFC-Free C0 Bio-Based Water Repellent finish. Ultralight 90-135 GSM woven shells with 4-way mechanical stretch and quick-drying mesh interior linings.',
      colorStoryTitle: 'Pacific Ridge & Mojave Mineral Palette',
      palette: [
        {
          id: 'col-us-1',
          name: 'Mojave Dune Sand',
          pantoneCode: 'Pantone 14-1116 TCX',
          hexCode: '#D4B996',
          usageRole: 'Core Base',
          description: 'Sun-warmed desert neutral representing utility minimalism and light reflection for summer warmth.',
        },
        {
          id: 'col-us-2',
          name: 'Deep Sierra Spruce',
          pantoneCode: 'Pantone 19-5414 TCX',
          hexCode: '#2C4A43',
          usageRole: 'Core Base',
          description: 'Subtle high-altitude pine green providing commercial depth for technical jackets.',
        },
        {
          id: 'col-us-3',
          name: 'Pacific Deep Navy',
          pantoneCode: 'Pantone 19-4027 TCX',
          hexCode: '#1A2942',
          usageRole: 'Commercial Neutral',
          description: 'Timeless North American best-seller base for packable shells and everyday commuter windbreakers.',
        },
        {
          id: 'col-us-4',
          name: 'High-Desert Saffron',
          pantoneCode: 'Pantone 15-0955 TCX',
          hexCode: '#D8973C',
          usageRole: 'Seasonal Accent',
          description: 'Energetic safety accent for zipper pulls, bungee cords, and high-visibility interior storm flaps.',
        },
        {
          id: 'col-us-5',
          name: 'Glacier Stream Teal',
          pantoneCode: 'Pantone 17-4919 TCX',
          hexCode: '#3D7D86',
          usageRole: 'Seasonal Accent',
          description: 'Fresh aquatic mid-tone for colorblock shells and waterproof contrast pocket welts.',
        },
        {
          id: 'col-us-6',
          name: 'Volcanic Ash Charcoal',
          pantoneCode: 'Pantone 19-3905 TCX',
          hexCode: '#313338',
          usageRole: 'Commercial Neutral',
          description: 'Ultra-matte technical dark slate that anchors multi-color active collections.',
        },
      ],
    },
    commercialStyles: [
      {
        styleNumber: 'AGS-SS28-JK01',
        commercialName: 'Packable Ultralight Trail Windbreaker with Bungee Cinch',
        category: 'Technical Shell',
        silhouette: 'Regular Athletic Fit with Ergonomic Forward Shoulder & Drop Tail Hem',
        technicalFabrication: {
          composition: '100% Recycled 50D Ripstop Polyester with C0 DWR Finish',
          fabricWeaveOrKnit: 'Micro Diamond Ripstop Woven Shell',
          weightGsmOrGauge: '105 GSM Ultralight Woven',
          yarnCountOrFinish: '50D/72F microfilament yarn with PFC-Free Bio-DWR water beading finish',
          certifications: ['GRS Recycled Claim Standard', 'OEKO-TEX Standard 100', 'PFAS-Free Tested'],
        },
        fitBlockAndSizing: {
          fitBlockName: 'US Men’s Active Shell Block (ARINA-US-M01)',
          sizingScale: 'S - XXL (US 38 - 48 chest / Dual-sizing compatible)',
          targetMeasurementsSample: 'Size L / US 42: Half Chest 61cm, Center Back Length 76cm, Sleeve Length 90cm from CB',
          gradingRatioSummary: 'Chest grade: 5.0cm; Back length grade: 1.5cm; Sleeve grade: 1.2cm',
        },
        keyDetailsAndConstruction: {
          seamAndStitchSpecs: 'Clean finished 5-thread overlock with 1/4" single-needle topstitch (10-11 SPI); bound interior seams',
          necklineOrCollar: 'Fitted 3-piece ergonomic storm hood with concealed Cohaesive cord lock toggles at front rim',
          sleeveAndCuff: 'Semi-elasticated cuffs with laminated adjustable hook-and-loop rubberized pull-tabs',
          closureAndHardware: 'YKK #5 Aquaguard matte reverse-coil water-repellent zipper with chin guard flap',
          hemsAndFinishing: 'Internal chest pocket that functions as a self-stowing reversible travel pouch with elastic carry loop',
          testingAndQualityBenchmarks: [
            'AATCC 22 Water Repellency Spray Rating: 90 initial / 80 after 20 washes',
            'ASTM D737 Air Permeability: < 5.0 CFM (Windproof verified)',
            'CPSIA and California Prop 65 lead & phthalate clearance verified',
          ],
        },
        aiImagePrompts: {
          cleanFlatSketchPrompt:
            'Technical flat garment sketch of a men’s ultralight packable hooded windbreaker jacket, front and rear CAD spec drawing, pure white background, crisp black vector lines with seam callouts, showing YKK waterproof front zip, ergonomic 3-piece hood, and concealed chest pocket, professional sportswear design spec --ar 3:4',
          editorialLifestylePrompt:
            'Editorial lifestyle outdoor campaign photograph of an athletic American man wearing an ultralight sand and teal technical windbreaker, hiking along a scenic Pacific Northwest coastal trail during a morning drizzle, crisp moody outdoor lighting, 50mm f/1.8 lens, high-end Patagonia and Arc’teryx commercial lookbook aesthetic --ar 4:5',
        },
      },
      {
        styleNumber: 'AGS-SS28-JK02',
        commercialName: 'Commuter Modular Hybrid Overshirt with Laser Eyelets',
        category: 'Urban Utility Woven',
        silhouette: 'Modern Boxy Field Shacket with Dual Chest Bellows Pockets',
        technicalFabrication: {
          composition: '88% Recycled Nylon, 12% Spandex 4-Way Mechanical Stretch',
          fabricWeaveOrKnit: 'Dobby Weave Technical Stretch Canvas',
          weightGsmOrGauge: '145 GSM Lightweight Performance Stretch',
          yarnCountOrFinish: 'Peached matte finish with quick-dry moisture management and UPF 50+ mineral dip',
          certifications: ['Bluesign Approved Fabric', 'UPF 50+ UV Standard 801', 'WRAP Gold Facility'],
        },
        fitBlockAndSizing: {
          fitBlockName: 'US Men’s Overshirt Block (ARINA-US-M02)',
          sizingScale: 'S - XXL (US 38 - 48)',
          targetMeasurementsSample: 'Size L / US 42: Half Chest 59cm, Body Length 74cm, Across Shoulder 49cm',
          gradingRatioSummary: 'Chest grade: 4.5cm per size; Length grade: 1.2cm; Shoulder grade: 1.0cm',
        },
        keyDetailsAndConstruction: {
          seamAndStitchSpecs: 'Flat-felled side seams and double-needle 1/4" edge stitching with 11 SPI high-tenacity thread',
          necklineOrCollar: 'Clean spread collar with interior bonded interlining for roll stability',
          sleeveAndCuff: 'Articulated 2-piece set-in sleeve with barrel snap cuffs and laser-drilled underarm breathability holes',
          closureAndHardware: 'Matte black low-profile spring snap buttons with embossed rubber rim',
          hemsAndFinishing: 'Straight split side hem with contrast bartacks and concealed zippered side-seam passport welt',
          testingAndQualityBenchmarks: [
            'AATCC 195 Liquid Moisture Management: Overall Moisture Management Capability (OMMC) > 0.8',
            'ISO 13934-1 Tensile Strength > 600 Newtons',
            'Colorfastness to perspiration: Grade 4-5 (AATCC 15)',
          ],
        },
        aiImagePrompts: {
          cleanFlatSketchPrompt:
            'Technical CAD flat sketch of a men’s technical stretch overshirt shacket, front and back flatlay, clean black vector lines on white background, showing snap front placket, dual magnetic chest pockets, laser cut underarm ventilation holes, and spread collar, industrial apparel CAD spec --ar 3:4',
          editorialLifestylePrompt:
            'Editorial commercial photography of a stylish modern man wearing a charcoal technical stretch shacket over a white t-shirt, walking through downtown Seattle with architecture in background, golden evening sunlight, shot on Sony A7R V with 85mm f/1.4 lens, clean premium urban commuter lifestyle aesthetic --ar 4:5',
        },
      },
      {
        styleNumber: 'AGS-SS28-JK03',
        commercialName: 'Zoned Softshell Active Vest with Mesh Venting',
        category: 'Performance Vest',
        silhouette: 'Sleeveless Ergonomic Vest with High Stand Collar and Elastic Armholes',
        technicalFabrication: {
          composition: 'Front: 100% Recycled Poly 2-Layer Softshell; Back: 90% Poly / 10% Elastane Laser Mesh',
          fabricWeaveOrKnit: 'Body Mapped Hybrid Weave and Power Mesh',
          weightGsmOrGauge: '175 GSM (Zoned Construction)',
          yarnCountOrFinish: 'Windproof front membrane (WP 5,000mm) with high-output moisture-wicking back mesh panel',
          certifications: ['OEKO-TEX Standard 100 Class 1', 'Global Recycled Standard (GRS)'],
        },
        fitBlockAndSizing: {
          fitBlockName: 'US Men’s Active Vest Block (ARINA-US-M03)',
          sizingScale: 'S - XXL (US 38 - 48)',
          targetMeasurementsSample: 'Size L / US 42: Half Chest 57cm, Front Length 70cm, Back Length 73cm',
          gradingRatioSummary: 'Chest grade: 4.5cm per size; Front length grade: 1.0cm; Back length grade: 1.2cm',
        },
        keyDetailsAndConstruction: {
          seamAndStitchSpecs: '4-needle flatlock seams on flex zones; stretch elastic binding on armholes and hem',
          necklineOrCollar: 'High stand collar with brushed tricot lining for chin comfort',
          sleeveAndCuff: 'Sleeveless with Lycra-bound armholes preventing chafe during running or cycling',
          closureAndHardware: 'Two-way reverse coil center front zipper with reflective cord puller',
          hemsAndFinishing: 'Reflective 3M Scotchlite graphic heat-transfer bar along rear lumbar hem for twilight visibility',
          testingAndQualityBenchmarks: [
            'AATCC 76 Surface Electrical Resistivity (Anti-static rating compliant)',
            'Reflective tape wash durability: 30 cycles at 40°C without peeling',
            'ISO 105-C06 Colorfastness to domestic laundering: Grade 4-5',
          ],
        },
        aiImagePrompts: {
          cleanFlatSketchPrompt:
            'Technical flat fashion sketch of a men’s athletic running vest, front and rear CAD spec, clean black lines on pure white background, showing stand collar, 2-way front zip, zip chest pocket, and rear perforated mesh panel, clean sportswear CAD design drawing --ar 3:4',
          editorialLifestylePrompt:
            'Commercial activewear campaign photo of a male runner wearing a spruce green technical performance vest, jogging along a mountain lake trail at sunrise, cinematic backlighting with lens flare, dynamic motion blur on background, commercial Nike / On Running marketing aesthetic --ar 4:5',
        },
      },
      {
        styleNumber: 'AGS-SS28-JK04',
        commercialName: 'Anorak Half-Zip Shell with Kangaroo Cargo Pocket',
        category: 'Heritage Sport Shell',
        silhouette: 'Relaxed Retro Sport Pullover Anorak with Half-Zip and Center Bellows Pouch',
        technicalFabrication: {
          composition: '100% Recycled Taslan Nylon with Dry-Touch Crinkle Finish',
          fabricWeaveOrKnit: 'Heavy-Duty 70D Taslan Plain Weave',
          weightGsmOrGauge: '130 GSM Tactile Crinkle Woven',
          yarnCountOrFinish: 'Air-textured Taslan yarn with durable water repellent (C0 DWR) and vintage washed aesthetic',
          certifications: ['GRS Recycled Standard', 'OEKO-TEX Step', 'Accord / RSC Cleared Facility'],
        },
        fitBlockAndSizing: {
          fitBlockName: 'US Men’s Anorak Block (ARINA-US-M04)',
          sizingScale: 'S - XXL (US 38 - 48)',
          targetMeasurementsSample: 'Size L / US 42: Half Chest 63cm, Body Length 75cm, Sleeve Length 89cm from CB',
          gradingRatioSummary: 'Chest grade: 5.0cm per size; Length grade: 1.5cm; Sleeve grade: 1.0cm',
        },
        keyDetailsAndConstruction: {
          seamAndStitchSpecs: 'Double topstitched seams throughout with 10 SPI high-durability bonded thread',
          necklineOrCollar: 'Half-zip funnel neck with 3-piece drawstring hood and contrast rubber cord tips',
          sleeveAndCuff: 'Set-in sleeves with encased 1.5" elastic cuffs',
          closureAndHardware: 'Vislon #5 contrasting molded plastic zipper with chunky ergonomic zip puller',
          hemsAndFinishing: 'Large center-front kangaroo cargo pocket with hook-and-loop flap and dual side zip handwarmer welts',
          testingAndQualityBenchmarks: [
            'Tear strength > 550 N (ASTM D1424 Elmendorf Tear)',
            'Seam slippage resistance > 200 N (ASTM D434)',
            'Zip cycle durability > 1,500 opens/closes without tooth distortion',
          ],
        },
        aiImagePrompts: {
          cleanFlatSketchPrompt:
            'Technical flat garment sketch of a men’s half-zip retro anorak jacket, front and rear views, clean CAD line drawing on pure white background, showing center kangaroo flap pocket, half-zip neck, hood drawcords, and elastic cuffs, clean technical sportswear flatlay CAD spec --ar 3:4',
          editorialLifestylePrompt:
            'Editorial streetwear fashion photography of an urban male model wearing a color-blocked sand and navy taslan anorak jacket, sitting on steps in Brooklyn New York, relaxed confident pose, cool overcast urban aesthetic, 50mm f/1.4 lens, contemporary street-style editorial lookbook --ar 4:5',
        },
      },
    ],
  },
  'Europe-AW27-Kids-Outerwear': {
    id: 'pres-eu-aw27-kd-play',
    metadata: {
      targetMarket: 'Europe',
      season: 'AW27',
      division: 'Kids',
      productCategory: 'Thermal Playwear, Padded Snowsuits & Eco Fleeces',
      deckTitle: 'Nordic Explorer: Autumn/Winter 2027 Children’s Sustainable Playwear',
      deckSubtitle: 'European Standard Safety & Thermal Outerwear Sourcing Matrix for Nordic & Continental Brands',
      clientTargetProfile: 'European Childrenswear Brands & Retailers (H&M Kids, Zara Kids, Lindex, Reima, Name It)',
      companyName: 'Arina Global Sourcing Co.',
      factoryUnits: 'Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka',
      leadMerchandiser: 'Sultana Begum, Head of European Childrenswear Compliance & Merchandising',
      dateGenerated: '2026-11-10',
      confidentiality: 'Strictly Confidential · Childrenswear Safety Compliant (EN 14682) Pitch Deck',
    },
    moodAndColorDirection: {
      macroeconomicDrivers:
        'European parents demand non-toxic circularity and longevity (hand-me-down multi-child durability). Strict adherence to EN 14682 child safety laws (zero free-hanging drawstrings around head and neck, no small detachable choke-hazard parts) and OEKO-TEX Standard 100 Class 1 (Baby / Child sensitive skin safety) is mandatory. European brands prioritize PFC-free waterproofing (Bionic Finish Eco) and recycled poly wadding.',
      consumerLifestyleShifts:
        '"Outdoor Forest Kindergarten Culture": Active play in mud, rain, and snow requires reinforced Cordura knee and seat abrasion patches, high visibility 360-degree reflective piping, and easy-clean wipeable dirt repellent coatings. Cheerful Scandinavian nature-inspired color palette.',
      fabricAndTextileDirections:
        '100% Recycled Oxford Polyester shell with Bionic-Finish Eco (WP 10,000mm / Breathability 8,000 g/m²/24h). 160 GSM Sorona bio-polymer thermal padding. Anti-pill bonded sherpa fleece lining inside collars and hoods. All dyes certified zero heavy metals and zero phthalates.',
      colorStoryTitle: 'Nordic Forest & Winter Berry Palette',
      palette: [
        {
          id: 'col-kd-1',
          name: 'Arctic Lingonberry',
          pantoneCode: 'Pantone 18-1651 TCX',
          hexCode: '#B93A4B',
          usageRole: 'Seasonal Accent',
          description: 'Vibrant child-friendly winter berry red offering high contrast visibility against grey winter skies.',
        },
        {
          id: 'col-kd-2',
          name: 'Nordic Birch Bark',
          pantoneCode: 'Pantone 13-0905 TCX',
          hexCode: '#E0D8CB',
          usageRole: 'Core Base',
          description: 'Warm sandy neutral base for cozy sherpa fleece inserts and reflective contrast trims.',
        },
        {
          id: 'col-kd-3',
          name: 'Midnight Fjord Blue',
          pantoneCode: 'Pantone 19-4030 TCX',
          hexCode: '#22384F',
          usageRole: 'Commercial Neutral',
          description: 'Hard-wearing dark soil-masking navy for trousers, snow pants, and puddle suits.',
        },
        {
          id: 'col-kd-4',
          name: 'Moss Lichen Green',
          pantoneCode: 'Pantone 17-0220 TCX',
          hexCode: '#738C5E',
          usageRole: 'Core Base',
          description: 'Playful earthy green connecting kids with natural forest adventure themes.',
        },
        {
          id: 'col-kd-5',
          name: 'Sunbeam Amber Glow',
          pantoneCode: 'Pantone 14-0848 TCX',
          hexCode: '#F3BE48',
          usageRole: 'Highlight Trim',
          description: 'Cheerful warm yellow used for hood linings, pullers, and high-visibility storm badges.',
        },
        {
          id: 'col-kd-6',
          name: 'Glacier Stream Slate',
          pantoneCode: 'Pantone 16-4411 TCX',
          hexCode: '#7C93A3',
          usageRole: 'Seasonal Accent',
          description: 'Cool Scandinavian blue-grey that bridges unisex collections effortlessly.',
        },
      ],
    },
    commercialStyles: [
      {
        styleNumber: 'AGS-AW27-KD01',
        commercialName: 'All-Weather Waterproof Padded Winter Parka',
        category: 'Heavyweight Winter Parka',
        silhouette: 'Insulated Mid-Thigh Parka with Detachable Faux-Fur Hood and Extended Back Scoop',
        technicalFabrication: {
          composition: 'Shell: 100% Recycled Poly Oxford; Padding: 160 GSM Sorona Eco-Wadding; Lining: Microfleece',
          fabricWeaveOrKnit: 'High-Density 300D Recycled Oxford Weave with TPU Membrane',
          weightGsmOrGauge: '185 GSM Shell + 160 GSM Padding (WP 10,000mm / MVP 8,000g/m²)',
          yarnCountOrFinish: 'Bionic-Finish ECO water beading treatment; fully taped waterproof seams',
          certifications: ['OEKO-TEX Standard 100 Class 1', 'EN 14682 Safety Certified', 'Bluesign Certified Shell'],
        },
        fitBlockAndSizing: {
          fitBlockName: 'EU Kids Outerwear Block (ARINA-EU-K01)',
          sizingScale: '2Y - 8Y (92cm - 128cm height) & 9Y - 14Y (134cm - 164cm height)',
          targetMeasurementsSample: 'Size 4Y / 104cm: Half Chest 41cm, Center Back Length 52cm, Raglan Sleeve 45cm',
          gradingRatioSummary: 'Chest grade: 2.0cm per year size; Back length grade: 3.0cm; Sleeve grade: 2.5cm',
        },
        keyDetailsAndConstruction: {
          seamAndStitchSpecs: 'Fully taped seams with 20mm TPU heat-seal tape; zero cold-spots quilting baffle; 10 SPI safety stitching',
          necklineOrCollar: 'Fleece-lined stand collar with detachable safety snap-off hood (no snag hazard)',
          sleeveAndCuff: 'Encased soft ribbed internal storm cuffs with mitten-clip anchor loops',
          closureAndHardware: 'YKK #5 chunky nylon coil zip with double storm flap and child-friendly soft rubber puller',
          hemsAndFinishing: 'Internal elasticated snow skirt with non-slip silicone grip; 3M Scotchlite 360-degree reflective tape',
          testingAndQualityBenchmarks: [
            'EN 14682: Safety of children\'s clothing - Cords and drawstrings (Zero cord compliance)',
            'EN 71-3 Migration of certain elements (Heavy metals non-detectable)',
            'Thermal insulation testing to -20°C ambient play rating',
          ],
        },
        aiImagePrompts: {
          cleanFlatSketchPrompt:
            'Technical flat garment sketch of a kids winter parka with detachable snap-off hood, front and rear CAD spec on pure white background, crisp black vector lines showing dual cargo pockets, reflective safety bars, storm flap, and fleece collar lining, compliant childrenswear fashion CAD drawing --ar 3:4',
          editorialLifestylePrompt:
            'Editorial commercial photography of two happy Scandinavian children wearing bright berry red and navy padded winter parkas playing in snow among pine trees, soft natural winter sunlight, medium format camera, authentic joyful candid moment, high-end European childrenswear catalog aesthetic --ar 4:5',
        },
      },
      {
        styleNumber: 'AGS-AW27-KD02',
        commercialName: 'Reinforced Thermal Mud-Proof Dungaree Snow Pant',
        category: 'Thermal Salopette',
        silhouette: 'High-Chest Bib Trousers with Adjustable Elastic Braces & Foot Stirrups',
        technicalFabrication: {
          composition: '100% Recycled Oxford Polyester with Cordura 500D Knee & Seat Abrasion Panels',
          fabricWeaveOrKnit: 'Heavy-Duty Waterproof Oxford with Bio-Laminate Backing',
          weightGsmOrGauge: '210 GSM Shell + 120 GSM Thermal Fiberfill (WP 12,000mm)',
          yarnCountOrFinish: 'Super-durable dirt-wipeable fluorocarbon-free coating with sealed seam construction',
          certifications: ['OEKO-TEX Class 1', 'Cordura Fabric Certified', 'Accord Structural Clearance'],
        },
        fitBlockAndSizing: {
          fitBlockName: 'EU Kids Salopette Block (ARINA-EU-K02)',
          sizingScale: '2Y - 8Y (92cm - 128cm)',
          targetMeasurementsSample: 'Size 4Y / 104cm: Half Waist Relaxed 33cm, Inseam Length 42cm, Bib Height 28cm',
          gradingRatioSummary: 'Waist grade: 1.5cm; Inseam grade: 4.0cm per height step',
        },
        keyDetailsAndConstruction: {
          seamAndStitchSpecs: 'Triple-needle heavy reinforcement on crotch seam; fully taped waterproofing throughout',
          necklineOrCollar: 'High chest bib panel with internal elasticated waist adjustment sliders',
          sleeveAndCuff: 'Lower leg opening with snow gaiter, anti-slip silicone elastic, and durable silicone foot stirrups',
          closureAndHardware: 'Heavy-duty front zip with child-safe pull tab; YKK plastic quick-release buckles on shoulder straps',
          hemsAndFinishing: 'Reinforced 500D scuff-guards around inner ankles to prevent boot abrasion',
          testingAndQualityBenchmarks: [
            'Martindale Abrasion Test on knee patches > 50,000 rubs (ISO 12947-2)',
            'Hydrostatic head pressure > 12,000 mm after 10 washes',
            'EN 14682 zero drawstring safety verification',
          ],
        },
        aiImagePrompts: {
          cleanFlatSketchPrompt:
            'Technical flat garment sketch of children’s bib snow pants dungarees, front and rear CAD spec on white background, black vector lines showing reinforced knee patches, adjustable elastic braces, front zip, and ankle snow gaiters with stirrups, technical kids fashion CAD drawing --ar 3:4',
          editorialLifestylePrompt:
            'Commercial catalog photograph of an active preschooler in navy reinforced waterproof salopettes and bright yellow rain boots splashing in a muddy puddle, joyful dynamic action shot, soft overcast Scandinavian outdoor light, 85mm lens, high-end childrenswear commercial --ar 4:5',
        },
      },
      {
        styleNumber: 'AGS-AW27-KD03',
        commercialName: 'Colorblock Recycled High-Loft Sherpa Fleece Zip Jacket',
        category: 'Thermal Midlayer',
        silhouette: 'Relaxed Full-Zip Fleece Jacket with Contrast Woven Chest Pocket and Raglan Sleeves',
        technicalFabrication: {
          composition: '100% Recycled Polyester High-Loft Sherpa Fleece; Contrast: 100% Recycled Nylon Taslan',
          fabricWeaveOrKnit: 'Double-Sided Plush Teddy Sherpa Fleece with Anti-Pill Shearling Face',
          weightGsmOrGauge: '320 GSM High-Loft Thermal Fleece',
          yarnCountOrFinish: 'Non-shedding circular knit fleece with brushed interior and non-toxic reactive dyes',
          certifications: ['GRS Recycled Standard', 'OEKO-TEX Standard 100 Class 1 (Non-Toxic)'],
        },
        fitBlockAndSizing: {
          fitBlockName: 'EU Kids Fleece Block (ARINA-EU-K03)',
          sizingScale: '2Y - 12Y (92cm - 152cm)',
          targetMeasurementsSample: 'Size 4Y / 104cm: Half Chest 38cm, Center Back Length 44cm, Sleeve Length 42cm',
          gradingRatioSummary: 'Chest grade: 2.0cm; Length grade: 2.5cm; Sleeve grade: 2.5cm',
        },
        keyDetailsAndConstruction: {
          seamAndStitchSpecs: 'Flatlock 4-needle 6-thread anti-chafe stretch stitching throughout; soft binding on all edges',
          necklineOrCollar: 'Stand-up cozy chimney collar with soft jersey chin guard over zipper top',
          sleeveAndCuff: 'Raglan sleeves for zero shoulder restriction during active play; Lycra-bound cuffs',
          closureAndHardware: 'Smooth-glide YKK Vislon center zip with fabric tab puller (tested for child swallow safety)',
          hemsAndFinishing: 'Contrast taslan zippered chest pocket with interior woven name/phone write-on label for nursery tracking',
          testingAndQualityBenchmarks: [
            'CPSC 16 CFR Part 1610 Standard for the Flammability of Clothing Textiles: Class 1 Normal Flammability',
            'Fiber shed testing: Zero loose fluff inhalation hazard',
            'Colorfastness to saliva and perspiration (DIN 53160-1/2 compliant)',
          ],
        },
        aiImagePrompts: {
          cleanFlatSketchPrompt:
            'Technical flat garment sketch of a kids plush sherpa fleece jacket, colorblocked with contrast nylon chest pocket, front and rear CAD spec on white background, black vector lines showing stand collar, raglan sleeves, lycra binding, and zipper chin guard, clean childrenswear CAD drawing --ar 3:4',
          editorialLifestylePrompt:
            'Editorial lifestyle photograph of a 5-year-old European child in a cozy colorblocked cream and forest green sherpa teddy fleece jacket holding a wooden toy outdoors in Autumn park, warm golden sunlight, bokeh trees background, soft joyful expression, 50mm f/1.4 lens --ar 4:5',
        },
      },
      {
        styleNumber: 'AGS-AW27-KD04',
        commercialName: 'Cozy Organic Ribbed Thermal Base-Layer Set',
        category: 'Next-to-Skin Thermal Set',
        silhouette: 'Fitted 2-Piece Crew Top and Leggings with Flat Elastic Waistband & Deep Ankle Cuffs',
        technicalFabrication: {
          composition: '95% GOTS Organic Combed Cotton, 5% Roica V550 Degradable Elastane 2x2 Rib',
          fabricWeaveOrKnit: '2x2 Engineered Thermal Rib Knit with Brushed Interior Peach Hand',
          weightGsmOrGauge: '240 GSM Medium-Weight Thermal Rib',
          yarnCountOrFinish: 'Combed ring-spun organic yarns with low-salt sustainable reactive dyeing',
          certifications: ['GOTS Certified Organic', 'Cradle to Cradle Material Health', 'OEKO-TEX Class 1'],
        },
        fitBlockAndSizing: {
          fitBlockName: 'EU Kids Baselayer Block (ARINA-EU-K04)',
          sizingScale: '2Y - 10Y (92cm - 140cm)',
          targetMeasurementsSample: 'Size 4Y / 104cm Top: Half Chest 30cm, Length 42cm; Legging: Half Waist 23cm, Inseam 41cm',
          gradingRatioSummary: 'Top chest grade: 1.5cm; Length grade: 2.0cm; Legging inseam grade: 3.5cm',
        },
        keyDetailsAndConstruction: {
          seamAndStitchSpecs: 'Super-soft flatlock 4-needle seams that lay 100% flat against sensitive toddler skin',
          necklineOrCollar: 'Overlapped envelope neck opening on 2Y-3Y sizes; bound crew rib on 4Y+ sizes',
          sleeveAndCuff: 'Extra-long 2x2 rib cuffs that can be folded or extended for multi-season growth adjustment',
          closureAndHardware: 'Pull-on set; encased soft microfiber elastic waistband that never twists or pinches',
          hemsAndFinishing: 'Tagless printed heat-transfer care labels inside neck and waistband for sensory comfort',
          testingAndQualityBenchmarks: [
            'OEKO-TEX Standard 100 Class 1 baby safe (pH value skin neutral 5.5 - 7.0)',
            'Dimensional stability after washing: Max 4% in 2x2 rib structure',
            'Zero toxic softeners or formaldehyde treatments',
          ],
        },
        aiImagePrompts: {
          cleanFlatSketchPrompt:
            'Technical flat garment sketch of a children’s 2-piece thermal rib pajama base layer set, showing long sleeve crewneck top and leggings, front and back CAD spec on pure white background, clean vector lines with flatlock seam details and extended ribbed cuffs, clean fashion CAD drawing --ar 3:4',
          editorialLifestylePrompt:
            'Editorial lifestyle photograph of a child in a cozy ribbed mustard yellow organic thermal base layer set reading a picture book inside a cozy Nordic timber cabin, soft morning window light, warm Hygge atmosphere, medium format camera, natural authentic parenting and childrenswear campaign --ar 4:5',
        },
      },
    ],
  },
};

class TrendPresentationService {
  /**
   * Retrieves the active 6-page presentation or returns a curated default
   */
  public getActivePresentation(): SixPageTrendPresentation {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        return JSON.parse(data) as SixPageTrendPresentation;
      }
    } catch {
      // fallback
    }
    return SS27_COASTAL_ESSENTIALS;
  }

  public savePresentation(presentation: SixPageTrendPresentation): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(presentation));
    } catch (err) {
      console.warn('Failed to save presentation to storage:', err);
    }
  }

  /**
   * Get matching preset or generate default presentation
   */
  public getPreset(targetMarket: TargetMarketRegion, season: PresentationSeason, division: TargetDivision): SixPageTrendPresentation {
    const key1 = `${targetMarket}-${season}-${division}-Knitwear`;
    const key2 = `${targetMarket}-${season}-${division}-Outerwear`;
    const key3 = `${targetMarket}-${season}-${division}`;

    for (const [k, v] of Object.entries(PRESET_COLLECTIONS)) {
      if (k.startsWith(`${targetMarket}-${season}-${division}`)) {
        return v;
      }
      if (v.metadata.targetMarket === targetMarket && v.metadata.season === season && v.metadata.division === division) {
        return v;
      }
    }

    // Adapt the closest preset
    const base = { ...UK_AW27_LADIES_KNITWEAR };
    base.id = `pres-${targetMarket.toLowerCase()}-${season.toLowerCase()}-${division.toLowerCase()}`;
    base.metadata = {
      ...base.metadata,
      targetMarket,
      season,
      division,
      deckTitle: `${season} ${division} Strategic Sourcing Collection · ${targetMarket}`,
      deckSubtitle: `Commercial Merchandising Proposal by Arina Global Sourcing Co. for ${targetMarket} Retail Partners`,
    };
    return base;
  }

  /**
   * Call server Gemini AI to generate customized 6-page presentation
   */
  public async generateWithAi(params: {
    targetMarket: TargetMarketRegion;
    season: PresentationSeason;
    division: TargetDivision;
    productCategory: string;
  }): Promise<{ success: boolean; data?: SixPageTrendPresentation; error?: string; retryAfterSeconds?: number }> {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const customKey = getSessionSecret('secure_gemini_api_key');
        if (customKey && customKey.trim()) {
          headers['x-gemini-api-key'] = customKey.trim();
        }
      } catch {}

      const res = await fetch('/api/gemini/trend-presentation', {
        method: 'POST',
        headers,
        body: JSON.stringify(params),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        return {
          success: false,
          error: json.message || `AI Generation failed (HTTP ${res.status})`,
          retryAfterSeconds: json.retryAfterSeconds,
        };
      }

      const presentation: SixPageTrendPresentation = json.data;
      this.savePresentation(presentation);
      return { success: true, data: presentation };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Network connection to server failed',
      };
    }
  }
}

export const trendPresentationService = new TrendPresentationService();
