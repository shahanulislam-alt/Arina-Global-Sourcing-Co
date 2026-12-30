import test from 'node:test';
import assert from 'node:assert/strict';
import { STANDARD_WASTAGE_PCT, wastageCategoryForTemplate, totalFabricWastagePct, withFabricWastage, adjustForWastage } from '../src/services/wastagePolicy.ts';
import { UNIVERSAL_GARMENT_TEMPLATES, findTemplateById } from '../src/services/cad/productTaxonomy.ts';
import { calculateSweaterYarnConsumption } from '../src/services/cad/universalConsumptionEngine.ts';
import { quotationFromCosting } from '../src/services/quotationFromCosting.ts';

test('house standard is circular knit 8%, woven 8%, knitwear 9%',()=>{
  assert.deepEqual(STANDARD_WASTAGE_PCT,{'Circular Knit':8,Woven:8,Knitwear:9});
});
test('every garment template maps to a category and starts at its standard wastage',()=>{
  assert.equal(wastageCategoryForTemplate(findTemplateById('tshirt_basic')),'Circular Knit');
  assert.equal(wastageCategoryForTemplate(findTemplateById('trouser_chino')),'Woven');
  assert.equal(wastageCategoryForTemplate(findTemplateById('denim_5pocket')),'Woven');
  assert.equal(wastageCategoryForTemplate(findTemplateById('sweater_flatknit')),'Knitwear');
  for(const t of UNIVERSAL_GARMENT_TEMPLATES) for(const f of t.defaultFabrics)
    assert.equal(totalFabricWastagePct(f),STANDARD_WASTAGE_PCT[wastageCategoryForTemplate(t)],t.id);
});
test('custom wastage totals exactly and does not mutate the original fabric',()=>{
  const f=findTemplateById('trouser_chino').defaultFabrics[0];
  for(const pct of [0,5,7.25,9,12]) assert.equal(totalFabricWastagePct(withFabricWastage(f,pct)),pct);
  assert.equal(totalFabricWastagePct(f),8);
  assert.throws(()=>withFabricWastage(f,-1)); assert.throws(()=>withFabricWastage(f,Number.NaN));
});
test('changing wastage in costing replaces the old allowance instead of stacking on it',()=>{
  const gross=1.0600;
  assert.equal(adjustForWastage(gross,6,8),1.08);
  assert.equal(adjustForWastage(gross,6,6),1.06);
});
test('flat-knit yarn uses the selected fabric wastage',()=>{
  const t=findTemplateById('sweater_flatknit');
  const piece={name:'Front',cuttingQuantity:1,netAreaSqM:1,widthMm:500,heightMm:700};
  const run=f=>calculateSweaterYarnConsumption({template:t,basePiecesMm:[piece],fabric:{...f,gsm:300},orderQuantity:1});
  const nine=run(t.defaultFabrics[0]);
  assert.equal(nine.grossYarnGramsPerPc,327);
  assert.equal(nine.knittingWastagePct+nine.linkingWastagePct,9);
  assert.equal(run(withFabricWastage(t.defaultFabrics[0],12)).grossYarnGramsPerPc,336);
});
test('a quotation from an estimated marker is labelled indicative; a normal one is not',()=>{
  const data={styleNumber:'S',buyerName:'B',quantity:3000,description:'Pant',fabric:'Twill',consumption:1.66,unit:'yards',fob:7.5,buyers:[],companyName:'Arina',companyAddress:''};
  const est=quotationFromCosting({...data,isEstimate:true});
  assert.equal(est.isEstimate,true);
  assert.match(est.specialNotes,/indicative/i); assert.match(est.specialNotes,/sample/i);
  const normal=quotationFromCosting(data);
  assert.ok(!normal.isEstimate); assert.doesNotMatch(normal.specialNotes,/indicative/i);
});
