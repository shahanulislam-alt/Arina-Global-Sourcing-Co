import test from 'node:test';
import assert from 'node:assert/strict';
import { repairCustomerChart, extractMeasurementChartFromText, validateCriticalMeasurements } from '../src/services/cad/measurementExtractor.ts';
import { resolveGeometryParamsMm } from '../src/services/cad/parametricBlockEngine.ts';

test('graded polo keeps flat widths, seam length and construction details distinct', () => {
  const chart = extractMeasurementChartFromText([
    'ID,Point of measure,S,M,L,Tol. ±,How to measure',
    'P01,Half chest,49,52,55,1,Flat',
    'P03,Half hem,48,51,54,1,Flat',
    'P05,Back length,69,71,73,1,HPS straight down to back hem',
    'P11,Half bicep,17.5,18.5,19.5,0.5,Flat',
    'P12,Half cuff opening,15,15.5,16,0.5,Flat',
    'P13,Cuff depth,2.8,2.8,2.8,0.2,Edge',
    'P17,Collar seam length,40.5,42,43.5,0.5,Along join',
    'P18,Collar depth,7,7,7,0.3,Unfolded',
    'P19,Collar point,7.5,7.5,7.5,0.3,Tip'
  ].join('\n'));
  assert.equal(chart.baseSize,'M');
  assert.equal(chart.rows.length,9);
  assert.equal(chart.rows[8].mappedParam,'collarPointMm');
  for (const size of chart.sizeColumns) {
    const critical = ['collarLengthMm'];
    assert.equal(validateCriticalMeasurements(chart.rows,size,critical).length,0);
    assert.equal(validateCriticalMeasurements(chart.rows.filter(r=>r.code!=='P17'),size,critical).length,1);
  }
  const g = resolveGeometryParamsMm(chart,{defaultPomsCm:[]},'M','Menswear');
  assert.deepEqual([g.halfChestMm,g.bottomHemWidthMm,g.backHpsMm,g.bicepWidthMm,g.sleeveOpeningMm,g.flatHalfOpening,g.cuffHeightMm,g.collarLengthMm,g.collarHeightMm],
    [520,510,710,370,155,true,28,420,70]);
});

test('restore automatic POM mappings while preserving grades and explicit manual choices',()=>{
  const chart=extractMeasurementChartFromText([
    'ID,Point of measure,S,M,L,Tol. ±,How to measure',
    'A,Across front,36,38,40,1,15 cm below HPS',
    'B,Across back,38,40,42,1,15 cm below HPS',
    'C,Collar seam length,40,42,44,0.5,Along join',
    'D,Half hem,48,51,54,1,Flat',
    'E,Button spacing,7,7,7,0.2,Flat'
  ].join('\n'));
  const g=resolveGeometryParamsMm(chart,{defaultPomsCm:[]},'M','Menswear');
  assert.deepEqual(g.acrossFront,{width:380,depth:150});
  assert.deepEqual(g.acrossBack,{width:400,depth:150});
  chart.rows[2].mappedParam='unmapped';
  chart.rows[3].mappedParam='halfChestMm';
  chart.rows[4].mappingConfidence=1;
  chart.rows[4].mappedParam='unmapped';
  const repaired=repairCustomerChart(chart,['collarLengthMm']);
  assert.equal(repaired.changed,2);
  assert.deepEqual(repaired.chart.missingCriticalParams,[]);
  assert.equal(repaired.chart.rows[3].mappedParam,'bottomHemWidthMm');
  assert.equal(repaired.chart.rows[4].mappedParam,'unmapped');
  assert.deepEqual(repaired.chart.rows.map(r=>r.valuesBySize),chart.rows.map(r=>r.valuesBySize));
});
