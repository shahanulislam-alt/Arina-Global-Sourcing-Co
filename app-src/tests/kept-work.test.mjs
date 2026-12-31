import test from 'node:test';
import assert from 'node:assert/strict';
import { keptFields, savedMakingCosts } from '../src/services/costingInputs.ts';
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => { if (v.length > 5000) throw new Error('quota'); mem.set(k, v); }, removeItem: (k) => mem.delete(k) };
const { readDraft, writeDraft, clearDraft, setDraftOwner } = await import('../src/services/workDrafts.ts');

const auto = { orderQty: 3000, buyerName: 'B', description: 'Pant', fabric: 'Twill', unit: 'yards', consumption: 1.652, wastagePct: 8, fabricPrice: 3 };
test('typed costing values return while CAD, library and order figures are unchanged', () => {
  const values = { ...auto, fabricPrice: 2.8, orderQty: 5000 };
  assert.deepEqual(keptFields({ auto, values }, auto), { keep: { orderQty: 5000, fabricPrice: 2.8 }, superseded: false });
});
test('a new CAD calculation or order replaces the old typed value and says so', () => {
  const values = { ...auto, wastagePct: 6, consumption: 1.62, fabricPrice: 2.8 };
  const r = keptFields({ auto, values }, { ...auto, consumption: 1.5 });
  assert.deepEqual(r, { keep: { fabricPrice: 2.8 }, superseded: true });
});
const quote = { costSheet: { styleNumber: 'S1', cm: 1.2, accessories: 0.4, other: 0.1, printEmbroidery: 0, washing: 0.3, commercialPct: 3, upliftPct: 5, manualMakingCost: null } };
const isStyle = (n) => n === 'S1';
test('a breakdown that was only in the quotation is recovered, but never over newer saved costs', () => {
  assert.equal(savedMakingCosts(undefined, [quote], isStyle).cm, 1.2);
  assert.equal(savedMakingCosts({ sewingCostPerPc: 0 }, [quote], isStyle).washing, 0.3);
  assert.equal(savedMakingCosts({ sewingCostPerPc: 2, updatedAt: 'x' }, [quote], isStyle).cm, 2);
  assert.equal(savedMakingCosts(undefined, [quote], (n) => n === 'S2'), null);
});
test('drafts belong to one user, and a draft that no longer fits is removed rather than left out of date', () => {
  setDraftOwner('A@x.com'); writeDraft('order-form', { n: 1 });
  assert.equal(readDraft('order-form').value.n, 1);
  setDraftOwner('b@x.com'); assert.equal(readDraft('order-form'), null);
  setDraftOwner('a@x.com '); assert.equal(writeDraft('order-form', { n: 'x'.repeat(6000) }), false);
  assert.equal(readDraft('order-form'), null);
  writeDraft('order-form', { n: 2 }); clearDraft('order-form'); assert.equal(readDraft('order-form'), null);
  assert.ok([...mem.keys()].every((k) => !k.startsWith('arina_')));
});
