import React from 'react';
import { BarChart3, TrendingUp, DollarSign, Package, CheckCircle2, Factory, Calendar } from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';
import { storageService } from '../../services/storageService';

export const ReportsAnalytics: React.FC = () => {
  const buyers = storageService.getBuyers();
  const orders = storageService.getOrders();

  const buyerRevenues = buyers.map((b) => {
    const val = b.totalOrderValueUSD ?? 0;
    return {
      name: b.name.split('(')[0].trim(),
      value: val,
      pct: Math.round((val / 6800000) * 100),
    };
  }).sort((a, b) => b.value - a.value);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Executive RMG Production & Commercial Analytics</h2>
            <DemoBadge label="ANALYTICS ENGINE" />
          </div>
          <p className="text-xs text-slate-500">
            Capacity loading across 24 factory lines, On-Time In-Full (OTIF) shipments, and buyer revenue distribution.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-slate-500 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          <span>Fiscal Period: FY 2026-2027</span>
        </div>
      </div>

      {/* 4 Summary Performance KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
            Capacity Utilization
          </span>
          <div className="text-2xl font-bold font-mono text-slate-900 mt-1">84.6%</div>
          <p className="text-[11px] text-teal-700 font-medium mt-1">1,565,000 / 1,850,000 pcs</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
            On-Time In-Full (OTIF)
          </span>
          <div className="text-2xl font-bold font-mono text-emerald-700 mt-1">98.2%</div>
          <p className="text-[11px] text-slate-500 mt-1">Ex-factory Chittagong compliance</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
            Average CAD Efficiency
          </span>
          <div className="text-2xl font-bold font-mono text-teal-700 mt-1">89.8%</div>
          <p className="text-[11px] text-teal-700 font-medium mt-1">+1.8% vs industry 88.0% baseline</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
            Annual Order Pipeline
          </span>
          <div className="text-2xl font-bold font-mono text-slate-900 mt-1">$6.82M</div>
          <p className="text-[11px] text-slate-500 mt-1">Confirmed Purchase Orders</p>
        </div>
      </div>

      {/* 2-Column Visual Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Buyer Contribution Progress Bars (7 cols) */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Buyer Revenue Contribution Breakdown
            </h3>
            <span className="text-[11px] font-mono text-slate-500">Total: $6.82M USD</span>
          </div>

          <div className="space-y-3.5 text-xs">
            {buyerRevenues.map((b) => (
              <div key={b.name} className="space-y-1">
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-800">{b.name}</span>
                  <span className="font-mono text-slate-900">
                    ${(b.value / 1000).toLocaleString()}k ({b.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-600 to-teal-400"
                    style={{ width: `${Math.min(100, b.pct * 3)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Factory Unit Floor Capacity Loading (5 cols) */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Manufacturing Units Allocation
            </h3>
          </div>

          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex justify-between font-bold">
                <span className="text-slate-900">Unit 1 - Outerwear & Seam Seal (Ashulia)</span>
                <span className="font-mono text-teal-700">88% Booked</span>
              </div>
              <p className="text-[11px] text-slate-500">8 Lines · 3-layer softshell jackets & taped parkas</p>
              <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-teal-600 rounded-full" style={{ width: '88%' }} />
              </div>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex justify-between font-bold">
                <span className="text-slate-900">Unit 2 - Circular Knit Division (Gazipur)</span>
                <span className="font-mono text-teal-700">92% Booked</span>
              </div>
              <p className="text-[11px] text-slate-500">10 Lines · Combed jersey tees, french terry hoodies & pique</p>
              <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-teal-600 rounded-full" style={{ width: '92%' }} />
              </div>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex justify-between font-bold">
                <span className="text-slate-900">Unit 3 - Denim & Wet Processing (Savar)</span>
                <span className="font-mono text-teal-700">74% Booked</span>
              </div>
              <p className="text-[11px] text-slate-500">6 Lines · Sustainable laser ozone wash bottoms & jackets</p>
              <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-teal-600 rounded-full" style={{ width: '74%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
