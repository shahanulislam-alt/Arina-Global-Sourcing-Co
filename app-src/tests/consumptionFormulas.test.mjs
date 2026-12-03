import test from 'node:test';
import assert from 'node:assert/strict';
import { ConsumptionCalculator } from '../src/services/consumptionFormulas.ts';

test('calculates per-piece fabric consumption and order totals', () => {
  const result = ConsumptionCalculator.calculate({
    markerLengthMeters: 1.8,
    garmentsPerMarker: 4,
    usableWidthMeters: 1.8,
    gsm: 200,
    orderQuantity: 100,
  });

  assert.equal(result.markerMetresPerGarment, 0.45);
  assert.equal(result.fabricAreaPerGarmentSqM, 0.81);
  assert.equal(result.netFabricKgPerGarment, 0.162);
  assert.equal(result.totalProcessWastagePct, 7.5);
  assert.equal(result.grossFabricKgPerGarment, 0.1742);
  assert.equal(result.totalNetOrderKg, 16);
  assert.equal(result.totalGrossOrderKg, 17);
  assert.equal(result.totalOrderYards, 49);
});

test('uses an explicitly supplied wastage breakdown without double-counting', () => {
  const result = ConsumptionCalculator.calculate({
    markerLengthMeters: 2,
    garmentsPerMarker: 4,
    usableWidthMeters: 1.5,
    gsm: 200,
    orderQuantity: 12,
    knittingWastagePct: 1,
    dyeingFinishingWastagePct: 2,
    cuttingRoomWastePct: 3,
  });

  assert.equal(result.totalProcessWastagePct, 6);
  assert.deepEqual(result.wastageBreakdown, {
    knittingPct: 1,
    dyeingFinishingPct: 2,
    cuttingRoomPct: 3,
  });
  assert.equal(result.grossFabricKgPerGarment, 0.159);
});
