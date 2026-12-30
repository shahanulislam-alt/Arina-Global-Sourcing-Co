import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateCommercialCosting, DEFAULT_COMMERCIAL_COST_PCT, normalizeCommercialCostPct } from '../src/services/commercialCosting.ts';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test('Sissi barrel pants: 3% of fabric plus all direct making cost, before 5% FOB uplift', () => {
  const directMaking = 1.26428 + 0.30 + 0.25 + 0.10;
  const fabric = 2; // illustrative only; real CAD fabric value comes from the selected style
  const result = calculateCommercialCosting(fabric, directMaking);
  assert.equal(DEFAULT_COMMERCIAL_COST_PCT, 3);
  near(result.commercialCostBase, 3.91428);
  near(result.commercialCost, 0.1174284);
  near(result.effectiveMakingCost, 2.0317084);
  near((fabric + result.effectiveMakingCost) * 1.05, 4.23329382);
});

test('commercial changes immediately with fabric, CM, accessories, washing, print, or other cost', () => {
  const baseline = calculateCommercialCosting(2, 1.91428);
  near(calculateCommercialCosting(3, 1.91428).commercialCost - baseline.commercialCost, .03);
  near(calculateCommercialCosting(2, 2.91428).commercialCost - baseline.commercialCost, .03);
  near(calculateCommercialCosting(2, 1.91428, 5).commercialCost, 3.91428 * .05);
  near(calculateCommercialCosting(2, 1.91428, 0).commercialCost, 0);
});

test('development CAD handoff with zero direct making still charges commercial on fabric', () => {
  near(calculateCommercialCosting(2.25, 0).commercialCost, .0675);
  near(calculateCommercialCosting(0, 0).commercialCost, 0);
});

test('negotiated making override is inclusive; commercial is never added twice', () => {
  const result = calculateCommercialCosting(2, 1.9, 3, 2.1);
  near(result.effectiveMakingCost, 2.1);
  near(result.commercialCost, result.commercialCostBase * .03);
  near(result.commercialCost, 4.1 * .03 / 1.03);
  near(result.sumOfMakingLineItems, 1.9 + 3.9 * .03);
  near(calculateCommercialCosting(2, 1.9, 3, 0).effectiveMakingCost, .06);
});

test('commercial rate bounded and invalid input falls back to default', () => {
  assert.equal(normalizeCommercialCostPct(-5), 0);
  assert.equal(normalizeCommercialCostPct(105), 100);
  assert.equal(normalizeCommercialCostPct(NaN), 3);
});
