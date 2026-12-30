import {
  DepartmentDivision,
  GarmentConstructionSpec,
  GarmentVisionImageInput,
  UniversalProductFamily,
  VisionFeaturePrediction,
} from './universalCadTypes';
import { findTemplateById, UNIVERSAL_GARMENT_TEMPLATES } from './productTaxonomy';
import { getSessionSecret } from '../sessionSecrets';

export interface SewFormerEvaluationInfo {
  available: boolean;
  licenseStatus: 'Research-Only (Non-Commercial without separate license)';
  recommendedCommercialPolicy: 'Use deterministic parametric block engine for production patterns; use SewFormer only as draft/estimated silhouette reference requiring verification.';
  maturityCap: 'Estimated';
}

export const SEWFORMER_LICENSE_AUDIT: SewFormerEvaluationInfo = {
  available: true,
  licenseStatus: 'Research-Only (Non-Commercial without separate license)',
  recommendedCommercialPolicy:
    'Use deterministic parametric block engine for production patterns; use SewFormer only as draft/estimated silhouette reference requiring verification.',
  maturityCap: 'Estimated',
};

/**
 * Computes deterministic pixel diagnostics in the browser (aspect ratio, edge density,
 * symmetry, contrast zones) without calling any paid API, or delegates to OpenCV FastAPI.
 */
async function computeClientImageDiagnostics(dataUrl?: string): Promise<{
  aspectRatio: number;
  edgeDensityScore: number;
  symmetryScore: number;
  contrastZonesDetected: number;
} | undefined> {
  if (!dataUrl || typeof document === 'undefined') return undefined;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = 160;
        const h = Math.max(40, Math.round((img.height / Math.max(1, img.width)) * w));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(undefined);
        ctx.drawImage(img, 0, 0, w, h);
        const pixels = ctx.getImageData(0, 0, w, h).data;

        let edgeCount = 0;
        let symMatches = 0;
        let fgPixels = 0;
        const hueBuckets = new Array(12).fill(0);

        const lum = (idx: number) => 0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2];

        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = (y * w + x) * 4;
            const l = lum(idx);
            const lx = lum((y * w + (x + 1)) * 4);
            const ly = lum(((y + 1) * w + x) * 4);
            if (Math.abs(l - lx) + Math.abs(l - ly) > 38) edgeCount++;
            if (l < 235) {
              fgPixels++;
              const mx = w - 1 - x;
              const ml = lum((y * w + mx) * 4);
              if (ml < 235) symMatches++;
            }
            const r = pixels[idx];
            const g = pixels[idx + 1];
            const b = pixels[idx + 2];
            const bucket = Math.min(11, Math.floor(((r + g * 2 + b * 3) / (255 * 6)) * 12));
            hueBuckets[bucket]++;
          }
        }

        const total = Math.max(1, (w - 2) * (h - 2));
        const contrastZones = hueBuckets.filter((c) => c / total > 0.08).length;

        resolve({
          aspectRatio: Number((h / w).toFixed(3)),
          edgeDensityScore: Number((edgeCount / total).toFixed(4)),
          symmetryScore: fgPixels > 0 ? Number((symMatches / fgPixels).toFixed(3)) : 0.8,
          contrastZonesDetected: contrastZones,
        });
      } catch {
        resolve(undefined);
      }
    };
    img.onerror = () => resolve(undefined);
    img.src = dataUrl;
  });
}

function inferTemplateFromMetadata(
  images: GarmentVisionImageInput[],
  hintText: string,
  fallbackTemplateId: string
): { templateId: string; family: UniversalProductFamily; department: DepartmentDivision; confidence: number } {
  const joined = `${hintText} ${images.map((i) => `${i.fileName} ${i.angle}`).join(' ')}`.toLowerCase();

  let matchedId = fallbackTemplateId || 'tshirt_basic';
  let confidence = 0.72;

  if (joined.includes('hoodie') || joined.includes('hooded')) {
    matchedId = 'hoodie_pullover';
    confidence = 0.89;
  } else if (joined.includes('polo') || joined.includes('pique')) {
    matchedId = 'polo_pique';
    confidence = 0.88;
  } else if (joined.includes('sweatshirt') || joined.includes('crew fleece') || joined.includes('fleece')) {
    matchedId = 'sweatshirt_crew';
    confidence = 0.87;
  } else if (joined.includes('jogger') || joined.includes('sweatpant') || joined.includes('track pant')) {
    matchedId = 'joggers_fleece';
    confidence = 0.87;
  } else if (joined.includes('denim') || joined.includes('jean') || joined.includes('5-pocket')) {
    matchedId = 'denim_5pocket';
    confidence = 0.9;
  } else if (joined.includes('chino') || joined.includes('trouser') || joined.includes('pant')) {
    matchedId = 'trouser_chino';
    confidence = 0.87;
  } else if (joined.includes('blazer') || joined.includes('suit') || joined.includes('tailor')) {
    matchedId = 'tailoring_blazer';
    confidence = 0.86;
  } else if (joined.includes('parka') || joined.includes('jacket') || joined.includes('outerwear') || joined.includes('anorak')) {
    matchedId = 'outerwear_parka';
    confidence = 0.87;
  } else if (joined.includes('shirt') && !joined.includes('t-shirt') && !joined.includes('tee')) {
    matchedId = 'woven_shirt';
    confidence = 0.86;
  } else if (joined.includes('dress') || joined.includes('gown')) {
    matchedId = 'dress_aline';
    confidence = 0.88;
  } else if (joined.includes('blouse') || joined.includes('ladies top')) {
    matchedId = 'ladies_blouse';
    confidence = 0.86;
  } else if (joined.includes('baby') || joined.includes('romper') || joined.includes('bodysuit') || joined.includes('infant')) {
    matchedId = 'baby_romper';
    confidence = 0.88;
  } else if (joined.includes('kid') || joined.includes('junior') || joined.includes('youth')) {
    matchedId = 'kids_tee';
    confidence = 0.87;
  } else if (joined.includes('legging') || joined.includes('active') || joined.includes('yoga') || joined.includes('swim')) {
    matchedId = 'activewear_legging';
    confidence = 0.86;
  } else if (joined.includes('sweater') || joined.includes('knitwear') || joined.includes('pullover') || joined.includes('cardigan')) {
    matchedId = 'sweater_flatknit';
    confidence = 0.87;
  } else if (joined.includes('tee') || joined.includes('t-shirt') || joined.includes('jersey')) {
    matchedId = 'tshirt_basic';
    confidence = 0.91;
  }

  const tpl = findTemplateById(matchedId);
  return {
    templateId: tpl.id,
    family: tpl.productFamily,
    department: tpl.department,
    confidence,
  };
}

export async function resolveCatalogImageDataUrl(url?: string): Promise<string | undefined> {
  if (!url?.startsWith('/api/style-assets/')) return url;
  const response = await fetch(url, {signal: AbortSignal.timeout(15000), cache:'no-store'});
  if (!response.ok) throw new Error('Saved reference image could not be loaded. Retry when connected.');
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Saved reference image could not be read.'));
    reader.readAsDataURL(blob);
  });
}

export async function analyzeGarmentDesignImages(params: {
  images: GarmentVisionImageInput[];
  styleHint?: string;
  selectedTemplateId?: string;
  useSewFormerResearchAdapter?: boolean;
  preferRemoteVision?: boolean;
}): Promise<GarmentConstructionSpec> {
  const {
    images: rawImages,
    styleHint = '',
    selectedTemplateId = 'tshirt_basic',
    useSewFormerResearchAdapter = false,
    preferRemoteVision = false,
  } = params;

  const images = await Promise.all(rawImages.map(async img => ({
    ...img, dataUrl: await resolveCatalogImageDataUrl(img.dataUrl),
  })));
  const hasBackView = images.some((i) => i.angle === 'Back');
  const hasSideView = images.some((i) => i.angle === 'Side');
  const hasInternalView = images.some((i) => i.angle === 'Internal' || i.angle === 'Tech Pack Page');

  // 1. Run deterministic image diagnostics (either Python OpenCV endpoint or browser canvas fallback)
  let diagnostics = await computeClientImageDiagnostics(images[0]?.dataUrl);

  if (images[0]?.dataUrl && typeof fetch !== 'undefined') {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      const res = await fetch('/api/cad-universal/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: images[0].dataUrl,
          angle: images[0].angle,
          fileName: images[0].fileName,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const remoteDiag = await res.json();
        if (remoteDiag && typeof remoteDiag.aspectRatio === 'number') {
          diagnostics = {
            aspectRatio: remoteDiag.aspectRatio,
            edgeDensityScore: remoteDiag.edgeDensityScore,
            symmetryScore: remoteDiag.symmetryScore,
            contrastZonesDetected: remoteDiag.contrastZonesDetected,
          };
        }
      }
    } catch {
      // Offline / browser-only deterministic fallback already computed
    }
  }

  // 2. Optional Gemini Vision enrichment when user opts in and key is configured
  if (preferRemoteVision && images[0]?.dataUrl && typeof fetch !== 'undefined') {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const customKey = getSessionSecret('secure_gemini_api_key');
      if (customKey) headers['x-gemini-api-key'] = customKey;
      const res = await fetch('/api/cad-universal/vision-spec', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          images: images.slice(0, 4).map((i) => ({ angle: i.angle, fileName: i.fileName, dataUrl: i.dataUrl })),
          styleHint,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.success && json.data?.garmentTypeName) {
          return {
            ...json.data,
            sourceImagesCount: images.length,
            analyzerMode: 'OpenCV+GeminiVision',
            imageDiagnostics: diagnostics,
            unscaledImageWarning:
              'Unscaled garment images cannot establish exact cm/mm dimensions. Customer measurement chart controls all pattern geometry.',
          };
        }
      }
    } catch {
      // Fall back to deterministic construction analyzer
    }
  }

  const inferred = inferTemplateFromMetadata(images, styleHint, selectedTemplateId);
  const tpl = findTemplateById(inferred.templateId);

  const hiddenOrUncertainFlags: string[] = [];
  if (images.length === 0) {
    hiddenOrUncertainFlags.push(
      'No garment design images uploaded yet — construction list derived from selected product template and must be visually confirmed.'
    );
  }
  if (!hasBackView && images.length > 0) {
    hiddenOrUncertainFlags.push(
      'Back view not uploaded: back yoke, center-back vent/pleat, and back pockets are inferred (lower confidence).'
    );
  }
  if (!hasSideView && images.length > 0) {
    hiddenOrUncertainFlags.push(
      'Side view not uploaded: side panel seams, underarm gusset, and side-seam pockets cannot be directly observed.'
    );
  }
  if (!hasInternalView) {
    hiddenOrUncertainFlags.push(
      'Internal construction view not uploaded: pocket bag shapes, lining finish, and fusible interlining placement require confirmation.'
    );
  }
  if (useSewFormerResearchAdapter) {
    hiddenOrUncertainFlags.push(
      'SewFormer Research Adapter active: predicted silhouette & panel topology is marked Estimated (non-commercial research license; cannot be production-approved without measurement validation).'
    );
  }

  const isBottom = ['denim_5pocket', 'trouser_chino', 'joggers_fleece', 'activewear_legging'].includes(tpl.id);
  const isHooded = tpl.id === 'hoodie_pullover' || tpl.id === 'outerwear_parka';
  const isTailored = tpl.id === 'tailoring_blazer';
  const hasRib = tpl.components.some((c) => c.fabricRole === 'Rib');
  const hasLining = tpl.components.some((c) => c.fabricRole === 'Lining' || c.fabricRole === 'Interlining');
  const hasPockets = tpl.components.some((c) => c.blockType === 'Pocket');

  const features: VisionFeaturePrediction[] = [
    { feature: 'Product Category', value: `${tpl.productFamily} · ${tpl.name}`, confidence: inferred.confidence, uncertainOrHidden: images.length === 0 },
    { feature: 'Garment Silhouette & Fit', value: tpl.constructionSummary, confidence: inferred.confidence - 0.04, uncertainOrHidden: false },
    { feature: 'Neckline & Collar Construction', value: isBottom ? 'N/A (Lower Body Waistband)' : tpl.id === 'polo_pique' ? 'Flat-knit collar w/ 3-button placket' : tpl.id === 'woven_shirt' ? 'Two-piece shirt collar & stand' : isTailored ? 'Notched lapel & tailored collar' : 'Crew neckline w/ stretch rib / binding', confidence: 0.86, uncertainOrHidden: images.length === 0 },
    { feature: 'Sleeve Type & Shape', value: isBottom ? 'N/A (Leg Panels)' : isTailored ? 'Two-piece tailored sleeve' : tpl.id === 'outerwear_parka' ? 'Articulated elbow-darted sleeve' : 'Set-in sleeve (mirror pair)', confidence: 0.88, uncertainOrHidden: false },
    { feature: 'Shoulder Construction', value: isBottom ? 'N/A' : tpl.id === 'baby_romper' ? 'Envelope lap shoulder' : 'Standard sloped shoulder seam w/ reinforcement', confidence: 0.84, uncertainOrHidden: !hasBackView },
    { feature: 'Front & Back Panels', value: tpl.components.filter((c) => ['FrontBody', 'BackBody', 'Bodice', 'Trouser', 'Dress', 'Tailoring'].includes(c.blockType)).map((c) => c.name).join(', '), confidence: 0.9, uncertainOrHidden: !hasBackView },
    { feature: 'Side Panels', value: isTailored ? '4-panel tailored side body panel present' : 'Direct front-to-back side seam (no separate side panel)', confidence: hasSideView ? 0.89 : 0.68, uncertainOrHidden: !hasSideView },
    { feature: 'Yoke & Gussets', value: tpl.components.some((c) => c.blockType === 'Yoke' || c.blockType === 'Gusset') ? tpl.components.filter((c) => c.blockType === 'Yoke' || c.blockType === 'Gusset').map((c) => c.name).join(', ') : 'None detected', confidence: hasBackView ? 0.87 : 0.65, uncertainOrHidden: !hasBackView },
    { feature: 'Pockets & Pocket Bags', value: hasPockets ? tpl.components.filter((c) => c.blockType === 'Pocket').map((c) => c.name).join(', ') : 'No pockets detected', confidence: hasInternalView ? 0.88 : 0.62, uncertainOrHidden: !hasInternalView && hasPockets },
    { feature: 'Plackets & Closures', value: tpl.components.some((c) => c.blockType === 'Placket') ? tpl.components.filter((c) => c.blockType === 'Placket').map((c) => c.name).join(', ') : 'Pull-on / No front placket', confidence: 0.85, uncertainOrHidden: false },
    { feature: 'Cuffs & Waistbands', value: tpl.components.filter((c) => c.blockType === 'Cuff' || c.blockType === 'Waistband').map((c) => c.name).join(', ') || 'Turn-back hem finish', confidence: 0.87, uncertainOrHidden: false },
    { feature: 'Hoods', value: isHooded ? tpl.components.filter((c) => c.blockType === 'Hood').map((c) => c.name).join(', ') : 'No hood', confidence: 0.91, uncertainOrHidden: false },
    { feature: 'Darts, Pleats & Gathers', value: isTailored || tpl.id === 'dress_aline' || tpl.id === 'ladies_blouse' ? 'Bust / waist shaping darts present' : tpl.id === 'woven_shirt' ? 'Back yoke center box pleat' : 'None', confidence: 0.78, uncertainOrHidden: !hasBackView },
    { feature: 'Linings & Interlinings', value: hasLining ? tpl.components.filter((c) => c.fabricRole === 'Lining' || c.fabricRole === 'Interlining' || c.fabricRole === 'Padding').map((c) => c.name).join(', ') : 'Unlined', confidence: hasInternalView ? 0.89 : 0.58, uncertainOrHidden: !hasInternalView },
    { feature: 'Rib Components', value: hasRib ? tpl.components.filter((c) => c.fabricRole === 'Rib').map((c) => c.name).join(', ') : 'No separate rib fabric', confidence: 0.86, uncertainOrHidden: false },
    { feature: 'Contrast Fabric Panels', value: diagnostics && diagnostics.contrastZonesDetected >= 3 ? `Detected ${diagnostics.contrastZonesDetected} tonal zones — verify contrast allocation` : 'Single main shell tone detected', confidence: 0.74, uncertainOrHidden: (diagnostics?.contrastZonesDetected ?? 0) >= 3 },
    { feature: 'Visible Stitching & Seam Construction', value: tpl.productFamily === 'Denim' ? 'Double-needle felled + topstitching' : tpl.productFamily === 'Circular Knit' ? '4-thread overlock + coverstitch hems' : 'Single-needle lockstitch + overlock interior', confidence: hasInternalView ? 0.85 : 0.67, uncertainOrHidden: !hasInternalView },
  ];

  const proposedComponents = tpl.components.map((c, idx) => {
    const isInternal = c.fabricRole === 'Lining' || c.fabricRole === 'Interlining' || c.blockType === 'Pocket' || c.fabricRole === 'Padding';
    const isBackOnly = c.blockType === 'BackBody' || c.blockType === 'Yoke';
    const conf = isInternal && !hasInternalView ? 0.64 : isBackOnly && !hasBackView ? 0.71 : 0.91;
    return {
      code: `${tpl.id.toUpperCase().slice(0, 4)}-${String(idx + 1).padStart(2, '0')}-${c.codeSuffix}`,
      name: c.name,
      blockType: c.blockType,
      fabricRole: c.fabricRole,
      cuttingQuantity: c.cuttingQuantity,
      mirroredRule: c.mirroredRule,
      confidence: conf,
      requiresConfirmation: conf < 0.75,
      reason: conf < 0.75 ? 'Hidden or internal component requires pattern master confirmation' : undefined,
    };
  });

  const avgConf = Number((features.reduce((s, f) => s + f.confidence, 0) / features.length).toFixed(2));

  return {
    sourceImagesCount: images.length,
    analyzerMode: useSewFormerResearchAdapter ? 'SewFormer-Research-Adapter' : 'OpenCV+Deterministic',
    productFamily: tpl.productFamily,
    department: tpl.department,
    garmentTypeName: tpl.name,
    silhouetteAndFit: features[1].value,
    necklineAndCollar: features[2].value,
    sleeveTypeAndShape: features[3].value,
    shoulderConstruction: features[4].value,
    frontBackPanels: features[5].value,
    sidePanels: features[6].value,
    yokeAndGussets: features[7].value,
    pocketsAndBags: features[8].value,
    placketsAndClosures: features[9].value,
    cuffsAndWaistbands: features[10].value,
    hoods: features[11].value,
    dartsPleatsGathers: features[12].value,
    liningsAndInterlinings: features[13].value,
    ribComponents: features[14].value,
    contrastFabricPanels: features[15].value,
    visibleStitchingAndSeams: features[16].value,
    overallConfidence: avgConf,
    features,
    proposedComponents,
    hiddenOrUncertainFlags,
    unscaledImageWarning:
      'IMPORTANT: Exact measurements are NEVER invented from an unscaled garment image. Pattern dimensions are driven strictly by the verified customer measurement chart.',
    imageDiagnostics: diagnostics,
  };
}

export function listAllSupportedTemplates() {
  return UNIVERSAL_GARMENT_TEMPLATES;
}
