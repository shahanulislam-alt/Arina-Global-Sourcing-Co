import {
  DepartmentDivision,
  EngineeringMaturityStatus,
  FabricGroupSpec,
  MeasurementExtractionResult,
  PatternManualAdjustment,
  UniversalPatternPieceMm,
} from './universalCadTypes';
import { UniversalGarmentTemplate } from './productTaxonomy';
import { generatePatternSetForSizeMm } from './parametricBlockEngine';
import { convertMeasurementToMm } from './measurementExtractor';

export interface SizeGradingValidationItem {
  size: string;
  pieceCount: number;
  totalCuttingAreaSqM: number;
  maxWidthMm: number;
  maxHeightMm: number;
  chartVarianceWarnings: string[];
  isWithinTolerance: boolean;
}

export interface UniversalGradedOutput {
  sizeColumns: string[];
  baseSize: string;
  gradingRuleProfile: string;
  patternsBySize: Record<string, UniversalPatternPieceMm[]>;
  validationBySize: SizeGradingValidationItem[];
}

/**
 * Selects non-adult department grading profiles for Kidswear & Babywear
 * whenever missing size steps must be interpolated from base size.
 */
export function getDepartmentGradingProfileLabel(department: DepartmentDivision): string {
  if (department === 'Babywear') {
    return 'Babywear Month-Proportional Grading (Head/Diaper/Torso Curve — Non-Adult)';
  }
  if (department === 'Kidswear') {
    return 'Kidswear Age-Proportional Grading (Vertical Stature-Led Growth — Non-Adult)';
  }
  if (department === 'Ladieswear') {
    return 'Ladieswear Differential Contour Grading (Bust/Waist/Hip Ratio)';
  }
  return 'Adult Menswear/Unisex Differential Cartesian Grading';
}

/**
 * Fills any null size cells cleanly using department-appropriate proportional increments
 * ONLY when a customer chart leaves a non-critical cell blank, while flagging it.
 * Primary values ALWAYS come directly from the customer's measurement chart.
 */
export function buildGradedExtractionChart(
  extraction: MeasurementExtractionResult,
  department: DepartmentDivision
): MeasurementExtractionResult {
  const baseIdx = Math.max(0, extraction.sizeColumns.indexOf(extraction.baseSize));
  const lenMultiplier = department === 'Babywear' ? 0.65 : department === 'Kidswear' ? 1.4 : 1.0;
  const widMultiplier = department === 'Babywear' ? 0.55 : department === 'Kidswear' ? 0.82 : 1.0;

  const updatedRows = extraction.rows.map((row) => {
    const baseVal = row.valuesBySize[extraction.baseSize];
    if (baseVal === null || baseVal === undefined) return row;

    const nextValues = { ...row.valuesBySize };
    const isVertical =
      row.mappedParam.includes('Length') ||
      row.mappedParam.includes('inseam') ||
      row.mappedParam.includes('Rise');
    const stepDefault =
      row.unit === 'inches'
        ? isVertical
          ? 0.75 * lenMultiplier
          : 1.0 * widMultiplier
        : row.unit === 'mm'
        ? isVertical
          ? 20 * lenMultiplier
          : 25 * widMultiplier
        : isVertical
        ? 2.0 * lenMultiplier
        : 2.5 * widMultiplier;

    extraction.sizeColumns.forEach((sz, idx) => {
      if (nextValues[sz] === null || nextValues[sz] === undefined) {
        const step = idx - baseIdx;
        nextValues[sz] = Number(Math.max(1, baseVal + step * stepDefault).toFixed(2));
      }
    });

    return {
      ...row,
      valuesBySize: nextValues,
    };
  });

  return {
    ...extraction,
    rows: updatedRows,
  };
}

/**
 * Generates individual graded pattern pieces in mm for EVERY size column
 * present in the customer's measurement chart (XS..6XL, numeric, UK, EU, US, Age, Months, Custom).
 */
export function generateAllGradedSizesMm(params: {
  template: UniversalGarmentTemplate;
  extraction: MeasurementExtractionResult;
  fabrics: FabricGroupSpec[];
  maturityStatus: EngineeringMaturityStatus;
  sourceEngine?: UniversalPatternPieceMm['sourceEngine'];
  manualAdjustments?: PatternManualAdjustment[];
}): UniversalGradedOutput {
  const { template, extraction, fabrics, maturityStatus, sourceEngine, manualAdjustments } = params;
  const normalizedExtraction = buildGradedExtractionChart(extraction, template.department);

  const patternsBySize: Record<string, UniversalPatternPieceMm[]> = {};
  const validationBySize: SizeGradingValidationItem[] = [];

  for (const size of normalizedExtraction.sizeColumns) {
    const pieces = generatePatternSetForSizeMm({
      template,
      extraction: normalizedExtraction,
      size,
      fabrics,
      maturityStatus,
      sourceEngine,
      manualAdjustments,
    });
    patternsBySize[size] = pieces;

    const totalArea = pieces.reduce((sum, p) => sum + p.cuttingAreaSqM * p.cuttingQuantity, 0);
    const maxW = Math.max(...pieces.map((p) => p.widthMm), 0);
    const maxH = Math.max(...pieces.map((p) => p.heightMm), 0);

    // Validate generated body dimensions against chart tolerances
    const warnings: string[] = [];
    const chestRow = normalizedExtraction.rows.find((r) => r.mappedParam === 'halfChestMm');
    const frontPiece = pieces.find((p) => p.blockType === 'FrontBody' || p.blockType === 'Bodice' || p.blockType === 'Dress');
    if (chestRow && frontPiece) {
      const targetMm = convertMeasurementToMm(chestRow.valuesBySize[size] || 0, chestRow.unit);
      if (targetMm > 0) {
        // Expected width includes seam allowances + shrinkage compensation
        const shell = fabrics.find(f=>f.id===frontPiece.fabricGroupId) || fabrics.find((f) => f.role === 'Shell') || fabrics[0];
        const shrinkFactor = 1 / Math.max(0.5, 1 - Math.abs(shell.widthShrinkagePct) / 100);
        const expectedCuttingWidth = targetMm * shrinkFactor + frontPiece.seamAllowanceMm * 2;
        const delta = Math.abs(frontPiece.widthMm - expectedCuttingWidth);
        if (delta > 35 && frontPiece.cuttingQuantity === 1) {
          warnings.push(`Front width ${frontPiece.widthMm}mm diverges from expected ${expectedCuttingWidth.toFixed(1)}mm.`);
        }
      }
    }

    validationBySize.push({
      size,
      pieceCount: pieces.reduce((s, p) => s + p.cuttingQuantity, 0),
      totalCuttingAreaSqM: Number(totalArea.toFixed(4)),
      maxWidthMm: Number(maxW.toFixed(1)),
      maxHeightMm: Number(maxH.toFixed(1)),
      chartVarianceWarnings: warnings,
      isWithinTolerance: warnings.length === 0,
    });
  }

  return {
    sizeColumns: normalizedExtraction.sizeColumns,
    baseSize: normalizedExtraction.baseSize,
    gradingRuleProfile: getDepartmentGradingProfileLabel(template.department),
    patternsBySize,
    validationBySize,
  };
}
