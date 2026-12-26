import {test} from 'node:test';
import assert from 'node:assert/strict';
import {UNIVERSAL_GARMENT_TEMPLATES} from '../src/services/cad/productTaxonomy.ts';
import {CAD_SMV,PRODUCT_SMV_CATALOGUE,calculateProductCm} from '../src/services/productSmvCatalogue.ts';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
test('every CAD block has its exact name, family, and positive benchmark',()=>{
  assert.ok(UNIVERSAL_GARMENT_TEMPLATES.length>=69);
  assert.equal(new Set(PRODUCT_SMV_CATALOGUE.map(p=>p.id)).size,PRODUCT_SMV_CATALOGUE.length);
  assert.equal(Object.keys(CAD_SMV).length,UNIVERSAL_GARMENT_TEMPLATES.length);
  for(const t of UNIVERSAL_GARMENT_TEMPLATES){
    const p=PRODUCT_SMV_CATALOGUE.find(p=>p.id===t.id);
    assert.ok(p);assert.equal(p.name,t.name);assert.equal(p.family,t.productFamily);
    assert.ok(Number.isFinite(p.smv)&&p.smv>0,t.id);
    const r=calculateProductCm(p,0.04,65,5000);
    assert.ok(r);near(r.cmPerPiece,p.smv*0.04/0.65);near(r.cmPerDozen,r.cmPerPiece*12);near(r.orderCm,r.cmPerPiece*5000);
  }
});
test('existing polo benchmarks remain and efficiency is applied once',()=>{
  for(const [id,smv] of [['polo_pique',18.2],['ls_polo',20.5],['fashion:Woven-collar polo',23],['fashion:Long-sleeve woven-collar polo',25.5]]){
    const p=PRODUCT_SMV_CATALOGUE.find(p=>p.id===id);assert.equal(p.smv,smv);
    const r=calculateProductCm(p,0.05,80,12000);near(r.cmPerPiece,smv*0.05/0.8);assert.equal(r.availableCpm,0.05);assert.equal(r.efficiencyPct,80);
    assert.equal(calculateProductCm(p,0.05,0,12000),null);assert.equal(calculateProductCm(p,0.05,101,12000),null);assert.equal(calculateProductCm(p,0,80,12000),null);assert.equal(calculateProductCm(p,0.05,80,0),null);
    assert.equal(calculateProductCm({...p,smv:null},0.05,80,12000),null);
  }
});
