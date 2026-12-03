import React, { useState } from 'react';
import { Cpu, CheckCircle2, TrendingUp, DollarSign, Sliders, ArrowRight, Sparkles, ShieldCheck, RefreshCw } from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';
import { FabricWidthOptimizer, OptimizationSummary } from '../../services/fabricWidthOptimizer';
import { PatternGradingEngine, GarmentSize } from '../../services/patternGradingEngine';

export const AiFabricWidthRecommendation: React.FC = () => {
  const [orderQty, setOrderQty] = useState<number>(24000);
  const [gsm, setGsm] = useState<number>(240);
  const [fabricPricePerKg, setFabricPricePerKg] = useState<number>(8.5);
  const [layDirection, setLayDirection] = useState<'One-Way (Nap / Directional)' | 'Two-Way (Interlocking / 180°)'>('Two-Way (Interlocking / 180°)');
  const [bundleRatio] = useState<Record<GarmentSize, number>>({
    XS: 1,
    S: 2,
    M: 3,
    L: 3,
    XL: 2,
    XXL: 1,
  });

  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);

  // Run real optimization
  const gradedSets = PatternGradingEngine.generateAllGradedSizes();
  const summary: OptimizationSummary = FabricWidthOptimizer.evaluateAllWidths(
    gradedSets,
    bundleRatio,
    gsm,
    orderQty,
    fabricPricePerKg,
    layDirection
  );

  const bestOption = summary.options.find((o) => o.isLowestCost) || summary.options[0];

  const handleApplyWidth = (widthInches: number) => {
    setAppliedNotice(`Recommended ${widthInches}" fabric roll width applied to Fabric Consumption & Purchase Booking!`);
    setTimeout(() => setAppliedNotice(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">AI Fabric Roll Width Optimization</h2>
            <DemoBadge label="SAVINGS OPTIMIZER" />
          </div>
          <p className="text-xs text-slate-500">
            Compare actual 2D CAD marker nesting yields across 5 standard mill widths to maximize cuttable efficiency and reduce booking cost.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={layDirection}
            onChange={(e) => setLayDirection(e.target.value as any)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none"
          >
            <option value="Two-Way (Interlocking / 180°)">Two-Way Lay (Symmetrical Interlocking)</option>
            <option value="One-Way (Nap / Directional)">One-Way Lay (Directional Nap / Velour)</option>
          </select>
        </div>
      </div>

      {appliedNotice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>{appliedNotice}</span>
          </div>
          <button onClick={() => setAppliedNotice(null)} className="text-emerald-700 font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Recommended Width ROI Hero Card */}
      <div className="rounded-xl border border-teal-200 bg-gradient-to-r from-teal-500/10 via-teal-500/5 to-white p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="rounded bg-teal-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                Optimal Mill Specification
              </span>
              <span className="text-xs font-semibold text-slate-700">Procure {summary.recommendedWidthInches}&quot; Fabric Roll</span>
            </div>
            <h3 className="text-2xl font-bold text-slate-900">
              Save ${summary.potentialSavingsUSD.toLocaleString()} USD in Raw Material
            </h3>
            <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
              {summary.rationale}
            </p>
          </div>

          <div className="flex sm:flex-col items-center justify-center gap-2">
            <div className="rounded-xl border border-teal-200 bg-white p-4 text-center shrink-0 shadow-xs w-36">
              <span className="text-[10px] text-slate-500 block uppercase font-medium">Efficiency Gain</span>
              <span className="text-2xl font-bold font-mono text-teal-700">+{summary.efficiencyGainPct}%</span>
              <span className="text-[11px] text-slate-500 block mt-0.5">Yield Lift</span>
            </div>

            <button
              onClick={() => handleApplyWidth(summary.recommendedWidthInches)}
              className="rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 shadow-xs whitespace-nowrap"
            >
              Apply {summary.recommendedWidthInches}&quot; Width
            </button>
          </div>
        </div>
      </div>

      {/* Parameter Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs text-xs">
        <div>
          <div className="flex justify-between font-semibold text-slate-700 mb-1">
            <span>Order Volume: {orderQty.toLocaleString()} pcs</span>
          </div>
          <input
            type="range"
            min="5000"
            max="60000"
            step="1000"
            value={orderQty}
            onChange={(e) => setOrderQty(parseInt(e.target.value))}
            className="w-full accent-teal-600"
          />
        </div>
        <div>
          <div className="flex justify-between font-semibold text-slate-700 mb-1">
            <span>Fabric GSM: {gsm} g/m²</span>
          </div>
          <input
            type="range"
            min="140"
            max="380"
            step="10"
            value={gsm}
            onChange={(e) => setGsm(parseInt(e.target.value))}
            className="w-full accent-teal-600"
          />
        </div>
        <div>
          <div className="flex justify-between font-semibold text-slate-700 mb-1">
            <span>Fabric Yarn Price: ${fabricPricePerKg.toFixed(2)} / kg</span>
          </div>
          <input
            type="range"
            min="4.0"
            max="16.0"
            step="0.25"
            value={fabricPricePerKg}
            onChange={(e) => setFabricPricePerKg(parseFloat(e.target.value))}
            className="w-full accent-teal-600"
          />
        </div>
      </div>

      {/* Width Comparison Matrix Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Real 2D Nesting & Consumption Comparison Across Roll Widths
          </h3>
          <span className="text-[11px] font-mono text-slate-500">Based on 12-pc Size Ratio XS:1, S:2, M:3, L:3, XL:2, XXL:1</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/70 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Roll Width</th>
                <th className="px-4 py-3 font-semibold">Cuttable Width</th>
                <th className="px-4 py-3 font-semibold">Marker Length</th>
                <th className="px-4 py-3 font-semibold text-center">Nesting Efficiency</th>
                <th className="px-4 py-3 font-semibold text-right">Consumption (Kg/pc)</th>
                <th className="px-4 py-3 font-semibold text-right">Total Booking (Kg)</th>
                <th className="px-4 py-3 font-semibold text-right">Total Order Cost (USD)</th>
                <th className="px-4 py-3 font-semibold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.options.map((opt) => (
                <tr
                  key={opt.rollWidthInches}
                  className={`hover:bg-slate-50 transition-colors ${
                    opt.isLowestCost ? 'bg-teal-50/50 font-medium' : ''
                  }`}
                >
                  <td className="px-4 py-3.5 font-mono font-bold text-slate-900">
                    <div className="flex items-center gap-2">
                      <span>{opt.rollWidthInches}&quot;</span>
                      {opt.isLowestCost && (
                        <span className="rounded bg-teal-600 text-white text-[9px] font-bold px-1.5 py-0.5">
                          BEST ROI
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-slate-700">{opt.usableWidthInches}&quot;</td>
                  <td className="px-4 py-3.5 font-mono text-slate-700">{opt.marker.markerLengthMeters}m</td>
                  <td className="px-4 py-3.5 text-center">
                    <span
                      className={`inline-block font-mono font-bold px-2 py-0.5 rounded text-xs ${
                        opt.efficiencyScore >= 90
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {opt.efficiencyScore}%
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-slate-900">
                    {opt.consumption.grossFabricKgPerGarment.toFixed(4)} kg
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900">
                    {opt.consumption.totalGrossOrderKg.toLocaleString()} kg
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900">
                    <div className="flex flex-col items-end">
                      <span>${opt.totalFabricCostUSD.toLocaleString()}</span>
                      {opt.savingsVsHighestUSD > 0 && (
                        <span className="text-[10px] text-emerald-600 font-semibold">
                          -${opt.savingsVsHighestUSD.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <button
                      onClick={() => handleApplyWidth(opt.rollWidthInches)}
                      className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-400"
                    >
                      Select Width
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
