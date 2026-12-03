// Fabric Width Optimization Service
// Compares real nesting efficiency, consumption, and financial booking cost across multiple roll widths

import { GradedSetResult, GarmentSize } from './patternGradingEngine';
import { MarkerNestingEngine, MarkerNestingResult } from './markerNestingEngine';
import { ConsumptionCalculator, ConsumptionResult } from './consumptionFormulas';

export interface WidthOptionEvaluation {
  rollWidthInches: number;
  usableWidthInches: number;
  usableWidthMeters: number;
  marker: MarkerNestingResult;
  consumption: ConsumptionResult;
  totalFabricCostUSD: number;
  costPerGarmentUSD: number;
  efficiencyScore: number;
  isFeasible: boolean;
  unfeasibleReason?: string;
  isLowestCost: boolean;
  isHighestEfficiency: boolean;
  savingsVsHighestUSD: number;
}

export interface OptimizationSummary {
  recommendedWidthInches: number;
  recommendedUsableWidthInches: number;
  recommendedConsumptionKgPerPc: number;
  recommendedFabricCostUSD: number;
  potentialSavingsUSD: number;
  efficiencyGainPct: number;
  options: WidthOptionEvaluation[];
  rationale: string;
}

export class FabricWidthOptimizer {
  public static readonly TEST_WIDTHS = [54, 58, 60, 64, 68];

  public static evaluateAllWidths(
    gradedSets: Record<GarmentSize, GradedSetResult>,
    bundleRatio: Record<GarmentSize, number>,
    gsm: number,
    orderQuantity: number,
    fabricPricePerKgUSD: number = 8.5,
    layDirection: 'One-Way (Nap / Directional)' | 'Two-Way (Interlocking / 180°)' = 'Two-Way (Interlocking / 180°)'
  ): OptimizationSummary {
    const results: WidthOptionEvaluation[] = [];

    this.TEST_WIDTHS.forEach((rollWidth) => {
      const marker = MarkerNestingEngine.runNesting(gradedSets, {
        fabricRollWidthInches: rollWidth,
        selvedgeAllowanceInches: 1.0,
        layDirection,
        bladeClearanceCm: 0.5,
        endLossAllowanceCm: 2.5,
        bundleRatio,
      });

      const isFeasible = marker.unplacedPieces.length === 0;
      const consumption = ConsumptionCalculator.calculate({
        markerLengthMeters: marker.markerLengthMeters,
        garmentsPerMarker: marker.totalGarmentsInMarker,
        usableWidthMeters: marker.usableWidthMeters,
        gsm,
        orderQuantity,
      });

      const totalFabricCostUSD = Math.round(consumption.totalGrossOrderKg * fabricPricePerKgUSD * 100) / 100;
      const costPerGarmentUSD = Math.round((totalFabricCostUSD / Math.max(1, orderQuantity)) * 100) / 100;

      results.push({
        rollWidthInches: rollWidth,
        usableWidthInches: marker.usableWidthInches,
        usableWidthMeters: marker.usableWidthMeters,
        marker,
        consumption,
        totalFabricCostUSD,
        costPerGarmentUSD,
        efficiencyScore: marker.markerEfficiencyPct,
        isFeasible,
        unfeasibleReason: isFeasible ? undefined : marker.unplacedPieces.map((p) => p.reason).join('; '),
        isLowestCost: false,
        isHighestEfficiency: false,
        savingsVsHighestUSD: 0,
      });
    });

    // Find lowest cost feasible option
    const feasibleOptions = results.filter((r) => r.isFeasible);
    let minCost = Infinity;
    let maxCost = 0;
    let maxEff = 0;
    let bestOption = feasibleOptions[0] || results[0];

    feasibleOptions.forEach((opt) => {
      if (opt.totalFabricCostUSD < minCost) {
        minCost = opt.totalFabricCostUSD;
        bestOption = opt;
      }
      if (opt.totalFabricCostUSD > maxCost) {
        maxCost = opt.totalFabricCostUSD;
      }
      if (opt.efficiencyScore > maxEff) {
        maxEff = opt.efficiencyScore;
      }
    });

    // Tag flags
    results.forEach((opt) => {
      if (opt.rollWidthInches === bestOption.rollWidthInches) {
        opt.isLowestCost = true;
      }
      if (opt.efficiencyScore === maxEff) {
        opt.isHighestEfficiency = true;
      }
      opt.savingsVsHighestUSD = Math.max(0, Math.round((maxCost - opt.totalFabricCostUSD) * 100) / 100);
    });

    const potentialSavings = Math.max(0, Math.round((maxCost - minCost) * 100) / 100);
    const lowestEff = Math.min(...feasibleOptions.map((o) => o.efficiencyScore));
    const efficiencyGain = Math.round((maxEff - lowestEff) * 10) / 10;

    return {
      recommendedWidthInches: bestOption.rollWidthInches,
      recommendedUsableWidthInches: bestOption.usableWidthInches,
      recommendedConsumptionKgPerPc: bestOption.consumption.grossFabricKgPerGarment,
      recommendedFabricCostUSD: bestOption.totalFabricCostUSD,
      potentialSavingsUSD: potentialSavings,
      efficiencyGainPct: efficiencyGain,
      options: results,
      rationale: `Roll width ${bestOption.rollWidthInches}" (${bestOption.usableWidthInches}" cuttable) produces the lowest fabric booking cost ($${bestOption.totalFabricCostUSD.toLocaleString()} vs $${maxCost.toLocaleString()}) yielding $${potentialSavings.toLocaleString()} in raw material savings for ${orderQuantity.toLocaleString()} pcs at ${bestOption.marker.markerEfficiencyPct}% marker efficiency.`,
    };
  }
}
