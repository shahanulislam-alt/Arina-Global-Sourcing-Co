import test from 'node:test';
import assert from 'node:assert/strict';
import {quotationFromCosting,customerFabricText} from '../src/services/quotationFromCosting.ts';

const data={styleNumber:'DEV-SWEATSHIRT_CREW', buyerName:'Customer', quantity:12000,
  description:'Crew-Neck Fleece Sweatshirt', fabric:'3-End Brushed Fleece 340 GSM',
  consumption:0.8178, unit:'kg', fob:(0.8178*5.55+3.05)*1.05, buyers:[],companyName:'Arina', companyAddress:''};
test('buyer quote uses the active style, exact quantity and displayed cents',()=>{
  const q=quotationFromCosting(data,new Date('2026-12-22T19:00:00Z'));
  assert.equal(q.date,'2026-12-23');
  assert.equal(q.validUntil,'2027-01-22');
  assert.equal(q.totalAmountUSD,95640);
  assert.equal(q.styles[0].fobUnitPrice,7.97);
  assert.equal(q.styles[0].styleNumber,data.styleNumber);
  assert.equal(q.styles[0].quantity,12000);
  assert.equal(q.styles[0].description,data.description);
  assert.equal(q.styles[0].fabric,data.fabric);
  assert.equal(q.buyerName,'Customer');
  assert.equal(q.status,'Pending');
  const second=quotationFromCosting({...data,fob:3.6246,quantity:5000,styleNumber:'Second',buyerName:'B',unit:'yards',fabric:'Denim'});
  assert.notEqual(second.id,q.id);
  assert.equal(second.totalAmountUSD,18100);
  assert.equal(second.styles[0].styleNumber,'Second');
  assert.equal(second.buyerName,'B');
  assert.equal(second.styles[0].fabric,'Denim');
  assert.throws(()=>quotationFromCosting({...data,quantity:0}));
  assert.throws(()=>quotationFromCosting({...data,buyerName:' '}));
});
test('fabric consumption is never shown to the customer, including on older quotations',()=>{
  assert.equal(customerFabricText('Twill · 1.6214 yards/pc gross'),'Twill');
  assert.equal(customerFabricText('0.8178 kg/pc gross'),'');
  assert.equal(customerFabricText('Twill · 300 GSM'),'Twill · 300 GSM');
});
