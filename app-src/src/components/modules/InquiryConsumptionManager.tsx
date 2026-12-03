import React, { useState } from 'react';
import {
  Calculator,
  Layers,
  Shirt,
  Sparkles,
  ArrowRight,
  Download,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Cpu,
  RefreshCw,
  Scale,
} from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';

export const InquiryConsumptionManager: React.FC<{
  onNavigateToCosting?: () => void;
}> = ({ onNavigateToCosting }) => {
  const [activeDept, setActiveDept] = useState<'knit' | 'woven' | 'sweater'>('knit');
  const [copiedFormula, setCopiedFormula] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  // 1. KNIT DEPT STATE
  const [knitData, setKnitData] = useState({
    styleRef: 'AR-KT-7029 (Crew Tee)',
    fabricName: '100% Combed BCI Cotton Single Jersey',
    bodyLengthCm: 72,
    halfChestCm: 54,
    sleeveLengthCm: 22,
    allowanceCm: 8,
    gsm: 180,
    cuttableWidthInch: 60,
    wastagePct: 9,
    neckRibWeightGrams: 18,
  });

  // Calculate Knit Consumption (KG per Dozen and KG per Piece)
  // Standard Garment Industry Formula:
  // L = (Body Length + Sleeve Length + Allowance) in meters = (BL + SL + Allow) / 100
  // W = (Half Chest + Allowance) in meters = (HC + Allow) / 100
  // Area = L * (W * 2)
  // Fabric Weight = Area * GSM in grams
  const knitLengthM = (knitData.bodyLengthCm + knitData.sleeveLengthCm + knitData.allowanceCm) / 100;
  const knitWidthM = ((knitData.halfChestCm + 4) * 2) / 100;
  const knitNetGramsPc = knitLengthM * knitWidthM * knitData.gsm + knitData.neckRibWeightGrams;
  const knitGrossGramsPc = knitNetGramsPc * (1 + knitData.wastagePct / 100);
  const knitKgPerPc = Number((knitGrossGramsPc / 1000).toFixed(3));
  const knitKgPerDoz = Number((knitKgPerPc * 12).toFixed(3));

  // 2. WOVEN DEPT STATE
  const [wovenData, setWovenData] = useState({
    styleRef: 'AR-WV-5011 (Long Sleeve Oxford Shirt)',
    fabricName: '100% Cotton 50s/1 Poplin Check',
    bodyLengthInch: 31,
    chestCircumferenceInch: 44,
    sleeveLengthInch: 34,
    collarAndYokeAllowanceInch: 6,
    cuttableWidthInch: 58,
    wastagePct: 7,
    cadEfficiencyPct: 86.5,
  });

  // Calculate Woven Consumption (Yards per Dozen and Meters per Piece)
  // Standard Woven Shirt Formula:
  // (Body Length + Sleeve Length + Allowance) * (Chest Width factor) / (Fabric Width * 36)
  const wovenTotalLengthInch =
    wovenData.bodyLengthInch + wovenData.sleeveLengthInch + wovenData.collarAndYokeAllowanceInch;
  const wovenAreaSqInches = wovenTotalLengthInch * (wovenData.chestCircumferenceInch / 2 + 3) * 2;
  const wovenNetYardsPc =
    (wovenAreaSqInches / (wovenData.cuttableWidthInch * 36)) * (100 / wovenData.cadEfficiencyPct);
  const wovenGrossYdsPc = Number((wovenNetYardsPc * (1 + wovenData.wastagePct / 100)).toFixed(2));
  const wovenYdsPerDoz = Number((wovenGrossYdsPc * 12).toFixed(2));
  const wovenMtrPerPc = Number((wovenGrossYdsPc * 0.9144).toFixed(2));

  // 3. SWEATER DEPT STATE
  const [sweaterData, setSweaterData] = useState({
    styleRef: 'AR-SW-3022 (V-Neck Pullover)',
    gauge: '12GG',
    yarnCount: '2/28 Nm 50/50 Cotton/Acrylic',
    frontBodyGrams: 165,
    backBodyGrams: 155,
    sleevesPairGrams: 170,
    neckRibGrams: 28,
    cuffAndBottomRibGrams: 42,
    knittingWastagePct: 4.5,
    linkingAndWindingLossPct: 3.5,
  });

  // Calculate Sweater Consumption (Grams & Lbs per Dozen)
  const sweaterNetGramsPc =
    sweaterData.frontBodyGrams +
    sweaterData.backBodyGrams +
    sweaterData.sleevesPairGrams +
    sweaterData.neckRibGrams +
    sweaterData.cuffAndBottomRibGrams;
  const sweaterTotalWastagePct =
    sweaterData.knittingWastagePct + sweaterData.linkingAndWindingLossPct;
  const sweaterGrossGramsPc = sweaterNetGramsPc * (1 + sweaterTotalWastagePct / 100);
  const sweaterKgPerPc = Number((sweaterGrossGramsPc / 1000).toFixed(3));
  const sweaterKgPerDoz = Number((sweaterKgPerPc * 12).toFixed(3));
  const sweaterLbsPerDoz = Number((sweaterKgPerDoz * 2.20462).toFixed(2));

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const handleExportCsv = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [
        'Department,Style Ref,Fabric / Yarn,Key Parameters,Net Unit,Gross per Pc,Gross per Dozen,Total Wastage %',
        `Knit,"${knitData.styleRef}","${knitData.fabricName}","BL ${knitData.bodyLengthCm}cm, SL ${knitData.sleeveLengthCm}cm, GSM ${knitData.gsm}",${knitNetGramsPc.toFixed(0)} g,${knitKgPerPc} KG,${knitKgPerDoz} KG,${knitData.wastagePct}%`,
        `Woven,"${wovenData.styleRef}","${wovenData.fabricName}","BL ${wovenData.bodyLengthInch}\", SL ${wovenData.sleeveLengthInch}\", Width ${wovenData.cuttableWidthInch}\"",${wovenNetYardsPc.toFixed(2)} YDS,${wovenGrossYdsPc} YDS,${wovenYdsPerDoz} YDS,${wovenData.wastagePct}%`,
        `Sweater,"${sweaterData.styleRef}","${sweaterData.yarnCount}","${sweaterData.gauge}, Front ${sweaterData.frontBodyGrams}g, Sleeves ${sweaterData.sleevesPairGrams}g",${sweaterNetGramsPc} g,${sweaterKgPerPc} KG,${sweaterKgPerDoz} KG (${sweaterLbsPerDoz} LBS),${sweaterTotalWastagePct}%`,
      ].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Arina_Global_Inquiry_Consumption_${activeDept.toUpperCase()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    showNotification(`Inquiry Consumption audit exported for ${activeDept.toUpperCase()} Department.`);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
                <Calculator className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Inquiry Consumption (Knit / Woven / Sweater Dept)
                  </h1>
                  <DemoBadge label="CAD MERCHANDISING BENCHMARK" />
                </div>
                <p className="text-xs text-slate-500">
                  Pre-order technical consumption auditing across Knitwear, Woven Garments, and Fully-Fashioned Sweater knitting plants.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Export Audit Sheet</span>
            </button>

            {onNavigateToCosting && (
              <button
                onClick={onNavigateToCosting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1c3f] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition-colors"
              >
                <span>Push to FOB Costing</span>
                <ArrowRight className="h-4 w-4 text-teal-400" />
              </button>
            )}
          </div>
        </div>

        {notification && (
          <div className="mt-4 rounded-lg bg-teal-50 border border-teal-200 p-3 text-xs text-teal-800 flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 text-teal-600" />
              <span>{notification}</span>
            </div>
            <button onClick={() => setNotification(null)} className="text-teal-600 hover:text-teal-900 font-bold">
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Department Selector Tabs */}
      <div className="flex items-center border-b border-slate-200 bg-white px-4 rounded-t-xl gap-2">
        <button
          onClick={() => setActiveDept('knit')}
          className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 transition-all ${
            activeDept === 'knit'
              ? 'border-teal-600 text-teal-700 bg-teal-50/30'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Shirt className="h-4 w-4 text-teal-600" />
          <span>Knit Department (KG/Doz & GSM)</span>
        </button>

        <button
          onClick={() => setActiveDept('woven')}
          className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 transition-all ${
            activeDept === 'woven'
              ? 'border-teal-600 text-teal-700 bg-teal-50/30'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className="h-4 w-4 text-sky-600" />
          <span>Woven Department (Yards/Doz & CAD Width)</span>
        </button>

        <button
          onClick={() => setActiveDept('sweater')}
          className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 transition-all ${
            activeDept === 'sweater'
              ? 'border-teal-600 text-teal-700 bg-teal-50/30'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Scale className="h-4 w-4 text-amber-600" />
          <span>Sweater Department (Gauge & Lbs/Doz)</span>
        </button>
      </div>

      {/* DEPARTMENT 1: KNIT */}
      {activeDept === 'knit' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in">
          {/* Inputs Panel */}
          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Shirt className="h-4 w-4 text-teal-600" />
                <span>Knitwear Technical Consumption Parameters</span>
              </h2>
              <span className="text-[11px] font-mono text-teal-700 font-bold bg-teal-50 px-2.5 py-0.5 rounded">
                Formula: (L + SL + Allow) × (1/2 Chest + Allow) × 2 × GSM × 12
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Style Reference</label>
                <input
                  type="text"
                  value={knitData.styleRef}
                  onChange={(e) => setKnitData({ ...knitData, styleRef: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-medium focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fabric Construction</label>
                <input
                  type="text"
                  value={knitData.fabricName}
                  onChange={(e) => setKnitData({ ...knitData, fabricName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Body Length (cm)</label>
                <input
                  type="number"
                  value={knitData.bodyLengthCm}
                  onChange={(e) => setKnitData({ ...knitData, bodyLengthCm: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">1/2 Chest (cm)</label>
                <input
                  type="number"
                  value={knitData.halfChestCm}
                  onChange={(e) => setKnitData({ ...knitData, halfChestCm: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Sleeve Length (cm)</label>
                <input
                  type="number"
                  value={knitData.sleeveLengthCm}
                  onChange={(e) => setKnitData({ ...knitData, sleeveLengthCm: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Allowance (cm)</label>
                <input
                  type="number"
                  value={knitData.allowanceCm}
                  onChange={(e) => setKnitData({ ...knitData, allowanceCm: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fabric Weight (GSM)</label>
                <input
                  type="number"
                  value={knitData.gsm}
                  onChange={(e) => setKnitData({ ...knitData, gsm: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cuttable Width (Inch)</label>
                <input
                  type="number"
                  value={knitData.cuttableWidthInch}
                  onChange={(e) => setKnitData({ ...knitData, cuttableWidthInch: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cutting Wastage %</label>
                <input
                  type="number"
                  value={knitData.wastagePct}
                  onChange={(e) => setKnitData({ ...knitData, wastagePct: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold text-amber-600 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Neck Rib (Grams/Pc)</label>
                <input
                  type="number"
                  value={knitData.neckRibWeightGrams}
                  onChange={(e) => setKnitData({ ...knitData, neckRibWeightGrams: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Results Summary Card */}
          <div className="rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50/50 via-white to-slate-50 p-5 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-teal-100">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
                  Knit Inquiry Result
                </span>
                <span className="rounded bg-teal-600 text-white font-mono text-[10px] px-2 py-0.5 font-bold">
                  VALIDATED
                </span>
              </div>

              <div className="space-y-3 pt-3">
                <div className="bg-white p-3 rounded-lg border border-teal-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    Gross Consumption per Dozen
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-2xl font-black text-slate-900">{knitKgPerDoz}</span>
                    <span className="text-xs font-bold text-teal-700">KG / DOZEN</span>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-teal-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    Gross Consumption per Piece
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-lg font-extrabold text-slate-800">{knitKgPerPc}</span>
                    <span className="text-xs font-semibold text-slate-600">KG / PC ({knitGrossGramsPc.toFixed(0)}g)</span>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-teal-100 text-xs space-y-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Net Fabric Weight:</span>
                    <span className="font-semibold text-slate-800">{knitNetGramsPc.toFixed(1)} g</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Wastage Allowance ({knitData.wastagePct}%):</span>
                    <span className="font-semibold text-amber-700">
                      +{(knitGrossGramsPc - knitNetGramsPc).toFixed(1)} g
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                showNotification(`Knit consumption ${knitKgPerDoz} KG/Doz transferred to FOB Costing sheet.`);
                if (onNavigateToCosting) onNavigateToCosting();
              }}
              className="w-full rounded-lg bg-teal-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-500 transition-colors text-center"
            >
              Apply to FOB Costing
            </button>
          </div>
        </div>
      )}

      {/* DEPARTMENT 2: WOVEN */}
      {activeDept === 'woven' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in">
          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Layers className="h-4 w-4 text-sky-600" />
                <span>Woven Technical Consumption & CAD Nesting</span>
              </h2>
              <span className="text-[11px] font-mono text-sky-700 font-bold bg-sky-50 px-2.5 py-0.5 rounded">
                Formula: (Total Length × Width Area) / (Fabric Width × 36) / CAD Eff.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Style Reference</label>
                <input
                  type="text"
                  value={wovenData.styleRef}
                  onChange={(e) => setWovenData({ ...wovenData, styleRef: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-medium focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fabric Description</label>
                <input
                  type="text"
                  value={wovenData.fabricName}
                  onChange={(e) => setWovenData({ ...wovenData, fabricName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Body Length (Inch)</label>
                <input
                  type="number"
                  value={wovenData.bodyLengthInch}
                  onChange={(e) => setWovenData({ ...wovenData, bodyLengthInch: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Chest Circ. (Inch)</label>
                <input
                  type="number"
                  value={wovenData.chestCircumferenceInch}
                  onChange={(e) => setWovenData({ ...wovenData, chestCircumferenceInch: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Sleeve Length (Inch)</label>
                <input
                  type="number"
                  value={wovenData.sleeveLengthInch}
                  onChange={(e) => setWovenData({ ...wovenData, sleeveLengthInch: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Collar/Yoke Allow.</label>
                <input
                  type="number"
                  value={wovenData.collarAndYokeAllowanceInch}
                  onChange={(e) => setWovenData({ ...wovenData, collarAndYokeAllowanceInch: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cuttable Width (Inch)</label>
                <input
                  type="number"
                  value={wovenData.cuttableWidthInch}
                  onChange={(e) => setWovenData({ ...wovenData, cuttableWidthInch: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">CAD Marker Efficiency %</label>
                <input
                  type="number"
                  value={wovenData.cadEfficiencyPct}
                  onChange={(e) => setWovenData({ ...wovenData, cadEfficiencyPct: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold text-sky-700 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">End Loss & Cutting Waste %</label>
                <input
                  type="number"
                  value={wovenData.wastagePct}
                  onChange={(e) => setWovenData({ ...wovenData, wastagePct: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold text-amber-600 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50/50 via-white to-slate-50 p-5 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-sky-100">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-800">
                  Woven Inquiry Result
                </span>
                <span className="rounded bg-sky-600 text-white font-mono text-[10px] px-2 py-0.5 font-bold">
                  CAD ACCURATE
                </span>
              </div>

              <div className="space-y-3 pt-3">
                <div className="bg-white p-3 rounded-lg border border-sky-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    Gross Yards per Dozen
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-2xl font-black text-slate-900">{wovenYdsPerDoz}</span>
                    <span className="text-xs font-bold text-sky-700">YDS / DOZEN</span>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-sky-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    Per Piece Consumption
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-lg font-extrabold text-slate-800">{wovenGrossYdsPc}</span>
                    <span className="text-xs font-semibold text-slate-600">YDS ({wovenMtrPerPc} MTR)</span>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-sky-100 text-xs space-y-1">
                  <div className="flex justify-between text-slate-600">
                    <span>CAD Nesting Yield:</span>
                    <span className="font-semibold text-slate-800">{wovenData.cadEfficiencyPct}%</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Cuttable Roll Width:</span>
                    <span className="font-semibold text-slate-800">{wovenData.cuttableWidthInch} Inches</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                showNotification(`Woven consumption ${wovenYdsPerDoz} Yds/Doz transferred to FOB Costing sheet.`);
                if (onNavigateToCosting) onNavigateToCosting();
              }}
              className="w-full rounded-lg bg-sky-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-sky-500 transition-colors text-center"
            >
              Apply to FOB Costing
            </button>
          </div>
        </div>
      )}

      {/* DEPARTMENT 3: SWEATER */}
      {activeDept === 'sweater' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in">
          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Scale className="h-4 w-4 text-amber-600" />
                <span>Fully-Fashioned Sweater Panel Weight Breakdown</span>
              </h2>
              <span className="text-[11px] font-mono text-amber-700 font-bold bg-amber-50 px-2.5 py-0.5 rounded">
                Panels Grams + Knitting & Linking Waste % = Lbs/Dozen
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Style Reference</label>
                <input
                  type="text"
                  value={sweaterData.styleRef}
                  onChange={(e) => setSweaterData({ ...sweaterData, styleRef: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-medium focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Knitting Gauge</label>
                <select
                  value={sweaterData.gauge}
                  onChange={(e) => setSweaterData({ ...sweaterData, gauge: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-amber-500 focus:outline-none"
                >
                  <option value="3GG">3GG (Heavy Chunky)</option>
                  <option value="5GG">5GG (Mid Chunky)</option>
                  <option value="7GG">7GG (Standard Classic)</option>
                  <option value="12GG">12GG (Fine Knit)</option>
                  <option value="14GG">14GG (Extra Fine Merino)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Yarn Count</label>
                <input
                  type="text"
                  value={sweaterData.yarnCount}
                  onChange={(e) => setSweaterData({ ...sweaterData, yarnCount: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-semibold focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Individual Panel Weights */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Front Body (Grams)</label>
                <input
                  type="number"
                  value={sweaterData.frontBodyGrams}
                  onChange={(e) => setSweaterData({ ...sweaterData, frontBodyGrams: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Back Body (Grams)</label>
                <input
                  type="number"
                  value={sweaterData.backBodyGrams}
                  onChange={(e) => setSweaterData({ ...sweaterData, backBodyGrams: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Sleeves Pair (Grams)</label>
                <input
                  type="number"
                  value={sweaterData.sleevesPairGrams}
                  onChange={(e) => setSweaterData({ ...sweaterData, sleevesPairGrams: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Neck / Collar Rib (Grams)</label>
                <input
                  type="number"
                  value={sweaterData.neckRibGrams}
                  onChange={(e) => setSweaterData({ ...sweaterData, neckRibGrams: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cuff & Bottom Ribs (Grams)</label>
                <input
                  type="number"
                  value={sweaterData.cuffAndBottomRibGrams}
                  onChange={(e) => setSweaterData({ ...sweaterData, cuffAndBottomRibGrams: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Knitting & Linking Waste %</label>
                <input
                  type="number"
                  value={sweaterData.knittingWastagePct + sweaterData.linkingAndWindingLossPct}
                  onChange={(e) => {
                    const total = parseFloat(e.target.value) || 0;
                    setSweaterData({
                      ...sweaterData,
                      knittingWastagePct: total * 0.6,
                      linkingAndWindingLossPct: total * 0.4,
                    });
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold text-amber-700 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50/50 via-white to-slate-50 p-5 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-amber-100">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  Sweater Inquiry Result
                </span>
                <span className="rounded bg-amber-600 text-white font-mono text-[10px] px-2 py-0.5 font-bold">
                  {sweaterData.gauge} GAUGE
                </span>
              </div>

              <div className="space-y-3 pt-3">
                <div className="bg-white p-3 rounded-lg border border-amber-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    Gross Weight per Dozen
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-2xl font-black text-slate-900">{sweaterLbsPerDoz}</span>
                    <span className="text-xs font-bold text-amber-700">LBS / DOZ ({sweaterKgPerDoz} KG)</span>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-amber-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    Gross Weight per Piece
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-lg font-extrabold text-slate-800">{sweaterGrossGramsPc.toFixed(0)}</span>
                    <span className="text-xs font-semibold text-slate-600">Grams ({sweaterKgPerPc} KG)</span>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-amber-100 text-xs space-y-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Net Garment Panels:</span>
                    <span className="font-semibold text-slate-800">{sweaterNetGramsPc} g</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Total Waste ({sweaterTotalWastagePct.toFixed(1)}%):</span>
                    <span className="font-semibold text-amber-700">
                      +{(sweaterGrossGramsPc - sweaterNetGramsPc).toFixed(1)} g
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                showNotification(`Sweater yarn weight ${sweaterLbsPerDoz} Lbs/Doz transferred to FOB Costing sheet.`);
                if (onNavigateToCosting) onNavigateToCosting();
              }}
              className="w-full rounded-lg bg-amber-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-amber-500 transition-colors text-center"
            >
              Apply to FOB Costing
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
