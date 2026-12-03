import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSampleMeasurementCsv,
  parseMeasurementCsvText,
} from '../src/services/measurementCsvTemplate.ts';
import {
  partConsumptionEngine,
  STYLE_PRESETS,
} from '../src/services/partConsumptionEngine.ts';

test('builds sample measurement CSV and parses filled metadata + quoted POM rows accurately', () => {
  const preset = STYLE_PRESETS[0];
  const csv = buildSampleMeasurementCsv({
    styleNumber: preset.styleNumber,
    styleName: preset.styleName,
    buyerName: preset.buyerName,
    productCategory: preset.productCategory,
    unit: 'cm',
    fabricType: preset.fabricType,
    composition: preset.composition,
    gsm: 180,
    cuttableWidthInches: 60,
    shrinkageLengthPct: -4.0,
    shrinkageWidthPct: -3.0,
    orderQuantity: 10000,
    specs: preset.specs,
  });

  assert.match(csv, /POM Code,Measurement Description,Tol \(\+\/-\),XS,S,M,L,XL,XXL/);
  assert.match(csv, /Fabric GSM,180,/);
  assert.match(csv, /POM-01,1\/2 Chest \(2\.5cm below armhole\),1,/);

  const parsed = parseMeasurementCsvText(csv);
  assert.equal(parsed.metadata.styleNumber, preset.styleNumber);
  assert.equal(parsed.metadata.gsm, 180);
  assert.equal(parsed.metadata.cuttableWidthInches, 60);
  assert.equal(parsed.metadata.orderQuantity, 10000);
  assert.equal(parsed.metadata.unit, 'cm');
  assert.equal(parsed.poms.length, preset.specs.length);
  assert.equal(parsed.poms[0].code, 'POM-01');
  assert.equal(parsed.poms[0].description, '1/2 Chest (2.5cm below armhole)');
  assert.equal(parsed.poms[0].m, 55.0);
});

test('calculates updated fabric consumption from uploaded CSV measurements and GSM', () => {
  const csv = [
    'Field,Value,Notes',
    'Style No,AGS-TEST-01,Test',
    'Product Category,T-Shirts & Tops (Knit),',
    'Measurement Unit,cm,',
    'Fabric Type,Single Jersey,',
    'Fabric GSM,200,',
    'Cuttable Width (Inches),64,',
    'Shrinkage Length %,-3.0,',
    'Shrinkage Width %,-2.0,',
    'Order Quantity (Pcs),12000,',
    '',
    'POM Code,Measurement Description,Tol (+/-),XS,S,M,L,XL,XXL',
    'POM-01,"1/2 Chest (2.5cm below armhole)",1.0,52,54,58,60,62,64',
    'POM-02,"Body Length (HPS to bottom edge)",1.5,70,72,76,78,80,82',
    'POM-04,"Sleeve Length (From shoulder seam)",0.5,22,23,25,26,27,28',
  ].join('\n');

  const parsed = parseMeasurementCsvText(csv);
  const generated = partConsumptionEngine.generateAiGarmentParts(
    parsed.metadata.productCategory || 'T-Shirts & Tops (Knit)',
    'Custom Tee',
    parsed.poms,
    { gsm: parsed.metadata.gsm || 200, fabricType: parsed.metadata.fabricType || 'Single Jersey' }
  );

  const summary = partConsumptionEngine.calculateGarmentConsumption(
    parsed.metadata.styleNumber || 'AGS-TEST-01',
    'Custom Tee',
    generated.parts,
    parsed.metadata.shrinkageLengthPct ?? -3.0,
    parsed.metadata.shrinkageWidthPct ?? -2.0,
    parsed.metadata.cuttableWidthInches ?? 64,
    parsed.metadata.orderQuantity ?? 12000
  );

  assert.equal(generated.parts[0].patternLengthCm, 76);
  assert.equal(generated.parts[0].patternWidthCm, 58);
  assert.equal(generated.parts[0].fabricGsm, 200);
  assert.ok(summary.consumptionKgPerDoz > 0);
  assert.ok(summary.bulkKnitBookingKg > 0);
});
