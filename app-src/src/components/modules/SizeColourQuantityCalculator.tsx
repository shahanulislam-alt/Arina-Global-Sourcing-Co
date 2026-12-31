import React, { useState } from 'react';
import { useKeptState } from '../../hooks/useKeptWork';
import { Boxes, Package, Calculator, Download, CheckCircle2 } from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';

interface ColourRow {
  name: string;
  hex: string;
  pct: number;
}

export const SizeColourQuantityCalculator: React.FC = () => {
  const [totalOrderQty, setTotalOrderQty] = useKeptState<number>('size-colour.totalOrderQty', 30000);
  const [cuttingBufferPct, setCuttingBufferPct] = useKeptState<number>('size-colour.cuttingBufferPct', 3.0); // +3% cutting buffer
  const [pcsPerCarton, setPcsPerCarton] = useKeptState<number>('size-colour.pcsPerCarton', 24);

  // Carton dimensions in cm
  const [cartonL, setCartonL] = useKeptState<number>('size-colour.cartonL', 60);
  const [cartonW, setCartonW] = useKeptState<number>('size-colour.cartonW', 40);
  const [cartonH, setCartonH] = useKeptState<number>('size-colour.cartonH', 30);

  // Ratio per size
  const [sizeRatios, setSizeRatios] = useKeptState('size-colour.sizeRatios', {
    xs: 1,
    s: 2,
    m: 3,
    l: 3,
    xl: 2,
    xxl: 1,
  });

  const [colours, setColours] = useKeptState<ColourRow[]>('size-colour.colours', [
    { name: 'Jet Black (Pantone 19-4008)', hex: '#111827', pct: 40 },
    { name: 'Navy Blazer (Pantone 19-4024)', hex: '#0f1c3f', pct: 30 },
    { name: 'Mineral Teal (Pantone 18-4726)', hex: '#0d9488', pct: 20 },
    { name: 'Heather Grey Melange', hex: '#94a3b8', pct: 10 },
  ]);

  const totalRatio = sizeRatios.xs + sizeRatios.s + sizeRatios.m + sizeRatios.l + sizeRatios.xl + sizeRatios.xxl;
  const cuttingMultiplier = 1 + cuttingBufferPct / 100;
  const totalCuttingQty = Math.round(totalOrderQty * cuttingMultiplier);

  // Carton packing calculations
  const totalCartons = Math.ceil(totalOrderQty / pcsPerCarton);
  const cbmPerCarton = (cartonL * cartonW * cartonH) / 1000000;
  const totalCBM = totalCartons * cbmPerCarton;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Size-Wise & Colour-Wise Quantity Matrix</h2>
            <DemoBadge label="RATIO & CBM PACKING" />
          </div>
          <p className="text-xs text-slate-500">
            Assortment distribution ratio, cutting buffer allocation (+3%), and export master carton CBM volume.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-300 text-xs">
            <span className="font-semibold text-slate-700">Order Qty:</span>
            <input
              type="number"
              step="1000"
              value={totalOrderQty}
              onChange={(e) => setTotalOrderQty(parseInt(e.target.value) || 0)}
              className="w-24 font-mono font-bold text-teal-700 focus:outline-none"
            />
            <span className="text-slate-400">pcs</span>
          </div>
        </div>
      </div>

      {/* Assortment Ratio Inputs Strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Size Assortment Ratio (Total Factor: {totalRatio})
          </h3>
          <span className="text-[11px] text-slate-500">Adjust ratio to distribute order volume</span>
        </div>

        <div className="grid grid-cols-6 gap-3 text-center text-xs">
          {(['xs', 's', 'm', 'l', 'xl', 'xxl'] as const).map((sz) => (
            <div key={sz} className="rounded-lg bg-slate-50 p-2.5 border border-slate-200">
              <span className="font-bold text-slate-700 uppercase block mb-1">{sz}</span>
              <input
                type="number"
                min="0"
                max="10"
                value={sizeRatios[sz]}
                onChange={(e) =>
                  setSizeRatios({
                    ...sizeRatios,
                    [sz]: parseInt(e.target.value) || 0,
                  })
                }
                className="w-12 rounded border border-slate-300 bg-white text-center font-mono font-bold text-teal-700 py-1 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Colour & Size Matrix Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Production Breakdown Matrix (with +{cuttingBufferPct}% Cutting Buffer)
          </h3>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Buffer %:</span>
            <input
              type="number"
              step="0.5"
              value={cuttingBufferPct}
              onChange={(e) => setCuttingBufferPct(parseFloat(e.target.value) || 0)}
              className="w-14 rounded border border-slate-300 px-1 py-0.5 text-center font-mono focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/70 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Colourway</th>
                <th className="px-3 py-3 font-semibold text-right">Share %</th>
                <th className="px-3 py-3 font-semibold text-right">XS</th>
                <th className="px-3 py-3 font-semibold text-right">S</th>
                <th className="px-3 py-3 font-semibold text-right bg-teal-50 text-teal-900">M</th>
                <th className="px-3 py-3 font-semibold text-right">L</th>
                <th className="px-3 py-3 font-semibold text-right">XL</th>
                <th className="px-3 py-3 font-semibold text-right">XXL</th>
                <th className="px-4 py-3 font-semibold text-right">Net Order</th>
                <th className="px-4 py-3 font-semibold text-right bg-slate-200/50">Cutting Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {colours.map((col) => {
                const colOrderQty = (totalOrderQty * col.pct) / 100;
                const colCutQty = Math.round(colOrderQty * cuttingMultiplier);

                const getQtyForSize = (sz: keyof typeof sizeRatios) => {
                  if (totalRatio === 0) return 0;
                  return Math.round((colOrderQty * sizeRatios[sz]) / totalRatio);
                };

                return (
                  <tr key={col.name} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="h-3.5 w-3.5 rounded-full border border-black/20" style={{ backgroundColor: col.hex }} />
                        <span className="font-semibold text-slate-900">{col.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-medium text-slate-600">{col.pct}%</td>
                    <td className="px-3 py-3 text-right font-mono">{getQtyForSize('xs').toLocaleString()}</td>
                    <td className="px-3 py-3 text-right font-mono">{getQtyForSize('s').toLocaleString()}</td>
                    <td className="px-3 py-3 text-right font-mono font-bold text-teal-800 bg-teal-50/40">{getQtyForSize('m').toLocaleString()}</td>
                    <td className="px-3 py-3 text-right font-mono">{getQtyForSize('l').toLocaleString()}</td>
                    <td className="px-3 py-3 text-right font-mono">{getQtyForSize('xl').toLocaleString()}</td>
                    <td className="px-3 py-3 text-right font-mono">{getQtyForSize('xxl').toLocaleString()}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">{colOrderQty.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-amber-700 bg-slate-50">
                      {colCutQty.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-50 font-bold border-t border-slate-200">
              <tr>
                <td className="px-4 py-3">Total Aggregate</td>
                <td className="px-3 py-3 text-right font-mono">100%</td>
                <td colSpan={6} className="text-center font-mono text-slate-400">Ratio Matrix Sum</td>
                <td className="px-4 py-3 text-right font-mono text-teal-700">{totalOrderQty.toLocaleString()}</td>
                <td className="px-4 py-3 text-right font-mono text-amber-800 bg-slate-100">
                  {totalCuttingQty.toLocaleString()}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Carton Packaging & Export CBM Calculator */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-teal-700" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Master Carton Packing & Shipping CBM Volume
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-500">Incoterms Container Allocation</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="text-slate-600 block mb-1 font-semibold">Pcs per Carton</label>
            <input
              type="number"
              value={pcsPerCarton}
              onChange={(e) => setPcsPerCarton(parseInt(e.target.value) || 1)}
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-slate-600 block mb-1 font-semibold">Length (cm)</label>
            <input
              type="number"
              value={cartonL}
              onChange={(e) => setCartonL(parseFloat(e.target.value) || 0)}
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-slate-600 block mb-1 font-semibold">Width (cm)</label>
            <input
              type="number"
              value={cartonW}
              onChange={(e) => setCartonW(parseFloat(e.target.value) || 0)}
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-slate-600 block mb-1 font-semibold">Height (cm)</label>
            <input
              type="number"
              value={cartonH}
              onChange={(e) => setCartonH(parseFloat(e.target.value) || 0)}
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none"
            />
          </div>
        </div>

        {/* Calculated Shipment Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg bg-slate-50 p-3.5 border border-slate-100 text-xs text-center">
          <div>
            <span className="text-slate-400 block text-[10px]">Total Master Cartons</span>
            <span className="font-mono font-bold text-slate-900 text-sm">{totalCartons.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Volume per Carton</span>
            <span className="font-mono font-bold text-slate-900 text-sm">{cbmPerCarton.toFixed(4)} CBM</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Total Shipment CBM</span>
            <span className="font-mono font-bold text-teal-700 text-sm">{totalCBM.toFixed(2)} CBM</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Container Load</span>
            <span className="font-mono font-bold text-slate-900 text-sm">
              {totalCBM <= 28 ? '1x 20ft FCL' : totalCBM <= 68 ? '1x 40ft High Cube FCL' : '2x 40ft HQ FCL'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
