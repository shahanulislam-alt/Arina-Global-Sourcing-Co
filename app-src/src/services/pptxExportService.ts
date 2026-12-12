import PptxGenJS from 'pptxgenjs';
import { SixPageTrendPresentation, CommercialStyleSpec } from '../types';
import { BuyerProductSlideData } from '../data/productSlidesData';
import { BuyerPresentationDeck } from './buyerTrendPresentationService';
import {
  ExtendedBuyerPresentationDeck,
  buildEditorialSlideList,
} from './editorialDeckService';

export async function exportPresentationToPPTX(
  presentation: SixPageTrendPresentation,
  options?: {
    orientation?: '16:9 Widescreen' | 'A4 Landscape';
    filename?: string;
  }
): Promise<void> {
  const pptx = new PptxGenJS();

  const isA4 = (options?.orientation || presentation.metadata.presentationSize) === 'A4 Landscape';
  if (isA4) {
    pptx.defineLayout({ name: 'A4_LANDSCAPE', width: 11.69, height: 8.27 });
    pptx.layout = 'A4_LANDSCAPE';
  } else {
    pptx.layout = 'LAYOUT_16x9'; // 10 x 5.625 inches
  }

  const { metadata, moodAndColorDirection, commercialStyles, trendResearch, commercialTermsEstimate } =
    presentation;

  const navy = '0F1C3F';
  const teal = '0D9488';
  const slateDark = '1E293B';
  const slateMuted = '64748B';
  const slateLight = 'F1F5F9';
  const borderGray = 'CBD5E1';
  const white = 'FFFFFF';

  // -------------------------------------------------------------
  // SLIDE 1: COVER
  // -------------------------------------------------------------
  const slide1 = pptx.addSlide();
  slide1.background = { color: '0A1128' };

  // Decorative top accent line
  slide1.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: '100%',
    h: 0.15,
    fill: { color: teal },
    line: { color: teal, width: 0 },
  });

  // Company Brand Header
  slide1.addText('ARINA GLOBAL SOURCING CO.', {
    x: 0.8,
    y: 0.6,
    w: 8.4,
    h: 0.4,
    fontSize: 14,
    bold: true,
    color: teal,
    fontFace: 'Arial',
  });

  slide1.addText('MANUFACTURING UNITS: ASHULIA & GAZIPUR • BGMEA #4821 • DEPZ DHAKA', {
    x: 0.8,
    y: 0.95,
    w: 8.4,
    h: 0.3,
    fontSize: 9,
    color: '94A3B8',
    fontFace: 'Arial',
  });

  // Main Titles
  const seasonBadge = metadata.seasonBadge || metadata.season || 'SS28';
  const marketBadge = metadata.targetMarket || 'UK & EU';
  const divisionBadge = metadata.division || 'Collection';

  slide1.addText(`${seasonBadge} • ${marketBadge} MARKET • ${divisionBadge.toUpperCase()}`, {
    x: 0.8,
    y: 1.8,
    w: 8.4,
    h: 0.35,
    fontSize: 11,
    bold: true,
    color: '38BDF8',
    fontFace: 'Arial',
  });

  slide1.addText(metadata.deckTitle || `${metadata.season} Commercial Apparel Proposal`, {
    x: 0.8,
    y: 2.15,
    w: 8.4,
    h: 0.9,
    fontSize: 26,
    bold: true,
    color: white,
    fontFace: 'Arial',
  });

  slide1.addText(
    metadata.deckSubtitle ||
      'Executive Buyer Presentation: Trend Intelligence, Original CAD Concepts & Technical Specifications',
    {
      x: 0.8,
      y: 3.05,
      w: 8.4,
      h: 0.5,
      fontSize: 12,
      color: 'CBD5E1',
      fontFace: 'Arial',
    }
  );

  // Metadata Card at bottom
  slide1.addShape(pptx.ShapeType.roundRect, {
    x: 0.8,
    y: 3.8,
    w: 8.4,
    h: 1.1,
    rectRadius: 0.08,
    fill: { color: '132247' },
    line: { color: '203A70', width: 1 },
  });

  const buyerName = metadata.buyerName ? `Target Buyer: ${metadata.buyerName}` : 'Confidential Retail Buyer Pitch';
  slide1.addText(buyerName, {
    x: 1.1,
    y: 3.95,
    w: 4.0,
    h: 0.3,
    fontSize: 10,
    bold: true,
    color: white,
    fontFace: 'Arial',
  });

  slide1.addText(`Category: ${metadata.productCategory || 'Apparel Sourcing'}`, {
    x: 1.1,
    y: 4.25,
    w: 4.0,
    h: 0.3,
    fontSize: 9,
    color: '94A3B8',
    fontFace: 'Arial',
  });

  slide1.addText(`Date: ${metadata.dateGenerated || new Date().toISOString().split('T')[0]}`, {
    x: 5.3,
    y: 3.95,
    w: 3.6,
    h: 0.3,
    fontSize: 9,
    color: 'CBD5E1',
    fontFace: 'Arial',
  });

  slide1.addText('Legal: 100% Original IP · Commercial Concept Clearance', {
    x: 5.3,
    y: 4.25,
    w: 3.6,
    h: 0.3,
    fontSize: 9,
    color: '38BDF8',
    fontFace: 'Arial',
  });

  // Footer Disclaimer
  slide1.addText(
    'CONFIDENTIAL PROPOSAL FOR AUTHORIZED BUYER REVIEW ONLY • ARINA GLOBAL SOURCING CO. BANGLADESH',
    {
      x: 0.8,
      y: 5.1,
      w: 8.4,
      h: 0.25,
      fontSize: 7.5,
      color: '64748B',
      fontFace: 'Arial',
      align: 'center',
    }
  );

  // -------------------------------------------------------------
  // SLIDE 2: TREND INTELLIGENCE & TRACEABLE SOURCES
  // -------------------------------------------------------------
  const slide2 = pptx.addSlide();
  slide2.background = { color: 'F8FAFC' };

  // Top header bar
  slide2.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: '100%',
    h: 0.8,
    fill: { color: navy },
    line: { color: navy, width: 0 },
  });

  slide2.addText('TREND INTELLIGENCE & TRACEABLE SOURCES', {
    x: 0.6,
    y: 0.15,
    w: 6.0,
    h: 0.3,
    fontSize: 14,
    bold: true,
    color: white,
    fontFace: 'Arial',
  });

  const asOf = trendResearch?.asOfDate || new Date().toISOString().split('T')[0];
  const hypothesisLabel = trendResearch?.isDeskHypothesis
    ? 'Desk Hypothesis (Validation Pending)'
    : 'Verified Trade Assortments';

  slide2.addText(`As of ${asOf} • ${hypothesisLabel} • Target Market: ${metadata.targetMarket}`, {
    x: 0.6,
    y: 0.45,
    w: 8.8,
    h: 0.25,
    fontSize: 9,
    color: '94A3B8',
    fontFace: 'Arial',
  });

  // Theme Title Box
  const themeTitle = trendResearch?.themeTitle || moodAndColorDirection.colorStoryTitle || 'Contemporary Direction';
  slide2.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 0.95,
    w: 8.8,
    h: 0.6,
    rectRadius: 0.05,
    fill: { color: 'EFF6FF' },
    line: { color: 'BFDBFE', width: 1 },
  });
  slide2.addText(`Theme: ${themeTitle}`, {
    x: 0.8,
    y: 1.05,
    w: 8.4,
    h: 0.4,
    fontSize: 11,
    bold: true,
    color: '1E3A8A',
    fontFace: 'Arial',
  });

  // Macro Drivers & Lifestyle 2-column block
  slide2.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 1.65,
    w: 4.3,
    h: 1.4,
    fill: { color: white },
    line: { color: borderGray, width: 1 },
  });
  slide2.addText('Macroeconomic & Sourcing Drivers', {
    x: 0.8,
    y: 1.75,
    w: 3.9,
    h: 0.25,
    fontSize: 9.5,
    bold: true,
    color: navy,
    fontFace: 'Arial',
  });
  const macroText = trendResearch?.macroeconomicDrivers || moodAndColorDirection.macroeconomicDrivers;
  slide2.addText(macroText.slice(0, 240) + (macroText.length > 240 ? '...' : ''), {
    x: 0.8,
    y: 2.05,
    w: 3.9,
    h: 0.9,
    fontSize: 8,
    color: slateDark,
    fontFace: 'Arial',
  });

  slide2.addShape(pptx.ShapeType.rect, {
    x: 5.1,
    y: 1.65,
    w: 4.3,
    h: 1.4,
    fill: { color: white },
    line: { color: borderGray, width: 1 },
  });
  slide2.addText('Consumer Lifestyle Shifts & Silhouette Direction', {
    x: 5.3,
    y: 1.75,
    w: 3.9,
    h: 0.25,
    fontSize: 9.5,
    bold: true,
    color: navy,
    fontFace: 'Arial',
  });
  const consumerText = trendResearch?.consumerLifestyleShifts || moodAndColorDirection.consumerLifestyleShifts;
  slide2.addText(consumerText.slice(0, 240) + (consumerText.length > 240 ? '...' : ''), {
    x: 5.3,
    y: 2.05,
    w: 3.9,
    h: 0.9,
    fontSize: 8,
    color: slateDark,
    fontFace: 'Arial',
  });

  // Sources Table
  slide2.addText('Traceable Trade Fair & Research Citations', {
    x: 0.6,
    y: 3.15,
    w: 8.8,
    h: 0.25,
    fontSize: 10,
    bold: true,
    color: navy,
    fontFace: 'Arial',
  });

  const sources = trendResearch?.sources || [];
  const tableRows: any[][] = [
    [
      { text: 'Publication / Authority', options: { bold: true, fill: '1E293B', color: white, fontSize: 8 } },
      { text: 'Date', options: { bold: true, fill: '1E293B', color: white, fontSize: 8 } },
      { text: 'Verified Claim / Signal', options: { bold: true, fill: '1E293B', color: white, fontSize: 8 } },
      { text: 'Confidence', options: { bold: true, fill: '1E293B', color: white, fontSize: 8 } },
    ],
  ];

  if (sources.length > 0) {
    sources.slice(0, 3).forEach((s) => {
      tableRows.push([
        { text: `${s.title} (${s.publisher})`, options: { fontSize: 7.5, color: slateDark } },
        { text: s.publicationDate || '2026', options: { fontSize: 7.5, color: slateMuted } },
        { text: s.claimSupported.slice(0, 100) + '...', options: { fontSize: 7.5, color: slateDark } },
        { text: s.confidence, options: { fontSize: 7.5, bold: true, color: s.confidence === 'High' ? teal : 'D97706' } },
      ]);
    });
  } else {
    tableRows.push([
      { text: 'Textile Exchange / Première Vision Paris', options: { fontSize: 7.5 } },
      { text: '2026-08', options: { fontSize: 7.5 } },
      { text: 'Demand for certified circular mono-materials and low-impact dyeing.', options: { fontSize: 7.5 } },
      { text: 'High', options: { fontSize: 7.5, color: teal } },
    ]);
  }

  slide2.addTable(tableRows, {
    x: 0.6,
    y: 3.45,
    w: 8.8,
    colW: [2.5, 0.9, 4.4, 1.0],
    border: { pt: 0.5, color: borderGray },
    fill: { color: white },
  });

  // Footer note
  slide2.addText(
    'Arina Global Sourcing Co. • Sourced Research Disclaimer: Trade signals calibrated for commercial viability and export feasibility.',
    {
      x: 0.6,
      y: 5.15,
      w: 8.8,
      h: 0.2,
      fontSize: 7.5,
      color: slateMuted,
      align: 'center',
    }
  );

  // -------------------------------------------------------------
  // SLIDE 3: MOOD & COLOR DIRECTION (6 PALETTE SWATCHES)
  // -------------------------------------------------------------
  const slide3 = pptx.addSlide();
  slide3.background = { color: 'F8FAFC' };

  slide3.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: '100%',
    h: 0.8,
    fill: { color: navy },
    line: { color: navy, width: 0 },
  });

  slide3.addText('MOOD, FABRICATION & COLOR DIRECTION', {
    x: 0.6,
    y: 0.15,
    w: 6.0,
    h: 0.3,
    fontSize: 14,
    bold: true,
    color: white,
    fontFace: 'Arial',
  });

  slide3.addText(
    `Color Story: ${moodAndColorDirection.colorStoryTitle} • Tailored 6-Color Palette`,
    {
      x: 0.6,
      y: 0.45,
      w: 8.8,
      h: 0.25,
      fontSize: 9,
      color: '94A3B8',
      fontFace: 'Arial',
    }
  );

  // 6 Color Swatches
  const palette = moodAndColorDirection.palette.slice(0, 6);
  const swatchWidth = 1.35;
  const swatchSpacing = 0.14;
  const startX = 0.6;

  palette.forEach((color, idx) => {
    const xPos = startX + idx * (swatchWidth + swatchSpacing);
    const cleanHex = color.hexCode.replace('#', '');

    // Color Box
    slide3.addShape(pptx.ShapeType.roundRect, {
      x: xPos,
      y: 1.0,
      w: swatchWidth,
      h: 1.3,
      rectRadius: 0.06,
      fill: { color: cleanHex },
      line: { color: '94A3B8', width: 0.5 },
    });

    // Swatch details below
    slide3.addText(color.name, {
      x: xPos,
      y: 2.35,
      w: swatchWidth,
      h: 0.25,
      fontSize: 8.5,
      bold: true,
      color: slateDark,
      fontFace: 'Arial',
      align: 'center',
    });

    slide3.addText(`${color.pantoneCode}\n#${cleanHex}`, {
      x: xPos,
      y: 2.6,
      w: swatchWidth,
      h: 0.4,
      fontSize: 7.5,
      color: slateMuted,
      fontFace: 'Arial',
      align: 'center',
    });

    slide3.addText(color.usageRole, {
      x: xPos,
      y: 3.0,
      w: swatchWidth,
      h: 0.2,
      fontSize: 7,
      color: teal,
      fontFace: 'Arial',
      align: 'center',
    });
  });

  // Fabric and Textile Direction Box
  slide3.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 3.35,
    w: 8.8,
    h: 1.65,
    rectRadius: 0.06,
    fill: { color: white },
    line: { color: borderGray, width: 1 },
  });

  slide3.addText('Core & Seasonal Fabric Directions', {
    x: 0.8,
    y: 3.45,
    w: 8.4,
    h: 0.25,
    fontSize: 10,
    bold: true,
    color: navy,
    fontFace: 'Arial',
  });

  slide3.addText(moodAndColorDirection.fabricAndTextileDirections, {
    x: 0.8,
    y: 3.75,
    w: 8.4,
    h: 0.6,
    fontSize: 8.5,
    color: slateDark,
    fontFace: 'Arial',
  });

  if (trendResearch?.risksAndCounterSignals) {
    slide3.addText(`Risks & Sourcing Counter-Signals: ${trendResearch.risksAndCounterSignals}`, {
      x: 0.8,
      y: 4.4,
      w: 8.4,
      h: 0.5,
      fontSize: 7.5,
      color: 'B45309',
      fontFace: 'Arial',
    });
  }

  // -------------------------------------------------------------
  // SLIDES 4 - 7: COMMERCIAL STYLE PITCH SLIDES (4 STYLES)
  // -------------------------------------------------------------
  commercialStyles.forEach((style: CommercialStyleSpec, sIdx: number) => {
    const slide = pptx.addSlide();
    slide.background = { color: 'F8FAFC' };

    // Header bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: '100%',
      h: 0.8,
      fill: { color: navy },
      line: { color: navy, width: 0 },
    });

    slide.addText(`STYLE 0${sIdx + 1} OF 04: ${style.styleNumber}`, {
      x: 0.6,
      y: 0.15,
      w: 6.0,
      h: 0.3,
      fontSize: 14,
      bold: true,
      color: white,
      fontFace: 'Arial',
    });

    slide.addText(`${style.commercialName} • ${style.category} (${style.silhouette})`, {
      x: 0.6,
      y: 0.45,
      w: 8.8,
      h: 0.25,
      fontSize: 9,
      color: '38BDF8',
      fontFace: 'Arial',
    });

    // Left Column: Visual Container (Product CAD / Editorial Shot)
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 0.95,
      w: 3.6,
      h: 4.15,
      rectRadius: 0.06,
      fill: { color: white },
      line: { color: borderGray, width: 1 },
    });

    // Visual placeholder header
    slide.addText('ORIGINAL GARMENT CONCEPT VISUAL', {
      x: 0.75,
      y: 1.05,
      w: 3.3,
      h: 0.25,
      fontSize: 8,
      bold: true,
      color: teal,
      fontFace: 'Arial',
      align: 'center',
    });

    // Check if we have a real base64 / image URL or render informative spec block
    const hasImage = Boolean(
      style.standaloneProductImage?.startsWith('data:image/') ||
      style.modelWearingProductImage?.startsWith('data:image/')
    );

    const imageToUse =
      style.modelWearingProductImage?.startsWith('data:image/')
        ? style.modelWearingProductImage
        : style.standaloneProductImage?.startsWith('data:image/')
        ? style.standaloneProductImage
        : null;

    if (imageToUse) {
      try {
        slide.addImage({
          data: imageToUse,
          x: 0.8,
          y: 1.35,
          w: 3.2,
          h: 3.2,
          sizing: { type: 'contain', w: 3.2, h: 3.2 },
        });
      } catch {
        slide.addText(`[Visual Render: ${style.commercialName}]\nFlat CAD & Editorial Model Available`, {
          x: 0.8,
          y: 2.2,
          w: 3.2,
          h: 1.5,
          fontSize: 9,
          color: slateMuted,
          align: 'center',
        });
      }
    } else {
      slide.addShape(pptx.ShapeType.rect, {
        x: 0.85,
        y: 1.35,
        w: 3.1,
        h: 2.6,
        fill: { color: 'F1F5F9' },
        line: { color: 'CBD5E1', width: 0.5 },
      });
      slide.addText(
        `[Original CAD Vector Specification]\n\nSilhouette: ${style.silhouette}\nFabric: ${style.technicalFabrication.composition}\nGSM: ${style.technicalFabrication.weightGsmOrGauge}`,
        {
          x: 0.95,
          y: 1.8,
          w: 2.9,
          h: 1.8,
          fontSize: 8.5,
          color: slateDark,
          align: 'center',
        }
      );
    }

    // Disclaimer beneath image
    slide.addText('Original Design Concept • Arina Global Merchandising Spec', {
      x: 0.75,
      y: 4.7,
      w: 3.3,
      h: 0.25,
      fontSize: 7,
      color: slateMuted,
      align: 'center',
    });

    // Right Column: Technical & Construction Specs
    const rightX = 4.4;
    const rightW = 5.0;

    // Technical Fabrication Card
    slide.addShape(pptx.ShapeType.roundRect, {
      x: rightX,
      y: 0.95,
      w: rightW,
      h: 1.25,
      rectRadius: 0.05,
      fill: { color: white },
      line: { color: borderGray, width: 1 },
    });
    slide.addText('Technical Fabrication & Yarn Details', {
      x: rightX + 0.15,
      y: 1.05,
      w: rightW - 0.3,
      h: 0.22,
      fontSize: 9,
      bold: true,
      color: navy,
      fontFace: 'Arial',
    });
    const tf = style.technicalFabrication;
    slide.addText(
      `• Composition: ${tf.composition}\n• Structure / Gauge: ${tf.fabricWeaveOrKnit} (${tf.weightGsmOrGauge})\n• Yarn / Finish: ${tf.yarnCountOrFinish}\n• Certifications: ${tf.certifications.join(', ') || 'OEKO-TEX Standard 100'}`,
      {
        x: rightX + 0.15,
        y: 1.3,
        w: rightW - 0.3,
        h: 0.85,
        fontSize: 7.5,
        color: slateDark,
        fontFace: 'Arial',
      }
    );

    // Fit Block & Sizing Scale Card
    slide.addShape(pptx.ShapeType.roundRect, {
      x: rightX,
      y: 2.25,
      w: rightW,
      h: 1.1,
      rectRadius: 0.05,
      fill: { color: white },
      line: { color: borderGray, width: 1 },
    });
    slide.addText('Fit Block & Sizing Scale', {
      x: rightX + 0.15,
      y: 2.35,
      w: rightW - 0.3,
      h: 0.22,
      fontSize: 9,
      bold: true,
      color: navy,
      fontFace: 'Arial',
    });
    const fb = style.fitBlockAndSizing;
    slide.addText(
      `• Fit Block: ${fb.fitBlockName} (${fb.sizingScale})\n• Sample Spec: ${fb.targetMeasurementsSample}\n• Grading Ratio: ${fb.gradingRatioSummary}`,
      {
        x: rightX + 0.15,
        y: 2.6,
        w: rightW - 0.3,
        h: 0.7,
        fontSize: 7.5,
        color: slateDark,
        fontFace: 'Arial',
      }
    );

    // Key Construction Details & Benchmarks
    slide.addShape(pptx.ShapeType.roundRect, {
      x: rightX,
      y: 3.4,
      w: rightW,
      h: 1.25,
      rectRadius: 0.05,
      fill: { color: white },
      line: { color: borderGray, width: 1 },
    });
    slide.addText('Key Construction Specs & Benchmarks', {
      x: rightX + 0.15,
      y: 3.5,
      w: rightW - 0.3,
      h: 0.22,
      fontSize: 9,
      bold: true,
      color: navy,
      fontFace: 'Arial',
    });
    const kc = style.keyDetailsAndConstruction;
    slide.addText(
      `• Seams & Stitching: ${kc.seamAndStitchSpecs}\n• Neckline / Collar: ${kc.necklineOrCollar}\n• Sleeves & Hems: ${kc.sleeveAndCuff} • ${kc.hemsAndFinishing}\n• Closures & Trims: ${kc.closureAndHardware}`,
      {
        x: rightX + 0.15,
        y: 3.75,
        w: rightW - 0.3,
        h: 0.85,
        fontSize: 7.5,
        color: slateDark,
        fontFace: 'Arial',
      }
    );

    // Production feasibility note footer
    const feasibility = style.productionFeasibilityNote || 'Standard line balancing in Gazipur unit. Efficiency target 68%.';
    slide.addText(`Factory Feasibility Note: ${feasibility}`, {
      x: 0.6,
      y: 5.15,
      w: 8.8,
      h: 0.2,
      fontSize: 7.5,
      color: slateMuted,
    });
  });

  // -------------------------------------------------------------
  // SLIDE 8: COMMERCIAL TERMS & EXECUTION PLAN
  // -------------------------------------------------------------
  const slide8 = pptx.addSlide();
  slide8.background = { color: 'F8FAFC' };

  slide8.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: '100%',
    h: 0.8,
    fill: { color: navy },
    line: { color: navy, width: 0 },
  });

  slide8.addText('COMMERCIAL SOURCING TERMS & EXECUTION', {
    x: 0.6,
    y: 0.15,
    w: 6.0,
    h: 0.3,
    fontSize: 14,
    bold: true,
    color: white,
    fontFace: 'Arial',
  });

  slide8.addText('Arina Global Sourcing Co. • Ashulia & Gazipur Manufacturing Facilities', {
    x: 0.6,
    y: 0.45,
    w: 8.8,
    h: 0.25,
    fontSize: 9,
    color: '94A3B8',
    fontFace: 'Arial',
  });

  // 4 Commercial Terms Metric Cards
  const terms = commercialTermsEstimate || {
    targetCostBand: '$4.20 - $7.80 FOB Chittagong',
    estimatedMoq: '1,200 pcs / colorway (3,000 pcs / style)',
    leadTimeWindow: '60 - 75 days ex-factory post lab dip approval',
    samplingTime: '7 - 10 working days for proto sample',
    disclaimer: 'Preliminary estimates for budgeting purposes. Final pricing subject to tech pack signoff.',
  };

  const metricCards = [
    { label: 'Target FOB Cost Band', val: terms.targetCostBand, desc: 'FOB Chittagong Port (USD)' },
    { label: 'Minimum Order Qty (MOQ)', val: terms.estimatedMoq, desc: 'Fabric lot balancing' },
    { label: 'Production Lead Time', val: terms.leadTimeWindow, desc: 'From fabric approval to ex-factory' },
    { label: 'Proto Sampling Turnaround', val: terms.samplingTime, desc: 'Dedicated sample room' },
  ];

  metricCards.forEach((card, idx) => {
    const xPos = 0.6 + idx * 2.25;
    slide8.addShape(pptx.ShapeType.roundRect, {
      x: xPos,
      y: 1.1,
      w: 2.15,
      h: 1.4,
      rectRadius: 0.06,
      fill: { color: white },
      line: { color: borderGray, width: 1 },
    });
    slide8.addText(card.label, {
      x: xPos + 0.1,
      y: 1.25,
      w: 1.95,
      h: 0.25,
      fontSize: 8.5,
      bold: true,
      color: teal,
      fontFace: 'Arial',
      align: 'center',
    });
    slide8.addText(card.val, {
      x: xPos + 0.1,
      y: 1.55,
      w: 1.95,
      h: 0.55,
      fontSize: 10,
      bold: true,
      color: navy,
      fontFace: 'Arial',
      align: 'center',
    });
    slide8.addText(card.desc, {
      x: xPos + 0.1,
      y: 2.15,
      w: 1.95,
      h: 0.25,
      fontSize: 7,
      color: slateMuted,
      fontFace: 'Arial',
      align: 'center',
    });
  });

  // Manufacturing Facilities Box
  slide8.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 2.7,
    w: 8.8,
    h: 1.8,
    rectRadius: 0.06,
    fill: { color: white },
    line: { color: borderGray, width: 1 },
  });

  slide8.addText('Factory Accreditation & Manufacturing Units', {
    x: 0.8,
    y: 2.85,
    w: 8.4,
    h: 0.25,
    fontSize: 10,
    bold: true,
    color: navy,
    fontFace: 'Arial',
  });

  slide8.addText(
    '• Ashulia Knitwear Division: 24 circular knitting lines, Mayer & Cie / Terrot, in-house compacting and reactive dyeing.\n• Gazipur Woven & Outerwear Unit: 32 sewing lines, automated Gerber cutting, specialized seam-sealing machinery.\n• Social & Environmental Compliance: Accord / RSC Inspected, OEKO-TEX Standard 100 Class 1, BSCI Audited, WRAP Gold Certified.\n• Commercial Advantages: Duty-free access to UK & EU under DCTS / GSP regulations with verifiable Rules of Origin.',
    {
      x: 0.8,
      y: 3.15,
      w: 8.4,
      h: 1.2,
      fontSize: 8.5,
      color: slateDark,
      fontFace: 'Arial',
    }
  );

  // Disclaimer
  slide8.addText(terms.disclaimer, {
    x: 0.6,
    y: 4.8,
    w: 8.8,
    h: 0.4,
    fontSize: 7.5,
    color: slateMuted,
    fontFace: 'Arial',
    align: 'center',
  });

  const finalName =
    options?.filename ||
    `Arina_Global_Proposal_${presentation.metadata.season || 'SS28'}_${presentation.metadata.targetMarket || 'UK'}.pptx`;

  await pptx.writeFile({ fileName: finalName });
}

async function resolveImageToDataUri(url: string): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith('data:')) return url;
  try {
    const fullUrl =
      url.startsWith('/') && typeof window !== 'undefined'
        ? window.location.origin + url
        : url;
    const res = await fetch(fullUrl, { mode: 'cors' });
    if (!res.ok) return url;
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(url);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

export async function exportBuyerProductSlidesToPPTX(
  slides: BuyerProductSlideData[],
  filename?: string
): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';

  const logoData = await resolveImageToDataUri('/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png');

  for (let i = 0; i < slides.length; i++) {
    const slideData = slides[i];
    const slide = pptx.addSlide();
    slide.background = { color: 'FFFFFF' };

    // Header left: Company Logo & Name
    if (logoData) {
      slide.addImage({
        data: logoData.startsWith('data:') ? logoData : undefined,
        path: !logoData.startsWith('data:') ? logoData : undefined,
        x: 0.5,
        y: 0.22,
        w: 0.35,
        h: 0.35,
        sizing: { type: 'contain', w: 0.35, h: 0.35 },
      });
    }

    slide.addText(`ARINA GLOBAL SOURCING CO.  •  ${slideData.season} ${slideData.department.toUpperCase()}`, {
      x: logoData ? 0.95 : 0.5,
      y: 0.35,
      w: 5.5,
      h: 0.25,
      fontSize: 9,
      bold: true,
      color: '0F284E',
      fontFace: 'Arial',
    });

    // Header right: Style Code and Product Name
    slide.addText(`${slideData.styleCode} · ${slideData.productName.toUpperCase()}`, {
      x: 5.8,
      y: 0.35,
      w: 3.7,
      h: 0.25,
      fontSize: 9,
      bold: true,
      color: '0F284E',
      fontFace: 'Arial',
      align: 'right',
    });

    // Divider line
    slide.addShape(pptx.ShapeType.line, {
      x: 0.5,
      y: 0.65,
      w: 9.0,
      h: 0,
      line: { color: 'E2E8F0', width: 0.8 },
    });

    // Left Column: Model Photo
    const modelData = await resolveImageToDataUri(slideData.modelPhotoUrl);
    if (modelData) {
      slide.addImage({
        data: modelData.startsWith('data:') ? modelData : undefined,
        path: !modelData.startsWith('data:') ? modelData : undefined,
        x: 0.5,
        y: 0.85,
        w: 3.0,
        h: 4.15,
        sizing: { type: 'cover', w: 3.0, h: 4.15 },
      });
    }

    // Center Column: Standalone Product Photo + Specs + Colour Options
    const productData = await resolveImageToDataUri(slideData.productPhotoUrl);
    if (productData) {
      slide.addImage({
        data: productData.startsWith('data:') ? productData : undefined,
        path: !productData.startsWith('data:') ? productData : undefined,
        x: 3.7,
        y: 0.85,
        w: 2.1,
        h: 2.1,
        sizing: { type: 'contain', w: 2.1, h: 2.1 },
      });
    }

    // Style Badge (Soft Pinkish pill)
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 6.0,
      y: 0.85,
      w: 1.0,
      h: 0.3,
      rectRadius: 0.04,
      fill: { color: 'FDE2E2' },
      line: { color: 'FCA5A5', width: 0.5 },
    });
    slide.addText(slideData.badgeLabel || slideData.styleCode, {
      x: 6.0,
      y: 0.85,
      w: 1.0,
      h: 0.3,
      fontSize: 8.5,
      bold: true,
      color: '842029',
      fontFace: 'Arial',
      align: 'center',
      valign: 'middle',
    });

    // Product Title
    slide.addText(slideData.productName, {
      x: 6.0,
      y: 1.2,
      w: 2.6,
      h: 0.5,
      fontSize: 14,
      bold: true,
      color: '0F284E',
      fontFace: 'Georgia',
    });

    // Specs
    const specsText = [
      { text: 'Fabrication: ', options: { bold: true, color: '0F284E' } },
      { text: `${slideData.fabrication}\n`, options: { color: '334155' } },
      { text: 'Fit: ', options: { bold: true, color: '0F284E' } },
      { text: `${slideData.fit}\n`, options: { color: '334155' } },
      { text: 'Details: ', options: { bold: true, color: '0F284E' } },
      { text: `${slideData.details}\n`, options: { color: '334155' } },
      { text: 'Size: ', options: { bold: true, color: '0F284E' } },
      { text: `${slideData.sizeRange}`, options: { color: '334155' } },
    ];
    slide.addText(specsText, {
      x: 6.0,
      y: 1.75,
      w: 2.6,
      h: 1.25,
      fontSize: 8,
      fontFace: 'Arial',
      lineSpacing: 12,
    });

    // Colour Options Header
    slide.addText('Colour Options', {
      x: 3.7,
      y: 3.2,
      w: 4.8,
      h: 0.25,
      fontSize: 9,
      bold: true,
      color: '0F284E',
      fontFace: 'Arial',
    });

    // Colour Options swatches
    for (let c = 0; c < Math.min(slideData.colorOptions.length, 4); c++) {
      const col = slideData.colorOptions[c];
      const cx = 3.7 + c * 1.2;
      slide.addShape(pptx.ShapeType.ellipse, {
        x: cx,
        y: 3.5,
        w: 0.28,
        h: 0.28,
        fill: { color: col.hex.replace('#', '') },
        line: { color: 'CBD5E1', width: 0.5 },
      });
      slide.addText(col.name, {
        x: cx + 0.32,
        y: 3.48,
        w: 0.85,
        h: 0.32,
        fontSize: 7.5,
        color: '475569',
        fontFace: 'Arial',
        valign: 'middle',
      });
    }

    // Right Column: Two Photographic Macro Close-Ups
    const fabricData = await resolveImageToDataUri(slideData.detailFabricPhotoUrl);
    if (fabricData) {
      slide.addImage({
        data: fabricData.startsWith('data:') ? fabricData : undefined,
        path: !fabricData.startsWith('data:') ? fabricData : undefined,
        x: 7.45,
        y: 0.85,
        w: 2.05,
        h: 1.95,
        sizing: { type: 'cover', w: 2.05, h: 1.95 },
      });
      slide.addText('Fabric Detail', {
        x: 7.45,
        y: 2.58,
        w: 2.05,
        h: 0.2,
        fontSize: 7,
        bold: true,
        color: '64748B',
        align: 'center',
        fontFace: 'Arial',
      });
    }

    const hemData = await resolveImageToDataUri(slideData.detailHemPhotoUrl);
    if (hemData) {
      slide.addImage({
        data: hemData.startsWith('data:') ? hemData : undefined,
        path: !hemData.startsWith('data:') ? hemData : undefined,
        x: 7.45,
        y: 2.9,
        w: 2.05,
        h: 1.95,
        sizing: { type: 'cover', w: 2.05, h: 1.95 },
      });
      slide.addText('Trim & Stitching', {
        x: 7.45,
        y: 4.63,
        w: 2.05,
        h: 0.2,
        fontSize: 7,
        bold: true,
        color: '64748B',
        align: 'center',
        fontFace: 'Arial',
      });
    }

    // Footer
    if (logoData) {
      slide.addImage({
        data: logoData.startsWith('data:') ? logoData : undefined,
        path: !logoData.startsWith('data:') ? logoData : undefined,
        x: 0.5,
        y: 5.12,
        w: 0.25,
        h: 0.25,
        sizing: { type: 'contain', w: 0.25, h: 0.25 },
      });
    }

    slide.addText('Arina Global Sourcing Co. • Ashulia & Gazipur Units • DEPZ Dhaka', {
      x: logoData ? 0.82 : 0.5,
      y: 5.15,
      w: 6.0,
      h: 0.25,
      fontSize: 7.5,
      color: '94A3B8',
      fontFace: 'Arial',
    });

    slide.addText(`${i + 1} / ${slides.length}`, {
      x: 7.5,
      y: 5.15,
      w: 2.0,
      h: 0.25,
      fontSize: 8,
      bold: true,
      color: '64748B',
      align: 'right',
      fontFace: 'Arial',
    });
  }

  const finalName = filename || `Arina_Global_Buyer_Presentation_${slides[0]?.season || 'SS28'}.pptx`;
  await pptx.writeFile({ fileName: finalName });
}

function addEditorialFooter(
  slide: PptxGenJS.Slide,
  deck: ExtendedBuyerPresentationDeck,
  slideNumber: number,
  totalSlides: number,
  darkTheme = false
) {
  const muted = darkTheme ? '88A899' : '64726A';
  slide.addText(
    `${deck.metadata.companyName || 'ARINA GLOBAL SOURCING CO.'}  •  ${deck.metadata.season} ${deck.metadata.targetMarket}`,
    { x: 0.45, y: 5.3, w: 6.2, h: 0.22, fontSize: 7.5, color: muted, fontFace: 'Arial' }
  );
  slide.addText(`${String(slideNumber).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`, {
    x: 8.5, y: 5.3, w: 1.05, h: 0.22, fontSize: 8, bold: true, color: muted, align: 'right', fontFace: 'Arial',
  });
}

async function populateEditorialPPTX(
  deck: ExtendedBuyerPresentationDeck,
  pptx: PptxGenJS,
  logoData: string | null
): Promise<void> {
  const editorial = deck.editorial!;
  const descriptors = buildEditorialSlideList(deck);
  const totalSlides = descriptors.length;

  const ivory = 'F7F5EE';
  const pine = '163B30';
  const sage = '668046';
  const lime = 'B5D66B';
  const borderCol = 'DFDBD0';
  const bodyDark = '1E2A25';
  const mutedCol = '5E6B64';
  const white = 'FFFFFF';

  const resolvedHero = await resolveImageToDataUri(editorial.cover.heroImageUrl);
  const resolvedStylePhotos = await Promise.all(
    deck.styles.map(async (s) => ({
      product: await resolveImageToDataUri(s.productPhotoUrl),
      model: await resolveImageToDataUri(s.modelPhotoUrl),
    }))
  );

  for (const desc of descriptors) {
    const s = pptx.addSlide();

    if (desc.kind === 'cover') {
      s.background = { color: pine };
      if (logoData) {
        s.addImage({
          data: logoData.startsWith('data:') ? logoData : undefined,
          path: !logoData.startsWith('data:') ? logoData : undefined,
          x: 0.48, y: 0.35, w: 0.45, h: 0.45,
          sizing: { type: 'contain', w: 0.45, h: 0.45 },
        });
      }
      s.addText('ARINA GLOBAL SOURCING CO.', {
        x: logoData ? 1.02 : 0.48, y: 0.42, w: 4.5, h: 0.28,
        fontSize: 10, bold: true, color: white, fontFace: 'Arial',
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.48, y: 1.05, w: 3.1, h: 0.28, rectRadius: 0.14,
        fill: { color: '245243' }, line: { color: '3D6E5D', width: 0.5 },
      });
      s.addText(editorial.cover.seasonBadge || `${deck.metadata.season} BUYER PROPOSAL`, {
        x: 0.55, y: 1.07, w: 2.95, h: 0.24,
        fontSize: 8.5, bold: true, color: lime, fontFace: 'Arial', align: 'center',
      });
      s.addText(editorial.cover.title, {
        x: 0.48, y: 1.5, w: 5.2, h: 1.55,
        fontSize: 28, bold: true, color: white, fontFace: 'Georgia', valign: 'top',
      });
      s.addText(editorial.cover.subtitle, {
        x: 0.48, y: 3.25, w: 5.1, h: 1.0,
        fontSize: 11, color: 'D7E5DE', fontFace: 'Arial', valign: 'top',
      });
      s.addText(
        `Prepared for: ${deck.metadata.buyerName}   •   Market: ${deck.metadata.targetMarket}   •   ${descriptors.length} Slides`,
        { x: 0.48, y: 4.6, w: 5.2, h: 0.3, fontSize: 9, bold: true, color: lime, fontFace: 'Arial' }
      );
      if (resolvedHero) {
        s.addImage({
          data: resolvedHero.startsWith('data:') ? resolvedHero : undefined,
          path: !resolvedHero.startsWith('data:') ? resolvedHero : undefined,
          x: 6.0, y: 0.45, w: 3.55, h: 4.65,
          sizing: { type: 'cover', w: 3.55, h: 4.65 },
        });
      }
      addEditorialFooter(s, deck, desc.slideNumber, totalSlides, true);
      continue;
    }

    // Light Warm-Ivory Canvas for interior editorial slides
    s.background = { color: ivory };
    s.addText(`${deck.metadata.season} • ${desc.label.toUpperCase()}`, {
      x: 0.45, y: 0.25, w: 5.0, h: 0.22,
      fontSize: 8.5, bold: true, color: sage, fontFace: 'Arial',
    });
    s.addText(deck.metadata.buyerName.toUpperCase(), {
      x: 6.5, y: 0.25, w: 3.05, h: 0.22,
      fontSize: 8.5, bold: true, color: pine, align: 'right', fontFace: 'Arial',
    });
    s.addShape(pptx.ShapeType.line, {
      x: 0.45, y: 0.5, w: 9.1, h: 0, line: { color: borderCol, width: 0.7 },
    });

    if (desc.kind === 'intent') {
      s.addText(editorial.collectionIntent.headline, {
        x: 0.45, y: 0.62, w: 9.1, h: 0.5,
        fontSize: 18, bold: true, color: pine, fontFace: 'Georgia',
      });
      s.addText(editorial.collectionIntent.summary, {
        x: 0.45, y: 1.15, w: 9.1, h: 0.65,
        fontSize: 9.5, color: bodyDark, fontFace: 'Arial',
      });
      editorial.collectionIntent.pillars.slice(0, 4).forEach((pillar, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = 0.45 + col * 4.62;
        const y = 1.95 + row * 1.55;
        s.addShape(pptx.ShapeType.roundRect, {
          x, y, w: 4.48, h: 1.4, rectRadius: 0.08,
          fill: { color: white }, line: { color: borderCol, width: 0.6 },
        });
        s.addText(`${pillar.num}  ${pillar.title}`, {
          x: x + 0.16, y: y + 0.12, w: 4.16, h: 0.28,
          fontSize: 10.5, bold: true, color: pine, fontFace: 'Georgia',
        });
        s.addText(pillar.detail, {
          x: x + 0.16, y: y + 0.42, w: 4.16, h: 0.88,
          fontSize: 8.5, color: bodyDark, fontFace: 'Arial', valign: 'top',
        });
      });
    } else if (desc.kind === 'colour-materials') {
      s.addText(deck.slide2ColorPalette.storyTitle, {
        x: 0.45, y: 0.6, w: 9.1, h: 0.38,
        fontSize: 16, bold: true, color: pine, fontFace: 'Georgia',
      });
      s.addText(deck.slide2ColorPalette.storyDescription, {
        x: 0.45, y: 1.0, w: 9.1, h: 0.42,
        fontSize: 9, color: mutedCol, fontFace: 'Arial',
      });
      const palette = deck.slide2ColorPalette.palette.slice(0, 5);
      const swW = 1.72;
      palette.forEach((sw, i) => {
        const x = 0.45 + i * 1.84;
        s.addShape(pptx.ShapeType.roundRect, {
          x, y: 1.5, w: swW, h: 1.45, rectRadius: 0.06,
          fill: { color: white }, line: { color: borderCol, width: 0.5 },
        });
        s.addShape(pptx.ShapeType.rect, {
          x: x + 0.08, y: 1.58, w: swW - 0.16, h: 0.68,
          fill: { color: (sw.hexCode || '#668046').replace('#', '') },
          line: { color: borderCol, width: 0.4 },
        });
        s.addText(sw.name, { x: x + 0.08, y: 2.3, w: swW - 0.16, h: 0.22, fontSize: 8.5, bold: true, color: pine, fontFace: 'Arial' });
        s.addText(`${sw.pantoneCode}\n${sw.role}`, { x: x + 0.08, y: 2.52, w: swW - 0.16, h: 0.36, fontSize: 7, color: mutedCol, fontFace: 'Arial' });
      });

      s.addText('MATERIAL PLATFORMS & MILL CAPABILITY', {
        x: 0.45, y: 3.12, w: 9.1, h: 0.24, fontSize: 9, bold: true, color: sage, fontFace: 'Arial',
      });
      editorial.materialPlatforms.slice(0, 4).forEach((mp, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 0.45 + col * 4.62;
        const y = 3.4 + row * 0.92;
        s.addShape(pptx.ShapeType.roundRect, {
          x, y, w: 4.48, h: 0.82, rectRadius: 0.06,
          fill: { color: white }, line: { color: borderCol, width: 0.5 },
        });
        s.addText(`${mp.title}  •  ${mp.gsmOrGauge}`, {
          x: x + 0.14, y: y + 0.1, w: 4.2, h: 0.24, fontSize: 9, bold: true, color: pine, fontFace: 'Arial',
        });
        s.addText(mp.categories, {
          x: x + 0.14, y: y + 0.36, w: 4.2, h: 0.38, fontSize: 8, color: bodyDark, fontFace: 'Arial',
        });
      });
    } else if (desc.kind === 'division-intro') {
      const divStory = editorial.divisionIntros[desc.divisionIndex] || editorial.divisionIntros[0];
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.45, y: 0.72, w: 9.1, h: 2.1, rectRadius: 0.1,
        fill: { color: pine }, line: { color: pine },
      });
      s.addText(`${divStory.divisionName.toUpperCase()}  •  ${divStory.storyCountLabel}`, {
        x: 0.7, y: 0.9, w: 8.6, h: 0.24, fontSize: 9.5, bold: true, color: lime, fontFace: 'Arial',
      });
      s.addText(divStory.headline, {
        x: 0.7, y: 1.22, w: 8.6, h: 0.65, fontSize: 22, bold: true, color: white, fontFace: 'Georgia',
      });
      s.addText(divStory.subheadline, {
        x: 0.7, y: 1.92, w: 8.6, h: 0.65, fontSize: 10.5, color: 'D7E5DE', fontFace: 'Arial',
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.45, y: 3.05, w: 9.1, h: 1.6, rectRadius: 0.08,
        fill: { color: white }, line: { color: borderCol, width: 0.6 },
      });
      s.addText('KEY COMMERCIAL DRIVERS TO MARKET', {
        x: 0.7, y: 3.22, w: 8.6, h: 0.25, fontSize: 9.5, bold: true, color: sage, fontFace: 'Arial',
      });
      s.addText(divStory.keyToMarket, {
        x: 0.7, y: 3.55, w: 8.6, h: 0.95, fontSize: 11, color: bodyDark, fontFace: 'Arial',
      });
    } else if (desc.kind === 'style') {
      const st = deck.styles[desc.styleIndex];
      const photos = resolvedStylePhotos[desc.styleIndex];
      s.addText(`${st.styleCode}  •  ${st.styleNumber}`, {
        x: 0.45, y: 0.58, w: 3.0, h: 0.22, fontSize: 9, bold: true, color: sage, fontFace: 'Arial',
      });
      s.addText(st.commercialName, {
        x: 0.45, y: 0.8, w: 5.5, h: 0.45, fontSize: 16.5, bold: true, color: pine, fontFace: 'Georgia',
      });
      s.addText(st.category, {
        x: 6.2, y: 0.85, w: 3.35, h: 0.25, fontSize: 9, bold: true, color: mutedCol, align: 'right', fontFace: 'Arial',
      });

      // Visual frames (left 3.9 in)
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.45, y: 1.32, w: 2.0, h: 3.3, rectRadius: 0.06,
        fill: { color: white }, line: { color: borderCol, width: 0.5 },
      });
      if (photos?.model) {
        s.addImage({
          data: photos.model.startsWith('data:') ? photos.model : undefined,
          path: !photos.model.startsWith('data:') ? photos.model : undefined,
          x: 0.5, y: 1.37, w: 1.9, h: 2.95,
          sizing: { type: 'cover', w: 1.9, h: 2.95 },
        });
      }
      s.addText('ON-MODEL FIT', { x: 0.5, y: 4.38, w: 1.9, h: 0.18, fontSize: 7, bold: true, color: mutedCol, align: 'center', fontFace: 'Arial' });

      s.addShape(pptx.ShapeType.roundRect, {
        x: 2.55, y: 1.32, w: 1.85, h: 3.3, rectRadius: 0.06,
        fill: { color: white }, line: { color: borderCol, width: 0.5 },
      });
      if (photos?.product) {
        s.addImage({
          data: photos.product.startsWith('data:') ? photos.product : undefined,
          path: !photos.product.startsWith('data:') ? photos.product : undefined,
          x: 2.6, y: 1.37, w: 1.75, h: 2.95,
          sizing: { type: 'cover', w: 1.75, h: 2.95 },
        });
      }
      s.addText('GARMENT VIEW', { x: 2.6, y: 4.38, w: 1.75, h: 0.18, fontSize: 7, bold: true, color: mutedCol, align: 'center', fontFace: 'Arial' });

      // Spec cards (right 4.9 in)
      s.addShape(pptx.ShapeType.roundRect, {
        x: 4.58, y: 1.32, w: 4.97, h: 2.45, rectRadius: 0.08,
        fill: { color: white }, line: { color: borderCol, width: 0.5 },
      });
      const uspText = st.keySellingPoints.slice(0, 3).map((p) => `• ${p}`).join('\n');
      s.addText(
        `Fabrication: ${st.fabricComposition} (${st.fabricGsmOrGauge})\n` +
        `Silhouette: ${st.silhouette}\n` +
        `Construction: ${st.constructionDetails}\n` +
        (st.designRationale ? `Rationale: ${st.designRationale}\n` : '') +
        `\nCommercial Key Points:\n${uspText}`,
        { x: 4.74, y: 1.44, w: 4.65, h: 2.22, fontSize: 8.5, color: bodyDark, fontFace: 'Arial', valign: 'top' }
      );

      // Pricing & colorway strip
      s.addShape(pptx.ShapeType.roundRect, {
        x: 4.58, y: 3.9, w: 4.97, h: 0.72, rectRadius: 0.06,
        fill: { color: pine }, line: { color: pine },
      });
      s.addText(`FOB Estimate: ${st.estimatedFobPriceUSD}   |   Retail Benchmark: ${st.targetRetailBenchmark}`, {
        x: 4.74, y: 3.98, w: 4.65, h: 0.25, fontSize: 8.5, bold: true, color: white, fontFace: 'Arial',
      });
      st.colorways.slice(0, 4).forEach((cw, ci) => {
        const cx = 4.74 + ci * 1.15;
        s.addShape(pptx.ShapeType.roundRect, {
          x: cx, y: 4.28, w: 0.22, h: 0.22, rectRadius: 0.04,
          fill: { color: (cw.hex || '#334155').replace('#', '') },
          line: { color: white, width: 0.5 },
        });
        s.addText(cw.name, { x: cx + 0.26, y: 4.29, w: 0.85, h: 0.2, fontSize: 6.5, color: 'D7E5DE', fontFace: 'Arial' });
      });
    } else if (desc.kind === 'range-overview') {
      s.addText('RANGE AT A GLANCE  •  FULL COLLECTION ASSORTMENT', {
        x: 0.45, y: 0.58, w: 9.1, h: 0.35, fontSize: 15, bold: true, color: pine, fontFace: 'Georgia',
      });
      const shownStyles = deck.styles.slice(0, 12);
      const cols = 4;
      shownStyles.forEach((st, idx) => {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        const x = 0.45 + c * 2.31;
        const y = 1.02 + r * 1.38;
        s.addShape(pptx.ShapeType.roundRect, {
          x, y, w: 2.2, h: 1.28, rectRadius: 0.06,
          fill: { color: white }, line: { color: borderCol, width: 0.5 },
        });
        s.addText(`${st.styleCode} • ${st.estimatedFobPriceUSD}`, {
          x: x + 0.1, y: y + 0.08, w: 2.0, h: 0.2, fontSize: 7.5, bold: true, color: sage, fontFace: 'Arial',
        });
        s.addText(st.commercialName, {
          x: x + 0.1, y: y + 0.3, w: 2.0, h: 0.44, fontSize: 8.5, bold: true, color: pine, fontFace: 'Georgia',
        });
        s.addText(`${st.fabricGsmOrGauge} | ${st.targetRetailBenchmark}`, {
          x: x + 0.1, y: y + 0.82, w: 2.0, h: 0.38, fontSize: 7, color: mutedCol, fontFace: 'Arial',
        });
      });
    } else if (desc.kind === 'development-plan') {
      const dp = editorial.developmentPlan;
      const moq = deck.slideFinalMoqLeadTime;
      s.addText('BUYER-READY DEVELOPMENT PLAN & COMMERCIAL TERMS', {
        x: 0.45, y: 0.58, w: 9.1, h: 0.36, fontSize: 15, bold: true, color: pine, fontFace: 'Georgia',
      });
      const cols = [
        { title: '1. Core Volume Drivers', items: dp.coreVolume },
        { title: '2. Fashion & Elevated Test', items: dp.fashionTest },
        { title: '3. Functional Capsule', items: dp.functionalCapsule },
      ];
      cols.forEach((colData, idx) => {
        const x = 0.45 + idx * 3.08;
        s.addShape(pptx.ShapeType.roundRect, {
          x, y: 1.05, w: 2.94, h: 2.45, rectRadius: 0.08,
          fill: { color: white }, line: { color: borderCol, width: 0.6 },
        });
        s.addText(colData.title, {
          x: x + 0.14, y: 1.15, w: 2.66, h: 0.28, fontSize: 9.5, bold: true, color: pine, fontFace: 'Georgia',
        });
        s.addText(colData.items.map((item) => `• ${item}`).join('\n'), {
          x: x + 0.14, y: 1.48, w: 2.66, h: 1.9, fontSize: 8, color: bodyDark, fontFace: 'Arial', valign: 'top',
        });
      });

      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.45, y: 3.65, w: 9.1, h: 1.42, rectRadius: 0.08,
        fill: { color: pine }, line: { color: pine },
      });
      s.addText(
        `MOQ: ${moq.moqPerStyle} per style / ${moq.moqPerColorway} per colour  |  Proto: ${moq.protoSamplingDays}  |  Bulk: ${moq.bulkProductionDays}\n` +
        `Commercial Terms: ${moq.commercialIncoterm} • ${moq.paymentTerms} • ${moq.dutyFreeAdvantage}\n` +
        `Next Action Gate: ${dp.nextGate}`,
        { x: 0.65, y: 3.78, w: 8.7, h: 1.18, fontSize: 8.8, color: white, fontFace: 'Arial', valign: 'middle' }
      );
    } else if (desc.kind === 'research-sources') {
      const rs = editorial.researchSources;
      s.addText('INTERNATIONAL BRAND & MARKET RESEARCH SOURCES', {
        x: 0.45, y: 0.58, w: 9.1, h: 0.36, fontSize: 15, bold: true, color: pine, fontFace: 'Georgia',
      });
      s.addText(rs.introNote, {
        x: 0.45, y: 0.96, w: 9.1, h: 0.4, fontSize: 9, color: bodyDark, fontFace: 'Arial',
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.45, y: 1.4, w: 9.1, h: 0.52, rectRadius: 0.06,
        fill: { color: white }, line: { color: borderCol, width: 0.5 },
      });
      s.addText(`Brands Benchmarked: ${rs.brandBenchmarksAnalyzed.join('  •  ')}`, {
        x: 0.6, y: 1.48, w: 8.8, h: 0.36, fontSize: 8.5, bold: true, color: pine, fontFace: 'Arial',
      });
      rs.sources.slice(0, 5).forEach((src, i) => {
        const y = 2.02 + i * 0.58;
        s.addShape(pptx.ShapeType.roundRect, {
          x: 0.45, y, w: 9.1, h: 0.5, rectRadius: 0.05,
          fill: { color: white }, line: { color: borderCol, width: 0.4 },
        });
        s.addText(`${src.title} (${src.publisher}, ${src.date}) — ${src.url}`, {
          x: 0.6, y: y + 0.05, w: 8.8, h: 0.2, fontSize: 8, bold: true, color: pine, fontFace: 'Arial',
        });
        s.addText(src.summary, {
          x: 0.6, y: y + 0.25, w: 8.8, h: 0.22, fontSize: 7.5, color: mutedCol, fontFace: 'Arial',
        });
      });
      s.addText(rs.disclaimerNote, {
        x: 0.45, y: 4.96, w: 9.1, h: 0.28, fontSize: 7.5, italic: true, color: mutedCol, fontFace: 'Arial',
      });
    }

    addEditorialFooter(s, deck, desc.slideNumber, totalSlides, false);
  }

}

export async function buildBuyerDeckPptxBase64(deck: ExtendedBuyerPresentationDeck): Promise<string> {
  const pptx = await buildFullBuyerPPTX(deck);
  return (await pptx.write({ outputType: 'base64' })) as string;
}

async function buildFullBuyerPPTX(deck: ExtendedBuyerPresentationDeck): Promise<PptxGenJS> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';

  const logoData = await resolveImageToDataUri('/assets/aistudio/Arina_Global_Sourcing_Emblem_8679e497.png');
  if (deck.editorial) {
    await populateEditorialPPTX(deck, pptx, logoData);
    return pptx;
  }
  const navy = '0F284E';
  const teal = '0D9488';
  const white = 'FFFFFF';
  const totalDeckSlides = deck.styles.length + 3;

  // -------------------------------------------------------------
  // SLIDE 1: TREND CONCEPT & CONSUMER INSIGHT
  // -------------------------------------------------------------
  const slide1 = pptx.addSlide();
  slide1.background = { color: 'F8FAFC' };

  if (logoData) {
    slide1.addImage({
      data: logoData.startsWith('data:') ? logoData : undefined,
      path: !logoData.startsWith('data:') ? logoData : undefined,
      x: 0.5, y: 0.25, w: 0.45, h: 0.45,
      sizing: { type: 'contain', w: 0.45, h: 0.45 },
    });
  }

  slide1.addText(`ARINA GLOBAL SOURCING CO.  •  ${deck.metadata.season} ${deck.metadata.targetMarket.toUpperCase()}`, {
    x: logoData ? 1.05 : 0.5, y: 0.35, w: 6.0, h: 0.3,
    fontSize: 10, bold: true, color: navy, fontFace: 'Arial',
  });

  slide1.addText(`SLIDE 1/${totalDeckSlides} · ${deck.metadata.buyerName.toUpperCase()}`, {
    x: 7.0, y: 0.35, w: 2.5, h: 0.3,
    fontSize: 9, bold: true, color: '64748B', align: 'right', fontFace: 'Arial',
  });

  // Banner
  slide1.addShape(pptx.ShapeType.roundRect, {
    x: 0.5, y: 0.75, w: 9.0, h: 1.15, rectRadius: 0.08,
    fill: { color: navy }, line: { color: navy },
  });

  slide1.addText(`SENIOR DESIGNER TREND FORECAST · ${deck.metadata.season}`, {
    x: 0.7, y: 0.85, w: 8.6, h: 0.25,
    fontSize: 9, bold: true, color: '5EEAD4', fontFace: 'Arial',
  });

  slide1.addText(deck.slide1TrendConcept.conceptTitle, {
    x: 0.7, y: 1.1, w: 8.6, h: 0.45,
    fontSize: 16, bold: true, color: white, fontFace: 'Georgia',
  });

  slide1.addText(deck.slide1TrendConcept.targetBuyerContext, {
    x: 0.7, y: 1.55, w: 8.6, h: 0.3,
    fontSize: 9, color: 'CBD5E1', fontFace: 'Arial',
  });

  // 4 Insight Boxes
  slide1.addShape(pptx.ShapeType.roundRect, {
    x: 0.5, y: 2.05, w: 4.35, h: 1.45, rectRadius: 0.06,
    fill: { color: 'FFFFFF' }, line: { color: 'CBD5E1', width: 0.5 },
  });
  slide1.addText('Consumer Aesthetic & Purchase Triggers', {
    x: 0.65, y: 2.15, w: 4.0, h: 0.25, fontSize: 10, bold: true, color: navy, fontFace: 'Arial',
  });
  slide1.addText(deck.slide1TrendConcept.consumerInsight, {
    x: 0.65, y: 2.4, w: 4.05, h: 1.0, fontSize: 8.5, color: '334155', fontFace: 'Arial',
  });

  slide1.addShape(pptx.ShapeType.roundRect, {
    x: 5.15, y: 2.05, w: 4.35, h: 1.45, rectRadius: 0.06,
    fill: { color: 'FFFFFF' }, line: { color: 'CBD5E1', width: 0.5 },
  });
  slide1.addText('Macro Sourcing & 0% Duty Advantage', {
    x: 5.3, y: 2.15, w: 4.0, h: 0.25, fontSize: 10, bold: true, color: navy, fontFace: 'Arial',
  });
  slide1.addText(`${deck.slide1TrendConcept.macroDrivers}\n\n• Advantage: 0% Tariff under UK DCTS / EU GSP+ (direct margin boost)`, {
    x: 5.3, y: 2.4, w: 4.05, h: 1.0, fontSize: 8.5, color: '334155', fontFace: 'Arial',
  });

  slide1.addShape(pptx.ShapeType.roundRect, {
    x: 0.5, y: 3.65, w: 4.35, h: 1.45, rectRadius: 0.06,
    fill: { color: 'FFFFFF' }, line: { color: 'CBD5E1', width: 0.5 },
  });
  slide1.addText('Textile & Yarn Direction', {
    x: 0.65, y: 3.75, w: 4.0, h: 0.25, fontSize: 10, bold: true, color: navy, fontFace: 'Arial',
  });
  slide1.addText(deck.slide1TrendConcept.textileDirection, {
    x: 0.65, y: 4.0, w: 4.05, h: 1.0, fontSize: 8.5, color: '334155', fontFace: 'Arial',
  });

  slide1.addShape(pptx.ShapeType.roundRect, {
    x: 5.15, y: 3.65, w: 4.35, h: 1.45, rectRadius: 0.06,
    fill: { color: 'F0FDFA' }, line: { color: '99F6E4', width: 0.8 },
  });
  slide1.addText('Key Commercial Themes', {
    x: 5.3, y: 3.75, w: 4.0, h: 0.25, fontSize: 10, bold: true, color: '115E59', fontFace: 'Arial',
  });
  slide1.addText(deck.slide1TrendConcept.keyThemes.map((t) => `• ${t}`).join('\n'), {
    x: 5.3, y: 4.0, w: 4.05, h: 1.0, fontSize: 8.5, color: '0F766E', fontFace: 'Arial',
  });

  // Footer
  slide1.addText('Arina Global Sourcing Co. • Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka', {
    x: 0.5, y: 5.25, w: 6.0, h: 0.2, fontSize: 7.5, color: '94A3B8', fontFace: 'Arial',
  });

  // -------------------------------------------------------------
  // SLIDE 2: PANTONE TCX COLOR PALETTE
  // -------------------------------------------------------------
  const slide2 = pptx.addSlide();
  slide2.background = { color: 'FFFFFF' };

  if (logoData) {
    slide2.addImage({
      data: logoData.startsWith('data:') ? logoData : undefined,
      path: !logoData.startsWith('data:') ? logoData : undefined,
      x: 0.5, y: 0.25, w: 0.45, h: 0.45,
      sizing: { type: 'contain', w: 0.45, h: 0.45 },
    });
  }

  slide2.addText(`ARINA GLOBAL SOURCING CO.  •  ${deck.metadata.season} ${deck.metadata.targetMarket.toUpperCase()}`, {
    x: logoData ? 1.05 : 0.5, y: 0.35, w: 6.0, h: 0.3,
    fontSize: 10, bold: true, color: navy, fontFace: 'Arial',
  });

  slide2.addText(`SLIDE 2/${totalDeckSlides} · PANTONE TCX COLOR PALETTE`, {
    x: 5.0, y: 0.35, w: 4.5, h: 0.3,
    fontSize: 9, bold: true, color: navy, align: 'right', fontFace: 'Arial',
  });

  slide2.addShape(pptx.ShapeType.line, {
    x: 0.5, y: 0.7, w: 9.0, h: 0, line: { color: 'E2E8F0', width: 0.8 },
  });

  slide2.addText(deck.slide2ColorPalette.storyTitle, {
    x: 0.5, y: 0.8, w: 9.0, h: 0.35,
    fontSize: 14, bold: true, color: navy, fontFace: 'Georgia',
  });

  slide2.addText(deck.slide2ColorPalette.storyDescription, {
    x: 0.5, y: 1.15, w: 9.0, h: 0.35,
    fontSize: 9, color: '64748B', fontFace: 'Arial',
  });

  // Swatches
  const palette = deck.slide2ColorPalette.palette;
  const colWidth = 1.65;
  const gap = 0.18;
  for (let c = 0; c < Math.min(palette.length, 5); c++) {
    const item = palette[c];
    const cx = 0.5 + c * (colWidth + gap);

    // Color Box
    slide2.addShape(pptx.ShapeType.roundRect, {
      x: cx, y: 1.65, w: colWidth, h: 1.8, rectRadius: 0.05,
      fill: { color: item.hexCode.replace('#', '') }, line: { color: 'CBD5E1', width: 0.5 },
    });

    slide2.addText(item.name, {
      x: cx, y: 3.55, w: colWidth, h: 0.25,
      fontSize: 10, bold: true, color: navy, fontFace: 'Arial',
    });

    slide2.addText(item.pantoneCode, {
      x: cx, y: 3.8, w: colWidth, h: 0.22,
      fontSize: 8.5, bold: true, color: teal, fontFace: 'Arial',
    });

    slide2.addText(item.role, {
      x: cx, y: 4.02, w: colWidth, h: 0.2,
      fontSize: 8, color: '64748B', fontFace: 'Arial',
    });

    slide2.addText(item.appealRationale, {
      x: cx, y: 4.25, w: colWidth, h: 0.8,
      fontSize: 7.5, color: '334155', fontFace: 'Arial',
    });
  }

  // Footer
  slide2.addText('Arina Global Sourcing Co. • Ashulia & Gazipur Units • DEPZ Dhaka', {
    x: 0.5, y: 5.25, w: 6.0, h: 0.2, fontSize: 7.5, color: '94A3B8', fontFace: 'Arial',
  });

  // -------------------------------------------------------------
  // SLIDES 3 TO 6: INDIVIDUAL COMMERCIAL STYLES
  // -------------------------------------------------------------
  for (let i = 0; i < deck.styles.length; i++) {
    const style = deck.styles[i];
    const slide = pptx.addSlide();
    slide.background = { color: 'FFFFFF' };

    if (logoData) {
      slide.addImage({
        data: logoData.startsWith('data:') ? logoData : undefined,
        path: !logoData.startsWith('data:') ? logoData : undefined,
        x: 0.5, y: 0.22, w: 0.35, h: 0.35,
        sizing: { type: 'contain', w: 0.35, h: 0.35 },
      });
    }

    slide.addText(`ARINA GLOBAL SOURCING CO.  •  ${deck.metadata.season} ${deck.metadata.targetMarket.toUpperCase()}`, {
      x: logoData ? 0.95 : 0.5, y: 0.35, w: 5.5, h: 0.25,
      fontSize: 9, bold: true, color: navy, fontFace: 'Arial',
    });

    slide.addText(`SLIDE ${i + 3}/${totalDeckSlides} · ${style.styleCode} · ${style.commercialName.toUpperCase()}`, {
      x: 5.5, y: 0.35, w: 4.0, h: 0.25,
      fontSize: 9, bold: true, color: navy, fontFace: 'Arial', align: 'right',
    });

    slide.addShape(pptx.ShapeType.line, {
      x: 0.5, y: 0.65, w: 9.0, h: 0, line: { color: 'E2E8F0', width: 0.8 },
    });

    // Model Photo
    const modelData = await resolveImageToDataUri(style.modelPhotoUrl);
    if (modelData) {
      slide.addImage({
        data: modelData.startsWith('data:') ? modelData : undefined,
        path: !modelData.startsWith('data:') ? modelData : undefined,
        x: 0.5, y: 0.85, w: 2.9, h: 4.15,
        sizing: { type: 'cover', w: 2.9, h: 4.15 },
      });
    }

    // Flat Product Photo
    const productData = await resolveImageToDataUri(style.productPhotoUrl);
    if (productData) {
      slide.addImage({
        data: productData.startsWith('data:') ? productData : undefined,
        path: !productData.startsWith('data:') ? productData : undefined,
        x: 3.6, y: 0.85, w: 1.8, h: 1.8,
        sizing: { type: 'contain', w: 1.8, h: 1.8 },
      });
    }

    // Title & Specs
    slide.addText(style.commercialName, {
      x: 5.6, y: 0.85, w: 3.8, h: 0.35,
      fontSize: 13, bold: true, color: navy, fontFace: 'Georgia',
    });

    const specs = [
      { text: 'Fabric: ', options: { bold: true, color: navy } },
      { text: `${style.fabricComposition} (${style.fabricGsmOrGauge})\n`, options: { color: '334155' } },
      { text: 'Fit & Silhouette: ', options: { bold: true, color: navy } },
      { text: `${style.silhouette}\n`, options: { color: '334155' } },
      { text: 'Construction: ', options: { bold: true, color: navy } },
      { text: `${style.constructionDetails}\n`, options: { color: '334155' } },
      { text: 'Est. FOB Price: ', options: { bold: true, color: '0F766E' } },
      { text: `${style.estimatedFobPriceUSD}\n`, options: { bold: true, color: '0F766E' } },
      { text: 'Retail Benchmark: ', options: { bold: true, color: '64748B' } },
      { text: `${style.targetRetailBenchmark}`, options: { color: '475569' } },
    ];
    slide.addText(specs, {
      x: 5.6, y: 1.25, w: 3.8, h: 1.45, fontSize: 8, fontFace: 'Arial',
    });

    // USPs for end customers
    slide.addText('Key USPs for End-Customers:', {
      x: 3.6, y: 2.8, w: 5.8, h: 0.22, fontSize: 8.5, bold: true, color: navy, fontFace: 'Arial',
    });
    slide.addText(style.keySellingPoints.slice(0, 3).map((u) => `★ ${u}`).join('\n'), {
      x: 3.6, y: 3.05, w: 5.8, h: 0.85, fontSize: 7.5, color: '334155', fontFace: 'Arial',
    });

    // Color Swatches
    for (let c = 0; c < Math.min(style.colorways.length, 4); c++) {
      const col = style.colorways[c];
      const cx = 3.6 + c * 1.4;
      slide.addShape(pptx.ShapeType.ellipse, {
        x: cx, y: 4.1, w: 0.25, h: 0.25,
        fill: { color: col.hex.replace('#', '') }, line: { color: 'CBD5E1', width: 0.5 },
      });
      slide.addText(`${col.name}\n${col.pantoneCode}`, {
        x: cx + 0.3, y: 4.05, w: 1.05, h: 0.35, fontSize: 7, color: '475569', fontFace: 'Arial',
      });
    }

    // Detail Photos (Right Edge)
    const fabricData = await resolveImageToDataUri(style.detailFabricPhotoUrl);
    if (fabricData) {
      slide.addImage({
        data: fabricData.startsWith('data:') ? fabricData : undefined,
        path: !fabricData.startsWith('data:') ? fabricData : undefined,
        x: 8.1, y: 3.6, w: 1.4, h: 1.35,
        sizing: { type: 'cover', w: 1.4, h: 1.35 },
      });
    }

    // Footer
    slide.addText('Arina Global Sourcing Co. • Ashulia & Gazipur Units • DEPZ Dhaka', {
      x: 0.5, y: 5.15, w: 6.0, h: 0.25, fontSize: 7.5, color: '94A3B8', fontFace: 'Arial',
    });
  }

  // -------------------------------------------------------------
  // FINAL SLIDE (SLIDE 7): MOQ & LEAD TIME SUMMARY
  // -------------------------------------------------------------
  const slide7 = pptx.addSlide();
  slide7.background = { color: 'F8FAFC' };

  if (logoData) {
    slide7.addImage({
      data: logoData.startsWith('data:') ? logoData : undefined,
      path: !logoData.startsWith('data:') ? logoData : undefined,
      x: 0.5, y: 0.25, w: 0.45, h: 0.45,
      sizing: { type: 'contain', w: 0.45, h: 0.45 },
    });
  }

  slide7.addText(`ARINA GLOBAL SOURCING CO.  •  ${deck.metadata.season} ${deck.metadata.targetMarket.toUpperCase()}`, {
    x: logoData ? 1.05 : 0.5, y: 0.35, w: 6.0, h: 0.3,
    fontSize: 10, bold: true, color: navy, fontFace: 'Arial',
  });

  slide7.addText(`SLIDE ${totalDeckSlides}/${totalDeckSlides} · MOQ & LEAD TIME SUMMARY`, {
    x: 5.0, y: 0.35, w: 4.5, h: 0.3,
    fontSize: 9, bold: true, color: navy, align: 'right', fontFace: 'Arial',
  });

  slide7.addShape(pptx.ShapeType.line, {
    x: 0.5, y: 0.7, w: 9.0, h: 0, line: { color: 'E2E8F0', width: 0.8 },
  });

  // Top Banner
  slide7.addShape(pptx.ShapeType.roundRect, {
    x: 0.5, y: 0.85, w: 9.0, h: 0.75, rectRadius: 0.06,
    fill: { color: navy }, line: { color: navy },
  });
  slide7.addText('COMMERCIAL EXECUTION & FACTORY PRODUCTION ALLOCATION', {
    x: 0.7, y: 0.95, w: 8.6, h: 0.25, fontSize: 9, bold: true, color: '5EEAD4', fontFace: 'Arial',
  });
  slide7.addText(`Prepared for ${deck.metadata.buyerName} • Factory Units: ${deck.slideFinalMoqLeadTime.factoryLocation}`, {
    x: 0.7, y: 1.2, w: 8.6, h: 0.3, fontSize: 11, bold: true, color: white, fontFace: 'Arial',
  });

  // 4 Cards Grid
  const moqData = deck.slideFinalMoqLeadTime;
  slide7.addShape(pptx.ShapeType.roundRect, {
    x: 0.5, y: 1.8, w: 4.35, h: 1.5, rectRadius: 0.06,
    fill: { color: 'FFFFFF' }, line: { color: 'CBD5E1', width: 0.5 },
  });
  slide7.addText('Minimum Order Quantities (MOQ)', {
    x: 0.65, y: 1.9, w: 4.0, h: 0.25, fontSize: 10, bold: true, color: navy, fontFace: 'Arial',
  });
  slide7.addText(`• Per Style: ${moqData.moqPerStyle}\n• Per Colorway: ${moqData.moqPerColorway}\n• Fabric Dye-Lot Min: ${moqData.dyeLotMinimum}`, {
    x: 0.65, y: 2.2, w: 4.0, h: 0.95, fontSize: 8.5, color: '334155', fontFace: 'Arial',
  });

  slide7.addShape(pptx.ShapeType.roundRect, {
    x: 5.15, y: 1.8, w: 4.35, h: 1.5, rectRadius: 0.06,
    fill: { color: 'FFFFFF' }, line: { color: 'CBD5E1', width: 0.5 },
  });
  slide7.addText('Development & Production Lead Times', {
    x: 5.3, y: 1.9, w: 4.0, h: 0.25, fontSize: 10, bold: true, color: navy, fontFace: 'Arial',
  });
  slide7.addText(`• Proto Sample: ${moqData.protoSamplingDays}\n• Fit Sample Approval: ${moqData.fitApprovalDays}\n• Bulk CMT Ex-Factory: ${moqData.bulkProductionDays}`, {
    x: 5.3, y: 2.2, w: 4.0, h: 0.95, fontSize: 8.5, color: '334155', fontFace: 'Arial',
  });

  slide7.addShape(pptx.ShapeType.roundRect, {
    x: 0.5, y: 3.45, w: 4.35, h: 1.5, rectRadius: 0.06,
    fill: { color: 'FFFFFF' }, line: { color: 'CBD5E1', width: 0.5 },
  });
  slide7.addText('Commercial Terms & Duty Benefits', {
    x: 0.65, y: 3.55, w: 4.0, h: 0.25, fontSize: 10, bold: true, color: navy, fontFace: 'Arial',
  });
  slide7.addText(`• Delivery: ${moqData.commercialIncoterm}\n• Payment: ${moqData.paymentTerms}\n• Tariff: ${moqData.dutyFreeAdvantage}`, {
    x: 0.65, y: 3.85, w: 4.0, h: 0.95, fontSize: 8.5, color: '334155', fontFace: 'Arial',
  });

  slide7.addShape(pptx.ShapeType.roundRect, {
    x: 5.15, y: 3.45, w: 4.35, h: 1.5, rectRadius: 0.06,
    fill: { color: 'F0FDFA' }, line: { color: '99F6E4', width: 0.8 },
  });
  slide7.addText('Factory Accreditations & Compliance', {
    x: 5.3, y: 3.55, w: 4.0, h: 0.25, fontSize: 10, bold: true, color: '115E59', fontFace: 'Arial',
  });
  slide7.addText(moqData.complianceCertifications.map((c) => `✔ ${c}`).join('\n'), {
    x: 5.3, y: 3.85, w: 4.0, h: 0.95, fontSize: 8.5, color: '0F766E', fontFace: 'Arial',
  });

  // Footer
  slide7.addText('Arina Global Sourcing Co. • Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka', {
    x: 0.5, y: 5.25, w: 6.0, h: 0.2, fontSize: 7.5, color: '94A3B8', fontFace: 'Arial',
  });

  return pptx;
}

export async function exportFullBuyerDeckToPPTX(deck: ExtendedBuyerPresentationDeck, filename?: string): Promise<void> {
  const pptx = await buildFullBuyerPPTX(deck);
  await pptx.writeFile({ fileName: filename || 'Arina_Global_' + deck.metadata.season + '_' + deck.metadata.buyerName.replace(/\s+/g, '_') + '_Presentation.pptx' });
}


