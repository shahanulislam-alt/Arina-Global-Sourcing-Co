import * as XLSX from 'xlsx';
import {
  CanonicalGeometryParam,
  DepartmentDivision,
  ExtractedPomRow,
  MeasurementBasis,
  MeasurementExtractionResult,
  SizeDomainType,
} from './universalCadTypes';

/**
 * Parses decimal, negative, and fractional garment measurements such as:
 * "28 1/2", "19-3/4", "7/8", "±1.5", "22.25"
 */
export function parseFractionalMeasurement(rawInput: string | number | null | undefined): number | null {
  if (rawInput === null || rawInput === undefined) return null;
  if (typeof rawInput === 'number') {
    return Number.isFinite(rawInput) ? rawInput : null;
  }
  const cleaned = String(rawInput)
    .replace(/["'cmCMmmMM]/g, '')
    .replace(/[±]/g, '')
    .trim();
  if (!cleaned || cleaned === '-' || cleaned === '—' || cleaned.toLowerCase() === 'n/a') {
    return null;
  }

  // Whole + fraction: "28 1/2" or "28-1/2"
  const mixedMatch = cleaned.match(/^(-?\d+)\s*[-\s]\s*(\d+)\s*\/\s*(\d+)$/);
  if (mixedMatch) {
    const whole = parseInt(mixedMatch[1], 10);
    const num = parseInt(mixedMatch[2], 10);
    const den = parseInt(mixedMatch[3], 10);
    if (den !== 0) {
      const sign = whole < 0 ? -1 : 1;
      return Number((whole + sign * (num / den)).toFixed(4));
    }
  }

  // Pure fraction: "3/4" or "7/8"
  const fracMatch = cleaned.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (fracMatch) {
    const num = parseInt(fracMatch[1], 10);
    const den = parseInt(fracMatch[2], 10);
    if (den !== 0) {
      return Number((num / den).toFixed(4));
    }
  }

  // Plain decimal / integer
  if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
    const val = Number(cleaned);
    return Number.isFinite(val) ? val : null;
  }

  return null;
}

export function parseToleranceCell(raw: string | number | null | undefined): { plus: number; minus: number } {
  if (raw === null || raw === undefined) return { plus: 1.0, minus: 1.0 };
  const s = String(raw).trim();
  const asymMatch = s.match(/([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)/);
  if (asymMatch) {
    return {
      plus: Math.abs(parseFloat(asymMatch[1])) || 1.0,
      minus: Math.abs(parseFloat(asymMatch[2])) || 1.0,
    };
  }
  const parsed = parseFractionalMeasurement(s);
  const val = parsed !== null ? Math.abs(parsed) : 1.0;
  return { plus: val, minus: val };
}

/**
 * Semantic POM mapping from customer measurement descriptions to canonical CAD geometry parameters.
 * Returns 'unmapped' rather than discarding unknown rows.
 */
const customerPoints = new Map<string, CanonicalGeometryParam>([
  ['across front', 'acrossFrontMm'],
  ['across back', 'acrossBackMm'],
  ['collar point', 'collarPointMm'],
  ['top button position', 'topButtonPositionMm'],
  ['button spacing', 'buttonSpacingMm'],
  ['cream stripe width', 'stripeWidthMm'],
  ['stripe inset', 'stripeInsetMm'],
  ['hem turnback', 'hemTurnbackMm'],
  ['across front width','acrossFrontMm'], ['across back width','acrossBackMm'],
  ['collar point length','collarPointMm'], ['hem turn back','hemTurnbackMm'],
  ['stripe width','stripeWidthMm'],
  ['collar length along seam','collarLengthMm'], ['collar neckline seam length','collarLengthMm'],
  ['collar seam circumference','collarLengthMm'],
]);

export function mapDescriptionToCanonicalParam(description: string): {
  param: CanonicalGeometryParam;
  confidence: number;
} {
  // Strip parenthetical measurement-reference qualifiers like "(18cm below waist)" when identifying primary POM
  const primary = description.replace(/\([^)]*\)/g, ' ').toLowerCase().replace(/\s+/g, ' ').trim();
  const d = primary || description.toLowerCase();

  // Resolve the named part before generic terms (for example, bottom rib).
  const part = d.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  const exact = customerPoints.get(part);
  if (exact) return {param: exact, confidence: 0.96};
  if (/^(?:half |1\/2 )?(?:bottom )?hem(?: width| opening)?$/.test(part)) {
    return { param: 'bottomHemWidthMm', confidence: 0.96 };
  }
  if (/^(?:flat knit |rib )?collar (?:seam|joining seam|attachment seam|join) length$/.test(part)) {
    return { param: 'collarLengthMm', confidence: 0.96 };
  }
  if (/^(?:flat knit |rib )?collar (?:rib )?depth$/.test(part)) {
    return { param: 'collarHeightMm', confidence: 0.95 };
  }
  if (/^(?:sleeve |rib )?cuff (?:rib )?depth$/.test(part)) {
    return { param: 'cuffHeightMm', confidence: 0.95 };
  }

  if ((d.includes('chest') || d.includes('bust')) && !d.includes('pocket')) {
    return { param: 'halfChestMm', confidence: 0.96 };
  }
  if (d.includes('dress length') || d.includes('garment length')) {
    return { param: 'dressLengthMm', confidence: 0.92 };
  }
  if (d.includes('skirt length')) {
    return { param: 'skirtLengthMm', confidence: 0.93 };
  }
  if (/^back length\b/.test(d)) return { param: 'backLengthCbMm', confidence: 0.93 };
  if ((d.includes('body length') || d.includes('hps') || d.includes('front length')) && !d.includes('sleeve')) {
    return { param: 'bodyLengthHpsMm', confidence: 0.95 };
  }
  if (d.includes('back length') || d.includes('cb length') || d.includes('center back')) {
    return { param: 'backLengthCbMm', confidence: 0.93 };
  }
  if (d.includes('across shoulder') || (d.includes('shoulder') && d.includes('width'))) {
    return { param: 'acrossShoulderMm', confidence: 0.94 };
  }
  if (d.includes('shoulder slope') || d.includes('shoulder drop')) {
    return { param: 'shoulderSlopeMm', confidence: 0.9 };
  }
  if (d.includes('armhole')) {
    return { param: 'armholeStraightMm', confidence: 0.93 };
  }
  if (d.includes('sleeve length') || d.includes('slv length')) {
    return { param: 'sleeveLengthMm', confidence: 0.95 };
  }
  if (d.includes('bicep') || d.includes('muscle') || d.includes('upper arm')) {
    return { param: 'bicepWidthMm', confidence: 0.9 };
  }
  if (d.includes('sleeve opening') || d.includes('cuff opening') || d.includes('wrist')) {
    return { param: 'sleeveOpeningMm', confidence: 0.92 };
  }
  if (d.includes('front neck drop') || d.includes('neck drop front')) {
    return { param: 'frontNeckDropMm', confidence: 0.94 };
  }
  if (d.includes('back neck drop') || d.includes('neck drop back')) {
    return { param: 'backNeckDropMm', confidence: 0.94 };
  }
  if (d.includes('collar length') || d.includes('collar circumference')) {
    return { param: 'collarLengthMm', confidence: 0.92 };
  }
  // Rise descriptions may include waistband reference points; resolve the primary POM first.
  if (/\bfront rise\b/.test(part) || /\brise front\b/.test(part)) {
    return { param: 'frontRiseMm', confidence: 0.94 };
  }
  if (/\bback rise\b/.test(part) || /\brise back\b/.test(part)) {
    return { param: 'backRiseMm', confidence: 0.94 };
  }
  // Pocket placement and individual leg-panel widths are not body widths.
  // Preserve these POMs for manual review rather than assigning an unrelated geometry parameter.
  if (/\bpocket placement\b/.test(part) || /\b(?:leg|side) panel\b/.test(part)) {
    return { param: 'unmapped', confidence: 0.25 };
  }
  if (d.includes('waistband height') || d.includes('bottom rib height')) {
    return { param: 'waistbandHeightMm', confidence: 0.91 };
  }
  if (d.includes('cuff height') || d.includes('cuff rib height')) {
    return { param: 'cuffHeightMm', confidence: 0.92 };
  }
  if (d.includes('collar height') || d.includes('neck rib') || d.includes('rib height')) {
    return { param: 'collarHeightMm', confidence: 0.9 };
  }
  if (d.includes('neck') && (d.includes('width') || d.includes('opening'))) {
    return { param: 'neckWidthMm', confidence: 0.92 };
  }
  if (d.includes('bottom') || d.includes('sweep') || d.includes('hem width')) {
    return { param: 'bottomHemWidthMm', confidence: 0.91 };
  }
  if (d.includes('waist')) {
    return { param: 'waistHalfMm', confidence: 0.94 };
  }
  if (d.includes('hip') || d.includes('seat')) {
    return { param: 'hipHalfMm', confidence: 0.94 };
  }
  if (d.includes('thigh')) {
    return { param: 'thighHalfMm', confidence: 0.93 };
  }
  if (d.includes('knee')) {
    return { param: 'kneeHalfMm', confidence: 0.92 };
  }
  if (d.includes('leg opening') || d.includes('ankle opening')) {
    return { param: 'legOpeningHalfMm', confidence: 0.92 };
  }
  if (d.includes('inseam') || d.includes('inside leg')) {
    return { param: 'inseamMm', confidence: 0.95 };
  }
  if (d.includes('outseam') || d.includes('side seam length')) {
    return { param: 'outseamMm', confidence: 0.91 };
  }
  if (d.includes('hood height')) {
    return { param: 'hoodHeightMm', confidence: 0.93 };
  }
  if (d.includes('hood depth') || d.includes('hood width')) {
    return { param: 'hoodDepthMm', confidence: 0.92 };
  }
  if (d.includes('placket length')) {
    return { param: 'placketLengthMm', confidence: 0.93 };
  }
  if (d.includes('placket width')) {
    return { param: 'placketWidthMm', confidence: 0.91 };
  }
  if (d.includes('pocket width')) {
    return { param: 'pocketWidthMm', confidence: 0.9 };
  }
  if (d.includes('pocket height') || d.includes('pocket length')) {
    return { param: 'pocketHeightMm', confidence: 0.9 };
  }

  return { param: 'unmapped', confidence: 0.25 };
}

export function inferSizeDomainAndDepartment(sizeColumns: string[]): {
  sizeDomain: SizeDomainType;
  department: DepartmentDivision;
} {
  const joined = sizeColumns.join(' ').toUpperCase();
  if (/\b\d{1,2}-\d{1,2}M\b|\bNB\b|\b0-3M\b|\b6-12M\b/.test(joined)) {
    return { sizeDomain: 'Babywear (Months)', department: 'Babywear' };
  }
  if (/\b\d{1,2}Y\b|\b\d{1,2}T\b|\bAGE\b/.test(joined)) {
    return { sizeDomain: 'Kidswear (Age)', department: 'Kidswear' };
  }
  if (/\bUK\s*\d+/.test(joined)) {
    return { sizeDomain: 'UK', department: 'Ladieswear' };
  }
  if (/\bEU\s*\d+/.test(joined)) {
    return { sizeDomain: 'EU', department: 'Unisex' };
  }
  if (/\bUS\s*\d+/.test(joined)) {
    return { sizeDomain: 'US', department: 'Ladieswear' };
  }
  if (sizeColumns.every((s) => /^W?\d{2,3}$/i.test(s.trim()))) {
    return { sizeDomain: 'Numeric (28-46)', department: 'Menswear' };
  }
  if (sizeColumns.some((s) => /^(XS|S|M|L|XL|XXL|2XL|3XL|4XL|5XL|6XL)$/i.test(s.trim()))) {
    return { sizeDomain: 'Alpha (XS-6XL)', department: 'Unisex' };
  }
  return { sizeDomain: 'Custom', department: 'Unisex' };
}

function isLikelySizeHeader(cell: string): boolean {
  const s = cell.replace(/\(base\)/gi, '').trim();
  if (!s || s.length > 14) return false;
  if (/^W\d{2,3}$/i.test(s)) return true;
  if (/^(XXS|XS|S|M|L|XL|XXL|2XL|3XL|4XL|5XL|6XL)$/i.test(s)) return true;
  if (/^(UK|EU|US|FR|DE|IT)\s*\d{1,2}$/i.test(s)) return true;
  if (/^\d{1,2}\s*-\s*\d{1,2}\s*M$/i.test(s) || /^(NB|\d{1,2}M|\d{1,2}Y|\d{1,2}T)$/i.test(s)) return true;
  if (/^\d{2,3}$/.test(s)) {
    const n = parseInt(s, 10);
    return n >= 24 && n <= 64;
  }
  return false;
}

function detectUnitFromText(text: string): 'mm' | 'cm' | 'inches' {
  const lower = text.toLowerCase();
  if (/\b(inches|inch|in\.|")\b/.test(lower)) return 'inches';
  if (/\b(millimetres|millimeters|mm)\b/.test(lower)) return 'mm';
  return 'cm';
}

function detectMeasurementBasis(text: string): MeasurementBasis {
  const lower = text.toLowerCase();
  if (
    lower.includes('body measurement') ||
    lower.includes('to fit body') ||
    lower.includes('body chart') ||
    lower.includes('wearer measurement')
  ) {
    return 'Body Measurement';
  }
  return 'Finished Garment';
}

/**
 * Core table-matrix parser used across Excel sheets, CSV, PDF text, and OCR output.
 * Never discards extracted measurement rows.
 */
export function extractRowsFromTabularGrid(params: {
  tables: Array<{ sourceName: string; grid: string[][] }>;
  fileName: string;
  sourceFormat: MeasurementExtractionResult['sourceFormat'];
  criticalParams?: CanonicalGeometryParam[];
  ocrConfidence?: number;
}): MeasurementExtractionResult {
  const { tables, fileName, sourceFormat, criticalParams = [], ocrConfidence } = params;

  const allText = tables.map((t) => t.grid.map((r) => r.join(' ')).join('\n')).join('\n');
  let detectedUnit = detectUnitFromText(allText);
  // Nominal waist labels may be in inches even when the garment spec is metric.
  const declared = allText.match(/\b(?:finished garment|measurements?|dimensions?)\s+(?:are\s+)?in\s+(cm|mm|inches|inch)\b/i);
  if (declared) detectedUnit=detectUnitFromText(declared[1]);
  const measurementBasis = detectMeasurementBasis(allText);
  const warnings: string[] = [];

  const allRows: ExtractedPomRow[] = [];
  const discoveredSizesOrder: string[] = [];
  let detectedBaseSize = '';
  const sheetsOrPagesProcessed: string[] = [];

  for (const table of tables) {
    sheetsOrPagesProcessed.push(table.sourceName);
    let headerIdx = -1;
    let codeCol = -1;
    let descCol = -1;
    let tolCol = -1;
    let methodCol = -1;
    const sizeCols: Array<{ index: number; label: string }> = [];

    // Locate metadata unit override if present
    for (const row of table.grid.slice(0, 20)) {
      const joined = row.join(' ').toLowerCase();
      if (joined.includes('measurement unit') || joined.includes('unit:')) {
        detectedUnit = detectUnitFromText(joined);
      }
    }

    // Find POM header row
    for (let r = 0; r < table.grid.length; r++) {
      const row = table.grid[r];
      const lowerRow = row.map((c) => c.toLowerCase().trim());
      const hasPomOrDesc = lowerRow.some(
        (c) =>
          c.includes('pom') ||
          c.includes('point of measure') ||
          c.includes('measurement description') ||
          c === 'description' ||
          c === 'measurement'
      );
      const sizeMatches = row
        .map((c, idx) => ({ idx, label: c.trim() }))
        .filter((x) => isLikelySizeHeader(x.label));

      if ((hasPomOrDesc && sizeMatches.length >= 1) || sizeMatches.length >= 3) {
        headerIdx = r;
        methodCol = lowerRow.findIndex(c => /^(how to measure|measurement method)$/.test(c));
        lowerRow.forEach((cell, cIdx) => {
          if (codeCol === -1 && (cell.includes('code') || cell === 'pom' || cell === 'ref' || cell === 'id')) {
            codeCol = cIdx;
          } else if (
            descCol === -1 &&
            (cell.includes('description') ||
              cell.includes('point of measure') ||
              cell === 'measurement' ||
              cell === 'pom name')
          ) {
            descCol = cIdx;
          } else if (tolCol === -1 && (cell.includes('tol') || cell.includes('+/-') || cell.includes('±'))) {
            tolCol = cIdx;
          }
        });
        if (!declared && tolCol >= 0 && /^±\s*(cm|mm|inch|inches)$/i.test(lowerRow[tolCol])) {
          detectedUnit=detectUnitFromText(lowerRow[tolCol]);
        }
        sizeMatches.forEach((s) => {
          const cleanLabel = s.label.replace(/\(base\)/i, '').trim();
          if (/base/i.test(s.label)) detectedBaseSize = cleanLabel;
          sizeCols.push({ index: s.idx, label: cleanLabel });
          if (!discoveredSizesOrder.includes(cleanLabel)) {
            discoveredSizesOrder.push(cleanLabel);
          }
        });
        break;
      }
    }

    if (headerIdx === -1 || sizeCols.length === 0) {
      continue;
    }

    if (descCol === -1) {
      descCol = codeCol === 0 ? 1 : 0;
    }
    if (codeCol === -1 && descCol > 0) {
      codeCol = 0;
    }

    for (let r = headerIdx + 1; r < table.grid.length; r++) {
      const row = table.grid[r];
      if (!row || row.every((c) => !c.trim())) continue;
      if (row[0]?.trim().startsWith('#')) continue;

      const rawDesc = (row[descCol] || '').trim();
      const rawCode = codeCol >= 0 ? (row[codeCol] || '').trim() : '';
      if (!rawDesc && !rawCode) continue;

      // Skip repeated headers or section dividers
      if (rawDesc.toLowerCase().includes('description') && row.some((c) => isLikelySizeHeader(c))) {
        continue;
      }

      const valuesBySize: Record<string, number | null> = {};
      const rawValuesBySize: Record<string, string> = {};
      let hasAnyNumericValue = false;

      for (const sc of sizeCols) {
        const rawVal = (row[sc.index] ?? '').trim();
        rawValuesBySize[sc.label] = rawVal;
        const parsed = parseFractionalMeasurement(rawVal);
        valuesBySize[sc.label] = parsed;
        if (parsed !== null) hasAnyNumericValue = true;
      }

      // Preserve row even if values are partially missing, as long as it looks like a measurement row
      const hasExplicitPendingValue = Object.values(rawValuesBySize).some(
        value => /^(?:TBC|TBD|to be confirmed|pending)$/i.test(value)
      );
      if (!hasAnyNumericValue && !rawCode.match(/pom|m\d/i) &&
          !(rawCode && rawDesc && hasExplicitPendingValue)) {
        continue;
      }

      const tol = tolCol >= 0 ? parseToleranceCell(row[tolCol]) : { plus: 1.0, minus: 1.0 };
      const desc = rawDesc || rawCode;
      const method = methodCol >= 0 ? row[methodCol]?.trim() : '';
      const mapping = mapDescriptionToCanonicalParam(
        /^half opening$/i.test(desc) && sizeCols.some(sc=>/^W\d+$/i.test(sc.label)) ? 'leg opening' : desc
      );
      const code = rawCode || `POM-${String(allRows.length + 1).padStart(2, '0')}`;

      allRows.push({
        id: `pom-${table.sourceName}-${r}-${allRows.length}`,
        code,
        description: desc,
        ...(method ? { measurementMethod: method } : {}),
        unit: detectedUnit,
        tolerancePlus: tol.plus,
        toleranceMinus: tol.minus,
        measurementBasis,
        mappedParam: mapping.param,
        mappingConfidence: mapping.confidence,
        valuesBySize,
        rawValuesBySize,
        sourceSheetOrPage: table.sourceName,
        isVerified: mapping.param !== 'unmapped' && hasAnyNumericValue,
      });
    }
  }

  if (allRows.length === 0) {
    warnings.push(
      'No graded measurement table columns were detected automatically. Review raw upload or map columns manually.'
    );
  }

  const sizeColumns = discoveredSizesOrder.length > 0 ? discoveredSizesOrder : ['M'];
  if (!detectedBaseSize) {
    const declaredBase=allText.match(/\b(W\d{2,3})\s+is\s+(?:the\s+)?base\b/i)?.[1] ??
      allText.match(/\bbase(?: size)?\s*[:=]?\s*(W\d{2,3})\b/i)?.[1];
    detectedBaseSize =
      sizeColumns.find(s=>s.toUpperCase()===declaredBase?.toUpperCase()) ||
      sizeColumns.find((s) => /^M$/i.test(s)) ||
      sizeColumns[Math.floor(sizeColumns.length / 2)] ||
      sizeColumns[0];
  }

  const { sizeDomain, department } = inferSizeDomainAndDepartment(sizeColumns);
  const missingCriticalParams = validateCriticalMeasurements(allRows, detectedBaseSize, criticalParams);

  return {
    sourceFileName: fileName,
    sourceFormat,
    sheetsOrPagesProcessed,
    detectedUnit,
    measurementBasis,
    sizeColumns,
    baseSize: detectedBaseSize,
    sizeDomain,
    department,
    rows: allRows,
    missingCriticalParams,
    extractionWarnings: warnings,
    ocrConfidence,
  };
}

export function validateCriticalMeasurements(
  rows: ExtractedPomRow[],
  baseSize: string,
  criticalParams: CanonicalGeometryParam[]
): Array<{ param: CanonicalGeometryParam; label: string; reason: string }> {
  const missing: Array<{ param: CanonicalGeometryParam; label: string; reason: string }> = [];
  const labelMap: Partial<Record<CanonicalGeometryParam, string>> = {
    halfChestMm: '1/2 Chest / Bust Width',
    bodyLengthHpsMm: 'Body Length (HPS)',
    acrossShoulderMm: 'Across Shoulder',
    sleeveLengthMm: 'Sleeve Length',
    armholeStraightMm: 'Armhole Straight',
    neckWidthMm: 'Neck Opening Width',
    waistHalfMm: '1/2 Waist Width',
    hipHalfMm: '1/2 Hip Width',
    inseamMm: 'Inseam Length',
    frontRiseMm: 'Front Rise',
    backRiseMm: 'Back Rise',
    thighHalfMm: '1/2 Thigh Width',
    legOpeningHalfMm: '1/2 Leg Opening',
    collarLengthMm: 'Collar Length / Circumference',
    placketLengthMm: 'Placket Length',
    hoodHeightMm: 'Hood Height',
    hoodDepthMm: 'Hood Depth',
    dressLengthMm: 'Dress Length',
    cuffHeightMm: 'Cuff Height',
    waistbandHeightMm: 'Waistband Height',
  };

  for (const param of criticalParams) {
    const matched = rows.find(
      (r) =>
        r.mappedParam === param ||
        (param === 'bodyLengthHpsMm' && r.mappedParam === 'backLengthCbMm') ||
        (param === 'backLengthCbMm' && r.mappedParam === 'bodyLengthHpsMm')
    );
    if (!matched) {
      missing.push({
        param,
        label: labelMap[param] || param,
        reason: `Missing required POM mapped to ${labelMap[param] || param}.`,
      });
      continue;
    }
    const baseVal = matched.valuesBySize[baseSize];
    if (baseVal === null || baseVal === undefined || baseVal <= 0) {
      missing.push({
        param,
        label: labelMap[param] || matched.description,
        reason: `Base size (${baseSize}) value missing or invalid for "${matched.description}".`,
      });
    }
  }
  return missing;
}

function splitDelimitedText(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      if (line.includes('\t')) return line.split('\t').map((c) => c.trim());
      if (line.includes(';')) return line.split(';').map((c) => c.trim());
      if (line.includes(',')) {
        const out: string[] = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
              cur += '"';
              i++;
            } else {
              inQuotes = !inQuotes;
            }
          } else if (ch === ',' && !inQuotes) {
            out.push(cur.trim());
            cur = '';
          } else {
            cur += ch;
          }
        }
        out.push(cur.trim());
        return out;
      }
      // Space-aligned PDF/OCR text rows (2+ spaces split columns)
      return line.split(/\s{2,}/).map((c) => c.trim());
    });
}

/**
 * Extracts measurements from Excel (.xlsx / .xls), CSV/TSV, PDF (via PDF.js), or scanned images (via Tesseract.js).
 */
export async function extractMeasurementChartFile(
  file: File,
  criticalParams: CanonicalGeometryParam[] = []
): Promise<MeasurementExtractionResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  if (ext === 'xlsx' || ext === 'xls' || ext === 'xlsm') {
    const buf = await file.arrayBuffer();
    const workbook = XLSX.read(buf, { type: 'array' });
    const tables = workbook.SheetNames.map((sheetName) => {
      const sheet = workbook.Sheets[sheetName];
      const rawRows = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1, raw: false, defval: '' });
      const grid = rawRows.map((row) => (Array.isArray(row) ? row.map((c) => String(c ?? '').trim()) : []));
      return { sourceName: `Sheet: ${sheetName}`, grid };
    });
    return extractRowsFromTabularGrid({
      tables,
      fileName: file.name,
      sourceFormat: ext === 'xls' ? 'XLS' : 'XLSX',
      criticalParams,
    });
  }

  if (ext === 'csv' || ext === 'tsv' || ext === 'txt') {
    const text = await file.text();
    const grid = splitDelimitedText(text);
    return extractRowsFromTabularGrid({
      tables: [{ sourceName: 'CSV/Text', grid }],
      fileName: file.name,
      sourceFormat: 'CSV',
      criticalParams,
    });
  }

  if (ext === 'pdf') {
    const buf = await file.arrayBuffer();
    const pdfjsLib: any = await import('pdfjs-dist');
    if (pdfjsLib.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.min.mjs',
        import.meta.url
      ).toString();
    }
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
    const pdf = await loadingTask.promise;
    const tables: Array<{ sourceName: string; grid: string[][] }> = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      // Group PDF text items by Y coordinate to preserve table rows
      const lineMap = new Map<number, Array<{ x: number; str: string }>>();
      for (const item of textContent.items as any[]) {
        const str = String(item.str || '').trim();
        if (!str) continue;
        const y = Math.round((item.transform?.[5] ?? 0) / 3) * 3;
        const x = item.transform?.[4] ?? 0;
        const list = lineMap.get(y) || [];
        list.push({ x, str });
        lineMap.set(y, list);
      }
      const sortedYs = Array.from(lineMap.keys()).sort((a, b) => b - a);
      const grid: string[][] = sortedYs.map((y) => {
        const items = (lineMap.get(y) || []).sort((a, b) => a.x - b.x);
        return items.map((i) => i.str);
      });
      tables.push({ sourceName: `PDF Page ${pageNum}`, grid });
    }

    return extractRowsFromTabularGrid({
      tables,
      fileName: file.name,
      sourceFormat: 'PDF',
      criticalParams,
    });
  }

  // Scanned Image (JPG / PNG / WebP) via Tesseract.js OCR
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    const imgUrl = URL.createObjectURL(file);
    const { data } = await worker.recognize(imgUrl);
    URL.revokeObjectURL(imgUrl);
    const grid = splitDelimitedText(data.text || '');
    return extractRowsFromTabularGrid({
      tables: [{ sourceName: 'OCR Page 1', grid }],
      fileName: file.name,
      sourceFormat: 'OCR-Image',
      criticalParams,
      ocrConfidence: typeof data.confidence === 'number' ? Number((data.confidence / 100).toFixed(2)) : undefined,
    });
  } finally {
    await worker.terminate();
  }
}

export function extractMeasurementChartFromText(
  rawText: string,
  fileName: string = 'Pasted_Spec_Chart.txt',
  criticalParams: CanonicalGeometryParam[] = []
): MeasurementExtractionResult {
  const grid = splitDelimitedText(rawText);
  return extractRowsFromTabularGrid({
    tables: [{ sourceName: 'Pasted Table', grid }],
    fileName,
    sourceFormat: 'Pasted',
    criticalParams,
  });
}

export function convertMeasurementToMm(value: number, unit: 'mm' | 'cm' | 'inches'): number {
  if (unit === 'mm') return value;
  if (unit === 'cm') return value * 10;
  return value * 25.4;
}

// Recheck saved imports against the active block, preserving measurements and manual assignments.
export function repairCustomerChart(chart: MeasurementExtractionResult, critical: CanonicalGeometryParam[]) {
  let changed = 0;
  const rows = chart.rows.map(row => {
    if (row.mappingConfidence === 1) return row;
    const next = mapDescriptionToCanonicalParam(row.description);
    if (next.param === row.mappedParam) return row;
    const correctRise = row.mappedParam === 'waistHalfMm' &&
      (next.param === 'frontRiseMm' || next.param === 'backRiseMm');
    const correctMisclassifiedPart = next.param === 'unmapped' &&
      /\bpocket placement\b|\b(?:leg|side) panel\b/i.test(row.description.replace(/[-_]+/g,' ')) &&
      (row.mappedParam === 'waistHalfMm' || row.mappedParam === 'bottomHemWidthMm');
    if (next.param === 'unmapped' && !correctMisclassifiedPart) return row;
    if (row.mappedParam !== 'unmapped' && !correctRise && !correctMisclassifiedPart &&
      !(row.mappedParam === 'halfChestMm' &&
      ['bicepWidthMm','bottomHemWidthMm','sleeveOpeningMm'].includes(next.param))) return row;
    changed++;
    return {...row, mappedParam: next.param, mappingConfidence: next.confidence, isVerified:false};
  });
  const missingCriticalParams = validateCriticalMeasurements(rows,chart.baseSize,critical);
  return {chart: {...chart,rows,missingCriticalParams}, changed};
}
