import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';

import {
  extractMeasurementChartFromText,
  extractRowsFromTabularGrid,
  parseFractionalMeasurement,
} from '../src/services/cad/measurementExtractor.ts';
import { analyzeGarmentDesignImages } from '../src/services/cad/garmentVisionAnalyzer.ts';
import { UNIVERSAL_GARMENT_TEMPLATES, findTemplateById } from '../src/services/cad/productTaxonomy.ts';
import { executeUniversalCadPipeline } from '../src/services/cad/universalPipelineService.ts';
import {
  exportConsumptionExcelWorkbook,
  exportConsumptionReportPdf,
  exportFullScalePatternPdf,
  exportMarkerLayoutPdf,
  exportPatternsToAamaDxf,
  exportPatternsToSvg,
  exportProjectJsonBackup,
  validateAamaDxfSyntax,
} from '../src/services/cad/cadExportService.ts';

test('parses fractional and mixed garment measurements accurately', () => {
  assert.equal(parseFractionalMeasurement('28 1/2'), 28.5);
  assert.equal(parseFractionalMeasurement('19-3/4'), 19.75);
  assert.equal(parseFractionalMeasurement('7/8'), 0.875);
  assert.equal(parseFractionalMeasurement('54.25 cm'), 54.25);
  assert.equal(parseFractionalMeasurement('-'), null);
});

test('extracts unrestricted size columns, preserves unmapped rows, and flags missing critical POMs', () => {
  const raw = [
    'Unit: inches',
    'POM Code\tMeasurement Description\tTol\tUK 8\tUK 10\tUK 12 (Base)\tUK 14\t3XL',
    'POM-01\t1/2 Chest Width\t0.5\t18 1/2\t19 1/2\t20 1/2\t21 1/2\t24',
    'POM-02\tCustom Buyer Branding Label Distance\t0.25\t2\t2\t2\t2\t2.5',
  ].join('\n');

  const tpl = findTemplateById('tshirt_basic');
  const res = extractMeasurementChartFromText(raw, 'BuyerSpec.tsv', tpl.criticalMeasurements);

  assert.equal(res.detectedUnit, 'inches');
  assert.deepEqual(res.sizeColumns, ['UK 8', 'UK 10', 'UK 12', 'UK 14', '3XL']);
  assert.equal(res.baseSize, 'UK 12');
  // Never silently discards unmapped rows
  assert.equal(res.rows.length, 2);
  assert.equal(res.rows[0].valuesBySize['UK 8'], 18.5);
  assert.equal(res.rows[1].mappedParam, 'unmapped');
  // Missing bodyLengthHpsMm, acrossShoulderMm, etc. flagged cleanly
  assert.ok(res.missingCriticalParams.length > 0);
});

test('halts pipeline at Step 5 when critical measurements are missing', async () => {
  const tpl = findTemplateById('tshirt_basic');
  const incompleteChart = extractMeasurementChartFromText(
    'Code,Description,Tol,S,M,L\nPOM-01,1/2 Chest,1,51,54,57',
    'Incomplete.csv',
    tpl.criticalMeasurements
  );

  const result = await executeUniversalCadPipeline({
    buyerName: 'Test Buyer',
    styleNumber: 'TST-HALT-01',
    productDescription: 'Incomplete Tee',
    season: 'SS27',
    templateId: 'tshirt_basic',
    orderQuantity: 1000,
    images: [],
    measurementExtraction: incompleteChart,
    fabrics: structuredClone(tpl.defaultFabrics),
    sizeRatios: { S: 1, M: 2, L: 1 },
  });

  assert.ok(result.blockedReason);
  assert.equal(result.maturityStatus, 'Draft');
  assert.equal(Object.keys(result.gradedPatternsBySize).length, 0);
  assert.equal(result.markersByFabric.length, 0);
});

test('vision analyzer provides confidence scores, hidden flags, and SewFormer draft cap', async () => {
  const spec = await analyzeGarmentDesignImages({
    images: [{ id: '1', angle: 'Front', fileName: 'heavy_hoodie_front.png', mimeType: 'image/png' }],
    styleHint: 'Pullover Fleece Hoodie',
    selectedTemplateId: 'hoodie_pullover',
    useSewFormerResearchAdapter: true,
  });

  assert.equal(spec.productFamily, 'Circular Knit');
  assert.ok(spec.overallConfidence > 0.5 && spec.overallConfidence <= 1.0);
  assert.ok(spec.hiddenOrUncertainFlags.some((f) => f.includes('Back view not uploaded')));
  assert.ok(spec.hiddenOrUncertainFlags.some((f) => f.includes('SewFormer Research Adapter')));
  assert.ok(spec.unscaledImageWarning.includes('NEVER invented'));
});

test('executes full 12-step CAD, grading, zero-overlap marker, consumption & exports across all garment families', async () => {
  for (const tpl of UNIVERSAL_GARMENT_TEMPLATES) {
    const baseIdx = Math.max(0, tpl.defaultSizeColumns.indexOf(tpl.defaultBaseSize));
    const grid = [
      ['Code', 'Description', 'Tol', ...tpl.defaultSizeColumns],
      ...tpl.defaultPomsCm.map((p) => [
        p.code,
        p.description,
        String(p.tolCm),
        ...tpl.defaultSizeColumns.map((_, idx) =>
          String(Number((p.baseValueCm + (idx - baseIdx) * p.gradeStepCm).toFixed(1)))
        ),
      ]),
    ];

    const extraction = extractRowsFromTabularGrid({
      tables: [{ sourceName: 'Main', grid }],
      fileName: `${tpl.id}.xlsx`,
      sourceFormat: 'XLSX',
      criticalParams: tpl.criticalMeasurements,
    });

    const result = await executeUniversalCadPipeline({
      buyerName: 'Arina Test Buyer',
      styleNumber: `TST-${tpl.id.toUpperCase()}`,
      productDescription: tpl.name,
      season: 'AW27',
      templateId: tpl.id,
      orderQuantity: 6000,
      images: [],
      measurementExtraction: extraction,
      fabrics: structuredClone(tpl.defaultFabrics),
      sizeRatios: { ...tpl.defaultSizeRatios },
      approvedByTechnician: true,
      compareMultipleWidths: tpl.id === 'tshirt_basic',
    });

    assert.equal(result.blockedReason, undefined, `${tpl.id} should not be blocked`);
    // Development blocks may validate geometry but have no approved factory pattern.
    assert.equal(result.maturityStatus, tpl.geometryParent ? 'Validated' : 'Production-Approved', `${tpl.id} should validate cleanly`);
    assert.equal(Object.keys(result.gradedPatternsBySize).length, tpl.defaultSizeColumns.length);

    const basePieces = result.gradedPatternsBySize[extraction.baseSize];
    assert.equal(basePieces.length,tpl.components.length,tpl.id);
    if(tpl.geometryParent) assert.ok(basePieces.length>=2, tpl.id);
    else assert.ok(basePieces.length >= 3, `${tpl.id} should have >= 3 pattern pieces`);
    if (tpl.id === 'tshirt_basic') {
      const front = basePieces.find((p) => p.blockType === 'FrontBody');
      assert.ok(front && front.widthMm >= 550 && front.widthMm <= 620, `Front width ${front?.widthMm}mm should match 1/2 chest + allowances`);
      assert.ok(result.totals.grossKgPerPc >= 0.18 && result.totals.grossKgPerPc <= 0.34, `180 GSM tee gross kg/pc (${result.totals.grossKgPerPc}) should be realistic`);
    }
    for (const p of basePieces) {
      assert.ok(p.cuttingOutlineMm.length >= 4, `${p.code} must have closed outline`);
      assert.ok(p.cuttingAreaSqM > 0 && p.netAreaSqM > 0);
      assert.ok(p.cuttingAreaSqM >= p.netAreaSqM);
    }

    if (tpl.isFlatKnitYarnEngine) {
      assert.ok(result.sweaterYarnSummary);
      assert.ok(result.sweaterYarnSummary.grossKgPerDzn > 0);
    } else {
      assert.ok(result.markersByFabric.length >= 1);
      for (const m of result.markersByFabric) {
        if (m.totalPiecesPlaced > 0) {
          assert.equal(m.overlapVerifiedZero, true, `${tpl.id} ${m.fabricRole} marker had polygon overlap`);
          assert.equal(m.quantityVerifiedExact, true, `${tpl.id} ${m.fabricRole} marker had missing piece`);
          assert.ok(m.markerLengthMeters > 0);
          assert.ok(m.markerEfficiencyPct > 15 && m.markerEfficiencyPct < 100, tpl.id+' '+m.fabricRole+' '+m.markerEfficiencyPct);
        }
      }
      assert.ok(result.totals.grossKgPerPc > 0);
      assert.ok(result.totals.grossKgPerDzn > 0);
      assert.ok(result.totals.grossYardsPerDzn > 0);
    }

    // Verify DXF, SVG, Excel, PDF & JSON exports on basic t-shirt & multi-fabric parka
    if (tpl.id === 'tshirt_basic' || tpl.id === 'outerwear_parka') {
      const dxf = exportPatternsToAamaDxf(basePieces);
      const dxfCheck = validateAamaDxfSyntax(dxf);
      assert.equal(dxfCheck.valid, true, `${tpl.id} DXF failed interoperability check: ${dxfCheck.issues.join(', ')}`);
      assert.equal(dxfCheck.closedCuttingPolylines, basePieces.length);

      const svg = exportPatternsToSvg(basePieces, tpl.name);
      assert.ok(svg.includes('<svg') && svg.includes('mm"'));

      const xlsxBytes = exportConsumptionExcelWorkbook(result);
      const wb = XLSX.read(xlsxBytes, { type: 'array' });
      assert.ok(wb.SheetNames.includes('Executive Summary'));
      assert.ok(wb.SheetNames.includes('Fabric Consumption'));
      assert.ok(wb.SheetNames.includes('Measurement Chart'));

      const patPdf = exportFullScalePatternPdf(basePieces, tpl.name);
      assert.ok(patPdf.byteLength > 500);

      const mrkPdf = exportMarkerLayoutPdf(result.markersByFabric, result.styleMeta.styleNumber, result.styleMeta.buyerName);
      assert.ok(mrkPdf.byteLength > 500);

      const repPdf = exportConsumptionReportPdf(result);
      assert.ok(repPdf.byteLength > 500);

      const jsonBackup = exportProjectJsonBackup(result);
      assert.ok(JSON.parse(jsonBackup).styleMeta.styleNumber === result.styleMeta.styleNumber);
    }
  }
});
