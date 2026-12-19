import test from 'node:test';
import assert from 'node:assert/strict';
import {UNIVERSAL_GARMENT_TEMPLATES as blocks,UNIVERSAL_PRODUCT_FAMILIES as families,listTemplatesByFamily,findTemplateById} from '../src/services/cad/productTaxonomy.ts';
import {templateToInitialExtraction} from '../src/services/styleConsumptionRegistry.ts';
import {validateCriticalMeasurements} from '../src/services/cad/measurementExtractor.ts';
import {generatePatternSetForSizeMm} from '../src/services/cad/parametricBlockEngine.ts';

function pieces(template,extraction,size){
 return generatePatternSetForSizeMm({template,extraction,size,fabrics:template.defaultFabrics,maturityStatus:'Draft'});
}
test('all product families provide graded charts and usable cut dimensions',()=>{
 assert.equal(new Set(blocks.map(b=>b.id)).size,blocks.length);
 for(const family of families) assert.ok(listTemplatesByFamily(family).length,family);
 for(const b of blocks){
   const chart=templateToInitialExtraction(b.id);
   assert.ok(chart.sizeColumns.includes(chart.baseSize),b.id);
   assert.equal(new Set(chart.rows.map(r=>r.code)).size,chart.rows.length,b.id);
   for(const size of chart.sizeColumns){
     assert.deepEqual(validateCriticalMeasurements(chart.rows,size,b.criticalMeasurements),[],b.id+' '+size);
     const parts=pieces(b,chart,size);
     assert.ok(parts.length,b.id);
     for(const p of parts) assert.ok(p.cuttingAreaSqM>0 && b.defaultFabrics.some(f=>f.id===p.fabricGroupId),b.id+' '+p.code);
   }
 }
});
test('cargo pocket includes pleat allowance, follows grading and responds to chart edits',()=>{
 const b=findTemplateById('cargo_pant'),chart=templateToInitialExtraction(b.id);
 assert.equal(chart.rows.length,32);
 assert.equal(chart.rows[4].valuesBySize.W34,34.25);
 const width=size=>pieces(b,chart,size).find(p=>p.code.endsWith('-CP')).widthMm;
 const legs=pieces(b,chart,'W32').filter(p=>p.blockType==='Trouser');
 assert.equal(legs.length,2);
 assert.ok(legs.every(p=>p.hemAllowanceMm===30 && p.heightMm<1150));
 const base=width('W32');
 assert.ok(width('W38')>base);
 chart.rows[20].valuesBySize.W32+=1;
 assert.ok(width('W32')>base);
});
