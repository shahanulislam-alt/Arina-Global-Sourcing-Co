import test from 'node:test';
import assert from 'node:assert/strict';
import polygonClipping from 'polygon-clipping';
import { nestMarkerForFabricGroupMm } from '../src/services/cad/polygonMarkerEngine.ts';
import { findTemplateById } from '../src/services/cad/productTaxonomy.ts';

const shell = findTemplateById('trouser_chino').defaultFabrics[0];
const piece = (code, pts, mirroredRule = 'Pair_LR') => {
  const w = Math.max(...pts.map(p => p[0])), h = Math.max(...pts.map(p => p[1]));
  const outline = pts.map(([x, y]) => ({ x, y }));
  const area = Math.abs(outline.reduce((s, p, i) => { const n = outline[(i + 1) % outline.length]; return s + p.x * n.y - n.x * p.y; }, 0)) / 2e6;
  return { id: code, code, name: code, size: 'M', fabricGroupId: shell.id, fabricRole: 'Shell', cuttingQuantity: mirroredRule === 'Pair_LR' ? 2 : 1, mirroredRule,
    cuttingOutlineMm: outline, stitchingLineMm: outline, widthMm: w, heightMm: h, cuttingAreaSqM: area, perimeterMm: 2 * (w + h),
    grainline: { start: { x: w / 2, y: h * .2 }, end: { x: w / 2, y: h * .8 }, angleDeg: 0, allow90Rotation: false } };
};
// Curved and tapered trouser-like shapes: length is Y, grain is lengthwise.
const pieces = [
  piece('FRONT', [[60,0],[290,0],[300,180],[340,260],[300,420],[290,600],[230,950],[20,950],[0,600],[10,300]]),
  piece('BACK', [[70,0],[330,0],[350,170],[420,280],[350,430],[320,600],[250,950],[20,950],[0,600],[20,300]]),
  piece('SIDE', [[45,0],[125,0],[170,450],[145,950],[25,950],[0,450]]),
];
const nest = (overrides = {}) => nestMarkerForFabricGroupMm({ fabric: { ...shell, ...overrides }, gradedPatternsBySize: { M: pieces }, sizeRatios: { M: 4 } });

test('curved legs interlock better than rectangular packing without overlap or missing pieces', () => {
  const marker = nest();
  const others = marker.candidatesEvaluated.filter(c => !/Contour/.test(c.strategyName)).map(c => c.markerLengthMm);
  assert.match(marker.selectedStrategy, /Contour/);
  assert.ok(marker.markerLengthMm < Math.min(...others) * 0.97, `${marker.markerLengthMm} vs ${Math.min(...others)}`);
  assert.equal(marker.totalPiecesPlaced, 24);
  assert.ok(marker.quantityVerifiedExact && marker.overlapVerifiedZero);
  const ring = p => [[...p.cuttingOutlineMm, p.cuttingOutlineMm[0]].map(q => [q.x, q.y])];
  marker.placedPieces.forEach((a, i) => {
    for (const q of a.cuttingOutlineMm) assert.ok(q.x >= -0.01 && q.y >= -0.01 && q.y <= marker.effectiveSpreadWidthMm + 0.01 && q.x <= marker.markerLengthMm);
    for (const b of marker.placedPieces.slice(i + 1)) assert.equal(polygonClipping.intersection(ring(a), ring(b)).length, 0);
  });
});
test('cutting clearance is kept between neighbouring outlines', () => {
  const marker = nest({ cuttingClearanceMm: 6 });
  const dist = (p, a, b) => {
    const vx = b.x - a.x, vy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy || 1)));
    return Math.hypot(p.x - a.x - t * vx, p.y - a.y - t * vy);
  };
  let min = Infinity;
  marker.placedPieces.forEach((a, i) => marker.placedPieces.forEach((b, j) => {
    if (i !== j) a.cuttingOutlineMm.forEach(p => b.cuttingOutlineMm.forEach((q, k, o) => { min = Math.min(min, dist(p, q, o[(k + 1) % o.length])); }));
  }));
  assert.ok(min >= 5.95, String(min));
});
test('one-way fabric keeps every piece in one lengthwise direction and results repeat exactly', () => {
  const a = nest({ napDirection: 'One-Way (0 Only)' }), b = nest({ napDirection: 'One-Way (0 Only)' });
  for (const p of a.placedPieces) {
    assert.ok(Math.abs(p.grainlineMm.end.y - p.grainlineMm.start.y) < 0.05);
    assert.ok(p.grainlineMm.end.x > p.grainlineMm.start.x);
  }
  assert.deepEqual(a.placedPieces, b.placedPieces);
});
test('stripe and check repeats are not bypassed by contour nesting', () => {
  const marker = nest({ stripeRepeatMm: 40 });
  assert.doesNotMatch(marker.selectedStrategy, /Contour/);
  for (const p of marker.placedPieces) assert.ok(Math.abs(p.xMm % 40) < 0.01);
});
