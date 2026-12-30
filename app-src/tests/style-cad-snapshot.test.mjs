import test from 'node:test';
import assert from 'node:assert/strict';
import { cadStyleKey, cadSnapshotStorageKey, validCadStyleKey, completeCadReport, makeCadSnapshot, isStyleCadSnapshot, loadCadSnapshot, saveCadSnapshot, matchingCadRevision, isOutdatedCadSnapshot, predatesWastageStandard, CAD_ENGINE_REVISION } from '../src/services/cad/styleCadSnapshot.ts';
import { memberCanUse } from '../worker/accessPermissions.ts';

function fixture(style='ISOLDE-2354', qty=3000) {
 const inputs={styleNumber:style,templateId:'trouser_chino',buyerName:'OMINIBRAND',productDescription:'Sissi barrel pants',season:'AW27',
  images:[{id:'front',angle:'Front',dataUrl:'data:image/png;base64,AAAA',fileName:'front.png',mimeType:'image/png'}],
  measurementExtraction:{rows:[{code:'K',valuesBySize:{M:28}}],sizeColumns:['M'],baseSize:'M'},
  fabrics:[{id:'shell',priceUSD:2.3},{id:'pocket',priceUSD:0.8}],sizeRatios:{M:3},
  orderQuantity:qty,manualAdjustments:[{pieceCode:'FRONT',widthDeltaMm:2}],piecePlan:{assignments:{FRONT:'shell'},extras:[]},
  developmentMode:true,compareMultipleWidths:false};
 const report={projectId:'CAD-'+style,generatedAt:'2026-12-30T14:00:00Z',styleMeta:{styleNumber:style,templateId:inputs.templateId,orderQuantity:qty},
  measurementExtraction:inputs.measurementExtraction,fabrics:inputs.fabrics,gradedPatternsBySize:{M:[{code:'FRONT'}]},
  markersByFabric:[{quantityVerifiedExact:true,overlapVerifiedZero:true,unplacedPieces:[]}],
  consumptionByFabric:[],widthComparisonForShell:[],validationReport:{canApproveForProduction:false},
  totals:{grossYardsPerPc:1.65,totalFabricCostPerPcUSD:3.6,totalOrderCostUSD:qty*3.6},
  maturityStatus:'Estimated',developmentEstimate:{kind:'barrel-pant'},
  pipelineSteps:[{step:11,status:'completed'},{step:12,status:'completed'}]};
 return makeCadSnapshot(inputs,report);
}
test('style numbers are normalized and admin/member project keys are isolated',()=>{
 assert.equal(cadStyleKey(' isolde-2354 '),'ISOLDE-2354');
 assert.equal(cadSnapshotStorageKey('admin','Isolde-2354'),cadSnapshotStorageKey('admin',' isolde-2354 '));
 assert.notEqual(cadSnapshotStorageKey('admin','ISOLDE-2354'),cadSnapshotStorageKey('member:a@example.com','ISOLDE-2354'));
 assert.notEqual(cadSnapshotStorageKey('admin','A'),cadSnapshotStorageKey('admin','B'));
 assert.equal(validCadStyleKey(''),false);
 assert.equal(validCadStyleKey('X'.repeat(101)),false);
 assert.equal(memberCanUse('GET','/api/cad-style-project'),true);
 assert.equal(memberCanUse('PUT','/api/cad-style-project'),true);
 assert.equal(memberCanUse('DELETE','/api/cad-style-project'),false);
});
test('complete saved project restores original inputs, markers and development restrictions',()=>{
 const s=fixture();const restored=JSON.parse(JSON.stringify(s));
 assert.ok(isStyleCadSnapshot(restored,'isolde-2354'));
 assert.deepEqual(restored.inputs,s.inputs);
 assert.deepEqual(restored.report,s.report);
 assert.equal(restored.report.maturityStatus,'Estimated');
 assert.equal(restored.report.validationReport.canApproveForProduction,false);
 assert.ok(!isStyleCadSnapshot(restored,'WRONG-STYLE'));
 assert.ok(!isStyleCadSnapshot({...restored,report:{...restored.report,maturityStatus:'Production-Approved'}},'ISOLDE-2354'));
});
test('blocked or incomplete regeneration cannot replace the last completed report',()=>{
 const s=fixture();
 assert.equal(completeCadReport({...s.report,blockedReason:'Missing POM'}),false);
 assert.equal(completeCadReport({...s.report,markersByFabric:[{...s.report.markersByFabric[0],unplacedPieces:['FRONT']}]}),false);
 assert.equal(completeCadReport({...s.report,pipelineSteps:[{step:11,status:'completed'}]}),false);
 assert.equal(completeCadReport({...s.report,markersByFabric:[]}),false);
 assert.equal(matchingCadRevision(s,null),false);
 assert.equal(matchingCadRevision(s,s.savedAt),true);
 assert.equal(matchingCadRevision(null,null),true);
});
test('cloud save/load, style separation, explicit revision updates and conflict protection',async()=>{
 const prev=globalThis.fetch, records=new Map(); let count=0;
 globalThis.fetch=async (url,opts={})=>{
  const key=new URL(url,'https://example.test').searchParams.get('style');
  if(opts.method!=='PUT') return Response.json({snapshot:records.get(key)??null});
  const {snapshot,expectedSavedAt}=JSON.parse(opts.body);
  if(!matchingCadRevision(records.get(key)??null,expectedSavedAt))return Response.json({error:'conflict'},{status:409});
  const savedAt=new Date(Date.UTC(2026,11,30,14,0,++count)).toISOString();
  records.set(key,{...snapshot,savedAt});return Response.json({ok:true,savedAt});
 };
 try{
  const first=await saveCadSnapshot(fixture(),null,true);
  await saveCadSnapshot(fixture('OTHER',1000),null,true);
  const loaded=await loadCadSnapshot(' isolde-2354 ',true);
  assert.deepEqual(loaded,first);
  await assert.rejects(saveCadSnapshot(fixture('ISOLDE-2354',9000),null,true),/newer report/i);
  assert.equal((await loadCadSnapshot('ISOLDE-2354',true)).inputs.orderQuantity,3000);
  const changed=await saveCadSnapshot(fixture('ISOLDE-2354',5000),loaded.savedAt,true);
  assert.equal((await loadCadSnapshot('ISOLDE-2354',true)).inputs.orderQuantity,5000);
  assert.equal((await loadCadSnapshot('OTHER',true)).inputs.orderQuantity,1000);
  assert.notEqual(changed.savedAt,first.savedAt);
  assert.equal(await loadCadSnapshot('MISSING',true),null);
 }finally{globalThis.fetch=prev;}
});
test('reports saved before the marker engine correction are flagged for recalculation, new ones are not',()=>{
 const current=fixture();
 assert.equal(current.engineRevision,CAD_ENGINE_REVISION);
 assert.equal(isOutdatedCadSnapshot(current),false);
 const legacy=JSON.parse(JSON.stringify(current));delete legacy.engineRevision;
 // Legacy reports must still load, so their inputs can be reused for recalculation.
 assert.ok(isStyleCadSnapshot(legacy,'ISOLDE-2354'));
 assert.equal(isOutdatedCadSnapshot(legacy),true);
 assert.equal(isOutdatedCadSnapshot({...current,engineRevision:CAD_ENGINE_REVISION-1}),true);
 // Flat-knit yarn reports are included because their standard wastage changed as well.
 assert.equal(isOutdatedCadSnapshot({...legacy,report:{...legacy.report,markersByFabric:[]}}),true);
 assert.equal(predatesWastageStandard({...current,engineRevision:3}),true);
 assert.equal(predatesWastageStandard(current),false);
});
