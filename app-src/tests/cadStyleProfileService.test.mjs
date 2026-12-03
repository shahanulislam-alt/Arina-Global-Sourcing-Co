import test from 'node:test';
import assert from 'node:assert/strict';
import { cadStyleProfileService } from '../src/services/cadStyleProfileService.ts';
import { partConsumptionEngine } from '../src/services/partConsumptionEngine.ts';

test('generates body part-by-part consumption advisories for custom brand measurements and fabric quality', () => {
  const generated = partConsumptionEngine.generateAiGarmentParts(
    'T-Shirts & Tops (Knit)',
    'Brand Boxy Crew Tee',
    [
      { code: 'POM-01', description: '1/2 Chest', tol: 1.0, xs: 52, s: 55, m: 58, l: 61, xl: 64, xxl: 67 },
      { code: 'POM-02', description: 'Body Length HPS', tol: 1.5, xs: 70, s: 72, m: 75, l: 77, xl: 79, xxl: 81 },
      { code: 'POM-04', description: 'Sleeve Length', tol: 0.5, xs: 23, s: 24, m: 25, l: 26, xl: 27, xxl: 28 },
    ],
    { gsm: 210, fabricType: 'Compact Single Jersey' }
  );

  const summary = partConsumptionEngine.calculateGarmentConsumption(
    'ZARA-2026-99',
    'Brand Boxy Crew Tee',
    generated.parts,
    -3.0,
    -2.0,
    64,
    10000
  );

  const advisories = cadStyleProfileService.buildBodyPartConsumptionAdvice(summary, {
    fabricType: 'Compact Single Jersey',
    gsm: 210,
    cuttableWidthInches: 64,
    shrinkageLengthPct: -3.0,
    shrinkageWidthPct: -2.0,
    productCategory: 'T-Shirts & Tops (Knit)',
  });

  assert.equal(advisories.length, generated.parts.length);
  const frontBody = advisories.find((a) => a.partName.includes('Front Body'));
  assert.ok(frontBody);
  assert.equal(frontBody.fabricGsm, 210);
  assert.match(frontBody.advisory, /Primary shell consumption/);
  assert.ok(frontBody.kgPerDozen > 0);
  assert.ok(frontBody.bulkBookingKg > 0);
});
