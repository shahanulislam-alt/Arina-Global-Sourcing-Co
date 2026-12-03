import { PomSpec } from '../types';

export interface MeasurementCsvMetadata {
  styleNumber?: string;
  styleName?: string;
  buyerName?: string;
  productCategory?: string;
  unit?: 'cm' | 'inches';
  fabricType?: string;
  composition?: string;
  gsm?: number;
  cuttableWidthInches?: number;
  shrinkageLengthPct?: number;
  shrinkageWidthPct?: number;
  orderQuantity?: number;
}

export interface MeasurementCsvTemplateInput {
  styleNumber: string;
  styleName: string;
  buyerName: string;
  productCategory: string;
  unit: 'cm' | 'inches';
  fabricType: string;
  composition: string;
  gsm: number;
  cuttableWidthInches: number;
  shrinkageLengthPct: number;
  shrinkageWidthPct: number;
  orderQuantity: number;
  specs: PomSpec[];
}

export interface ParsedMeasurementCsvResult {
  metadata: MeasurementCsvMetadata;
  poms: PomSpec[];
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Splits a single CSV/TSV/semicolon line while respecting quoted cells.
 */
export function splitDelimitedLine(line: string, delimiter: string): string[] {
  if (delimiter !== ',') {
    return line.split(delimiter).map((c) => c.replace(/^"|"$/g, '').trim());
  }

  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

/**
 * Generates a downloadable CSV template containing all required style/fabrication
 * fields and the graded POM measurement table.
 */
export function buildSampleMeasurementCsv(input: MeasurementCsvTemplateInput): string {
  const rows: string[] = [
    '# ARINA GLOBAL SOURCING CO. - MEASUREMENT & FABRIC CONSUMPTION TEMPLATE',
    '# Fill out Section 1 (Required Style & Fabrication Info) and Section 2 (Measurement Chart), save as .csv, and upload in Measurement & CAD Marker.',
    'Field,Value,Notes',
    `Style No,${escapeCsvCell(input.styleNumber)},Style reference code`,
    `Style Name,${escapeCsvCell(input.styleName)},Garment style description`,
    `Buyer Name,${escapeCsvCell(input.buyerName)},Buyer / brand name`,
    `Product Category,${escapeCsvCell(input.productCategory)},Apparel product category`,
    `Measurement Unit,${escapeCsvCell(input.unit)},cm or inches`,
    `Fabric Type,${escapeCsvCell(input.fabricType)},Main shell fabric construction`,
    `Composition,${escapeCsvCell(input.composition)},Fiber / yarn composition`,
    `Fabric GSM,${escapeCsvCell(input.gsm)},Grams per square meter (required for weight consumption)`,
    `Cuttable Width (Inches),${escapeCsvCell(input.cuttableWidthInches)},Finished cuttable fabric width in inches (e.g. 58 / 60 / 68)`,
    `Shrinkage Length %,${escapeCsvCell(input.shrinkageLengthPct)},Lengthwise shrinkage percentage`,
    `Shrinkage Width %,${escapeCsvCell(input.shrinkageWidthPct)},Widthwise shrinkage percentage`,
    `Order Quantity (Pcs),${escapeCsvCell(input.orderQuantity)},Total bulk order quantity in pieces`,
    '',
    '# SECTION 2: GRADED MEASUREMENT CHART (POINTS OF MEASURE)',
    'POM Code,Measurement Description,Tol (+/-),XS,S,M,L,XL,XXL',
  ];

  for (const pom of input.specs) {
    rows.push(
      [
        escapeCsvCell(pom.code),
        escapeCsvCell(pom.description),
        escapeCsvCell(pom.tol),
        escapeCsvCell(pom.xs),
        escapeCsvCell(pom.s),
        escapeCsvCell(pom.m),
        escapeCsvCell(pom.l),
        escapeCsvCell(pom.xl),
        escapeCsvCell(pom.xxl),
      ].join(',')
    );
  }

  return rows.join('\n');
}

function parseStrictNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[±\s]/g, '').trim();
  if (!cleaned) return null;
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const val = Number(cleaned);
  return Number.isFinite(val) ? val : null;
}

/**
 * Parses uploaded CSV/TSV/semicolon text into optional fabrication metadata + POM specs.
 */
export function parseMeasurementCsvText(rawText: string): ParsedMeasurementCsvResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const metadata: MeasurementCsvMetadata = {};
  const poms: PomSpec[] = [];

  let pomHeaderMap: Record<string, number> | null = null;

  for (const line of lines) {
    const delimiter = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
    const cols = splitDelimitedLine(line, delimiter);
    if (cols.length < 2) continue;

    const firstColLower = cols[0].toLowerCase().trim();

    // Detect Section 1 metadata header ("Field,Value,Notes")
    if (firstColLower === 'field' && cols[1]?.toLowerCase().trim() === 'value') {
      continue;
    }

    // Detect Section 2 POM table header
    if (
      firstColLower.includes('pom') ||
      firstColLower === 'code' ||
      cols.some((c) => c.toLowerCase().trim() === 'xs' || c.toLowerCase().trim() === 'm')
    ) {
      const hasSizeCols = cols.some((c) => {
        const l = c.toLowerCase().trim();
        return l === 'm' || l === 'm (base)' || l === 'xs' || l === 's' || l === 'l';
      });
      if (hasSizeCols) {
        const map: Record<string, number> = {};
        cols.forEach((col, i) => {
          const h = col.toLowerCase().trim();
          if (h.includes('pom') || h === 'code') map.code = i;
          else if (h.includes('desc') || h.includes('point') || h.includes('measure')) map.desc = i;
          else if (h.includes('tol')) map.tol = i;
          else if (h === 'xs') map.xs = i;
          else if (h === 's') map.s = i;
          else if (h === 'm' || h.startsWith('m ')) map.m = i;
          else if (h === 'l') map.l = i;
          else if (h === 'xl') map.xl = i;
          else if (h === 'xxl') map.xxl = i;
        });
        pomHeaderMap = map;
        continue;
      }
    }

    // Parse Section 1 Metadata Key-Value Rows
    if (!pomHeaderMap) {
      const val = cols[1]?.trim() ?? '';
      if (val) {
        if (firstColLower === 'style no' || firstColLower === 'style number') {
          metadata.styleNumber = val;
          continue;
        }
        if (firstColLower === 'style name' || firstColLower === 'style description') {
          metadata.styleName = val;
          continue;
        }
        if (firstColLower === 'buyer' || firstColLower === 'buyer name') {
          metadata.buyerName = val;
          continue;
        }
        if (firstColLower === 'product category' || firstColLower === 'category') {
          metadata.productCategory = val;
          continue;
        }
        if (firstColLower === 'measurement unit' || firstColLower === 'unit') {
          metadata.unit = val.toLowerCase().includes('inch') ? 'inches' : 'cm';
          continue;
        }
        if (firstColLower === 'fabric type' || firstColLower === 'fabric construction') {
          metadata.fabricType = val;
          continue;
        }
        if (firstColLower === 'composition' || firstColLower === 'yarn / fiber composition') {
          metadata.composition = val;
          continue;
        }
        if (firstColLower === 'fabric gsm' || firstColLower === 'gsm') {
          const num = parseStrictNumber(val);
          if (num !== null && num > 0) metadata.gsm = num;
          continue;
        }
        if (firstColLower.includes('cuttable width')) {
          const num = parseStrictNumber(val);
          if (num !== null && num > 0) metadata.cuttableWidthInches = num;
          continue;
        }
        if (firstColLower.includes('shrinkage length')) {
          const num = parseStrictNumber(val);
          if (num !== null) metadata.shrinkageLengthPct = num;
          continue;
        }
        if (firstColLower.includes('shrinkage width')) {
          const num = parseStrictNumber(val);
          if (num !== null) metadata.shrinkageWidthPct = num;
          continue;
        }
        if (firstColLower.includes('order quantity') || firstColLower === 'order qty') {
          const num = parseStrictNumber(val.replace(/,/g, ''));
          if (num !== null && num > 0) metadata.orderQuantity = Math.round(num);
          continue;
        }
      }
    }

    // Parse Section 2 POM Row using header mapping when available
    if (pomHeaderMap) {
      const codeRaw = pomHeaderMap.code !== undefined ? cols[pomHeaderMap.code] : cols[0];
      const descRaw = pomHeaderMap.desc !== undefined ? cols[pomHeaderMap.desc] : cols[1];
      const tolVal = pomHeaderMap.tol !== undefined ? parseStrictNumber(cols[pomHeaderMap.tol]) : null;
      const xs = (pomHeaderMap.xs !== undefined ? parseStrictNumber(cols[pomHeaderMap.xs]) : null) ?? 0;
      const s = (pomHeaderMap.s !== undefined ? parseStrictNumber(cols[pomHeaderMap.s]) : null) ?? 0;
      const m = (pomHeaderMap.m !== undefined ? parseStrictNumber(cols[pomHeaderMap.m]) : null) ?? s;
      const l = (pomHeaderMap.l !== undefined ? parseStrictNumber(cols[pomHeaderMap.l]) : null) ?? 0;
      const xl = (pomHeaderMap.xl !== undefined ? parseStrictNumber(cols[pomHeaderMap.xl]) : null) ?? 0;
      const xxl = (pomHeaderMap.xxl !== undefined ? parseStrictNumber(cols[pomHeaderMap.xxl]) : null) ?? 0;

      if (m > 0 || xs > 0 || s > 0 || l > 0) {
        const code =
          codeRaw && codeRaw.trim().length > 0
            ? codeRaw.trim()
            : `POM-${String(poms.length + 1).padStart(2, '0')}`;
        const description =
          descRaw && descRaw.trim().length > 0
            ? descRaw.trim()
            : `Measurement Point ${poms.length + 1}`;
        poms.push({
          code,
          description,
          tol: tolVal !== null && tolVal >= 0 ? tolVal : 1.0,
          xs,
          s,
          m,
          l,
          xl,
          xxl,
        });
      }
      continue;
    }

    // Positional fallback for headerless CSV/TSV pasted tables (strict numeric detection)
    const numericCols = cols
      .map((c, idx) => ({ val: parseStrictNumber(c), idx }))
      .filter((item): item is { val: number; idx: number } => item.val !== null);

    if (numericCols.length >= 3) {
      const firstNumericIdx = numericCols[0].idx;
      const codeCandidate = firstNumericIdx > 0 ? cols[0] : '';
      const descCandidate =
        firstNumericIdx > 1 ? cols[1] : firstNumericIdx === 1 && !codeCandidate.toUpperCase().startsWith('POM') ? cols[0] : '';

      const code = codeCandidate.toUpperCase().startsWith('POM')
        ? codeCandidate
        : `POM-${String(poms.length + 1).padStart(2, '0')}`;
      const description =
        descCandidate && parseStrictNumber(descCandidate) === null
          ? descCandidate
          : `Measurement Point ${poms.length + 1}`;

      const hasExplicitTol = numericCols.length >= 7 && numericCols[0].val >= 0 && numericCols[0].val <= 5;
      const offset = hasExplicitTol ? 1 : 0;
      const tol = hasExplicitTol ? numericCols[0].val : 1.0;

      const xs = numericCols[offset]?.val ?? 0;
      const s = numericCols[offset + 1]?.val ?? 0;
      const m = numericCols[offset + 2]?.val ?? s;
      const l = numericCols[offset + 3]?.val ?? 0;
      const xl = numericCols[offset + 4]?.val ?? 0;
      const xxl = numericCols[offset + 5]?.val ?? 0;

      if (m > 0 || xs > 0) {
        poms.push({ code, description, tol, xs, s, m, l, xl, xxl });
      }
    }
  }

  return { metadata, poms };
}
