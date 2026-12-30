import {
  FabricGroupConsumptionResult,
  FabricGroupSpec,
  FabricMarkerResultMm,
  SweaterYarnConsumptionSummary,
  UniversalPatternPieceMm,
  WidthComparisonOption,
} from './universalCadTypes';
import { nestMarkerForFabricGroupMm } from './polygonMarkerEngine';
import { UniversalGarmentTemplate } from './productTaxonomy';
import { totalFabricWastagePct } from '../wastagePolicy';

/**
 * Section 10: Exact Fabric Consumption Calculation from Validated Marker Geometry.
 *
 * Open-width:
 *   Marker fabric area (m²) = Actual usable width (m) × Marker length (m)
 *   Fabric weight (kg) = Marker fabric area × GSM ÷ 1000
 *   Kg/Pcs = Fabric weight ÷ Complete garments produced by marker
 *   Kg/DZN = Kg/Pcs × 12
 *   Metres/Pcs = Marker length ÷ Complete garments produced by marker
 *   Yds/Pcs = Metres/Pcs ÷ 0.9144
 *   Yds/DZN = Yds/Pcs × 12
 *
 * Tubular:
 *   Accounts for tubular circumference (m) × marker length (m) and complete garments yielded.
 *
 * Process wastage (knitting/weaving + dyeing/finishing + cutting room end/remnant) is applied
 * separately on top of net marker consumption without double-counting marker gaps, seam allowances, or shrinkage.
 */
export function calculateFabricGroupConsumption(params: {
  fabric: FabricGroupSpec;
  marker: FabricMarkerResultMm;
  orderQuantity: number;
}): FabricGroupConsumptionResult {
  const { fabric, marker, orderQuantity } = params;
  const bySet = fabric.priceUnit === 'set';
  if (bySet && (fabric.role !== 'Collar & Cuff' || !Number.isFinite(fabric.priceUSD) || fabric.priceUSD <= 0)) {
    throw new Error('Enter a positive USD price per Collar & Cuff set.');
  }
  const garments = Math.max(1, marker.completeGarmentsInMarker);
  const isTubular = fabric.constructionType === 'Tubular';

  // Effective area width in metres (for tubular, full circumference = 2 * lay width)
  const effectiveAreaWidthMeters = marker.usableWidthMm / 1000;
  const markerAreaSqMeters = effectiveAreaWidthMeters * marker.markerLengthMeters;
  const markerFabricWeightKg = (markerAreaSqMeters * fabric.gsm) / 1000;

  const netKgPerPc = !bySet && marker.totalPiecesPlaced > 0 ? markerFabricWeightKg / garments : 0;
  const netKgPerDzn = netKgPerPc * 12;

  const netMetresPerPc = !bySet && marker.totalPiecesPlaced > 0 ? marker.markerLengthMeters / garments : 0;
  const netMetresPerDzn = netMetresPerPc * 12;
  const netYardsPerPc = netMetresPerPc / 0.9144;
  const netYardsPerDzn = netYardsPerPc * 12;

  const additionalProcessWastagePct =
    (fabric.processWastagePct.knittingOrWeavingPct || 0) +
    (fabric.processWastagePct.dyeingFinishingPct || 0) +
    (fabric.processWastagePct.cuttingRoomEndRemnantPct || 0);

  const grossMult = 1 + additionalProcessWastagePct / 100;

  const grossKgPerPc = netKgPerPc * grossMult;
  const grossKgPerDzn = grossKgPerPc * 12;
  const grossMetresPerPc = netMetresPerPc * grossMult;
  const grossMetresPerDzn = grossMetresPerPc * 12;
  const grossYardsPerPc = netYardsPerPc * grossMult;
  const grossYardsPerDzn = grossYardsPerPc * 12;

  let fabricCostPerPcUSD = 0;
  if (bySet) {
    // A purchased set replaces cut fabric for this group.
    fabricCostPerPcUSD = fabric.priceUSD;
  } else if (fabric.priceUnit === 'kg') {
    fabricCostPerPcUSD = grossKgPerPc * fabric.priceUSD;
  } else if (fabric.priceUnit === 'metre') {
    fabricCostPerPcUSD = grossMetresPerPc * fabric.priceUSD;
  } else {
    fabricCostPerPcUSD = grossYardsPerPc * fabric.priceUSD;
  }
  const fabricCostPerDznUSD = fabricCostPerPcUSD * 12;

  const safeOrderQty = Math.max(0, orderQuantity);
  const totalOrderNetKg = netKgPerPc * safeOrderQty;
  const totalOrderGrossKg = grossKgPerPc * safeOrderQty;
  const totalOrderGrossMetres = grossMetresPerPc * safeOrderQty;
  const totalOrderGrossYards = grossYardsPerPc * safeOrderQty;
  const totalOrderCostUSD = fabricCostPerPcUSD * safeOrderQty;

  return {
    fabricGroupId: fabric.id,
    fabricRole: fabric.role,
    fabrication: bySet ? fabric.fabrication + ' (1 set/pc)' : fabric.fabrication,
    gsm: fabric.gsm,
    constructionType: isTubular ? 'Tubular' : 'Open-Width',
    usableWidthMeters: Number(effectiveAreaWidthMeters.toFixed(4)),
    markerLengthMeters: marker.markerLengthMeters,
    completeGarmentsInMarker: marker.completeGarmentsInMarker,
    markerEfficiencyPct: marker.markerEfficiencyPct,
    markerWastagePct: marker.markerWastagePct,
    netMetresPerPc: Number(netMetresPerPc.toFixed(4)),
    netMetresPerDzn: Number(netMetresPerDzn.toFixed(3)),
    netYardsPerPc: Number(netYardsPerPc.toFixed(4)),
    netYardsPerDzn: Number(netYardsPerDzn.toFixed(3)),
    netKgPerPc: Number(netKgPerPc.toFixed(4)),
    netKgPerDzn: Number(netKgPerDzn.toFixed(3)),
    additionalProcessWastagePct: Number(additionalProcessWastagePct.toFixed(2)),
    grossMetresPerPc: Number(grossMetresPerPc.toFixed(4)),
    grossMetresPerDzn: Number(grossMetresPerDzn.toFixed(3)),
    grossYardsPerPc: Number(grossYardsPerPc.toFixed(4)),
    grossYardsPerDzn: Number(grossYardsPerDzn.toFixed(3)),
    grossKgPerPc: Number(grossKgPerPc.toFixed(4)),
    grossKgPerDzn: Number(grossKgPerDzn.toFixed(3)),
    fabricCostPerPcUSD: Number(fabricCostPerPcUSD.toFixed(3)),
    fabricCostPerDznUSD: Number(fabricCostPerDznUSD.toFixed(2)),
    totalOrderNetKg: Number(totalOrderNetKg.toFixed(2)),
    totalOrderGrossKg: Number(totalOrderGrossKg.toFixed(2)),
    totalOrderGrossMetres: Number(totalOrderGrossMetres.toFixed(2)),
    totalOrderGrossYards: Number(totalOrderGrossYards.toFixed(2)),
    totalOrderCostUSD: Number(totalOrderCostUSD.toFixed(2)),
  };
}

/**
 * Evaluates multiple candidate nominal fabric widths for the Shell fabric
 * using real polygon nesting to recommend the lowest material cost per garment.
 */
export function compareShellFabricWidths(params: {
  shellFabric: FabricGroupSpec;
  gradedPatternsBySize: Record<string, UniversalPatternPieceMm[]>;
  sizeRatios: Record<string, number>;
  orderQuantity: number;
  candidateWidthsInches?: number[];
}): WidthComparisonOption[] {
  const {
    shellFabric,
    gradedPatternsBySize,
    sizeRatios,
    orderQuantity,
    candidateWidthsInches = [45, 54, 58, 60, 64, 68],
  } = params;

  if (shellFabric.constructionType === 'Tubular' || shellFabric.nominalWidthInches <= 0) {
    return [];
  }

  const selvedgeLoss = Math.max(0.5, shellFabric.nominalWidthInches - shellFabric.usableWidthInches);
  const options: WidthComparisonOption[] = candidateWidthsInches.map((nomW) => {
    const usableW = Math.max(20, nomW - selvedgeLoss);
    const variantFabric: FabricGroupSpec = {
      ...shellFabric,
      nominalWidthInches: nomW,
      usableWidthInches: usableW,
    };
    const marker = nestMarkerForFabricGroupMm({
      fabric: variantFabric,
      gradedPatternsBySize,
      sizeRatios,
    });
    const cons = calculateFabricGroupConsumption({
      fabric: variantFabric,
      marker,
      orderQuantity,
    });
    const isFeasible = marker.quantityVerifiedExact && marker.overlapVerifiedZero && marker.totalPiecesPlaced > 0;
    return {
      nominalWidthInches: nomW,
      usableWidthInches: usableW,
      markerLengthMeters: marker.markerLengthMeters,
      markerEfficiencyPct: marker.markerEfficiencyPct,
      grossKgPerPc: cons.grossKgPerPc,
      grossYardsPerPc: cons.grossYardsPerPc,
      costPerPcUSD: cons.fabricCostPerPcUSD,
      totalOrderCostUSD: cons.totalOrderCostUSD,
      isFeasible,
      isRecommendedLowestCost: false,
    };
  });

  const feasible = options.filter((o) => o.isFeasible);
  if (feasible.length > 0) {
    let best = feasible[0];
    for (const opt of feasible) {
      if (opt.costPerPcUSD < best.costPerPcUSD) best = opt;
    }
    options.forEach((o) => {
      if (o.nominalWidthInches === best.nominalWidthInches && o.isFeasible) {
        o.isRecommendedLowestCost = true;
      }
    });
  }

  return options;
}

/**
 * Separate Yarn / Flat-Knit Consumption Engine for fully fashioned & seamless knitwear.
 * Uses panel dimensions in mm, stitch density (wales/cm, courses/cm), gauge weight factor,
 * and knitting + linking wastage instead of open-width roll cutting markers.
 */
export function calculateSweaterYarnConsumption(params: {
  template: UniversalGarmentTemplate;
  basePiecesMm: UniversalPatternPieceMm[];
  fabric: FabricGroupSpec;
  orderQuantity: number;
  gauge?: string;
  walesPerCm?: number;
  coursesPerCm?: number;
  knittingWastagePct?: number;
  linkingWastagePct?: number;
}): SweaterYarnConsumptionSummary {
  const {
    basePiecesMm,
    fabric,
    orderQuantity,
    gauge = '12GG',
    walesPerCm = 7.2,
    coursesPerCm = 9.8,
    // The fabric's total wastage, split between knitting and linking/winding.
    knittingWastagePct = Number((totalFabricWastagePct(params.fabric) * 0.6).toFixed(2)),
    linkingWastagePct = Number((totalFabricWastagePct(params.fabric) - knittingWastagePct).toFixed(2)),
  } = params;

  const gaugeNum = parseInt(gauge, 10) || 12;
  // Yarn area weight derived from fabric GSM (g/m²) or gauge factor
  const effGsm = fabric.gsm > 0 ? fabric.gsm : gaugeNum <= 5 ? 580 : gaugeNum <= 7 ? 430 : 310;

  const panels = basePiecesMm.map((p) => {
    const qty = Math.max(1, p.cuttingQuantity);
    const panelAreaSqM = p.netAreaSqM * qty;
    const netGrams = Number((panelAreaSqM * effGsm).toFixed(1));
    return {
      panelName: `${p.name} (×${qty})`,
      widthMm: p.widthMm,
      lengthMm: p.heightMm,
      courses: Math.round((p.heightMm / 10) * coursesPerCm),
      wales: Math.round((p.widthMm / 10) * walesPerCm),
      netGrams,
    };
  });

  const netYarnGramsPerPc = Number(panels.reduce((s, p) => s + p.netGrams, 0).toFixed(1));
  const totalWastagePct = knittingWastagePct + linkingWastagePct;
  const grossYarnGramsPerPc = Number((netYarnGramsPerPc * (1 + totalWastagePct / 100)).toFixed(1));
  const grossKgPerPc = Number((grossYarnGramsPerPc / 1000).toFixed(4));
  const grossKgPerDzn = Number((grossKgPerPc * 12).toFixed(3));
  const grossLbsPerDzn = Number((grossKgPerDzn * 2.20462).toFixed(2));
  const yarnPricePerKgUSD = fabric.priceUSD || 7.2;
  const yarnCostPerPcUSD = Number((grossKgPerPc * yarnPricePerKgUSD).toFixed(3));
  const totalOrderYarnKg = Number((grossKgPerPc * orderQuantity).toFixed(2));
  const totalOrderYarnCostUSD = Number((yarnCostPerPcUSD * orderQuantity).toFixed(2));

  return {
    gauge,
    yarnCount: fabric.fabrication,
    yarnComposition: fabric.composition,
    walesPerCm,
    coursesPerCm,
    netYarnGramsPerPc,
    knittingWastagePct,
    linkingWastagePct,
    grossYarnGramsPerPc,
    grossKgPerPc,
    grossKgPerDzn,
    grossLbsPerDzn,
    yarnPricePerKgUSD,
    yarnCostPerPcUSD,
    totalOrderYarnKg,
    totalOrderYarnCostUSD,
    panels,
  };
}
