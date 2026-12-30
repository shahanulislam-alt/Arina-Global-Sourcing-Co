import test from 'node:test';
import assert from 'node:assert/strict';
import { splitMainFabric } from '../src/services/mainFabric.ts';
import { cadResultToRecord, normalizeConsumptionRecord, getStyleConsumptionByStyleNo, templateToInitialExtraction } from '../src/services/styleConsumptionRegistry.ts';
import { runDepartmentConsumption, usesStandardMeasurements, sweaterPanelsFromReport } from '../src/services/departmentConsumption.ts';
import { makeCadSnapshot, CAD_ENGINE_REVISION } from '../src/services/cad/styleCadSnapshot.ts';
import { executeUniversalCadPipeline } from '../src/services/cad/universalPipelineService.ts';
import { findTemplateById } from '../src/services/cad/productTaxonomy.ts';

const near = (a, b, tol = 0.002) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const form = (over = {}) => ({ styleNumber: 'REAL-01', buyerName: 'OLDO', templateId: 'trouser_chino', orderQuantity: 3000,
  fabricName: 'Twill', gsm: 300, usableWidthInches: 56.5, constructionType: 'Open-Width', wastagePct: 8, priceUSD: 2.5, ...over });
const buyerInputs = (id, over = {}) => {
  const t = findTemplateById(id), chart = templateToInitialExtraction(id);
  // A real buyer chart: larger than the standard template, with its own size ratio.
  chart.sourceFileName = 'Buyer_Chart.pdf';
  for (const r of chart.rows) for (const s of chart.sizeColumns) r.valuesBySize[s] = Number((r.valuesBySize[s] * 1.08).toFixed(2));
  return { styleNumber: 'REAL-01', buyerName: 'OLDO', productDescription: 'Buyer style', season: 'AW27', templateId: id, images: [], measurementExtraction: chart,
    fabrics: structuredClone(t.defaultFabrics), orderQuantity: 3000, sizeRatios: { [t.defaultSizeColumns[1]]: 1, [t.defaultBaseSize]: 2 }, approvedByTechnician: false, compareMultipleWidths: false, ...over };
};

test('an old saved record stops adding pocketing yards to shell yards', () => {
  // Figures from the reported screen: DEV-TROUSER_CHINO, 27.123 yds/dz.
  const old = { styleNumber: 'DEV-TROUSER_CHINO', department: 'woven', cadUnit: 'yards', netConsumptionPerPc: 2.128, grossConsumptionPerPc: 2.2602,
    grossYardsPerPc: 2.2602, grossYardsPerDzn: 27.123, grossMetresPerPc: 2.0667, grossMetresPerDzn: 24.801, fabricCostPerPcUSD: 5.338, impliedFabricUnitPriceUSD: 2.36,
    orderQuantity: 3000, totalOrderGrossYards: 6780.6, wastagePct: 6, fabricGroups: [
      { role: 'Shell', grossYardsPerPc: 2.0196, netYardsPerPc: 1.9053, grossYardsPerDzn: 24.235, fabricCostPerPcUSD: 5.049 },
      { role: 'Pocketing', grossYardsPerPc: 0.2407, netYardsPerPc: 0.2270, grossYardsPerDzn: 2.888, fabricCostPerPcUSD: 0.289 }] };
  const r = normalizeConsumptionRecord(old);
  assert.equal(r.grossConsumptionPerPc, 2.0196);
  assert.equal(r.netConsumptionPerPc, 1.9053);
  assert.equal(r.grossYardsPerDzn, 24.235);
  assert.equal(r.impliedFabricUnitPriceUSD, 2.5);
  assert.equal(r.otherFabricsCostPerPcUSD, 0.289);
  assert.equal(r.totalOrderGrossYards, 6058.8);
  near(r.grossConsumptionPerPc * r.impliedFabricUnitPriceUSD + r.otherFabricsCostPerPcUSD, old.fabricCostPerPcUSD);
  assert.deepEqual(normalizeConsumptionRecord(r), r);
});
test('main fabric falls back to the largest when no shell is used, and purchased sets stay in the cost', () => {
  const s = splitMainFabric([{ role: 'Lining', netYardsPerPc: 1, grossYardsPerPc: 1.1, fabricCostPerPcUSD: 1 }, { role: 'Contrast', netYardsPerPc: 2, grossYardsPerPc: 2.2, fabricCostPerPcUSD: 4 },
    { role: 'Collar & Cuff', netYardsPerPc: 0, grossYardsPerPc: 0, fabricCostPerPcUSD: 0.4 }]);
  assert.equal(s.main.role, 'Contrast'); assert.equal(s.othersCostPerPcUSD, 1.4);
});
test('a style with a saved CAD project uses the buyer measurements and size ratio, matching CAD Studio', async () => {
  const inputs = buyerInputs('trouser_chino');
  const snapshot = makeCadSnapshot(inputs, await executeUniversalCadPipeline(inputs));
  const f = form({ gsm: inputs.fabrics[0].gsm, priceUSD: inputs.fabrics[0].priceUSD });
  const real = await runDepartmentConsumption(f, 'woven', snapshot);
  const cadShell = snapshot.report.consumptionByFabric.find(c => c.fabricRole === 'Shell');
  assert.equal(real.record.grossConsumptionPerPc, cadShell.grossYardsPerPc);
  assert.equal(real.record.measurementSource, 'buyer');
  assert.deepEqual(real.result.sizeRatios, inputs.sizeRatios);
  assert.equal(real.result.measurementExtraction.sourceFileName, 'Buyer_Chart.pdf');
  const standard = await runDepartmentConsumption({ ...f, styleNumber: 'NO-CHART' }, 'woven', null);
  assert.equal(standard.record.measurementSource, 'standard');
  assert.notEqual(standard.result.maturityStatus, 'Production-Approved');
  assert.ok(real.record.grossConsumptionPerPc > standard.record.grossConsumptionPerPc * 1.03);
});
test('rerunning with unchanged inputs does not drift, and wastage applies to every fabric', async () => {
  const a = (await runDepartmentConsumption(form(), 'woven', null)).record;
  const b = (await runDepartmentConsumption(form({ priceUSD: a.mainFabricPriceUSD, wastagePct: a.wastagePct }), 'woven', null)).record;
  assert.equal(a.mainFabricPriceUSD, 2.5);
  assert.equal(b.fabricCostPerPcUSD, a.fabricCostPerPcUSD);
  const c = (await runDepartmentConsumption(form({ wastagePct: 12 }), 'woven', null)).record;
  c.fabricGroups.forEach((g, i) => near(g.grossYardsPerPc, a.fabricGroups[i].grossYardsPerPc * 1.12 / 1.08, 0.0003));
  assert.equal(a.engineRevision, CAD_ENGINE_REVISION);
});
test('knit keeps the total kg of body and rib with a matching cost', async () => {
  const { record: r } = await runDepartmentConsumption(form({ styleNumber: 'K-1', templateId: 'tshirt_basic', gsm: 180, usableWidthInches: 68, priceUSD: 6.8 }), 'knit', null);
  near(r.grossConsumptionPerPc, r.fabricGroups.reduce((s, g) => s + g.grossKgPerPc, 0), 0.0002);
  assert.equal(r.otherFabricsCostPerPcUSD, 0);
  assert.equal(r.mainFabricPriceUSD, 6.8);
  near(r.grossConsumptionPerPc * r.impliedFabricUnitPriceUSD, r.fabricCostPerPcUSD);
});
test('invalid requests are refused instead of using sample data', async () => {
  await assert.rejects(runDepartmentConsumption(form({ styleNumber: ' ' }), 'woven', null), /style number/i);
  await assert.rejects(runDepartmentConsumption(form({ usableWidthInches: 0 }), 'woven', null), /width/i);
  assert.equal(getStyleConsumptionByStyleNo('REAL-01'), null, 'calculating must not save by itself');
});
test('sweater panel weights come from the CAD report', async () => {
  const inputs = buyerInputs('sweater_flatknit');
  const report = await executeUniversalCadPipeline(inputs);
  const p = sweaterPanelsFromReport(report);
  near(p.frontBodyGrams + p.backBodyGrams + p.sleevesPairGrams + p.neckRibGrams + p.cuffAndBottomRibGrams, report.sweaterYarnSummary.netYarnGramsPerPc, 0.11);
  assert.ok(p.frontBodyGrams > 0 && p.backBodyGrams > 0 && p.sleevesPairGrams > 0);
  assert.equal(usesStandardMeasurements(report.measurementExtraction), false);
  assert.equal(usesStandardMeasurements(templateToInitialExtraction('sweater_flatknit')), true);
  assert.equal(cadResultToRecord(report).department, 'sweater');
});
