import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractRowsFromTabularGrid,
  mapDescriptionToCanonicalParam,
  repairCustomerChart,
} from '../src/services/cad/measurementExtractor.ts';

const criticalParams = ['waistHalfMm', 'frontRiseMm', 'backRiseMm'];
const chart = () => extractRowsFromTabularGrid({
  fileName: 'trouser-regression.xlsx',
  sourceFormat: 'Excel',
  criticalParams,
  tables: [{sourceName: 'Measurements', grid: [
    ['Measurement unit: cm', '', '', '', ''],
    ['POM', 'Description', 'S', 'M', 'L'],
    ['A', '1/2 Waist at waistband, relaxed', '30', '34', '38'],
    ['K', 'Front rise excluding waistband', '24', '25', '26'],
    ['L', 'Back rise excluding waistband', '32', '34', '36'],
    ['M', 'Waistband height', '4', '4', '4'],
    ['J', 'Width of leg panel at bottom', 'TBC', '12', 'TBC'],
    ['O', 'Pocket placement from waistband', 'TBC', 'TBC', 'TBC'],
    ['TBC', 'Pending measurement legend', '', '', ''],
  ]}],
});

test('rise qualifiers do not override primary POMs and pending measurements are retained', () => {
  const result = chart();
  assert.equal(result.rows.length, 6);
  assert.deepEqual(result.missingCriticalParams, []);
  assert.equal(result.rows.find(r => r.code === 'K').mappedParam, 'frontRiseMm');
  assert.equal(result.rows.find(r => r.code === 'L').mappedParam, 'backRiseMm');
  assert.equal(result.rows.find(r => r.code === 'J').mappedParam, 'unmapped');
  const pending = result.rows.find(r => r.code === 'O');
  assert.equal(pending.mappedParam, 'unmapped');
  assert.equal(pending.valuesBySize.M, null);
  assert.equal(pending.isVerified, false);
  assert.equal(mapDescriptionToCanonicalParam('Front-rise excluding waistband').param, 'frontRiseMm');
  assert.equal(mapDescriptionToCanonicalParam('Waistband height').param, 'waistbandHeightMm');
});

test('old automatic rise mappings repair without modifying values or manual choices', () => {
  const original = chart();
  const stale = {...original, rows: original.rows.map(r =>
    ['K', 'L'].includes(r.code) ? {...r, mappedParam: 'waistHalfMm', mappingConfidence: 0.94} : r
  )};
  const result = repairCustomerChart(stale, criticalParams);
  assert.equal(result.changed, 2);
  assert.deepEqual(result.chart.missingCriticalParams, []);
  assert.equal(result.chart.rows.find(r => r.code === 'K').valuesBySize.M, 25);
  const manual = {...stale, rows: stale.rows.map(r => r.code === 'K' ? {...r, mappingConfidence: 1} : r)};
  assert.equal(repairCustomerChart(manual, criticalParams).chart.rows.find(r => r.code === 'K').mappedParam, 'waistHalfMm');
  const missing = {...original, rows: original.rows.filter(r => r.code !== 'K')};
  assert.ok(repairCustomerChart(missing, criticalParams).chart.missingCriticalParams.some(r => r.param === 'frontRiseMm'));
});
