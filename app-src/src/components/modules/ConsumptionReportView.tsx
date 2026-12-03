import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Calculator,
  Search,
  Filter,
  Info,
} from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';
import { storageService } from '../../services/storageService';
import { CalculationValidationStatus } from '../../types';

interface ConsumptionRow {
  id: string;
  styleNumber: string;
  category: 'Knit' | 'Woven' | 'Sweater';
  buyerName: string;
  fabricDescription: string;
  widthInches: number;
  consumptionPerPc: string;
  consumptionPerDoz: string;
  formulaUsed: string;
  markerEfficiency: string;
  wastagePct: number;
  validationStatus: CalculationValidationStatus;
  verifiedBy: string;
}

export const ConsumptionReportView: React.FC = () => {
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterValidation, setFilterValidation] = useState<string>('All');

  const [records] = useState<ConsumptionRow[]>([
    {
      id: 'cr-01',
      styleNumber: 'GF-2026-JK01',
      category: 'Woven',
      buyerName: 'Target Sourcing Services',
      fabricDescription: '3-Layer Bonded Softshell (290 GSM)',
      widthInches: 58,
      consumptionPerPc: '1.42 meters',
      consumptionPerDoz: '17.04 meters',
      formulaUsed: '((BodyLen+Allow) * (1/2Chest+Allow) * 2 / CuttableWidth) * (1 + 5% Waste)',
      markerEfficiency: '89.4% (Gerber AccuMark v16 Nesting)',
      wastagePct: 5.0,
      validationStatus: 'Garment Technician Verified',
      verifiedBy: 'Tanvir Ahmed (Sr. CAD Tech)',
    },
    {
      id: 'cr-02',
      styleNumber: 'GF-2026-TS08',
      category: 'Knit',
      buyerName: 'H&M Hennes & Mauritz GBC',
      fabricDescription: '100% Organic Combed Cotton Single Jersey (240 GSM)',
      widthInches: 72,
      consumptionPerPc: '0.245 kg',
      consumptionPerDoz: '2.94 kg',
      formulaUsed: '((BodyLen+Allow) * (Chest+Allow) * 2 * GSM / 10000) * 12 * (1 + 7% Waste)',
      markerEfficiency: '91.2% (Open Width Tubular Nesting)',
      wastagePct: 7.0,
      validationStatus: 'Production Factory Approved',
      verifiedBy: 'Rashedul Karim (Factory Head)',
    },
    {
      id: 'cr-03',
      styleNumber: 'GF-2026-SW09',
      category: 'Sweater',
      buyerName: 'Target Brands Inc.',
      fabricDescription: '2/28 Nm 50/50 Acrylic/Cotton High Bulk',
      widthInches: 0,
      consumptionPerPc: '487.2 grams',
      consumptionPerDoz: '5.85 kg',
      formulaUsed: 'Sum of 6 Knitted Panels (Front, Back, Sleeves, Ribs) * (1 + 5% Knitting/Linking Loss)',
      markerEfficiency: 'N/A (Fully Fashioned Flat Knitting)',
      wastagePct: 5.0,
      validationStatus: 'Garment Technician Verified',
      verifiedBy: 'Md. Nazrul Islam (Master Knitting Tech)',
    },
    {
      id: 'cr-04',
      styleNumber: 'GF-2026-DN04',
      category: 'Woven',
      buyerName: 'Next Sourcing Limited',
      fabricDescription: '3/1 Right-Hand Twill Indigo Denim (380 GSM)',
      widthInches: 60,
      consumptionPerPc: '1.38 yards',
      consumptionPerDoz: '16.56 yards',
      formulaUsed: 'DXF/AAMA Nesting Marker Layout (Base Size 32)',
      markerEfficiency: '88.1% (Lectra Modaris V8R3)',
      wastagePct: 6.0,
      validationStatus: 'Computed Nesting Marker',
      verifiedBy: 'System Algorithmic Nesting',
    },
    {
      id: 'cr-05',
      styleNumber: 'GF-AI-2026-MOD1',
      category: 'Woven',
      buyerName: 'Inditex (Zara / Pull&Bear)',
      fabricDescription: 'Recycled 50D Peached Polyester DWR (140 GSM)',
      widthInches: 56,
      consumptionPerPc: '1.55 meters',
      consumptionPerDoz: '18.60 meters',
      formulaUsed: 'AI Geometric Surface Area Decomposition + 8% Seam Allowance',
      markerEfficiency: '86.5% (Preliminary Geometry)',
      wastagePct: 8.0,
      validationStatus: 'AI Initial Estimate',
      verifiedBy: 'AI Vision Engine v2.4',
    },
  ]);

  const filtered = records.filter((r) => {
    const matchCat = filterCategory === 'All' || r.category === filterCategory;
    const matchVal = filterValidation === 'All' || r.validationStatus === filterValidation;
    return matchCat && matchVal;
  });

  const handleExportCSV = () => {
    const headers = [
      'Style Number',
      'Category',
      'Buyer',
      'Fabric Description',
      'Width (Inches)',
      'Consumption Per Pc',
      'Consumption Per Doz',
      'Marker Efficiency',
      'Wastage %',
      'Validation Status',
      'Verified By',
    ];
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [
        headers.join(','),
        ...filtered.map((r) =>
          [
            r.styleNumber,
            r.category,
            `"${r.buyerName}"`,
            `"${r.fabricDescription}"`,
            r.widthInches,
            `"${r.consumptionPerPc}"`,
            `"${r.consumptionPerDoz}"`,
            `"${r.markerEfficiency}"`,
            r.wastagePct,
            `"${r.validationStatus}"`,
            `"${r.verifiedBy}"`,
          ].join(',')
        ),
      ].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ArinaGlobal_Fabric_Consumption_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getValidationBadge = (status: CalculationValidationStatus) => {
    switch (status) {
      case 'Production Factory Approved':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Garment Technician Verified':
        return 'bg-teal-100 text-teal-800 border-teal-300';
      case 'Computed Nesting Marker':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'CAD Algorithmic Calculation':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'AI Initial Estimate':
      default:
        return 'bg-amber-100 text-amber-800 border-amber-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white shadow-xs">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  Fabric Consumption & Spreading Report
                </h1>
                <DemoBadge label="MULTI-FABRIC AUDIT" />
              </div>
              <p className="text-xs text-slate-500">
                Consolidated engineering audit across Knit, Woven, and Sweater product lines with strict 5-tier validation hierarchy.
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Report</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export to Excel (CSV)</span>
          </button>
        </div>
      </div>

      {/* Validation Tier Legend & Policy Notice */}
      <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-white text-xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-bold text-teal-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            Arina Global Accuracy & Formula Transparency Standard
          </span>
          <span className="text-[10px] text-slate-400 font-mono">Module 12 Compliance</span>
        </div>
        <p className="text-slate-300 leading-relaxed text-xs">
          All fabric bookings and FOB costing sheets strictly disclose their derivation hierarchy. Calculations never fabricate marker efficiencies. Only <strong>'Garment Technician Verified'</strong> and <strong>'Production Factory Approved'</strong> values may be committed to final commercial buyer purchase orders.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] text-slate-400">Hierarchy:</span>
          {[
            'AI Initial Estimate',
            'CAD Algorithmic Calculation',
            'Computed Nesting Marker',
            'Garment Technician Verified',
            'Production Factory Approved',
          ].map((tier, idx) => (
            <span
              key={tier}
              className="rounded bg-slate-800 border border-slate-700 px-2 py-0.5 text-[10px] font-mono text-teal-300"
            >
              {idx + 1}. {tier}
            </span>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-slate-500">Garment Type:</span>
          {['All', 'Knit', 'Woven', 'Sweater'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                filterCategory === cat
                  ? 'bg-[#0f1c3f] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-500">Validation Tier:</span>
          <select
            value={filterValidation}
            onChange={(e) => setFilterValidation(e.target.value)}
            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All Tiers</option>
            <option value="AI Initial Estimate">1. AI Initial Estimate</option>
            <option value="Computed Nesting Marker">3. Computed Nesting Marker</option>
            <option value="Garment Technician Verified">4. Garment Technician Verified</option>
            <option value="Production Factory Approved">5. Production Factory Approved</option>
          </select>
        </div>
      </div>

      {/* Report Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0f1c3f] text-white">
              <tr>
                <th className="py-3 px-4 font-semibold">Style Reference</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Buyer Company</th>
                <th className="py-3 px-4 font-semibold">Fabrication & Width</th>
                <th className="py-3 px-4 font-semibold">Consumption / Pc</th>
                <th className="py-3 px-4 font-semibold">Consumption / Doz</th>
                <th className="py-3 px-4 font-semibold">Marker Efficiency</th>
                <th className="py-3 px-4 font-semibold">Validation Tier</th>
                <th className="py-3 px-4 font-semibold">Verified By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-bold font-mono text-slate-900">{r.styleNumber}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        r.category === 'Knit'
                          ? 'bg-blue-50 text-blue-700'
                          : r.category === 'Woven'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-purple-50 text-purple-700'
                      }`}
                    >
                      {r.category}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700 font-medium">{r.buyerName}</td>
                  <td className="py-3 px-4">
                    <div className="text-slate-900 font-medium">{r.fabricDescription}</div>
                    {r.widthInches > 0 && (
                      <span className="text-[10px] font-mono text-slate-500">
                        Cuttable Width: {r.widthInches}"
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-teal-700">
                    {r.consumptionPerPc}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">
                    {r.consumptionPerDoz}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600">{r.markerEfficiency}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${getValidationBadge(
                        r.validationStatus
                      )}`}
                    >
                      {r.validationStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[11px] text-slate-500 font-medium">
                    {r.verifiedBy}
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
