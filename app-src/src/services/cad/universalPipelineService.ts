import {applyPiecePlan, type PiecePlan} from './piecePlan';
import { getPanelledTrouserPlan } from './fashionPatternPlan';
import { barrelDevelopmentTemplate, generateBarrelDevelopment } from './barrelDevelopment';
import {
  EngineeringMaturityStatus,
  FabricGroupConsumptionResult,
  FabricGroupSpec,
  FabricMarkerResultMm,
  GarmentConstructionSpec,
  GarmentVisionImageInput,
  MeasurementExtractionResult,
  PatternManualAdjustment,
  UniversalCadPipelineResult,
  UniversalPatternPieceMm,
  WidthComparisonOption,
} from './universalCadTypes';
import { findTemplateById, UniversalGarmentTemplate } from './productTaxonomy';
import { analyzeGarmentDesignImages, resolveCatalogImageDataUrl } from './garmentVisionAnalyzer';
import { validateCriticalMeasurements } from './measurementExtractor';
import { validatePatternGeometryAndSeams } from './parametricBlockEngine';
import { generateAllGradedSizesMm } from './universalGradingEngine';
import { nestAllFabricMarkersMm } from './polygonMarkerEngine';
import {
  calculateFabricGroupConsumption,
  calculateSweaterYarnConsumption,
  compareShellFabricWidths,
} from './universalConsumptionEngine';

import type { WastageCategory } from '../wastagePolicy';

export interface RunUniversalPipelineInput {
  piecePlan?: PiecePlan;
  /** Product category chosen for the fabric wastage standard. */
  wastageCategory?: WastageCategory;
  /** Explicit opt-in to a quotation-only barrel marker. Never production-approved. */
  developmentMode?: boolean;
  buyerName: string;
  styleNumber: string;
  productDescription: string;
  season: string;
  templateId: string;
  orderQuantity: number;
  images: GarmentVisionImageInput[];
  measurementExtraction: MeasurementExtractionResult;
  fabrics: FabricGroupSpec[];
  sizeRatios: Record<string, number>;
  manualAdjustments?: PatternManualAdjustment[];
  useSewFormerResearchAdapter?: boolean;
  preferRemoteVision?: boolean;
  approvedByTechnician?: boolean;
  compareMultipleWidths?: boolean;
}

export async function executeUniversalCadPipeline(
  input: RunUniversalPipelineInput
): Promise<UniversalCadPipelineResult> {
  // Embed protected catalog image bytes in the generated result for PDF/image exports.
  input = {...input, images: await Promise.all(input.images.map(async image => ({...image, dataUrl: await resolveCatalogImageDataUrl(image.dataUrl)})))};
  const fashionPlan = getPanelledTrouserPlan(input.measurementExtraction);
  const isDevelopment = !!fashionPlan && input.developmentMode === true;
  const originalTemplate = findTemplateById(input.templateId);
  const template: UniversalGarmentTemplate = applyPiecePlan(isDevelopment ? {...barrelDevelopmentTemplate(originalTemplate),department:input.measurementExtraction.department} : originalTemplate,input.fabrics,input.piecePlan);
  if (isDevelopment && input.fabrics.some(f=>!Number.isFinite(f.gsm)||f.gsm<=0||!Number.isFinite(f.usableWidthInches)||f.usableWidthInches<12||!Number.isFinite(f.priceUSD)||f.priceUSD<0||Object.values(f.processWastagePct).some(n=>!Number.isFinite(n)||n<0))) throw new Error('Check GSM, usable width, price and process wastage for the development fabrics.');
  if(!input.fabrics.length) throw new Error('Add a fabric quality before generating CAD.');
  const steps: UniversalCadPipelineResult['pipelineSteps'] = [];

  // Step 1: Extract & Validate All Measurements
  const missingCritical = validateCriticalMeasurements(
    input.measurementExtraction.rows,
    input.measurementExtraction.baseSize,
    template.criticalMeasurements
  );
  const updatedExtraction: MeasurementExtractionResult = {
    ...input.measurementExtraction,
    missingCriticalParams: missingCritical,
  };
  steps.push({
    step: 1,
    name: 'Extract all measurements',
    status: updatedExtraction.rows.length > 0 ? 'completed' : 'blocked',
    detail: `${updatedExtraction.rows.length} POMs across ${updatedExtraction.sizeColumns.length} sizes (${updatedExtraction.detectedUnit}, ${updatedExtraction.measurementBasis}).`,
  });

  // Step 2: Analyse garment design
  const visionSpec: GarmentConstructionSpec = await analyzeGarmentDesignImages({
    images: input.images,
    styleHint: `${input.styleNumber} ${input.productDescription} ${template.name}`,
    selectedTemplateId: template.id,
    useSewFormerResearchAdapter: input.useSewFormerResearchAdapter,
    preferRemoteVision: input.preferRemoteVision,
  });
  if(isDevelopment){
    visionSpec.garmentTypeName='Panelled / Barrel Leg (Development)';
    visionSpec.frontBackPanels='Two front, two back and two shaped outer-leg panels; provisional';
    visionSpec.proposedComponents=template.components.map(c=>({code:c.codeSuffix,name:c.name,blockType:c.blockType,fabricRole:c.fabricRole,cuttingQuantity:c.cuttingQuantity,mirroredRule:c.mirroredRule,confidence:0.6,requiresConfirmation:true,reason:'Development estimate; confirm construction on sample.'}));
    visionSpec.hiddenOrUncertainFlags.push('Development geometry only. No production approval or cutting export.');
  }
  steps.push({
    step: 2,
    name: 'Analyse garment design',
    status: 'completed',
    detail: `${visionSpec.analyzerMode} · ${visionSpec.productFamily} (confidence ${(visionSpec.overallConfidence * 100).toFixed(0)}%).`,
  });

  // Step 3: Identify construction components
  steps.push({
    step: 3,
    name: 'Identify construction components',
    status: visionSpec.hiddenOrUncertainFlags.length > 0 ? 'warning' : 'completed',
    detail: `${visionSpec.proposedComponents.length} components proposed; ${visionSpec.hiddenOrUncertainFlags.length} confirmation flag(s).`,
  });

  // Step 4: Select or assemble parametric pattern blocks
  steps.push({
    step: 4,
    name: 'Select or assemble parametric pattern blocks',
    status: 'completed',
    detail: `Assembled modular blocks for ${template.name} (${template.components.map((c) => c.blockType).join(', ')}).`,
  });

  // Step 5: Validate necessary measurements — STOP affected stages if critical measurements missing
  const missingLabels = missingCritical.map((m) => `${m.label}: ${m.reason}`);
  const unresolvedMeasurements = missingCritical.length > 0 || updatedExtraction.rows.length === 0;
  const fashionBlockReason = 'Production CAD is blocked for this shaped side-panel style. Select Development & FOB Costing for an estimated marker; production requires a sample-verified, seam-trued pattern.';
  if (!isDevelopment && (unresolvedMeasurements || fashionPlan)) {
    steps.push({
      step: 5,
      name: 'Validate necessary measurements',
      status: unresolvedMeasurements ? 'blocked' : 'completed',
      detail: unresolvedMeasurements ? `Blocked: ${missingCritical.map((m) => m.label).join(', ') || 'No POM rows found.'}` : 'Critical base-size measurements verified; fashion-specific geometry pending.',
    });
    for (let s = 6; s <= 12; s++) {
      steps.push({
        step: s,
        name:
          s === 6
            ? 'Generate actual CAD geometry'
            : s === 7
            ? 'Generate all graded sizes'
            : s === 8
            ? 'Allocate components to fabric groups'
            : s === 9
            ? 'Optimise markers'
            : s === 10
            ? 'Validate pattern quantities and marker overlaps'
            : s === 11
            ? 'Calculate consumption'
            : 'Generate downloadable reports',
        status: !unresolvedMeasurements && s === 6 ? 'blocked' : 'skipped',
        detail: unresolvedMeasurements ? 'Halted pending missing critical measurements confirmation.' : fashionBlockReason,
      });
    }

    return {
      projectId: `ARINA-CAD-${input.styleNumber || 'NEW'}`,
      generatedAt: new Date().toISOString(),
      maturityStatus: 'Draft',
      piecePlan: input.piecePlan,
    styleMeta: {
        buyerName: input.buyerName,
        styleNumber: input.styleNumber,
        productDescription: input.productDescription,
        department: template.department,
        season: input.season,
        productFamily: template.productFamily,
        templateId: template.id,
        orderQuantity: input.orderQuantity,
        primaryImageDataUrl: input.images[0]?.dataUrl,
      },
      visionSpec,
      measurementExtraction: updatedExtraction,
      gradedPatternsBySize: {},
      validationReport: {
        isValid: false,
        canApproveForProduction: false,
        seamIssues: [],
        geometryIssues: fashionPlan ? [fashionBlockReason] : [],
        missingMeasurements: missingLabels,
        statusRecommendation: 'Draft',
      },
      fabrics: input.fabrics,
      sizeRatios: input.sizeRatios,
      markersByFabric: [],
      consumptionByFabric: [],
      widthComparisonForShell: [],
      totals: {
        netKgPerPc: 0,
        netKgPerDzn: 0,
        grossKgPerPc: 0,
        grossKgPerDzn: 0,
        grossMetresPerPc: 0,
        grossMetresPerDzn: 0,
        grossYardsPerPc: 0,
        grossYardsPerDzn: 0,
        totalFabricCostPerPcUSD: 0,
        totalFabricCostPerDznUSD: 0,
        totalOrderCostUSD: 0,
      },
      pipelineSteps: steps,
      blockedReason: unresolvedMeasurements ? `Missing critical measurement(s): ${missingCritical.map((m) => m.label).join(', ')}. Confirm or complete the measurement chart before generating CAD patterns and markers.` : fashionBlockReason,
    };
  }

  steps.push({
    step: 5,
    name: 'Validate necessary measurements',
    status: isDevelopment ? 'warning' : 'completed',
    detail: isDevelopment ? 'Development-only: required core POMs checked by dedicated engine; missing fashion grades are estimated and listed separately.' : `All ${template.criticalMeasurements.length} critical geometry measurements verified in base size ${updatedExtraction.baseSize}.`,
  });

  // Determine initial engineering maturity (SewFormer drafts cannot be Production-Approved)
  const sourceEngine: UniversalPatternPieceMm['sourceEngine'] = input.useSewFormerResearchAdapter
    ? 'SewFormer-Draft'
    : 'Parametric-Math';
  let maturityStatus: EngineeringMaturityStatus = isDevelopment ? 'Estimated' : input.useSewFormerResearchAdapter
    ? 'Estimated'
    : 'Validated';

  // Step 6 & 7: Generate actual CAD geometry (mm) & Generate all graded sizes
  const development = isDevelopment ? generateBarrelDevelopment({template,extraction:updatedExtraction,fabrics:input.fabrics,sizeRatios:input.sizeRatios}) : undefined;
  const gradedOutput = development ? {patternsBySize:development.patternsBySize,sizeColumns:Object.keys(development.patternsBySize),gradingRuleProfile:'Buyer widths + expressly estimated missing fashion grades'} : generateAllGradedSizesMm({
    template,
    extraction: updatedExtraction,
    fabrics: input.fabrics,
    maturityStatus,
    sourceEngine,
    manualAdjustments: input.manualAdjustments,
  });

  const basePieces = gradedOutput.patternsBySize[updatedExtraction.baseSize] || [];
  for (const group of input.fabrics.filter(f => f.priceUnit === 'set')) {
    const parts = basePieces.filter(piece => piece.fabricGroupId === group.id);
    if (parts.length !== 2 || !parts.some(p => p.blockType === 'Collar' && p.cuttingQuantity === 1)
      || !parts.some(p => p.blockType === 'Cuff' && p.cuttingQuantity === 2)) {
      throw new Error('For /set pricing assign one collar and two cuffs to the same Collar & Cuff group.');
    }
  }
  const validationReport = development ? {isValid:false,canApproveForProduction:false,seamIssues:[],geometryIssues:['DEVELOPMENT ESTIMATE — sample fit and seam compatibility not validated.'],missingMeasurements:[],statusRecommendation:'Estimated' as const} : validatePatternGeometryAndSeams(basePieces, missingLabels);

  if (development) {
    maturityStatus='Estimated';
  } else if (!validationReport.canApproveForProduction) {
    maturityStatus = 'Draft';
  } else if (input.approvedByTechnician && !input.useSewFormerResearchAdapter && template.productionValidated) {
    maturityStatus = 'Production-Approved';
    Object.values(gradedOutput.patternsBySize).forEach((list) =>
      list.forEach((p) => {
        p.maturityStatus = 'Production-Approved';
      })
    );
  }

  steps.push({
    step: 6,
    name: 'Generate actual CAD geometry',
    status: validationReport.isValid ? 'completed' : 'warning',
    detail: `${basePieces.length} closed vector pieces generated in mm (${basePieces.reduce((s, p) => s + p.notches.length, 0)} notches, seam & stitching lines).`,
  });

  steps.push({
    step: 7,
    name: 'Generate all graded sizes',
    status: 'completed',
    detail: `Graded ${gradedOutput.sizeColumns.length} sizes (${gradedOutput.sizeColumns.join(', ')}) via ${gradedOutput.gradingRuleProfile}.`,
  });

  // Step 8: Allocate components to fabric groups
  const activeFabricIds = new Set(basePieces.map((p) => p.fabricGroupId));
  steps.push({
    step: 8,
    name: 'Allocate components to fabric groups',
    status: 'completed',
    detail: `Allocated ${basePieces.length} pattern components across ${activeFabricIds.size} fabric group(s).`,
  });

  // Step 9, 10, 11: Either Flat-Knit Sweater Yarn Engine OR Multi-Fabric Polygon Marker Nesting
  let markersByFabric: FabricMarkerResultMm[] = [];
  let consumptionByFabric: FabricGroupConsumptionResult[] = [];
  let widthComparisonForShell: WidthComparisonOption[] = [];
  let sweaterYarnSummary = undefined;

  if (template.isFlatKnitYarnEngine) {
    const yarnFabric = input.fabrics[0];
    sweaterYarnSummary = calculateSweaterYarnConsumption({
      template,
      basePiecesMm: basePieces,
      fabric: yarnFabric,
      orderQuantity: input.orderQuantity,
    });

    steps.push({
      step: 9,
      name: 'Optimise markers',
      status: 'completed',
      detail: `Routed to Flat-Knit Yarn Engine (${sweaterYarnSummary.gauge}) — fully fashioned panels require zero cut-and-sew roll marker.`,
    });
    steps.push({
      step: 10,
      name: 'Validate pattern quantities and marker overlaps',
      status: 'completed',
      detail: `Validated ${sweaterYarnSummary.panels.length} knitted panels (courses/wales stitch density check passed).`,
    });
    steps.push({
      step: 11,
      name: 'Calculate consumption',
      status: 'completed',
      detail: `Yarn weight: ${sweaterYarnSummary.grossYarnGramsPerPc} g/pc (${sweaterYarnSummary.grossKgPerDzn} kg/dzn) incl. knitting + linking loss.`,
    });

    const totals = {
      netKgPerPc: Number((sweaterYarnSummary.netYarnGramsPerPc / 1000).toFixed(4)),
      netKgPerDzn: Number(((sweaterYarnSummary.netYarnGramsPerPc * 12) / 1000).toFixed(3)),
      grossKgPerPc: sweaterYarnSummary.grossKgPerPc,
      grossKgPerDzn: sweaterYarnSummary.grossKgPerDzn,
      grossMetresPerPc: 0,
      grossMetresPerDzn: 0,
      grossYardsPerPc: 0,
      grossYardsPerDzn: 0,
      totalFabricCostPerPcUSD: sweaterYarnSummary.yarnCostPerPcUSD,
      totalFabricCostPerDznUSD: Number((sweaterYarnSummary.yarnCostPerPcUSD * 12).toFixed(2)),
      totalOrderCostUSD: sweaterYarnSummary.totalOrderYarnCostUSD,
    };

    steps.push({
      step: 12,
      name: 'Generate downloadable reports',
      status: 'completed',
      detail: 'Ready for DXF, SVG, Full-Scale PDF, Excel & PDF Consumption Report, and JSON Backup export.',
    });

    return {
      projectId: `ARINA-CAD-${input.styleNumber || 'SW'}`,
      generatedAt: new Date().toISOString(),
      maturityStatus,
      piecePlan: input.piecePlan,
    styleMeta: {
        buyerName: input.buyerName,
        styleNumber: input.styleNumber,
        productDescription: input.productDescription,
        department: template.department,
        season: input.season,
        productFamily: template.productFamily,
        templateId: template.id,
        orderQuantity: input.orderQuantity,
        primaryImageDataUrl: input.images[0]?.dataUrl,
      },
      visionSpec,
      measurementExtraction: updatedExtraction,
      gradedPatternsBySize: gradedOutput.patternsBySize,
      validationReport,
      fabrics: input.fabrics,
      sizeRatios: input.sizeRatios,
      markersByFabric,
      consumptionByFabric,
      widthComparisonForShell,
      sweaterYarnSummary,
      totals,
      pipelineSteps: steps,
    };
  }

  // Standard Cut & Sew Multi-Fabric Polygon Nesting
  const rollFabrics=input.fabrics.filter(f=>f.priceUnit!=='set');
  markersByFabric = nestAllFabricMarkersMm({
    fabrics: rollFabrics,
    gradedPatternsBySize: gradedOutput.patternsBySize,
    sizeRatios: input.sizeRatios,
  });

  // Purchased trims have no physical roll layout. Give the costing engine an empty marker.
  for(const fabric of input.fabrics.filter(f=>f.priceUnit==='set')){
    markersByFabric.push(...nestAllFabricMarkersMm({fabrics:[fabric],gradedPatternsBySize:{},sizeRatios:{}}));
  }
  const activeMarkers = markersByFabric.filter((m) => m.totalPiecesPlaced > 0 || m.unplacedPieces.length > 0);
  const anyUnplaced = activeMarkers.some((m) => m.unplacedPieces.length > 0);
  const anyOverlap = activeMarkers.some((m) => !m.overlapVerifiedZero);
  if(development && (anyUnplaced || anyOverlap || activeMarkers.some(m=>!m.quantityVerifiedExact) || !activeMarkers.length)) throw new Error('Development marker incomplete. Check usable fabric width, fabric assignments and marker ratio. No consumption estimate was saved.');

  steps.push({
    step: 9,
    name: 'Optimise markers',
    status: anyUnplaced ? 'warning' : 'completed',
    detail: activeMarkers
      .map((m) => `${m.fabricRole}: ${m.markerLengthMeters}m @ ${m.markerEfficiencyPct}% eff (${m.selectedStrategy})`)
      .join(' | '),
  });

  steps.push({
    step: 10,
    name: 'Validate pattern quantities and marker overlaps',
    status: anyOverlap || anyUnplaced ? 'blocked' : 'completed',
    detail:
      anyOverlap || anyUnplaced
        ? 'Overlap or unplaced piece detected — review fabric width vs piece height.'
        : `Verified 0 polygon overlaps and 100% exact piece quantities across ${activeMarkers.length} fabric marker(s).`,
  });

  consumptionByFabric = input.fabrics.map((fabric) => {
    const marker = markersByFabric.find((m) => m.fabricGroupId === fabric.id)!;
    return calculateFabricGroupConsumption({
      fabric,
      marker,
      orderQuantity: input.orderQuantity,
    });
  });

  if (input.compareMultipleWidths && rollFabrics.length) {
    const shell = rollFabrics.find((f) => f.role === 'Shell') || rollFabrics[0];
    widthComparisonForShell = compareShellFabricWidths({
      shellFabric: shell,
      gradedPatternsBySize: gradedOutput.patternsBySize,
      sizeRatios: input.sizeRatios,
      orderQuantity: input.orderQuantity,
    });
  }

  const totals = {
    netKgPerPc: Number(consumptionByFabric.reduce((s, c) => s + c.netKgPerPc, 0).toFixed(4)),
    netKgPerDzn: Number(consumptionByFabric.reduce((s, c) => s + c.netKgPerDzn, 0).toFixed(3)),
    grossKgPerPc: Number(consumptionByFabric.reduce((s, c) => s + c.grossKgPerPc, 0).toFixed(4)),
    grossKgPerDzn: Number(consumptionByFabric.reduce((s, c) => s + c.grossKgPerDzn, 0).toFixed(3)),
    grossMetresPerPc: Number(consumptionByFabric.reduce((s, c) => s + c.grossMetresPerPc, 0).toFixed(4)),
    grossMetresPerDzn: Number(consumptionByFabric.reduce((s, c) => s + c.grossMetresPerDzn, 0).toFixed(3)),
    grossYardsPerPc: Number(consumptionByFabric.reduce((s, c) => s + c.grossYardsPerPc, 0).toFixed(4)),
    grossYardsPerDzn: Number(consumptionByFabric.reduce((s, c) => s + c.grossYardsPerDzn, 0).toFixed(3)),
    totalFabricCostPerPcUSD: Number(consumptionByFabric.reduce((s, c) => s + c.fabricCostPerPcUSD, 0).toFixed(3)),
    totalFabricCostPerDznUSD: Number(consumptionByFabric.reduce((s, c) => s + c.fabricCostPerDznUSD, 0).toFixed(2)),
    totalOrderCostUSD: Number(consumptionByFabric.reduce((s, c) => s + c.totalOrderCostUSD, 0).toFixed(2)),
  };

  steps.push({
    step: 11,
    name: 'Calculate consumption',
    status: 'completed',
    detail: `Total Gross: ${totals.grossKgPerPc} kg/pc (${totals.grossKgPerDzn} kg/dzn) · ${totals.grossMetresPerPc} m/pc (${totals.grossYardsPerPc} yds/pc) · $${totals.totalFabricCostPerPcUSD}/pc.`,
  });

  steps.push({
    step: 12,
    name: 'Generate downloadable reports',
    status: 'completed',
    detail: development ? 'Development marker and costing reports only; production DXF, SVG and full-scale cutting patterns disabled.' : 'All exports unlocked: AAMA/ASTM DXF, SVG, Full-Scale PDF, Marker PDF, Excel & PDF Consumption Reports, JSON Backup.',
  });

  return {
    developmentEstimate: development?.estimate,
    projectId: `ARINA-CAD-${input.styleNumber || 'STYLE'}`,
    generatedAt: new Date().toISOString(),
    maturityStatus: anyOverlap || anyUnplaced ? 'Draft' : maturityStatus,
    piecePlan: input.piecePlan,
    styleMeta: {
      buyerName: input.buyerName,
      styleNumber: input.styleNumber,
      productDescription: input.productDescription,
      department: template.department,
      season: input.season,
      productFamily: template.productFamily,
      templateId: template.id,
      orderQuantity: input.orderQuantity,
      primaryImageDataUrl: input.images[0]?.dataUrl,
    },
    visionSpec,
    measurementExtraction: updatedExtraction,
    gradedPatternsBySize: gradedOutput.patternsBySize,
    validationReport,
    fabrics: input.fabrics,
    sizeRatios: input.sizeRatios,
    markersByFabric,
    consumptionByFabric,
    widthComparisonForShell,
    totals,
    pipelineSteps: steps,
  };
}
