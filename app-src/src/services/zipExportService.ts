import JSZip from 'jszip';
import { SixPageTrendPresentation, CommercialStyleSpec } from '../types';

export async function exportPresentationAssetZip(
  presentation: SixPageTrendPresentation,
  filename?: string
): Promise<void> {
  const zip = new JSZip();

  const season = presentation.metadata.season || 'SS28';
  const market = presentation.metadata.targetMarket || 'UK';

  // 1. Root README.txt
  const sourcesText =
    presentation.trendResearch?.sources
      ?.map(
        (s, idx) =>
          `[${idx + 1}] ${s.title} (${s.publisher}, ${s.publicationDate})\n    Claim: ${s.claimSupported}\n    URL: ${s.url} (Confidence: ${s.confidence})`
      )
      .join('\n\n') || 'None recorded.';

  const readmeContent = `========================================================================
ARINA GLOBAL SOURCING CO. — BUYER PRESENTATION ASSET PACKAGE
========================================================================
Collection: ${presentation.metadata.deckTitle}
Season: ${presentation.metadata.season}
Market: ${presentation.metadata.targetMarket}
Division: ${presentation.metadata.division}
Product Category: ${presentation.metadata.productCategory}
Date Generated: ${presentation.metadata.dateGenerated}
Factory Facilities: Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka

CONTENTS OF THIS PACKAGE:
1. /specs/
   - specs-summary.csv: Full commercial & technical manufacturing specifications.
   - presentation-model.json: Machine-readable presentation structure.
2. /images/
   - Generated editorial lifestyle photos, flat CAD garment sketches, and swatches.
3. /research/
   - trend-intelligence.txt: Dated citations, macroeconomic drivers, and risk factors.

TREND RESEARCH CITATIONS (${presentation.trendResearch?.isDeskHypothesis ? 'Desk Hypothesis' : 'Trade Assortment'} as of ${presentation.trendResearch?.asOfDate || '2026'}):
${sourcesText}

COMMERCIAL DISCLAIMER:
Style concepts and specifications are proprietary proposals created by Arina Global Sourcing Co.
Costing bands and production lead times are indicative factory estimates for buyer review.
Final prices subject to buyer sample approval and signed sales contract.
========================================================================`;

  zip.file('README.txt', readmeContent);

  // 2. Specs CSV
  const csvHeaders = [
    'Style Number',
    'Commercial Name',
    'Category',
    'Silhouette',
    'Fabric Composition',
    'Weave / Knit Structure',
    'Weight (GSM / Gauge)',
    'Yarn Count / Finish',
    'Fit Block',
    'Sizing Scale',
    'Target FOB Band (USD)',
    'Target MOQ (pcs)',
    'Colorways',
    'Certifications',
  ];

  const csvRows = presentation.commercialStyles.map((s: CommercialStyleSpec) => {
    const colors = s.colorVariants?.map((c) => `${c.name} (${c.hexCode})`).join('; ') || '';
    const certs = s.technicalFabrication.certifications?.join('; ') || 'OEKO-TEX 100';

    return [
      `"${s.styleNumber}"`,
      `"${s.commercialName}"`,
      `"${s.category}"`,
      `"${s.silhouette}"`,
      `"${s.technicalFabrication.composition}"`,
      `"${s.technicalFabrication.fabricWeaveOrKnit}"`,
      `"${s.technicalFabrication.weightGsmOrGauge}"`,
      `"${s.technicalFabrication.yarnCountOrFinish}"`,
      `"${s.fitBlockAndSizing.fitBlockName}"`,
      `"${s.fitBlockAndSizing.sizingScale}"`,
      `"${s.estimatedFobBand || presentation.commercialTermsEstimate?.targetCostBand || '$4.50 - $7.50'}"`,
      `"${s.targetMoq || presentation.commercialTermsEstimate?.estimatedMoq || '1,200 pcs'}"`,
      `"${colors}"`,
      `"${certs}"`,
    ].join(',');
  });

  const csvContent = [csvHeaders.join(','), ...csvRows].join('\n');
  zip.folder('specs')?.file('specs-summary.csv', csvContent);
  zip.folder('specs')?.file('presentation-model.json', JSON.stringify(presentation, null, 2));

  // 3. Trend Intelligence text
  if (presentation.trendResearch) {
    const tr = presentation.trendResearch;
    const researchText = `TREND INTELLIGENCE & SOURCING REPORT
Theme: ${tr.themeTitle}
As of: ${tr.asOfDate} (${tr.isDeskHypothesis ? 'Desk Hypothesis' : 'Trade Assortment'})

MACROECONOMIC DRIVERS:
${tr.macroeconomicDrivers}

CONSUMER LIFESTYLE SHIFTS:
${tr.consumerLifestyleShifts}

FABRIC & KNIT DIRECTIONS:
${tr.fabricAndKnitDirections}

COLOR & PRINT STORY:
${tr.colorAndPrintDirection}

COMMERCIAL OPPORTUNITY:
${tr.commercialOpportunity}

RISKS & COUNTER-SIGNALS:
${tr.risksAndCounterSignals}
`;
    zip.folder('research')?.file('trend-intelligence.txt', researchText);
  }

  // 4. Images Folder
  const imgFolder = zip.folder('images');

  presentation.commercialStyles.forEach((style: CommercialStyleSpec, idx: number) => {
    const num = style.styleNumber.replace(/[^a-zA-Z0-9_-]/g, '_');

    // Standalone product image
    if (style.standaloneProductImage) {
      if (style.standaloneProductImage.startsWith('data:image/png;base64,')) {
        const base64 = style.standaloneProductImage.replace('data:image/png;base64,', '');
        imgFolder?.file(`${num}_flat_cad.png`, base64, { base64: true });
      } else if (style.standaloneProductImage.startsWith('data:image/jpeg;base64,')) {
        const base64 = style.standaloneProductImage.replace('data:image/jpeg;base64,', '');
        imgFolder?.file(`${num}_flat_cad.jpg`, base64, { base64: true });
      } else if (style.standaloneProductImage.startsWith('data:image/svg+xml')) {
        const svgDecoded = decodeURIComponent(
          style.standaloneProductImage.replace('data:image/svg+xml;utf8,', '')
        );
        imgFolder?.file(`${num}_flat_cad.svg`, svgDecoded);
      }
    }

    // Model wearing product image
    if (style.modelWearingProductImage) {
      if (style.modelWearingProductImage.startsWith('data:image/png;base64,')) {
        const base64 = style.modelWearingProductImage.replace('data:image/png;base64,', '');
        imgFolder?.file(`${num}_editorial_model.png`, base64, { base64: true });
      } else if (style.modelWearingProductImage.startsWith('data:image/jpeg;base64,')) {
        const base64 = style.modelWearingProductImage.replace('data:image/jpeg;base64,', '');
        imgFolder?.file(`${num}_editorial_model.jpg`, base64, { base64: true });
      } else if (style.modelWearingProductImage.startsWith('data:image/svg+xml')) {
        const svgDecoded = decodeURIComponent(
          style.modelWearingProductImage.replace('data:image/svg+xml;utf8,', '')
        );
        imgFolder?.file(`${num}_editorial_model.svg`, svgDecoded);
      }
    }
  });

  // Generate zip blob and trigger browser download
  const blob = await zip.generateAsync({ type: 'blob' });
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename || `Arina_Global_Proposal_Assets_${season}_${market}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(downloadUrl);
}
