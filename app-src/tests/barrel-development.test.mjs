import assert from 'node:assert/strict';
import test from 'node:test';
import { findTemplateById } from '../src/services/cad/productTaxonomy.ts';
import { barrelDevelopmentTemplate, generateBarrelDevelopment } from '../src/services/cad/barrelDevelopment.ts';
import { executeUniversalCadPipeline } from '../src/services/cad/universalPipelineService.ts';
import { developmentFobHandoff } from '../src/services/cad/developmentFobBridge.ts';
import { exportPatternsToAamaDxf } from '../src/services/cad/cadExportService.ts';
import { makeCadSnapshot, isStyleCadSnapshot } from '../src/services/cad/styleCadSnapshot.ts';

const tpl=findTemplateById('trouser_chino');
const chart={sourceFileName:'synthetic.csv',sourceFormat:'CSV',sheetsOrPagesProcessed:['Sheet'],detectedUnit:'cm',measurementBasis:'Finished Garment',sizeColumns:['S','M'],baseSize:'M',sizeDomain:tpl.sizeDomain,department:tpl.department,missingCriticalParams:[],extractionWarnings:[],rows:[
 ['A','1/2 Waist at waistband, relaxed',33,37,'waistHalfMm'],['A1','1/2 Waist at waistband, extended',52,56,'unmapped'],
 ['B','1/2 Hip, 17 cm above crotch',46,50,'hipHalfMm'],['C','1/2 Seat, 7 cm above crotch',54,58,'unmapped'],
 ['D','1/2 Thigh at crotch',33,35,'thighHalfMm'],['E','1/2 Mid thigh, 15 cm from crotch',31,33,'unmapped'],
 ['F','1/2 Knee, 35 cm from crotch',27,29,'kneeHalfMm'],['G','1/2 Leg opening, relaxed',19,21,'legOpeningHalfMm'],
 ['H','Width of leg panel at top',null,8,'unmapped'],['I','Width of leg panel at mid, 45 cm from top',null,15,'unmapped'],
 ['J','Width of leg panel at bottom',null,12,'unmapped'],['K','Front rise excluding waistband',27,28,'frontRiseMm'],
 ['L','Back rise excluding waistband',36,38,'backRiseMm'],['M','Waistband height',4.5,4.5,'waistbandHeightMm'],
 ['N','Inseam',70,70,'inseamMm'],['O','Pocket placement from waistband (at seam)',null,null,'unmapped'],
 ['Q','Front pocket length',null,24,'pocketHeightMm'],['R','Front pocket width at top',null,9,'pocketWidthMm'],
 ['S','Front pocket opening',12.5,13,'unmapped']
].map(([code,description,S,M,mappedParam])=>({id:code,code,description,unit:'cm',measurementBasis:'Finished Garment',
 mappedParam,mappingConfidence:1,isVerified:true,tolerancePlus:1,toleranceMinus:1,sourceSheetOrPage:'Sheet',valuesBySize:{S,M},rawValuesBySize:{S:String(S??'TBC'),M:String(M??'TBC')}}))};
const fabrics=structuredClone(tpl.defaultFabrics);
test('barrel geometry keeps actual panel widths and grades only missing measurements',()=>{
 const before=JSON.stringify(chart);
 const result=generateBarrelDevelopment({template:barrelDevelopmentTemplate(tpl),extraction:chart,fabrics,sizeRatios:{S:1,M:1}});
 const m=result.estimate.sizes.find(x=>x.size==='M'),s=result.estimate.sizes.find(x=>x.size==='S');
 assert.deepEqual([m.topMm,m.midMm,m.bottomMm,m.midPositionMm],[80,150,120,450]);
 assert.equal(m.panelLengthMm,946.4);
 assert.ok(s.estimatedFields.includes('panel top grade'));
 assert.equal(JSON.stringify(chart),before);
 for(const pieces of Object.values(result.patternsBySize)){
  assert.equal(pieces.length,6);assert.equal(pieces.reduce((a,p)=>a+p.cuttingQuantity,0),10);
  assert.ok(pieces.every(p=>p.developmentOnly && p.maturityStatus==='Estimated' && p.cuttingAreaSqM>0));
 }
 assert.throws(()=>exportPatternsToAamaDxf(result.patternsBySize.M),/development/i);
});
test('development marker transfers verified consumption only; production route stays blocked',async()=>{
 const args={styleNumber:'BARREL-TEST',buyerName:'Synthetic',productDescription:'Panelled barrel',season:'TEST',templateId:tpl.id,
  images:[],measurementExtraction:chart,fabrics,orderQuantity:0,sizeRatios:{S:0,M:1},developmentMode:true,approvedByTechnician:true,compareMultipleWidths:false};
 const r=await executeUniversalCadPipeline(args);
 assert.equal(r.maturityStatus,'Estimated');assert.ok(r.developmentEstimate);assert.equal(r.validationReport.canApproveForProduction,false);
 assert.ok(r.totals.grossYardsPerPc>0);
 assert.ok(r.markersByFabric.every(m=>m.overlapVerifiedZero && m.quantityVerifiedExact && !m.unplacedPieces.length));
 const saved=JSON.parse(JSON.stringify(makeCadSnapshot(args,r)));
 assert.ok(isStyleCadSnapshot(saved,'BARREL-TEST'));assert.deepEqual(saved.inputs.measurementExtraction,chart);
 assert.equal(saved.report.totals.grossYardsPerPc,r.totals.grossYardsPerPc);
 assert.equal(saved.report.validationReport.canApproveForProduction,false);
 const bridge=developmentFobHandoff(r);assert.equal(bridge.fabricCostPerPcUSD,r.totals.totalFabricCostPerPcUSD);
 assert.equal(bridge.grossYardsPerPc,r.totals.grossYardsPerPc);
 const blocked=await executeUniversalCadPipeline({...args,developmentMode:false});
 assert.ok(blocked.blockedReason);assert.throws(()=>developmentFobHandoff(blocked),/development/i);
});
