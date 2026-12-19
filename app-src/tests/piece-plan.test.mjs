import test from 'node:test';
import assert from 'node:assert/strict';
import {applyPiecePlan,partUsage} from '../src/services/cad/piecePlan.ts';
import {findTemplateById} from '../src/services/cad/productTaxonomy.ts';
import {generatePatternSetForSizeMm} from '../src/services/cad/parametricBlockEngine.ts';
import {nestAllFabricMarkersMm} from '../src/services/cad/polygonMarkerEngine.ts';
import {calculateFabricGroupConsumption} from '../src/services/cad/universalConsumptionEngine.ts';

const base=findTemplateById('tshirt_basic');
const contrast={...base.defaultFabrics[0],id:'contrast2',fabrication:'Contrast twill',constructionType:'Open-Width',priceUnit:'yard',widthShrinkagePct:-10,lengthShrinkagePct:0,widthStretchPct:0,lengthStretchPct:0};
const fabrics=[...base.defaultFabrics,contrast];
const plan={assignments:{SL:contrast.id},extras:[{id:'EXT1',fabricId:contrast.id,name:'Pocket',width:18,length:15,qty:2}]};
test('alternate quality reaches geometry, marker and reconciled part report',()=>{
  const template=applyPiecePlan(base,fabrics,plan);
  const gradedPatternsBySize={};
  const sizeRatios={S:1,M:2};
  for(const size of Object.keys(sizeRatios)){
    const pieces=generatePatternSetForSizeMm({template,fabrics,size,extraction:{rows:[],baseSize:'M'},maturityStatus:'Draft'});
    gradedPatternsBySize[size]=pieces;
    assert.equal(pieces.find(p=>p.blockType==='Sleeve').fabricGroupId,contrast.id);
    assert.equal(pieces.at(-1).widthMm,200);
    assert.equal(pieces.at(-1).cuttingQuantity,2);
  }
  const markersByFabric=nestAllFabricMarkersMm({fabrics:[contrast],gradedPatternsBySize,sizeRatios});
  const marker=markersByFabric[0];
  assert.equal(marker.totalPiecesPlaced,12);
  const c=calculateFabricGroupConsumption({fabric:contrast,marker,orderQuantity:120});
  const rows=partUsage({fabrics,gradedPatternsBySize,sizeRatios,markersByFabric,consumptionByFabric:[c]});
  assert.equal(rows.length,2);
  assert.ok(Math.abs(rows.reduce((sum,r)=>sum+r.dozen,0)-c.grossYardsPerDzn)<1e-8);
  assert.ok(Math.abs(rows.reduce((sum,r)=>sum+r.cost,0)-c.fabricCostPerPcUSD)<1e-8);
  const report={fabrics,gradedPatternsBySize,sizeRatios,markersByFabric,consumptionByFabric:[c]};
  assert.deepEqual(partUsage({...report,markersByFabric:[{...marker,quantityVerifiedExact:false}]}),[]);
  assert.deepEqual(partUsage({...report,fabrics:[{...contrast,priceUnit:'set'}]}),[]);
  assert.ok(Math.abs(rows.find(r=>r.name==='Pocket').area-0.06)<0.0001);
  assert.ok(Math.abs(rows.reduce((s,r)=>s+r.pc,0)-c.grossYardsPerPc)<1e-8);
  assert.ok(Math.abs(rows.reduce((s,r)=>s+r.order,0)-c.totalOrderGrossYards)<1e-8);
  assert.ok(!base.components.some(c=>c.codeSuffix==='EXT1'));
});
test('reject orphaned assignments and nonpositive panel dimensions',()=>{
  assert.throws(()=>applyPiecePlan(base,base.defaultFabrics,plan),/missing fabric/);
  assert.throws(()=>applyPiecePlan(base,fabrics,{...plan,extras:[{...plan.extras[0],width:0}]}),/dimensions/);
});
