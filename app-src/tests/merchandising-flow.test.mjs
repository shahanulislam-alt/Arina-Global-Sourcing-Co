import test from 'node:test';
import assert from 'node:assert/strict';
import { splitQuantityByRatio, parseSizeRatio, formatSizeRatio } from '../src/services/sizeRatio.ts';
import { buildCostSheet, costSheetWarnings, costSheetPdf } from '../src/services/fobCostSheet.ts';
import { bookingsFromOrder } from '../src/services/fabricBooking.ts';
import { aqlPlan, inspectionResult } from '../src/services/aqlSampling.ts';
import { withoutSamples } from '../src/services/sampleRecords.ts';
import { resolveComponentFabric } from '../src/services/cad/parametricBlockEngine.ts';
import { UNIVERSAL_GARMENT_TEMPLATES } from '../src/services/cad/productTaxonomy.ts';

test('size-wise quantities follow the ratio and always total the order', () => {
  const r = splitQuantityByRatio({ XS: 1, S: 1, M: 3, L: 2, XL: 1, XXL: 1 }, 3000);

  assert.equal(Object.values(r).reduce((a, b) => a + b), 3000);
  assert.equal(r.M, 1000);
  for (const q of [1, 7, 999, 10001]) assert.equal(Object.values(splitQuantityByRatio({ S: 1, M: 2, L: 2, XL: 1 }, q)).reduce((a, b) => a + b), q);
  assert.deepEqual(splitQuantityByRatio({}, 100), {});
});
test('size ratio text can be typed and read back', () => {
  assert.deepEqual(parseSizeRatio('XS:1, S:1; M=3 , 2XL: 2'), { XS: 1, S: 1, M: 3, '2XL': 2 });
  assert.equal(formatSizeRatio({ S: 1, M: 2, L: 0 }), 'S:1, M:2');
  assert.throws(() => parseSizeRatio('S:one'), /size ratio/i);
  assert.deepEqual(parseSizeRatio(' '), {});
});
const input = (over = {}) => ({ styleNumber: 'ISOLDE-2354', description: 'Sissi Barell Pants', buyerName: 'OMINIBRAND', season: 'AW27', garmentType: 'Heavy Woven', orderQty: 3000,
  sizeRatio: { XS: 1, S: 1, M: 3, L: 2, XL: 1, XXL: 1 }, sizeQuantities: null, imageDataUrl: undefined, isEstimate: true, markerEfficiencyPct: 75.6,
  fabric: { name: 'Twill', composition: '89% Cotton 8% Polyester 3% Elastane', gsm: 300, usableWidthInches: 56.5, unit: 'yards', grossPerPc: 1.6214, wastagePct: 6, unitPrice: 3, costPerPc: 4.864 },
  otherFabrics: { names: [], costPerPc: 0 }, cm: 1.2643, cmNote: '29.5 SMV', accessories: 0.3, printEmbroidery: 0, washing: 0.25, other: 0.1, commercialPct: 3, commercialCost: 0.2033, manualMakingCost: null,
  upliftPct: 5, fobPerPc: 7.33, company: { name: 'Arina Global Sourcing Co.' }, date: '2026-12-31', ...over });
test('cost sheet lines add up to the FOB and the order value', () => {
  const s = buildCostSheet(input());
  const total = s.lines.reduce((a, l) => a + l.perPc, 0);
  assert.ok(Math.abs(total - s.fobPerPc) < 0.006, `${total} vs ${s.fobPerPc}`);
  assert.equal(s.orderValue, 21990);
  assert.equal(s.fobPerDozen, 87.96);
  assert.equal(Object.values(s.sizeQuantities).reduce((a, b) => a + b), 3000);
  assert.ok(Math.abs(s.fabric.netPerPc - 1.5296) < 0.0002);
  assert.ok(Math.abs(s.costPerPc * 1.05 - s.fobPerPc) < 0.006, 'customer price is our cost plus 5%');
});
test('warnings name what is missing before the sheet goes out', () => {
  const w = costSheetWarnings(buildCostSheet(input({ cm: 0, accessories: 0, sizeRatio: {}, fobPerPc: 5.6 }))).join(' ');
  for (const k of [/picture/i, /CM/, /accessor/i, /size ratio/i, /estimated marker/i]) assert.match(w, k);
});
test('internal PDF shows costs; the buyer offer never contains them', () => {
  const s = buildCostSheet(input());
  const text = pdf => Buffer.from(pdf.output('arraybuffer')).toString('latin1');
  const internal = text(costSheetPdf(s, 'internal', { compress: false })), buyer = text(costSheetPdf(s, 'buyer', { compress: false }));
  for (const t of ['ISOLDE-2354', '3,000', 'OMINIBRAND', 'XXL', '7.33', 'AW27']) { assert.ok(internal.includes(t), t); assert.ok(buyer.includes(t), t); }
  for (const t of ['1.264', '4.864', 'Commercial cost', 'Accessories', 'Our cost', 'Extra 5%', '1.6214', 'CONFIDENTIAL']) { assert.ok(internal.includes(t), t); assert.ok(!buyer.includes(t), 'leaked ' + t); }
  assert.match(buyer, /INDICATIVE/);
});
test('names outside Latin script and very long text do not break the PDF', () => {
  const s = buildCostSheet(input({ buyerName: 'ওমিনি Brand — “Ltd”', description: 'Long description '.repeat(30), sizeRatio: Object.fromEntries(Array.from({ length: 16 }, (_, i) => ['S' + i, 1])) }));
  assert.ok(costSheetPdf(s, 'internal').getNumberOfPages() <= 2);
});
const order = { orderNumber: 'PO-1', styleNumber: 'W-1', buyerName: 'OLDO', totalOrderQuantity: 3000 };
const rec = { styleNumber: 'W-1', cadUnit: 'yards', wastagePct: 8, fabricGroups: [
  { role: 'Shell', fabrication: 'Twill', gsm: 300, netYardsPerPc: 1.9052, grossYardsPerPc: 2.0577, netKgPerPc: .75, grossKgPerPc: .81 },
  { role: 'Pocketing', fabrication: 'TC Poplin', gsm: 115, netYardsPerPc: .227, grossYardsPerPc: .2451, netKgPerPc: .034, grossKgPerPc: .036 },
  { role: 'Lining', fabrication: 'Unused', gsm: 60, netYardsPerPc: 0, grossYardsPerPc: 0, netKgPerPc: 0, grossKgPerPc: 0 }] };
test('fabric bookings come from the real order and consumption, one per fabric', () => {
  const b = bookingsFromOrder(order, rec, []);
  assert.equal(b.length, 2);
  assert.deepEqual([b[0].poNumber, b[0].buyerName, b[0].unit, b[0].orderQuantityPcs, b[0].bookingStatus], ['PO-1', 'OLDO', 'YDS', 3000, 'Draft']);
  assert.ok(Math.abs(b[0].totalFabricRequired - 2.0577 * 3000) < 2);
  assert.equal(bookingsFromOrder(order, rec, b).length, 0, 'no duplicate booking');
  assert.equal(bookingsFromOrder(order, { ...rec, cadUnit: 'kg' }, [])[0].unit, 'KG');
  assert.match(bookingsFromOrder(order, { ...rec, isEstimate: true }, [])[0].fabricDescription, /estimated/i);
});
test('AQL plan follows ISO 2859-1 general level II, normal inspection', () => {
  assert.deepEqual(aqlPlan(3000, 2.5), { sampleSize: 125, accept: 7, reject: 8 });
  assert.deepEqual(aqlPlan(3000, 4), { sampleSize: 125, accept: 10, reject: 11 });
  assert.deepEqual(aqlPlan(12000, 1.5), { sampleSize: 315, accept: 10, reject: 11 });
  assert.deepEqual(aqlPlan(500, 1), { sampleSize: 50, accept: 1, reject: 2 });
  assert.deepEqual(aqlPlan(50000, 4), { sampleSize: 315, accept: 21, reject: 22 });
  assert.equal(aqlPlan(100, 2.5), null);
  assert.equal(inspectionResult({ critical: 0, major: 7, accept: 7 }), 'PASSED');
  assert.equal(inspectionResult({ critical: 0, major: 8, accept: 7 }), 'RE-INSPECTION');
  assert.equal(inspectionResult({ critical: 1, major: 0, accept: 7 }), 'REJECTED');
});
test('untouched sample rows are hidden, edited or real rows are kept', () => {
  const samples = [{ id: 'a', qty: 1 }, { id: 'b', qty: 2 }];
  assert.deepEqual(withoutSamples([{ qty: 1, id: 'a' }, { id: 'b', qty: 5 }, { id: 'real', qty: 9 }], samples), [{ id: 'b', qty: 5 }, { id: 'real', qty: 9 }]);
});
test('every garment type uses each of its default fabrics', () => {
  for (const t of UNIVERSAL_GARMENT_TEMPLATES.filter(t => !t.isFlatKnitYarnEngine)) for (const f of t.defaultFabrics)
    assert.ok(t.components.some(c => resolveComponentFabric(t.defaultFabrics, c)?.id === f.id), `${t.id}: ${f.role} has no pattern piece`);
});
