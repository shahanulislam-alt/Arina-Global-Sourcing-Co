import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateSmvCm, totalOperationSmv} from '../src/services/smvCmCosting.ts';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
test('direct effective CPM multiplies by SMV without a second efficiency adjustment', () => {
  const result = calculateSmvCm(13.2, {basis:'standard',cpm:0.045}, 5000);
  close(result.cmPerPiece, 0.594);
  close(result.cmPerDozen, 7.128);
  close(result.orderCm, 2970);
  assert.equal(result.dailyCapacity, undefined);
});
test('available CPM is adjusted once, with optional separately costed CM', () => {
  const result = calculateSmvCm(12, {basis:'available',cpm:0.03,efficiencyPct:60}, 5000, 0.025);
  close(result.effectiveCpm, 0.05);
  close(result.baseCmPerPiece, 0.6);
  close(result.cmPerPiece, 0.625);
  close(result.orderCm, 3125);
});
test('daily cost derives CPM, planned capacity and production days', () => {
  const result = calculateSmvCm(13.2, {basis:'daily',dailyCost:500,workers:40,netHours:8,efficiencyPct:65}, 5000);
  close(result.availableCpm, 500/19200);
  close(result.dailyCapacity, 12480/13.2);
  close(result.cmPerPiece, 500/(12480/13.2));
  close(result.productionDays, 5000/(12480/13.2));
});
test('rejects invalid inputs rather than emitting zero or infinite quotation costs', () => {
  const standard={basis:'standard',cpm:0.045};
  for(const smv of [0,-1,NaN,Infinity]) assert.equal(calculateSmvCm(smv,standard,5000),null);
  for(const cpm of [0,-1,NaN,Infinity]) assert.equal(calculateSmvCm(12,{basis:'standard',cpm},5000),null);
  for(const qty of [0,-1,1.5,NaN,Infinity]) assert.equal(calculateSmvCm(12,standard,qty),null);
  for(const efficiencyPct of [0,-10,101,NaN,Infinity]) assert.equal(calculateSmvCm(12,{basis:'available',cpm:0.03,efficiencyPct},5000),null);
  for(const workers of [0,1.5,NaN,Infinity]) assert.equal(calculateSmvCm(12,{basis:'daily',dailyCost:500,workers,netHours:8,efficiencyPct:65},5000),null);
  assert.equal(calculateSmvCm(12,standard,5000,-1),null);
  assert.equal(calculateSmvCm(12,{basis:'daily',dailyCost:500,workers:40,netHours:25,efficiencyPct:65},5000),null);
});
test('operation bulletin must be complete, with positive standard minutes', () => {
  close(totalOperationSmv([{name:'Shoulder',minutes:'0.65'},{name:'Collar',minutes:'1.25'}]),1.9);
  for(const rows of [[],[{name:'',minutes:'1'}],[{name:'Seam',minutes:''}],[{name:'Seam',minutes:'0'}],[{name:'Seam',minutes:'Infinity'}]]) assert.ok(Number.isNaN(totalOperationSmv(rows)));
});
