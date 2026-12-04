import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateKnitProductConsumption,
  createInputsForKnitProduct,
  KNIT_PRODUCT_PRESETS,
} from '../src/services/knitConsumptionRulesEngine.ts';

test('supports all 8 knit garment product presets with component-level breakdowns', () => {
  assert.equal(KNIT_PRODUCT_PRESETS.length, 8);

  for (const preset of KNIT_PRODUCT_PRESETS) {
    const inputs = createInputsForKnitProduct(preset.id);
    const calc = calculateKnitProductConsumption(inputs);

    assert.equal(calc.productType, preset.id);
    assert.ok(calc.parts.length >= 2, `${preset.id} must have >= 2 garment parts`);
    assert.ok(calc.totalKgPerDoz > 0);
    assert.ok(calc.totalKgPerPc > 0);
    assert.ok(calc.fabricGroups.length >= 2, `${preset.id} must separate fabric groups`);

    const totalShare = calc.parts.reduce((acc, p) => acc + p.sharePct, 0);
    assert.ok(totalShare >= 99 && totalShare <= 101, `${preset.id} part share sum ~100%, got ${totalShare}`);
  }
});

test('hoodie and joggers separate lining/pocket jersey and 2x2 rib from main shell fabric', () => {
  const hoodieCalc = calculateKnitProductConsumption(createInputsForKnitProduct('hoodie'));
  const hoodieGroups = hoodieCalc.fabricGroups.map((g) => g.fabricGroup);
  assert.ok(hoodieGroups.includes('Main Body Shell'));
  assert.ok(hoodieGroups.includes('Lining / Pocket Jersey'));
  assert.ok(hoodieGroups.includes('Rib Fabric (1x1 / 2x2)'));

  const joggersCalc = calculateKnitProductConsumption(createInputsForKnitProduct('joggers'));
  const legPart = joggersCalc.parts.find((p) => p.id === 'legs');
  assert.ok(legPart);
  assert.ok(joggersCalc.totalKgPerDoz > 3.5);
});

test('polo separates flat-knit collar & cuffs without multiplying into shell GSM', () => {
  const inputs = createInputsForKnitProduct('polo');
  inputs.flatKnitTrimGramsPc = 50;
  const calc = calculateKnitProductConsumption(inputs);
  const trimPart = calc.parts.find((p) => p.id === 'flat-knit-trim');
  assert.ok(trimPart);
  assert.equal(trimPart.netGramsPc, 50);
  assert.equal(trimPart.fabricGroup, 'Flat-Knit Collar & Cuff');
});

test('tubular fabric mode yields higher body efficiency and lower net kg than open-width', () => {
  const openInputs = createInputsForKnitProduct('tshirt', { fabricMode: 'open-width' });
  const tubularInputs = createInputsForKnitProduct('tshirt', { fabricMode: 'tubular' });

  const openCalc = calculateKnitProductConsumption(openInputs);
  const tubularCalc = calculateKnitProductConsumption(tubularInputs);

  assert.ok(tubularCalc.effectiveMarkerEfficiencyPct > openCalc.effectiveMarkerEfficiencyPct);
  assert.ok(tubularCalc.totalNetGramsPc < openCalc.totalNetGramsPc);
});
