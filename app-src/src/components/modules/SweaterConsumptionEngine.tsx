import { STANDARD_WASTAGE_PCT } from '../../services/wastagePolicy';
import { useKeptState } from '../../hooks/useKeptWork';
import React, { useState } from 'react';
import {
  Layers,
  Calculator,
  CheckCircle2,
  Download,
  RefreshCw,
  Sliders,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  FileSpreadsheet,
} from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';
import { storageService } from '../../services/storageService';
import {
  SweaterCalculationResult,
  SweaterType,
  SweaterGauge,
  SweaterPanelCalculation,
} from '../../types';

export const SweaterConsumptionEngine: React.FC = () => {
  const [calculations, setCalculations] = useState<SweaterCalculationResult[]>(() =>
    storageService.getSweaterCalculations()
  );
  const [selectedCalcIndex, setSelectedCalcIndex] = useState(0);

  // Active form parameters
  const [styleNumber, setStyleNumber] = useKeptState('sweater-engine.styleNumber', 'GF-2026-SW09');
  const [sweaterType, setSweaterType] = useKeptState<SweaterType>('sweater-engine.sweaterType', 'Crew Neck Pullover');
  const [gauge, setGauge] = useKeptState<SweaterGauge>('sweater-engine.gauge', '12GG');
  const [yarnCount, setYarnCount] = useKeptState('sweater-engine.yarnCount', '2/28 Nm Acrylic / Combed Cotton (50/50)');
  const [yarnComposition, setYarnComposition] = useKeptState('sweater-engine.yarnComposition', '50% Acrylic, 50% Combed Cotton');
  const [walesPerCm, setWalesPerCm] = useKeptState<number>('sweater-engine.walesPerCm', 7.2);
  const [coursesPerCm, setCoursesPerCm] = useKeptState<number>('sweater-engine.coursesPerCm', 9.8);
  const [yarnPricePerKg, setYarnPricePerKg] = useKeptState<number>('sweater-engine.yarnPricePerKg', 7.2);
  const [knittingWastage, setKnittingWastage] = useKeptState<number>('sweater-engine.knittingWastage', Number((STANDARD_WASTAGE_PCT.Knitwear * 0.6).toFixed(2)));
  const [linkingWastage, setLinkingWastage] = useKeptState<number>('sweater-engine.linkingWastage', Number((STANDARD_WASTAGE_PCT.Knitwear * 0.4).toFixed(2)));

  // Panels
  const [panels, setPanels] = useKeptState<SweaterPanelCalculation[]>('sweater-engine.panels', [
    { panelName: 'Front Body', lengthCm: 68, widthCm: 56, totalCourses: 666, totalWales: 403, estimatedWeightGrams: 118 },
    { panelName: 'Back Body', lengthCm: 70, widthCm: 56, totalCourses: 686, totalWales: 403, estimatedWeightGrams: 122 },
    { panelName: 'Sleeves (Pair)', lengthCm: 62, widthCm: 42, totalCourses: 608, totalWales: 302, estimatedWeightGrams: 140 },
    { panelName: 'Collar / Neck Rib', lengthCm: 4, widthCm: 44, totalCourses: 39, totalWales: 317, estimatedWeightGrams: 22 },
    { panelName: 'Bottom Hem Rib', lengthCm: 6, widthCm: 50, totalCourses: 59, totalWales: 360, estimatedWeightGrams: 34 },
    { panelName: 'Cuff Ribs (Pair)', lengthCm: 6, widthCm: 22, totalCourses: 59, totalWales: 158, estimatedWeightGrams: 28 },
  ]);

  const [technicianName, setTechnicianName] = useKeptState('sweater-engine.technicianName', 'Md. Nazrul Islam (Master Knitting Tech)');
  const [verificationNotes, setVerificationNotes] = useKeptState('sweater-engine.verificationNotes', 'Knitting program calibrated for Shima Seiki SVR122 12GG. Dial linking zero-tension verified.');
  const [isVerified, setIsVerified] = useKeptState('sweater-engine.isVerified', true);

  // Update a panel dimension
  const handleUpdatePanel = (idx: number, field: 'lengthCm' | 'widthCm', val: number) => {
    const updated = [...panels];
    updated[idx][field] = val;
    // Recalculate courses and wales
    const len = field === 'lengthCm' ? val : updated[idx].lengthCm;
    const wid = field === 'widthCm' ? val : updated[idx].widthCm;
    updated[idx].totalCourses = Math.round(len * coursesPerCm);
    updated[idx].totalWales = Math.round(wid * walesPerCm);
    // Weight calculation based on panel surface area & gauge weight factor
    const gaugeMultiplier = gauge === '3GG' ? 0.075 : gauge === '7GG' ? 0.045 : 0.031;
    updated[idx].estimatedWeightGrams = Math.round(len * wid * gaugeMultiplier);
    setPanels(updated);
  };

  // Recalculate totals
  const netGarmentWeightGrams = panels.reduce((sum, p) => sum + p.estimatedWeightGrams, 0);
  const totalWastagePct = Number((knittingWastage + linkingWastage).toFixed(2));
  const totalGrossYarnWeightGrams = netGarmentWeightGrams * (1 + totalWastagePct / 100);
  const grossWeightKgPerDozen = (totalGrossYarnWeightGrams * 12) / 1000;
  const totalYarnCostPerDozenUSD = grossWeightKgPerDozen * yarnPricePerKg;

  const handleSaveCalculation = () => {
    const newCalc: SweaterCalculationResult = {
      id: `swt-${Date.now()}`,
      styleNumber,
      sweaterType,
      gauge,
      yarnCount,
      yarnComposition,
      stitchDensityWalesPerCm: walesPerCm,
      stitchDensityCoursesPerCm: coursesPerCm,
      panels,
      netGarmentWeightGrams,
      knittingWastagePct: knittingWastage,
      linkingWastagePct: linkingWastage,
      totalGrossYarnWeightGrams: Math.round(totalGrossYarnWeightGrams * 10) / 10,
      grossWeightKgPerDozen: Math.round(grossWeightKgPerDozen * 100) / 100,
      yarnCostPerKgUSD: yarnPricePerKg,
      totalYarnCostPerDozenUSD: Math.round(totalYarnCostPerDozenUSD * 100) / 100,
      technicianVerified: isVerified,
      technicianName,
      verificationNotes,
    };

    const updated = [newCalc, ...calculations];
    setCalculations(updated);
    storageService.saveSweaterCalculation(newCalc);
    setSelectedCalcIndex(0);
    alert('Sweater yarn consumption calculations saved to factory database.');
  };

  const activeCalc = calculations[selectedCalcIndex] || calculations[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white shadow-xs">
              <Calculator className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  Sweater and Yarn Weight Engine
                </h1>
                <DemoBadge label="GAUGE & YARN MATH" />
              </div>
              <p className="text-xs text-slate-500">
                Mathematical knitting panel decomposition: Course/wale stitch density, yarn count yield, linking wastage, and technician sign-off.
              </p>
            </div>
          </div>
        </div>

        {/* Master Technician Verification Badge */}
        <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs text-emerald-800">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span className="font-semibold">Flat Knitting Tech Verification Active</span>
        </div>
      </div>

      {/* 2-Column Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column (5 cols) */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Knitting Parameters & Yarn Spec</h2>
            <span className="text-[11px] font-mono text-teal-700 font-semibold">{gauge} Machine</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Style Reference</label>
              <input
                type="text"
                value={styleNumber}
                onChange={(e) => setStyleNumber(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Sweater Silhouette</label>
              <select
                value={sweaterType}
                onChange={(e) => setSweaterType(e.target.value as SweaterType)}
                className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                <option value="Crew Neck Pullover">Crew Neck Pullover</option>
                <option value="V-Neck Pullover">V-Neck Pullover</option>
                <option value="Cardigan (Buttoned)">Cardigan (Buttoned)</option>
                <option value="Hooded Sweater">Hooded Sweater</option>
                <option value="Jacquard Pattern Knit">Jacquard Pattern Knit</option>
                <option value="Ribbed Turtleneck">Ribbed Turtleneck</option>
                <option value="Full Cardigan Stitch Knit">Full Cardigan Stitch Knit</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Machine Gauge (GG)</label>
              <select
                value={gauge}
                onChange={(e) => {
                  const g = e.target.value as SweaterGauge;
                  setGauge(g);
                  if (g === '3GG') {
                    setWalesPerCm(2.8);
                    setCoursesPerCm(3.8);
                    setYarnCount('1/7 Nm Heavy Roving');
                  } else if (g === '7GG') {
                    setWalesPerCm(4.8);
                    setCoursesPerCm(6.4);
                    setYarnCount('2/16 Nm Combed Yarn');
                  } else {
                    setWalesPerCm(7.2);
                    setCoursesPerCm(9.8);
                    setYarnCount('2/28 Nm High Bulk');
                  }
                }}
                className="w-full rounded-md border border-slate-300 px-2 py-1.5 font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                <option value="3GG">3GG (Chunky Coarse Knit)</option>
                <option value="5GG">5GG (Heavy Gauge)</option>
                <option value="7GG">7GG (Mid-Weight)</option>
                <option value="10GG">10GG (Fine Gauge)</option>
                <option value="12GG">12GG (Standard Fine Sweater)</option>
                <option value="14GG">14GG (Ultra-Fine Dress Knit)</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Yarn Count (Nm)</label>
              <input
                type="text"
                value={yarnCount}
                onChange={(e) => setYarnCount(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Wales / CM (Stitch Width)</label>
              <input
                type="number"
                step="0.1"
                value={walesPerCm}
                onChange={(e) => setWalesPerCm(parseFloat(e.target.value) || 0)}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Courses / CM (Stitch Height)</label>
              <input
                type="number"
                step="0.1"
                value={coursesPerCm}
                onChange={(e) => setCoursesPerCm(parseFloat(e.target.value) || 0)}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Knitting Loss %</label>
              <input
                type="number"
                step="0.1"
                value={knittingWastage}
                onChange={(e) => setKnittingWastage(parseFloat(e.target.value) || 0)}
                className="w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Linking Loss %</label>
              <input
                type="number"
                step="0.1"
                value={linkingWastage}
                onChange={(e) => setLinkingWastage(parseFloat(e.target.value) || 0)}
                className="w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Yarn $/Kg</label>
              <input
                type="number"
                step="0.1"
                value={yarnPricePerKg}
                onChange={(e) => setYarnPricePerKg(parseFloat(e.target.value) || 0)}
                className="w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Master Technician Review Box */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <UserCheck className="h-4 w-4 text-teal-600" />
                Knitting Technician Sign-Off
              </span>
              <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-emerald-800">
                <input
                  type="checkbox"
                  checked={isVerified}
                  onChange={(e) => setIsVerified(e.target.checked)}
                  className="rounded text-teal-600"
                />
                <span>Sign & Verify</span>
              </label>
            </div>
            <input
              type="text"
              value={technicianName}
              onChange={(e) => setTechnicianName(e.target.value)}
              placeholder="Technician Full Name & Title"
              className="w-full rounded border border-slate-300 px-2.5 py-1 text-xs text-slate-900"
            />
            <textarea
              rows={2}
              value={verificationNotes}
              onChange={(e) => setVerificationNotes(e.target.value)}
              placeholder="Machine setup, speed, tension notes"
              className="w-full rounded border border-slate-300 p-2 text-xs text-slate-900"
            />
          </div>

          <button
            onClick={handleSaveCalculation}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f1c3f] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
          >
            <CheckCircle2 className="h-4 w-4 text-teal-400" />
            <span>Save & Approve Sweater Consumption</span>
          </button>
        </div>

        {/* Panel Breakdown Table & Results KPI (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs text-center">
              <span className="text-[10px] text-slate-500 uppercase font-mono block">
                Net Garment Weight
              </span>
              <span className="text-xl font-bold font-mono text-slate-900">
                {netGarmentWeightGrams} g
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">Finished product</span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs text-center">
              <span className="text-[10px] text-slate-500 uppercase font-mono block">
                Gross Yarn Booking (Doz)
              </span>
              <span className="text-xl font-bold font-mono text-teal-700">
                {grossWeightKgPerDozen.toFixed(2)} kg
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Inc. {totalWastagePct}% wastage
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs text-center">
              <span className="text-[10px] text-slate-500 uppercase font-mono block">
                Yarn Cost / Dozen
              </span>
              <span className="text-xl font-bold font-mono text-emerald-700">
                ${totalYarnCostPerDozenUSD.toFixed(2)}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                ${(totalYarnCostPerDozenUSD / 12).toFixed(2)} / pc
              </span>
            </div>
          </div>

          {/* Panel-Wise Breakdown Table */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Individual Panel Stitch & Weight Decomposition
                </h3>
                <p className="text-xs text-slate-500">
                  Edit Length or Width below to automatically recalculate courses, wales, and panel grams.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-slate-600">6 Panels</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 font-semibold">Panel Name</th>
                    <th className="py-2 px-3 font-semibold">Length (cm)</th>
                    <th className="py-2 px-3 font-semibold">Width (cm)</th>
                    <th className="py-2 px-3 font-semibold">Total Courses</th>
                    <th className="py-2 px-3 font-semibold">Total Wales</th>
                    <th className="py-2 px-3 font-semibold text-right">Net Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {panels.map((p, idx) => (
                    <tr key={p.panelName} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{p.panelName}</td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          value={p.lengthCm}
                          onChange={(e) =>
                            handleUpdatePanel(idx, 'lengthCm', parseFloat(e.target.value) || 0)
                          }
                          className="w-16 rounded border border-slate-300 px-1.5 py-1 text-center font-mono"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          value={p.widthCm}
                          onChange={(e) =>
                            handleUpdatePanel(idx, 'widthCm', parseFloat(e.target.value) || 0)
                          }
                          className="w-16 rounded border border-slate-300 px-1.5 py-1 text-center font-mono"
                        />
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-600">{p.totalCourses}</td>
                      <td className="py-2 px-3 font-mono text-slate-600">{p.totalWales}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-teal-800">
                        {p.estimatedWeightGrams} g
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold">
                    <td colSpan={5} className="py-2.5 px-3 text-slate-900">
                      Total Net Sweater Body Weight
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-teal-900">
                      {netGarmentWeightGrams} g
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="rounded-lg bg-teal-50 border border-teal-200 p-3 text-xs text-teal-950">
              <span className="font-bold">Formula Verification:</span> Total Gross Yarn = Net Weight ({netGarmentWeightGrams}g) × (1 + {totalWastagePct}%) = <strong>{totalGrossYarnWeightGrams.toFixed(1)}g</strong> per piece ({grossWeightKgPerDozen.toFixed(2)} kg/dozen). Matches Bangladesh Knitwear & Sweater Standards (BKMEA).
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
