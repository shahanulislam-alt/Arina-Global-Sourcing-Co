import React, { useState } from 'react';
import { useKeptState } from '../../hooks/useKeptWork';
import { Calculator, ArrowRight, Download, CheckCircle2, RefreshCw, Layers, ShieldCheck, DollarSign } from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';
import { NavigationModule } from '../../types';
import { ConsumptionCalculator, ConsumptionResult } from '../../services/consumptionFormulas';

interface FabricConsumptionCalculatorProps {
  onNavigate?: (module: NavigationModule) => void;
}

export const FabricConsumptionCalculator: React.FC<FabricConsumptionCalculatorProps> = ({ onNavigate }) => {
  const [garmentType, setGarmentType] = useKeptState<'Knit' | 'Woven'>('production-consumption.garmentType', 'Knit');

  // Parameters
  const [markerLengthMeters, setMarkerLengthMeters] = useKeptState<number>('production-consumption.markerLengthMeters', 7.45);
  const [garmentsPerMarker, setGarmentsPerMarker] = useKeptState<number>('production-consumption.garmentsPerMarker', 12);
  const [usableWidthInches, setUsableWidthInches] = useKeptState<number>('production-consumption.usableWidthInches', 57.0);
  const [gsm, setGsm] = useKeptState<number>('production-consumption.gsm', 240);
  const [fabricPricePerUnit, setFabricPricePerUnit] = useKeptState<number>('production-consumption.fabricPricePerUnit', 8.5); // USD per kg (knit) or per yard (woven)
  const [orderQuantity, setOrderQuantity] = useKeptState<number>('production-consumption.orderQuantity', 24000);

  // Documented non-duplicated wastage percentages
  const [knittingWastagePct, setKnittingWastagePct] = useKeptState<number>('production-consumption.knittingWastagePct', 2.5);
  const [dyeingWastagePct, setDyeingWastagePct] = useKeptState<number>('production-consumption.dyeingWastagePct', 3.0);
  const [cuttingWastePct, setCuttingWastePct] = useKeptState<number>('production-consumption.cuttingWastePct', 2.5);

  const [transferNotice, setTransferNotice] = useState<string | null>(null);

  const usableWidthMeters = (usableWidthInches * 2.54) / 100;

  // Compute exact consumption using formal RMG service formulas
  const result: ConsumptionResult = ConsumptionCalculator.calculate({
    markerLengthMeters,
    garmentsPerMarker,
    usableWidthMeters,
    gsm,
    orderQuantity,
    knittingWastagePct,
    dyeingFinishingWastagePct: dyeingWastagePct,
    cuttingRoomWastePct: cuttingWastePct,
  });

  const totalFabricCostUSD = Math.round(result.totalGrossOrderKg * fabricPricePerUnit * 100) / 100;
  const fabricCostPerPcUSD = Math.round((totalFabricCostUSD / Math.max(1, orderQuantity)) * 100) / 100;

  const handleTransferToCosting = () => {
    setTransferNotice(`Fabric consumption (${result.grossFabricKgPerGarment.toFixed(4)} kg/pc) transferred to FOB Costing Sheet!`);
    setTimeout(() => {
      setTransferNotice(null);
      onNavigate?.('fob-costing');
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">RMG Fabric Consumption & Wastage Engine</h2>
            <DemoBadge label="CAD CONSUMPTION FORMULAS" />
          </div>
          <p className="text-xs text-slate-500">
            Documented non-duplicated calculations for Metres/pc, Yards/pc, Kg/pc, Kg/dozen, and Total Order Booking.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleTransferToCosting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 transition-colors shadow-xs"
          >
            <DollarSign className="h-3.5 w-3.5" />
            <span>Transfer to FOB Costing</span>
          </button>
        </div>
      </div>

      {transferNotice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{transferNotice}</span>
        </div>
      )}

      {/* 2-Column Calculator Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Inputs (5 cols) */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 text-xs">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <h3 className="font-bold uppercase tracking-wider text-slate-900">
              Marker & Fabrication Inputs
            </h3>
            <span className="text-[11px] font-mono text-teal-700 font-semibold">CAD Verified</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Marker Length (metres)</label>
              <input
                type="number"
                step="0.05"
                value={markerLengthMeters}
                onChange={(e) => setMarkerLengthMeters(parseFloat(e.target.value) || 0)}
                className="w-full rounded border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Garments in Marker</label>
              <input
                type="number"
                value={garmentsPerMarker}
                onChange={(e) => setGarmentsPerMarker(parseInt(e.target.value) || 1)}
                className="w-full rounded border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Cuttable Width (inches)</label>
              <input
                type="number"
                step="0.5"
                value={usableWidthInches}
                onChange={(e) => setUsableWidthInches(parseFloat(e.target.value) || 0)}
                className="w-full rounded border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
              />
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                = {usableWidthMeters.toFixed(3)} m
              </span>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Fabric GSM (g/m²)</label>
              <input
                type="number"
                value={gsm}
                onChange={(e) => setGsm(parseInt(e.target.value) || 0)}
                className="w-full rounded border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Order Quantity (pcs)</label>
              <input
                type="number"
                value={orderQuantity}
                onChange={(e) => setOrderQuantity(parseInt(e.target.value) || 0)}
                className="w-full rounded border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Fabric Price ($/kg)</label>
              <input
                type="number"
                step="0.1"
                value={fabricPricePerUnit}
                onChange={(e) => setFabricPricePerUnit(parseFloat(e.target.value) || 0)}
                className="w-full rounded border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          {/* Documented Process Wastage Breakdown */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between font-semibold text-slate-800">
              <span>Documented Process Wastage Breakdown</span>
              <span className="text-teal-700 font-mono font-bold">Total: {result.totalProcessWastagePct}%</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div>
                <label className="text-slate-500 block mb-0.5">Knitting Loss</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    value={knittingWastagePct}
                    onChange={(e) => setKnittingWastagePct(parseFloat(e.target.value) || 0)}
                    className="w-full rounded border border-slate-200 px-2 py-1 font-mono text-slate-900"
                  />
                  <span className="absolute right-2 top-1 text-slate-400 text-[10px]">%</span>
                </div>
              </div>
              <div>
                <label className="text-slate-500 block mb-0.5">Dyeing & Finish</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    value={dyeingWastagePct}
                    onChange={(e) => setDyeingWastagePct(parseFloat(e.target.value) || 0)}
                    className="w-full rounded border border-slate-200 px-2 py-1 font-mono text-slate-900"
                  />
                  <span className="absolute right-2 top-1 text-slate-400 text-[10px]">%</span>
                </div>
              </div>
              <div>
                <label className="text-slate-500 block mb-0.5">Cutting End Loss</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    value={cuttingWastePct}
                    onChange={(e) => setCuttingWastePct(parseFloat(e.target.value) || 0)}
                    className="w-full rounded border border-slate-200 px-2 py-1 font-mono text-slate-900"
                  />
                  <span className="absolute right-2 top-1 text-slate-400 text-[10px]">%</span>
                </div>
              </div>
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">
              Values are applied additively to calculate total gross fabric requirements without duplicate compounding.
            </p>
          </div>
        </div>

        {/* Output & Formula Breakdown (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Main Results Card */}
          <div className="rounded-xl border border-teal-200 bg-white p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-semibold text-teal-700 uppercase tracking-wider block">
                  Production Gross Fabric Booking
                </span>
                <h3 className="text-2xl font-bold font-mono text-slate-900">
                  {result.grossKgPerDozen} kg / Dozen
                </h3>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-400 block">Unit Gross Consumption</span>
                <span className="text-lg font-bold font-mono text-teal-700">
                  {result.grossFabricKgPerGarment.toFixed(4)} kg / pc
                </span>
              </div>
            </div>

            {/* Standard Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block text-[10px] font-mono">Metres / Garment</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{result.markerMetresPerGarment} m/pc</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block text-[10px] font-mono">Yards / Garment</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{result.yardsPerGarment} yds/pc</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block text-[10px] font-mono">Fabric Area / Garment</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{result.fabricAreaPerGarmentSqM} m²</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block text-[10px] font-mono">Net Kg / Pc (Pre-Waste)</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{result.netFabricKgPerGarment} kg</span>
              </div>
            </div>

            {/* Total Order Booking Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg bg-slate-900 text-white p-4 text-xs font-mono">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Total Net Order Fabric</span>
                <span className="font-bold text-base text-white">{result.totalNetOrderKg.toLocaleString()} kg</span>
              </div>
              <div>
                <span className="text-teal-400 block text-[10px] uppercase">Total Gross Booking (+{result.totalProcessWastagePct}%)</span>
                <span className="font-bold text-base text-teal-300">{result.totalGrossOrderKg.toLocaleString()} kg</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Total Fabric Value</span>
                <span className="font-bold text-base text-emerald-400">${totalFabricCostUSD.toLocaleString()} USD</span>
              </div>
            </div>

            {/* Documented Equations */}
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs font-mono space-y-1.5 text-slate-700">
              <span className="text-teal-700 text-[10px] uppercase font-bold block">Calculation Method:</span>
              <p className="text-[11px]">
                1. Marker m/garment = Marker Length ({markerLengthMeters}m) ÷ Garments ({garmentsPerMarker}) = {result.markerMetresPerGarment} m
              </p>
              <p className="text-[11px]">
                2. Fabric Area = {result.markerMetresPerGarment}m × {usableWidthMeters.toFixed(3)}m = {result.fabricAreaPerGarmentSqM} m²
              </p>
              <p className="text-[11px]">
                3. Net Fabric kg = ({result.fabricAreaPerGarmentSqM} m² × {gsm} GSM) ÷ 1000 = {result.netFabricKgPerGarment} kg/pc
              </p>
              <p className="text-[11px]">
                4. Gross Fabric kg = {result.netFabricKgPerGarment} kg × (1 + {result.totalProcessWastagePct}%) = {result.grossFabricKgPerGarment} kg/pc
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
