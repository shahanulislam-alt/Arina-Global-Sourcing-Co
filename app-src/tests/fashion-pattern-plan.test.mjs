import assert from 'node:assert/strict';
import test from 'node:test';
import { getPanelledTrouserPlan } from '../src/services/cad/fashionPatternPlan.ts';

const row = (code,description,M,S=null) => ({code,description,unit:'cm',valuesBySize:{S,M}});
const sample = {baseSize:'M',sizeColumns:['S','M'],rows:[
  row('H','Width of leg panel at top',8),row('I','Width of leg panel at mid, 45 cm from top',15),
  row('J','Width of leg panel at bottom',12),row('K','Front rise excluding waistband',27,26),
  row('L','Back rise excluding waistband',36,35),row('N','Inseam',71,70),
  row('O','Pocket placement from waistband (at seam)',null)
]};
test('panelled trousers use actual POMs and report TBC rather than grading invented values',()=>{
  const plan=getPanelledTrouserPlan(sample);
  assert.ok(plan);
  assert.equal(plan.controls.find(x=>x.code==='H').display,'8 cm');
  assert.deepEqual(plan.controls.find(x=>x.code==='H').pendingSizes,['S']);
  assert.deepEqual(plan.controls.find(x=>x.code==='O').pendingSizes,['S','M']);
  assert.equal(plan.controls.find(x=>x.code==='O').display,'TBC');
  assert.equal(plan.controls.find(x=>x.code==='K').display,'27 cm');
  assert.ok(plan.components.some(x=>x.name==='Shaped outer leg panels'));
  assert.equal(sample.rows[0].valuesBySize.S,null);
});
test('normal trousers and isolated panel words do not trigger panelled-trouser detection',()=>{
  assert.equal(getPanelledTrouserPlan({...sample,rows:sample.rows.filter(x=>x.code!=='I')}),null);
  assert.equal(getPanelledTrouserPlan({...sample,rows:sample.rows.filter(x=>x.code!=='K')}),null);
});
