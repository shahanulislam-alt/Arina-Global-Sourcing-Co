import type { FabricGroupConsumptionResult, SweaterYarnConsumptionSummary, UniversalCadPipelineResult } from './universalCadTypes';
import { calculateFabricGroupConsumption, calculateSweaterYarnConsumption } from './universalConsumptionEngine';
import { findTemplateById } from './productTaxonomy';
import { splitMainFabric } from '../mainFabric';
import { totalFabricWastagePct, withFabricWastage } from '../wastagePolicy';

type ReportTotals = UniversalCadPipelineResult['totals'];

export function fabricTotals(groups: FabricGroupConsumptionResult[]): ReportTotals {
  const sum = (key: keyof FabricGroupConsumptionResult, digits: number) =>
    Number(groups.reduce((s, c) => s + (c[key] as number), 0).toFixed(digits));
  return {
    netKgPerPc: sum('netKgPerPc', 4),
    netKgPerDzn: sum('netKgPerDzn', 3),
    grossKgPerPc: sum('grossKgPerPc', 4),
    grossKgPerDzn: sum('grossKgPerDzn', 3),
    grossMetresPerPc: sum('grossMetresPerPc', 4),
    grossMetresPerDzn: sum('grossMetresPerDzn', 3),
    grossYardsPerPc: sum('grossYardsPerPc', 4),
    grossYardsPerDzn: sum('grossYardsPerDzn', 3),
    totalFabricCostPerPcUSD: sum('fabricCostPerPcUSD', 3),
    totalFabricCostPerDznUSD: sum('fabricCostPerDznUSD', 2),
    totalOrderCostUSD: sum('totalOrderCostUSD', 2),
  };
}

export function yarnTotals(yarn: SweaterYarnConsumptionSummary): ReportTotals {
  return {
    netKgPerPc: Number((yarn.netYarnGramsPerPc / 1000).toFixed(4)),
    netKgPerDzn: Number(((yarn.netYarnGramsPerPc * 12) / 1000).toFixed(3)),
    grossKgPerPc: yarn.grossKgPerPc,
    grossKgPerDzn: yarn.grossKgPerDzn,
    grossMetresPerPc: 0,
    grossMetresPerDzn: 0,
    grossYardsPerPc: 0,
    grossYardsPerDzn: 0,
    totalFabricCostPerPcUSD: yarn.yarnCostPerPcUSD,
    totalFabricCostPerDznUSD: Number((yarn.yarnCostPerPcUSD * 12).toFixed(2)),
    totalOrderCostUSD: yarn.totalOrderYarnCostUSD,
  };
}

export const fabricStepDetail = (t: ReportTotals) =>
  `Total Gross: ${t.grossKgPerPc} kg/pc (${t.grossKgPerDzn} kg/dzn) · ${t.grossMetresPerPc} m/pc (${t.grossYardsPerPc} yds/pc) · $${t.totalFabricCostPerPcUSD}/pc.`;
export const yarnStepDetail = (y: SweaterYarnConsumptionSummary) =>
  `Yarn weight: ${y.grossYarnGramsPerPc} g/pc (${y.grossKgPerDzn} kg/dzn) incl. knitting + linking loss.`;

/** Consumption straight from the marker (or knitted panels), before any wastage. */
export function reportNetConsumption(report: UniversalCadPipelineResult): { yardsPerPc: number; metresPerPc: number; kgPerPc: number } {
  return {
    yardsPerPc: Number(report.consumptionByFabric.reduce((s, c) => s + c.netYardsPerPc, 0).toFixed(4)),
    metresPerPc: Number(report.consumptionByFabric.reduce((s, c) => s + c.netMetresPerPc, 0).toFixed(4)),
    kgPerPc: report.totals.netKgPerPc,
  };
}

/** Length consumption of the main fabric, with the other fabrics kept separate. */
export function reportMainFabric(report: UniversalCadPipelineResult) {
  return splitMainFabric(report.consumptionByFabric.map((c) => ({ ...c, role: c.fabricRole })));
}

/** Recalculates a finished report at another wastage. The patterns and markers do not change. */
export function applyReportWastage(report: UniversalCadPipelineResult, pct: number): UniversalCadPipelineResult {
  const fabrics = report.fabrics.map((f) => withFabricWastage(f, pct));
  const orderQuantity = report.styleMeta.orderQuantity;
  const withStep = (detail: string) => report.pipelineSteps.map((s) => (s.step === 11 ? { ...s, detail } : s));

  if (report.sweaterYarnSummary) {
    const sweaterYarnSummary = calculateSweaterYarnConsumption({
      template: findTemplateById(report.styleMeta.templateId),
      basePiecesMm: report.gradedPatternsBySize[report.measurementExtraction.baseSize] ?? [],
      fabric: fabrics[0],
      orderQuantity,
    });
    return { ...report, fabrics, sweaterYarnSummary, totals: yarnTotals(sweaterYarnSummary), pipelineSteps: withStep(yarnStepDetail(sweaterYarnSummary)) };
  }

  const consumptionByFabric = fabrics.map((fabric) => {
    const marker = report.markersByFabric.find((m) => m.fabricGroupId === fabric.id);
    if (!marker) throw new Error(`No marker found for ${fabric.fabrication}. Recalculate the report.`);
    return calculateFabricGroupConsumption({ fabric, marker, orderQuantity });
  });
  const shell = report.fabrics.find((f) => f.role === 'Shell' && f.priceUnit !== 'set') ?? report.fabrics.find((f) => f.priceUnit !== 'set');
  const ratio = shell ? (1 + pct / 100) / (1 + totalFabricWastagePct(shell) / 100) : 1;
  const totals = fabricTotals(consumptionByFabric);
  return {
    ...report,
    fabrics,
    consumptionByFabric,
    widthComparisonForShell: report.widthComparisonForShell.map((o) => ({
      ...o,
      grossKgPerPc: Number((o.grossKgPerPc * ratio).toFixed(4)),
      grossYardsPerPc: Number((o.grossYardsPerPc * ratio).toFixed(4)),
      costPerPcUSD: Number((o.costPerPcUSD * ratio).toFixed(3)),
      totalOrderCostUSD: Number((o.totalOrderCostUSD * ratio).toFixed(2)),
    })),
    totals,
    pipelineSteps: withStep(fabricStepDetail(totals)),
  };
}
