import test from 'node:test';
import assert from 'node:assert/strict';
import { buildStyleFile, listStyleNumbers } from '../src/services/erpStyleFile.ts';

const empty = { styles: [], cad: {}, consumption: [], costings: [], quotations: [], orders: [], bookings: [], plans: [], inspections: [], shipments: [], currentRevision: 4 };
const style = { id: 's', styleNumber: 'ISOLDE-2354', styleName: 'Sissi Barell Pants', buyerName: 'OMINIBRAND', referenceImages: [{ id: 'a', url: '/back.jpg' }, { id: 'b', url: '/front.jpg', isPrimary: true }] };
const order = (o = {}) => ({ id: 'o', orderNumber: 'PO-1', styleNumber: 'isolde-2354 ', buyerName: 'OMINIBRAND', totalOrderQuantity: 3000, unitFOBPrice: 7.24, totalOrderValue: 21720, currency: 'USD', status: 'Confirmed', shipmentDate: '2027-03-15', ...o });
const by = (f, k) => f.stages.find((s) => s.key === k);

test('a new style points to the first missing step', () => {
  const f = buildStyleFile('ISOLDE-2354', { ...empty, styles: [style] }, '2026-12-31');
  assert.equal(f.imageUrl, '/front.jpg');
  assert.equal(by(f, 'library').status, 'done');
  assert.equal(f.next.key, 'cad');
  assert.equal(by(f, 'fabric').detail, 'Waiting for a purchase order');
});
test('estimated and old CAD results are shown differently', () => {
  const cad = (revision, isEstimate) => ({ ...empty, cad: { 'ISOLDE-2354': { styleNumber: 'ISOLDE-2354', savedAt: 'x', revision, isEstimate } } });
  assert.deepEqual([by(buildStyleFile('ISOLDE-2354', cad(4, true), '2026-12-31'), 'cad').status, by(buildStyleFile('ISOLDE-2354', cad(4, true), '2026-12-31'), 'cad').detail], ['done', 'Estimated marker']);
  assert.equal(by(buildStyleFile('ISOLDE-2354', cad(2, true), '2026-12-31'), 'cad').status, 'attention');
  // A ratio typed before the first calculation is not a CAD result.
  assert.equal(by(buildStyleFile('A', { ...empty, cad: { A: { styleNumber: 'A', sizeRatio: { S: 1 } } } }, '2026-12-31'), 'cad').status, 'todo');
});
test('orders are linked across modules and problems raise alerts', () => {
  const d = { ...empty, styles: [style], orders: [order({ shipmentDate: '2027-01-08', unitFOBPrice: 6.5 })],
    costings: [{ styleNumber: 'ISOLDE-2354', calculatedFOBPerPc: 7.24, fabricCostPerPc: 4.86, totalMakingCostPerPc: 2.04, costOfMakingCMPerPc: 1.26 }],
    bookings: [{ poNumber: 'PO-1', bookingStatus: 'Draft', orderQuantityPcs: 2000 }, { poNumber: 'OTHER', bookingStatus: 'In-House', orderQuantityPcs: 1 }],
    plans: [{ poNumber: 'PO-1', milestones: [{ name: 'Fabric in-house', plannedDate: '2026-12-20', status: 'Pending' }, { name: 'PP sample', plannedDate: '2026-12-10', status: 'Completed' }] }] };
  const f = buildStyleFile('ISOLDE-2354', d, '2026-12-31');
  assert.equal(f.daysToShipment, 8);
  assert.equal(by(f, 'plan').detail, '1 late task');
  const text = f.alerts.join(' ');
  for (const k of [/due in 8 days/, /Late: Fabric in-house/, /below our cost \$6\.90/, /booked for 2,000 pcs, but the order is 3,000/]) assert.match(text, k);
});
test('shipped styles are complete and raise no shipment alert', () => {
  const f = buildStyleFile('ISOLDE-2354', { ...empty, orders: [order({ shipmentDate: '2026-12-01' })], shipments: [{ poNumber: 'PO-1', status: 'Dispatched' }], inspections: [{ poNumber: 'PO-1', result: 'PASSED' }] }, '2026-12-31');
  assert.equal(f.shipped, true);
  assert.deepEqual(f.alerts, []);
  assert.equal(by(f, 'inspection').status, 'done');
  assert.match(buildStyleFile('ISOLDE-2354', { ...empty, orders: [order({ shipmentDate: '2026-12-30' })] }, '2026-12-31').alerts[0], /1 day late/);
});
test('each style is listed once and sample records are ignored', () => {
  assert.deepEqual(listStyleNumbers({ ...empty, styles: [style, { ...style, styleNumber: 'DEMO', isDemo: true }], orders: [order()], cad: { X: { styleNumber: 'X', sizeRatio: { S: 1 } } } }), ['ISOLDE-2354']);
});
