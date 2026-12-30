import test from 'node:test';
import assert from 'node:assert/strict';
import { applyReportWastage, reportNetConsumption } from '../src/services/cad/reportWastage.ts';
import { executeUniversalCadPipeline } from '../src/services/cad/universalPipelineService.ts';
import { templateToInitialExtraction } from '../src/services/styleConsumptionRegistry.ts';
import { findTemplateById } from '../src/services/cad/productTaxonomy.ts';
import { withFabricWastage } from '../src/services/wastagePolicy.ts';

const run = (id, pct, extra = {}) => {
  const t = findTemplateById(id);
  return executeUniversalCadPipeline({ styleNumber: 'W-' + id, buyerName: 'B', productDescription: t.name, season: 'S', templateId: id, images: [],
    measurementExtraction: templateToInitialExtraction(id), fabrics: t.defaultFabrics.map(f => withFabricWastage(f, pct)), orderQuantity: 1000,
    sizeRatios: { [t.defaultBaseSize]: 1 }, approvedByTechnician: false, compareMultipleWidths: false, ...extra });
};
for (const id of ['woven_shirt', 'tshirt_basic', 'sweater_flatknit']) {
  test(`${id}: changing wastage in the report equals a full recalculation and leaves net unchanged`, async () => {
    const eight = await run(id, 8), twelve = await run(id, 12), before = JSON.stringify(eight);
    const changed = applyReportWastage(eight, 12);
    assert.deepEqual(changed.totals, twelve.totals);
    assert.deepEqual(changed.consumptionByFabric, twelve.consumptionByFabric);
    assert.deepEqual(changed.sweaterYarnSummary, twelve.sweaterYarnSummary);
    assert.deepEqual(changed.fabrics, twelve.fabrics);
    assert.deepEqual(reportNetConsumption(changed), reportNetConsumption(eight));
    assert.equal(JSON.stringify(eight), before);
    assert.deepEqual(applyReportWastage(changed, 8).totals, eight.totals);
  });
}
test('zero wastage makes the final consumption equal the marker consumption', async () => {
  const r = applyReportWastage(await run('woven_shirt', 8), 0), net = reportNetConsumption(r);
  assert.ok(net.yardsPerPc > 0);
  assert.ok(Math.abs(net.yardsPerPc - r.totals.grossYardsPerPc) < 0.0002);
  assert.equal(net.kgPerPc, r.totals.grossKgPerPc);
});
test('width comparison costs follow the selected wastage', async () => {
  const eight = await run('woven_shirt', 8, { compareMultipleWidths: true });
  const twelve = applyReportWastage(eight, 12);
  assert.ok(eight.widthComparisonForShell.length > 0);
  eight.widthComparisonForShell.forEach((o, i) => {
    const n = twelve.widthComparisonForShell[i];
    assert.ok(Math.abs(n.grossYardsPerPc - o.grossYardsPerPc * 1.12 / 1.08) < 0.0002);
    assert.equal(n.isRecommendedLowestCost, o.isRecommendedLowestCost);
  });
});
