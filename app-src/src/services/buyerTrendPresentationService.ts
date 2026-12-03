import { BuyerProductSlideData } from '../data/productSlidesData';
import { presentationSynthesisService } from './presentationSynthesisService';
import { getSessionSecret } from './sessionSecrets';
import { providerService } from './providerService';

export interface ColorSwatchItem {
  name: string;
  pantoneCode: string; // e.g. "Pantone 14-4112 TCX Skyway"
  hexCode: string;     // e.g. "#83A8C6"
  role: 'Core Base' | 'Seasonal Accent' | 'Commercial Neutral' | 'Highlight Trim';
  appealRationale: string;
}

export interface ProposedCommercialStyle {
  styleNumber: string;         // e.g. "AGS-SS27-01"
  styleCode: string;           // "STYLE 01"
  commercialName: string;      // e.g. "Open-Knit Resort Camp-Collar Polo"
  category: string;            // e.g. "Knitwear"
  silhouette: string;          // e.g. "Relaxed Boxy Fit with Dropped Shoulders"
  keySellingPoints: string[];  // USPs for end customers
  constructionDetails: string; // Neckline, stitch, hems, button details
  fabricComposition: string;   // e.g. "100% BCI Combed Cotton"
  fabricGsmOrGauge: string;    // e.g. "220 GSM · 12GG Open Pointelle"
  estimatedFobPriceUSD: string;// e.g. "$4.80 - $5.50 FOB Chittagong"
  targetRetailBenchmark: string;// e.g. "£32 - £38 (UK) / €38 - €45 (EU)"
  designRationale?: string;
  division?: string;
  uspTagline?: string;
  stylingNote?: string;
  allocationTier?: string;
  colorways: { name: string; pantoneCode: string; hex: string }[];
  modelPhotoUrl: string;
  productPhotoUrl: string;
  detailFabricPhotoUrl: string;
  detailHemPhotoUrl: string;
  visualSource?: 'illustrative-reference' | 'user-uploaded' | 'generated';
}

export interface BuyerPresentationDeck {
  id: string;
  metadata: {
    buyerName: string;
    season: string;
    targetMarket: string;
    productCategory: string;
    priceTier: 'Value / Commercial' | 'Mid-Market / Elevated' | 'Premium / Designer-Inspired';
    deckTitle: string;
    deckSubtitle: string;
    dateGenerated: string;
    companyName: string;
    factoryUnits: string;
    leadDesigner: string;
    confidentiality: string;
    department?: string;
    targetRetailPrice?: string;
    targetFOBPrice?: string;
    customerRequirements?: string;
    trendResearchNote?: string;
    providerLabel?: string;
    targetSlideCount?: number;
  };
  slide1TrendConcept: {
    conceptTitle: string;
    targetBuyerContext: string;
    consumerInsight: string;
    macroDrivers: string;
    lifestyleShifts: string;
    textileDirection: string;
    keyThemes: string[];
    provenanceNote?: string;
  };
  slide2ColorPalette: {
    storyTitle: string;
    storyDescription: string;
    palette: ColorSwatchItem[];
  };
  styles: ProposedCommercialStyle[];
  slideFinalMoqLeadTime: {
    moqPerStyle: string;
    moqPerColorway: string;
    dyeLotMinimum: string;
    protoSamplingDays: string;
    fitApprovalDays: string;
    bulkProductionDays: string;
    commercialIncoterm: string;
    paymentTerms: string;
    dutyFreeAdvantage: string;
    complianceCertifications: string[];
    factoryLocation: string;
  };
}

export interface BuyerPresentationParams {
  buyerName: string;
  season: string;
  targetMarket: string;
  productCategory: string;
  priceTier: 'Value / Commercial' | 'Mid-Market / Elevated' | 'Premium / Designer-Inspired';
  prompt?: string;
  imageQuality?: string;
  targetSlideCount?: number;
  department?: string;
  targetRetailPrice?: string;
  targetFOBPrice?: string;
  customerRequirements?: string;
  preferredMaterials?: string;
  preferredColors?: string;
  fitPreference?: string;
  provider?: 'gemini' | 'openai';
}

export class BuyerTrendPresentationService {
  /** Generates AI output only. Local template synthesis is an explicit separate operation. */
  async generatePresentation(params: BuyerPresentationParams): Promise<BuyerPresentationDeck> {
    const {
      buyerName = 'European Fashion Retailer',
      season = 'SS27',
      targetMarket = 'UK & EU',
      productCategory = 'Knitwear & Sweaters',
      priceTier = 'Mid-Market / Elevated',
      prompt = '',
    } = params;

    if (params.provider === 'openai') {
      const result = await providerService.generateProposalConcepts({
        prompt: this.buildFullPrompt(params), targetMarket, season,
        division: params.department || 'Apparel', productCategory,
        buyerType: buyerName, numberOfStyles: `${Math.max(1, (params.targetSlideCount || 7) - 3)} styles`,
        styleQuality: priceTier, provider: 'openai',
      });
      if (!result.success || !result.data) throw new Error(result.error || 'OpenAI returned no proposal data.');
      return this.adaptBackendResponse(result.data, params);
    }

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      {
        const geminiKey = getSessionSecret('secure_gemini_api_key');
        if (geminiKey?.trim()) headers['x-gemini-api-key'] = geminiKey.trim();
        const openAiKey = getSessionSecret('secure_openai_api_key');
        if (openAiKey?.trim()) headers['x-openai-api-key'] = openAiKey.trim();
      }

      const endpoint = typeof window !== 'undefined'
        ? '/api/gemini/trend-presentation'
        : 'http://localhost:3000/api/gemini/trend-presentation';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          buyerName,
          season,
          targetMarket,
          productCategory,
          priceTier,
          prompt,
          department: params.department || 'Apparel',
          targetRetailPrice: params.targetRetailPrice || '',
          targetFOBPrice: params.targetFOBPrice || '',
          customerRequirements: params.customerRequirements || '',
          preferredMaterials: params.preferredMaterials || '',
          preferredColors: params.preferredColors || '',
          fitPreference: params.fitPreference || '',
          targetSlideCount: params.targetSlideCount || 7,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success || !json.data || json.isCalibrated) {
        throw new Error(json.message || `Gemini proposal request failed (${res.status}).`);
      }
      return this.adaptBackendResponse(json.data, params);
    } catch (err) {
      throw err instanceof Error ? err : new Error('AI proposal generation failed.');
    }
  }

  private buildFullPrompt(params: BuyerPresentationParams): string {
    return [
      params.prompt || '',
      `Buyer/brand: ${params.buyerName}`,
      `Target market: ${params.targetMarket}; season/year: ${params.season}`,
      `Department: ${params.department || 'Apparel'}; product category: ${params.productCategory}`,
      `Target retail: ${params.targetRetailPrice || 'not supplied'}; target FOB: ${params.targetFOBPrice || 'not supplied'}`,
      `Customer requirements: ${params.customerRequirements || 'not supplied'}`,
      `Preferred materials: ${params.preferredMaterials || 'not supplied'}; colors: ${params.preferredColors || 'not supplied'}; fit: ${params.fitPreference || 'not supplied'}`,
      `Create ${Math.max(1, (params.targetSlideCount || 7) - 3)} distinct product styles. Do not invent buyer requirements, citations, sales data, or current trend evidence. Mark unsourced direction as unverified.`,
    ].join('\n');
  }

  /**
   * Adapts backend response to BuyerPresentationDeck schema
   */
  private adaptBackendResponse(data: any, params: BuyerPresentationParams): BuyerPresentationDeck {
    const today = new Date().toISOString().split('T')[0];
    const isSummer = params.season.toUpperCase().includes('SS') || params.season.toLowerCase().includes('summer');

    // Synthesize photographic assets matching category & season
    const samplePhotos = presentationSynthesisService.synthesizeCollectionFromPrompt(
      `${params.season} ${params.productCategory} ${params.buyerName}`,
      params.season,
      'Both',
      params.productCategory,
      4
    );

    const rawStyles = data.commercialStyles || data.styles || [];
    const styles: ProposedCommercialStyle[] = rawStyles.slice(0, 4).map((item: any, idx: number) => {
      const num = String(idx + 1).padStart(2, '0');
      const fallbackPhoto = samplePhotos[idx % samplePhotos.length];

      const fab = typeof item.technicalFabrication === 'string'
        ? item.technicalFabrication
        : item.technicalFabrication?.composition || fallbackPhoto.fabrication;

      const gsm = item.technicalFabrication?.weightGsmOrGauge ||
        (isSummer ? '180 - 240 GSM · 12GG' : '360 - 450 GSM · 7GG');

      const dt = typeof item.keyDetailsAndConstruction === 'string'
        ? item.keyDetailsAndConstruction
        : [
            item.keyDetailsAndConstruction?.necklineOrCollar,
            item.keyDetailsAndConstruction?.sleeveAndCuff,
            item.keyDetailsAndConstruction?.seamAndStitchSpecs,
          ].filter(Boolean).join(', ') || fallbackPhoto.details;

      const usps = Array.isArray(item.keySellingPoints) && item.keySellingPoints.length > 0
        ? item.keySellingPoints
        : [
            `High visual appeal on retail floor and digital lookbooks with tactile premium hand-feel`,
            `Engineered for durable shape retention after home laundry, eliminating seam twist`,
            `Sustainable certification compliance (OEKO-TEX Standard 100 & GOTS Cotton)`,
            `Strong margin structure offering high consumer perceived value at accessible price-point`,
          ];

      const rawCols = item.colorVariants || item.colour_options || fallbackPhoto.colorOptions || [];
      const cols = rawCols.map((c: any, cIdx: number) => ({
        name: c.name || `Colorway ${cIdx + 1}`,
        pantoneCode: c.pantoneCode || 'Visual reference — confirm Pantone code',
        hex: c.hexCode || c.hex || '#333333',
      }));

      return {
        styleNumber: item.styleNumber || `AGS-${params.season}-${num}`,
        styleCode: `STYLE ${num}`,
        commercialName: item.commercialName || item.style_title || fallbackPhoto.productName,
        category: item.category || params.productCategory,
        silhouette: item.silhouette || fallbackPhoto.fit,
        keySellingPoints: usps,
        constructionDetails: dt,
        fabricComposition: fab,
        fabricGsmOrGauge: gsm,
        estimatedFobPriceUSD: params.targetFOBPrice ? `Buyer target: ${params.targetFOBPrice}` : 'FOB target not supplied — costing review required',
        targetRetailBenchmark: params.targetRetailPrice ? `Buyer target: ${params.targetRetailPrice}` : 'Retail target not supplied — buyer confirmation required',
        designRationale: item.designRationale || item.rationale || 'Design rationale to be reviewed with the buyer.',
        colorways: cols,
        modelPhotoUrl: fallbackPhoto.modelPhotoUrl,
        productPhotoUrl: fallbackPhoto.productPhotoUrl,
        detailFabricPhotoUrl: fallbackPhoto.detailFabricPhotoUrl,
        detailHemPhotoUrl: fallbackPhoto.detailHemPhotoUrl,
        visualSource: 'illustrative-reference',
      };
    });

    const palette: ColorSwatchItem[] = (data.moodAndColorDirection?.palette || []).map((col: any, idx: number) => ({
      name: col.name || `Seasonal Shade ${idx + 1}`,
      pantoneCode: col.pantoneCode || 'Visual reference — confirm Pantone code',
      hexCode: col.hexCode || col.hex || '#4A5568',
      role: col.usageRole || (idx === 0 ? 'Core Base' : idx === 1 ? 'Seasonal Accent' : 'Commercial Neutral'),
      appealRationale: col.description || col.appealRationale || `High commercial adoption for ${params.season} multi-channel retail.`,
    }));

    return {
      id: `pres-${Date.now()}`,
      metadata: {
        buyerName: params.buyerName,
        season: params.season,
        targetMarket: params.targetMarket,
        productCategory: params.productCategory,
        priceTier: params.priceTier,
        deckTitle: data.metadata?.deckTitle || `${params.season} Commercial Trend & Style Proposal for ${params.buyerName}`,
        deckSubtitle: data.metadata?.deckSubtitle || `Executive Fashion Trend Forecasting, Technical Fabrications & High-Sell-Through Product Architecture`,
        dateGenerated: today,
        companyName: 'Arina Global Sourcing Co.',
        factoryUnits: 'Ashulia & Gazipur Units • BGMEA #4821 • DEPZ Dhaka',
        leadDesigner: 'Tanjilur Rahman, Senior Fashion Merchandiser & Apparel Technologist',
        confidentiality: 'Strictly Confidential · Buyer Pitch Deck & Production Allocation',
        department: params.department || 'Apparel',
        targetRetailPrice: params.targetRetailPrice || '',
        targetFOBPrice: params.targetFOBPrice || '',
        customerRequirements: params.customerRequirements || '',
        trendResearchNote: 'AI-generated directional guidance; no live market sources were connected or verified.',
        providerLabel: params.provider === 'openai' ? 'OpenAI' : 'Gemini',
        targetSlideCount: params.targetSlideCount || 7,
      },
      slide1TrendConcept: {
        conceptTitle: data.moodAndColorDirection?.colorStoryTitle || `${params.season} "Refined Solace & Modern Craft"`,
        targetBuyerContext: `Prepared as a concept draft for ${params.buyerName} in ${params.targetMarket}. Confirm buyer requirements, pricing, and product feasibility before presenting.`,
        consumerInsight: `Design hypothesis for ${params.targetMarket}: validate customer preferences and sell-through assumptions with the buyer; no market research source is connected.`,
        macroDrivers: 'No live legal, regulatory, sales, or market sources were connected. Independently verify compliance, tariff, and market claims before use.',
        lifestyleShifts: `Creative direction hypothesis for ${params.season} ${params.department || 'apparel'}: align with the customer requirements supplied in this brief; not verified market evidence.`,
        textileDirection: params.preferredMaterials || (isSummer ? 'Suggested material direction only: evaluate lightweight constructions and validate composition, GSM, cost, and certifications with suppliers.' : 'Suggested material direction only: evaluate suitable warm-weight constructions and validate composition, gauge, cost, and certifications with suppliers.'),
        keyThemes: [
          'Tactile Surface Interest & Micro-Textures',
          'Material and certification choices subject to buyer and supplier verification',
          'Relaxed Modern Fit Blocks with Tailored Proportions',
          'Retail positioning to validate with buyer and current market research',
        ],
        provenanceNote: 'AI-generated directional guidance · not verified current market research · no external sources connected',
      },
      slide2ColorPalette: {
        storyTitle: `${params.season} Commercial Color Narrative: Earth & Mineral Contrast`,
        storyDescription: `Proposed visual color direction for ${params.targetMarket}; palette and Pantone references are concepts and must be confirmed with the buyer and mill.`,
        palette: palette.length >= 4 ? palette : this.getDefaultPalette(isSummer),
      },
      styles: styles.length >= Math.max(1, (params.targetSlideCount || 7) - 3) ? styles.slice(0, Math.max(1, (params.targetSlideCount || 7) - 3)) : this.getDefaultStyles(params),
      slideFinalMoqLeadTime: {
        moqPerStyle: 'To be confirmed with buyer and factory',
        moqPerColorway: 'To be confirmed with buyer and mill',
        dyeLotMinimum: 'Supplier confirmation required',
        protoSamplingDays: 'Supplier confirmation required',
        fitApprovalDays: 'Buyer calendar confirmation required',
        bulkProductionDays: 'T&A planning required; confirm with factory',
        commercialIncoterm: 'To be agreed in quotation',
        paymentTerms: 'To be agreed with buyer',
        dutyFreeAdvantage: 'No tariff or duty claim provided; verify against current official rules and rules of origin.',
        complianceCertifications: ['List only buyer-required or supplier-verified certifications.'],
        factoryLocation: 'Ashulia & Gazipur Units • DEPZ Dhaka, Bangladesh',
      },
    };
  }

  /**
   * Synthesizes a calibrated 7-slide deck when offline or no API key is set
   */
  synthesizeCalibratedDeck(params: BuyerPresentationParams): BuyerPresentationDeck {
    const today = new Date().toISOString().split('T')[0];
    const isSummer = params.season.toUpperCase().includes('SS') || params.season.toLowerCase().includes('summer');

    const requestedColors = (params.preferredColors || '').split(/[,;\n]/).map((v) => v.trim()).filter(Boolean);
    const defaultPalette = this.getDefaultPalette(isSummer).map((color, index) => {
      const preference = requestedColors[index];
      if (!preference) return { ...color };
      const hex = preference.match(/#[0-9a-fA-F]{6}/)?.[0];
      const name = preference.replace(/#[0-9a-fA-F]{6}/, '').trim() || `Buyer color ${index + 1}`;
      return { ...color, name, hexCode: hex || color.hexCode, pantoneCode: 'Buyer reference — confirm Pantone code', appealRationale: 'Buyer-preferred color reference; confirm lab dip and approval.' };
    });
    const defaultStyles = this.getDefaultStyles(params);

    return {
      id: `pres-${Date.now()}`,
      metadata: {
        buyerName: params.buyerName || 'High-Street Retail Partner',
        season: params.season,
        targetMarket: params.targetMarket,
        productCategory: params.productCategory,
        priceTier: params.priceTier,
        deckTitle: `${params.season} Commercial Trend & Style Proposal for ${params.buyerName || 'Retail Buyer'}`,
        deckSubtitle: `Editable concept draft · review buyer requirements, product feasibility, and costing before use`,
        dateGenerated: today,
        companyName: 'Arina Global Sourcing Co.',
        factoryUnits: 'Factory details not supplied',
        leadDesigner: 'Design team details not supplied',
        confidentiality: 'Buyer presentation draft',
        department: params.department || 'Apparel',
        targetRetailPrice: params.targetRetailPrice || '',
        targetFOBPrice: params.targetFOBPrice || '',
        customerRequirements: params.customerRequirements || '',
        trendResearchNote: 'Offline concept template; not AI output or verified current market research.',
        providerLabel: 'Offline template',
        targetSlideCount: params.targetSlideCount || 7,
      },
      slide1TrendConcept: {
        conceptTitle: isSummer
          ? `${params.season} "Warm Tactile Serenity & Coastal Craft"`
          : `${params.season} "Cocoon Architectural Heritage & Modular Comfort"`,
        targetBuyerContext: `Concept draft for ${params.buyerName || 'the selected buyer'} in ${params.targetMarket}. Confirm the brief and commercial requirements before use.`,
        consumerInsight: `Design hypothesis only: validate consumer preferences, sell-through assumptions, and market positioning with buyer research.`,
        macroDrivers: 'No live legal, regulatory, sales, or market sources are connected. Verify any compliance and tariff claims independently.',
        lifestyleShifts: `Creative hypothesis for ${params.productCategory}; it is not verified current trend research.`,
        textileDirection: params.preferredMaterials || 'Material direction not supplied. Add preferred materials and validate composition, GSM/gauge, cost, and certifications with suppliers.',
        keyThemes: [
          'Tactile Surface Interest & Micro-Rib Textures',
          'Confirm material and certification requirements with buyer and supplier',
          'Modern Relaxed Proportions with Clean Finishes',
          'Verify any tariff or duty treatment using current official rules and origin documentation',
        ],
        provenanceNote: 'Offline concept template · not AI output · not verified current market research',
      },
      slide2ColorPalette: {
        storyTitle: `${params.season} Pantone TCX Harmonized Trend Story`,
        storyDescription: 'Illustrative color concepts only. Confirm all colors and Pantone references with the buyer and mill.',
        palette: defaultPalette,
      },
      styles: defaultStyles,
      slideFinalMoqLeadTime: {
        moqPerStyle: 'Buyer/factory confirmation required',
        moqPerColorway: 'Buyer/mill confirmation required',
        dyeLotMinimum: 'Supplier confirmation required',
        protoSamplingDays: 'Supplier confirmation required',
        fitApprovalDays: 'Buyer calendar confirmation required',
        bulkProductionDays: 'Factory T&A confirmation required',
        commercialIncoterm: 'To be agreed in quotation',
        paymentTerms: 'To be agreed with buyer',
        dutyFreeAdvantage: 'No tariff or duty claim provided. Verify current official rules and origin requirements.',
        complianceCertifications: ['List only buyer-required or supplier-verified certifications.'],
        factoryLocation: 'Supplier location not supplied',
      },
    };
  }

  private getDefaultPalette(isSummer: boolean): ColorSwatchItem[] {
    if (isSummer) {
      return [
        {
          name: 'Chalk Ecru',
          pantoneCode: 'Pantone 11-0601 TCX',
          hexCode: '#F4F1EA',
          role: 'Core Base',
          appealRationale: 'Essential commercial volume base. Clean, optic-soft warm ivory that outperforms harsh white at retail.',
        },
        {
          name: 'Coastal Sky',
          pantoneCode: 'Pantone 14-4112 TCX',
          hexCode: '#83A8C6',
          role: 'Seasonal Accent',
          appealRationale: 'Illustrative seasonal color idea; confirm buyer preference and garment lab dip.',
        },
        {
          name: 'Mineral Sage',
          pantoneCode: 'Pantone 16-0213 TCX',
          hexCode: '#829377',
          role: 'Commercial Neutral',
          appealRationale: 'Illustrative neutral color idea; confirm with the buyer.',
        },
        {
          name: 'Terracotta Ember',
          pantoneCode: 'Pantone 18-1440 TCX',
          hexCode: '#B55A46',
          role: 'Seasonal Accent',
          appealRationale: 'Illustrative seasonal color idea; test against the approved collection palette.',
        },
        {
          name: 'Midnight Navy',
          pantoneCode: 'Pantone 19-4024 TCX',
          hexCode: '#1B2433',
          role: 'Core Base',
          appealRationale: 'Illustrative core color idea; confirm shade standard with the buyer and mill.',
        },
      ];
    }

    return [
      {
        name: 'Highland Oat',
        pantoneCode: 'Pantone 13-0401 TCX',
        hexCode: '#DCD4C4',
        role: 'Commercial Neutral',
        appealRationale: 'Luxurious cocoon neutral that anchors autumn/winter knitwear collections with quiet elegance.',
      },
      {
        name: 'Warm Camel Cord',
        pantoneCode: 'Pantone 16-1325 TCX',
        hexCode: '#B78C5E',
        role: 'Seasonal Accent',
        appealRationale: 'Heritage outerwear tone that signals premium artisanal quality and high perceived value.',
      },
      {
        name: 'Forest Spruce',
        pantoneCode: 'Pantone 19-5411 TCX',
        hexCode: '#26382B',
        role: 'Seasonal Accent',
        appealRationale: 'Deep, saturated botanical dark green driving high sell-through in cold-weather assortments.',
      },
      {
        name: 'Heather Charcoal',
        pantoneCode: 'Pantone 18-3907 TCX',
        hexCode: '#3A3D42',
        role: 'Core Base',
        appealRationale: 'High-volume commercial essential with rich depth and reduced visible lint or wear.',
      },
      {
        name: 'Raven Matte Black',
        pantoneCode: 'Pantone 19-4007 TCX',
        hexCode: '#1A1C1E',
        role: 'Core Base',
        appealRationale: 'Foundational silhouette anchor with deep pigment saturation and excellent colorfastness.',
      },
    ];
  }

  private getDefaultStyles(params: BuyerPresentationParams, customCount?: number): ProposedCommercialStyle[] {
    const isSummer = params.season.toUpperCase().includes('SS') || params.season.toLowerCase().includes('summer');
    const isWoven = params.productCategory.toLowerCase().includes('woven');
    const isSweater = params.productCategory.toLowerCase().includes('sweater');

    const stylesCount = customCount || Math.max(1, (params.targetSlideCount || 7) - 3);

    // Use curated catalog from presentationSynthesisService
    const generated = presentationSynthesisService.synthesizeCollectionFromPrompt(
      `${params.season} ${params.productCategory} ${params.buyerName}`,
      params.season,
      'Both',
      params.productCategory,
      stylesCount
    );

    return generated.slice(0, stylesCount).map((slide, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const usps = [
        `Concept draft for ${params.buyerName || 'the selected buyer'}; validate against the approved brief`,
        'Confirm material performance, care, and test standards with buyer and supplier',
        'Review fit, construction, and production feasibility before sampling',
      ];

      return {
        styleNumber: `AGS-${params.season}-${num}`,
        styleCode: `STYLE ${num}`,
        commercialName: slide.productName,
        category: slide.category || params.productCategory,
        silhouette: params.fitPreference || slide.fit,
        keySellingPoints: usps,
        constructionDetails: slide.details,
        fabricComposition: params.preferredMaterials || `${slide.fabrication} (concept reference; confirm with buyer and supplier)`,
        fabricGsmOrGauge: 'To be confirmed from approved fabric specification',
        estimatedFobPriceUSD: params.targetFOBPrice ? `Buyer target: ${params.targetFOBPrice}` : 'FOB target not supplied — costing review required',
        targetRetailBenchmark: params.targetRetailPrice ? `Buyer target: ${params.targetRetailPrice}` : 'Retail target not supplied — buyer confirmation required',
        designRationale: params.customerRequirements || `Draft silhouette direction for ${params.department || 'apparel'}; review with the buyer.`,
        colorways: slide.colorOptions.map((c, cIdx) => ({
          name: c.name,
          pantoneCode: 'Visual reference — confirm Pantone code',
          hex: c.hex,
        })),
        modelPhotoUrl: slide.modelPhotoUrl,
        productPhotoUrl: slide.productPhotoUrl,
        detailFabricPhotoUrl: slide.detailFabricPhotoUrl,
        detailHemPhotoUrl: slide.detailHemPhotoUrl,
        visualSource: 'illustrative-reference',
      };
    });
  }

  private getFobBand(priceTier: string, category: string, indexOffset = 0): string {
    const base = priceTier.includes('Value')
      ? 3.60 + indexOffset * 0.40
      : priceTier.includes('Premium')
      ? 6.80 + indexOffset * 0.70
      : 4.80 + indexOffset * 0.50;
    
    return `$${base.toFixed(2)} - $${(base + 0.80).toFixed(2)} FOB Chittagong`;
  }

  private getRetailBenchmark(priceTier: string, market: string, indexOffset = 0): string {
    const isUK = market.includes('UK');
    const isUSA = market.includes('USA');
    
    if (priceTier.includes('Value')) {
      return isUK ? `£18 - £22 (RRP)` : isUSA ? `$24 - $30 (MSRP)` : `€22 - €28`;
    }
    if (priceTier.includes('Premium')) {
      return isUK ? `£55 - £75 (RRP)` : isUSA ? `$78 - $110 (MSRP)` : `€65 - €90`;
    }
    // Mid-Market default
    return isUK ? `£32 - £42 (RRP)` : isUSA ? `$45 - $58 (MSRP)` : `€38 - €48`;
  }
}

export const buyerTrendPresentationService = new BuyerTrendPresentationService();
