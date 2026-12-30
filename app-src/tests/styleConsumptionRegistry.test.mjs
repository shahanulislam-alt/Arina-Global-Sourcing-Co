import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getLatestStyleConsumption,
  getStyleConsumptionByStyleNo,
  listStyleConsumptionRecords,
  saveStyleConsumptionRecord,
} from '../src/services/styleConsumptionRegistry.ts';
import { runDepartmentConsumption } from '../src/services/departmentConsumption.ts';
import { findTemplateById } from '../src/services/cad/productTaxonomy.ts';

async function runAndSave({ department, ...params }) {
  const f = findTemplateById(params.templateId).defaultFabrics[0];
  const out = await runDepartmentConsumption({ fabricName: f.fabrication, gsm: f.gsm, usableWidthInches: f.usableWidthInches,
    constructionType: f.constructionType, wastagePct: 8, priceUSD: f.priceUSD, ...params }, department, null);
  return { ...out, record: saveStyleConsumptionRecord(out.record) };
}

test('Knit and Woven Inquiry Consumption run Universal AI CAD Engine and auto-register by Style No.', async () => {

  const knitOut = await runAndSave({
    styleNumber: 'ST-KNIT-901',
    buyerName: 'Test Knit Buyer',
    templateId: 'tshirt_basic',
    orderQuantity: 5000,
    department: 'knit',
    gsm: 185,
  });

  assert.equal(knitOut.record.department, 'knit');
  assert.equal(knitOut.record.cadUnit, 'kg');
  assert.equal(knitOut.record.sourceEngine, 'Universal AI CAD Engine');
  assert.ok(knitOut.record.grossKgPerPc > knitOut.record.netKgPerPc);
  assert.ok(knitOut.record.fabricGroups.length >= 2);

  const wovenOut = await runAndSave({
    styleNumber: 'ST-WOVEN-902',
    buyerName: 'Test Woven Buyer',
    templateId: 'woven_shirt',
    orderQuantity: 3000,
    department: 'woven',
  });

  assert.equal(wovenOut.record.department, 'woven');
  assert.equal(wovenOut.record.cadUnit, 'yards');
  assert.equal(wovenOut.record.sourceEngine, 'Universal AI CAD Engine');
  assert.ok(wovenOut.record.grossYardsPerDzn > 10);

  // Case-insensitive Style No. lookup for Costing auto-population
  const lookupKnit = getStyleConsumptionByStyleNo('st-knit-901');
  assert.ok(lookupKnit);
  assert.equal(lookupKnit.styleNumber, 'ST-KNIT-901');

  const lookupWoven = getStyleConsumptionByStyleNo('ST-WOVEN-902');
  assert.ok(lookupWoven);
  assert.equal(lookupWoven.cadUnit, 'yards');
});

test('Sweater Panel Yarn Engine saves by Style No. independently from Knit & Woven CAD', () => {
  saveStyleConsumptionRecord({
    styleNumber: 'AR-SW-7788',
    styleName: 'Sweater 12GG Merino',
    buyerName: 'M&S',
    department: 'sweater',
    productCategory: 'Flat Knit & Sweater',
    cadUnit: 'kg',
    netConsumptionPerPc: 0.52,
    grossConsumptionPerPc: 0.5616,
    netKgPerPc: 0.52,
    netKgPerDzn: 6.24,
    grossKgPerPc: 0.5616,
    grossKgPerDzn: 6.739,
    grossYardsPerPc: 0,
    grossYardsPerDzn: 0,
    grossMetresPerPc: 0,
    grossMetresPerDzn: 0,
    fabricCostPerPcUSD: 5.1,
    fabricCostPerDznUSD: 61.2,
    impliedFabricUnitPriceUSD: 9.08,
    fabricName: '12GG 2/28 Nm',
    gsm: 0,
    usableWidthInches: 0,
    constructionType: 'Flat Knit',
    wastagePct: 8,
    orderQuantity: 2000,
    totalOrderGrossKg: 1123.2,
    totalOrderGrossYards: 0,
    fabricGroups: [],
    sourceEngine: 'Sweater Panel Yarn Engine',
    updatedAt: new Date().toISOString(),
  });

  const sweaterRec = getStyleConsumptionByStyleNo('ar-sw-7788');
  assert.ok(sweaterRec);
  assert.equal(sweaterRec.sourceEngine, 'Sweater Panel Yarn Engine');
  assert.equal(getLatestStyleConsumption('sweater')?.styleNumber, 'AR-SW-7788');
  assert.ok(listStyleConsumptionRecords().length >= 3);
});
