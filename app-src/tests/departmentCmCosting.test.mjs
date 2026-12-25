import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateDepartmentCm, calculateCommonDepartmentCm, expandCommonCpm, getCommonCpmSource, departmentSmvFromOperations, readCmProfiles, saveCmProfile, deleteCmProfile, validFactoryProfile, validProductProfile, PRODUCT_SMV_KEY, FACTORY_CPM_KEY } from '../src/services/departmentCmCosting.ts';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
const smv={cutting:2,sewing:13.2,finishing:3};
const std=cpm=>({basis:'standard',cpm});
const rates={cutting:std(0.025),sewing:std(0.045),finishing:std(0.030)};
test('complete product CM is the sum of cutting, sewing and finishing',()=>{
  const r=calculateDepartmentCm(smv,rates,5000,'Polo','Factory A');
  assert.ok(r);
  close(r.departmentBreakdown.departments.cutting.cmPerPiece,0.05);
  close(r.departmentBreakdown.departments.sewing.cmPerPiece,0.594);
  close(r.departmentBreakdown.departments.finishing.cmPerPiece,0.09);
  close(r.smv,18.2);close(r.cmPerPiece,0.734);close(r.cmPerDozen,8.808);close(r.orderCm,3670);
  close(r.effectiveCpm,0.734/18.2);assert.equal(r.additionalCmPerPiece,0);
});
test('different factory profiles, common CPM and efficiency are calculated without double counting',()=>{
  const common={cutting:std(0.04),sewing:std(0.04),finishing:std(0.04)};
  close(calculateDepartmentCm(smv,common,5000,'Polo','Factory B').cmPerPiece,18.2*0.04);
  const mixed={cutting:{basis:'available',cpm:0.02,efficiencyPct:80},sewing:std(0.045),finishing:{basis:'daily',dailyCost:144,workers:10,netHours:8,efficiencyPct:100}};
  const r=calculateDepartmentCm(smv,mixed,5000,'Polo','Factory C');
  close(r.cmPerPiece,0.734);
  close(r.departmentBreakdown.departments.cutting.effectiveCpm,0.025);
  close(r.departmentBreakdown.departments.finishing.effectiveCpm,0.03);
});
test('all three departments need valid inputs, with no silent partial cost',()=>{
  for(const key of ['cutting','sewing','finishing']){
    assert.equal(calculateDepartmentCm({...smv,[key]:0},rates,5000,'Polo','Factory A'),null);
    assert.equal(calculateDepartmentCm(smv,{...rates,[key]:std(0)},5000,'Polo','Factory A'),null);
    assert.equal(calculateDepartmentCm(smv,{...rates,[key]:{basis:'available',cpm:0.03,efficiencyPct:0}},5000,'Polo','Factory A'),null);
  }
  assert.equal(calculateDepartmentCm(smv,rates,0,'Polo','Factory A'),null);
  assert.equal(calculateDepartmentCm(smv,rates,5000,'Polo',''),null);
});
test('operation bulletin sums time by department and rejects missing department',()=>{
  const ops=[{department:'cutting',name:'Spread and cut',minutes:'2'},{department:'sewing',name:'Assembly',minutes:'10'},{department:'sewing',name:'Hemming',minutes:'3.2'},{department:'finishing',name:'Press and pack',minutes:'3'}];
  const totals=departmentSmvFromOperations(ops);
  close(totals.cutting,2);close(totals.sewing,13.2);close(totals.finishing,3);
  assert.ok(Number.isNaN(departmentSmvFromOperations(ops.slice(0,3)).finishing));
});
test('reusable profile masters support reload, update, duplicate prevention and deletion',()=>{
  const map=new Map();
  const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  const product={id:'p1',name:'Polo',smv,updatedAt:'2026-12-26'};
  const factory={id:'f1',name:'Factory A',rates,updatedAt:'2026-12-26'};
  saveCmProfile(storage,PRODUCT_SMV_KEY,validProductProfile,product);
  saveCmProfile(storage,FACTORY_CPM_KEY,validFactoryProfile,factory);
  assert.deepEqual(readCmProfiles(storage,PRODUCT_SMV_KEY,validProductProfile),[product]);
  assert.deepEqual(readCmProfiles(storage,FACTORY_CPM_KEY,validFactoryProfile),[factory]);
  assert.throws(()=>saveCmProfile(storage,PRODUCT_SMV_KEY,validProductProfile,{...product,id:'p2'}));
  const changed={...factory,rates:{...rates,sewing:std(0.05)}};
  saveCmProfile(storage,FACTORY_CPM_KEY,validFactoryProfile,changed);
  close(calculateDepartmentCm(product.smv,readCmProfiles(storage,FACTORY_CPM_KEY,validFactoryProfile)[0].rates,5000,'Polo','Factory A').cmPerPiece,0.8);
  assert.deepEqual(deleteCmProfile(storage,PRODUCT_SMV_KEY,validProductProfile,'p1'),[]);
  assert.equal(readCmProfiles(storage,FACTORY_CPM_KEY,validFactoryProfile).length,1);
  storage.setItem(PRODUCT_SMV_KEY,'invalid');
  assert.throws(()=>saveCmProfile(storage,PRODUCT_SMV_KEY,validProductProfile,product));
  assert.equal(storage.getItem(PRODUCT_SMV_KEY),'invalid');
});

test('common factory CPM is applied once to every department and summed',()=>{
  const r=calculateCommonDepartmentCm(smv,std(0.04),5000,'Polo','Factory B');
  close(r.departmentBreakdown.departments.cutting.cmPerPiece,0.08);
  close(r.departmentBreakdown.departments.sewing.cmPerPiece,0.528);
  close(r.departmentBreakdown.departments.finishing.cmPerPiece,0.12);
  close(r.cmPerPiece,0.728);close(r.cmPerDozen,8.736);close(r.orderCm,3640);
  assert.deepEqual(r.departmentBreakdown.commonCpmSource,std(0.04));
});
test('common combined daily cost and raw CPM derive efficiency once, without duplicating a daily cost',()=>{
  const source={basis:'daily',dailyCost:720,workers:40,netHours:8,efficiencyPct:75};
  const r=calculateCommonDepartmentCm(smv,source,5000,'Polo','Factory B');
  close(r.cmPerPiece,0.91);
  assert.deepEqual(r.departmentBreakdown.commonCpmSource,source);
  for(const d of Object.values(r.departmentBreakdown.departments)) {
    close(d.effectiveCpm,0.05);assert.equal(d.source.basis,'standard');assert.equal(d.dailyCapacity,undefined);
  }
  close(calculateCommonDepartmentCm(smv,{basis:'available',cpm:0.04,efficiencyPct:80},5000,'Polo','Factory B').cmPerPiece,0.91);
  assert.equal(calculateCommonDepartmentCm(smv,{basis:'available',cpm:0.04,efficiencyPct:0},5000,'Polo','Factory B'),null);
});
test('common factory profile preserves original cost basis and legacy department profiles remain valid',()=>{
  const commonCpmSource={basis:'available',cpm:0.032,efficiencyPct:80};
  const profile={id:'shared',name:'Factory B',updatedAt:'2026-12-26',rates:expandCommonCpm(commonCpmSource),commonCpmSource};
  assert.ok(validFactoryProfile(profile));assert.deepEqual(getCommonCpmSource(profile),commonCpmSource);
  const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  saveCmProfile(storage,FACTORY_CPM_KEY,validFactoryProfile,profile);
  assert.deepEqual(readCmProfiles(storage,FACTORY_CPM_KEY,validFactoryProfile),[profile]);
  assert.equal(validFactoryProfile({...profile,rates}),false);
  const legacy={id:'legacy',name:'Factory A',updatedAt:'2026-12-26',rates};
  assert.ok(validFactoryProfile(legacy));assert.equal(getCommonCpmSource(legacy),undefined);
  assert.deepEqual(getCommonCpmSource({...legacy,rates:expandCommonCpm(std(0.04))}),std(0.04));
});
