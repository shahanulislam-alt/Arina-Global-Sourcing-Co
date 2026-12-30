import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogTemplateId, catalogFabricDefaults, catalogReferenceImages, readCatalogChart, saveCatalogChart } from '../src/services/cad/catalogCadHandoff.ts';

const style={id:'style-1', styleNumber:'TEST-01',styleName:'Panelled Barrel Trousers',styleDescription:'Ladies trouser',category:'Trouser',buyerName:'Test Buyer',season:'AW27',fabricType:'Stretch twill',fabricComposition:'Cotton blend',fabricGSM:315,totalOrderQty:1200,
  referenceImages:[{id:'a',url:'data:image/png;base64,AAAA',caption:'Front back side reference'},{id:'b',url:'data:image/png;base64,BBBB',caption:'Side view'},{id:'dup',url:'data:image/png;base64,BBBB',caption:'Side view'}]};
test('catalog handoff selects appropriate reference block and carries actual catalog fabric and image data',()=>{
  assert.equal(catalogTemplateId(style),'trouser_chino');
  const original=[{id:'shell',role:'Shell',fabrication:'Default',composition:'Default',gsm:250},{id:'lining',role:'Pocketing',gsm:100}];
  const fabrics=catalogFabricDefaults(style,original);
  assert.deepEqual(fabrics[0],{id:'shell',role:'Shell',fabrication:'Stretch twill',composition:'Cotton blend',gsm:315});
  assert.equal(original[0].gsm,250);
  assert.equal(fabrics[1].gsm,100);
  const images=catalogReferenceImages(style);
  assert.equal(images.length,2);
  assert.equal(images[0].angle,'Technical Flat');
  assert.equal(images[1].angle,'Side');
});
test('customer chart storage preserves all rows, TBC values and exact style isolation',()=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const store=new Map();
  Object.defineProperty(globalThis,'localStorage',{value:{getItem:key=>store.get(key)||null,setItem:(k,v)=>store.set(k,v)},configurable:true});
  try {
    const chart={baseSize:'M',sizeColumns:['XS','M','XXL'],rows:Array.from({length:20},(_,i)=>({code:String(i),valuesBySize:{XS:null,M:i+1,XXL:null},rawValuesBySize:{XS:'TBC',M:String(i+1),XXL:'—'}}))};
    assert.ok(saveCatalogChart(style.id,'trouser_chino',chart));
    assert.deepEqual(readCatalogChart(style.id),{templateId:'trouser_chino',chart});
    assert.equal(readCatalogChart('another-style'),null);
    assert.equal(saveCatalogChart('another-style','trouser_chino',{...chart,rows:[]}),false);
  } finally {if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;}
});
