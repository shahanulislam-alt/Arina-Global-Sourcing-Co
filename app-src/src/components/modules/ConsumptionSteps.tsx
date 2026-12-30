import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { UniversalCadPipelineResult } from '../../services/cad/universalCadTypes';
import { reportNetConsumption } from '../../services/cad/reportWastage';
import type { WastageCategory } from '../../services/wastagePolicy';
import { WastagePanel } from '../common/WastagePanel';

/** Marker consumption without wastage → wastage % by product → final consumption for costing. */
export const ConsumptionSteps: React.FC<{
  report: UniversalCadPipelineResult;
  category: WastageCategory;
  pct: number | null;
  outdated: boolean;
  unsaved: boolean;
  onChange: (category: WastageCategory, pct: number) => void;
  onSave: () => void;
  onRecalculate: () => void;
}> = ({ report, category, pct, outdated, unsaved, onChange, onSave, onRecalculate }) => {
  const net = reportNetConsumption(report);
  const t = report.totals;
  // Cut fabric bought by length is shown in yards first; knits and yarn in kg first.
  const main = report.fabrics.find((f) => f.role === 'Shell') ?? report.fabrics[0];
  const byLength = !report.sweaterYarnSummary && (main?.priceUnit === 'yard' || main?.priceUnit === 'metre');
  const hasLength = net.yardsPerPc > 0;
  const added = byLength ? `${(t.grossYardsPerPc - net.yardsPerPc).toFixed(4)} yds` : `${(t.grossKgPerPc - net.kgPerPc).toFixed(4)} kg`;
  const line = (yards: number, metres: number, kg: number) =>
    byLength ? `${metres} m/pc · ${kg} kg/pc` : hasLength ? `${yards} yds/pc · ${metres} m/pc` : `${(kg * 1000).toFixed(1)} g/pc`;

  return (
    <section aria-label="Fabric consumption for costing" className="rounded-xl border-2 border-teal-600 bg-white p-4 space-y-3">
      <h3 className="text-sm font-bold text-slate-900">Fabric consumption for costing</h3>
      {outdated && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          <span className="font-semibold">These are old figures. Recalculate first; then set the wastage.</span>
          <button type="button" onClick={onRecalculate} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 font-bold text-white hover:bg-amber-800">
            <RefreshCw className="h-3.5 w-3.5" /> Recalculate now
          </button>
        </div>
      )}
      <div className="grid gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <span className="block text-xs font-bold text-slate-700">1. Without wastage</span>
          <strong data-testid="net-consumption" className="block font-mono text-xl text-slate-900">{byLength ? `${net.yardsPerPc} yds` : `${net.kgPerPc} kg`}</strong>
          <span className="block text-xs text-slate-600">per piece · {byLength ? `${(net.yardsPerPc * 12).toFixed(3)} yds/dzn` : `${t.netKgPerDzn} kg/dzn`}</span>
          <span className="block text-xs text-slate-600">{line(net.yardsPerPc, net.metresPerPc, net.kgPerPc)}</span>
        </div>
        <div className="lg:col-span-2">
          <span className="mb-1 block text-xs font-bold text-slate-700">2. Add wastage</span>
          <WastagePanel category={category} pct={pct} disabled={outdated} onChange={onChange}
            note={pct === null ? 'Fabrics use different rates. Choose a category or enter one rate for all.' : `Wastage adds ${added} per piece.`} />
        </div>
        <div className="rounded-lg border border-teal-700 bg-teal-700 p-3 text-white">
          <span className="block text-xs font-bold">3. Final consumption</span>
          <strong data-testid="final-consumption" className="block font-mono text-xl">{byLength ? `${t.grossYardsPerPc} yds` : `${t.grossKgPerPc} kg`}</strong>
          <span className="block text-xs">per piece · {byLength ? `${t.grossYardsPerDzn} yds/dzn` : `${t.grossKgPerDzn} kg/dzn`}</span>
          <span className="block text-xs">{line(t.grossYardsPerPc, t.grossMetresPerPc, t.grossKgPerPc)}</span>
        </div>
      </div>
      {unsaved && (
        <p className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
          Wastage changed. It is saved automatically when you open FOB costing.
          <button type="button" onClick={onSave} className="rounded-lg border border-teal-700 px-3 py-1 font-bold text-teal-800 hover:bg-teal-50">Save now</button>
        </p>
      )}
    </section>
  );
};
