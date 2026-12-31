import React, { useState } from 'react';
import { useKeptState } from '../../hooks/useKeptWork';
import { Layers, Sliders, CheckCircle2, RefreshCw, ZoomIn, Eye, ShieldCheck, Ruler } from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';
import {
  PatternGradingEngine,
  GarmentSize,
  DEFAULT_GRADING_RULES,
  GradingRule,
} from '../../services/patternGradingEngine';
import { pointsToSvgPath } from '../../services/patternDraftingEngine';

export const PatternGrading: React.FC = () => {
  const [rules, setRules] = useKeptState<GradingRule[]>('pattern-grading.rules', DEFAULT_GRADING_RULES);
  const [activeSizeFilter, setActiveSizeFilter] = useState<'All' | GarmentSize>('All');
  const [selectedPieceType, setSelectedPieceType] = useState<'Front Body' | 'Back Body' | 'Sleeve'>('Front Body');
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);

  const sizePalette: Record<GarmentSize, { color: string; label: string }> = {
    XS: { color: '#38bdf8', label: 'XS (Chest: 50cm, Len: 68cm)' },
    S: { color: '#14b8a6', label: 'S (Chest: 52.5cm, Len: 70cm)' },
    M: { color: '#ffffff', label: 'M (Base 55cm, Len: 72cm)' },
    L: { color: '#f59e0b', label: 'L (Chest: 57.5cm, Len: 74cm)' },
    XL: { color: '#6366f1', label: 'XL (Chest: 60cm, Len: 76cm)' },
    XXL: { color: '#a855f7', label: 'XXL (Chest: 62.5cm, Len: 78cm)' },
  };

  // Generate graded sizes using the active rules
  const gradedSets = PatternGradingEngine.generateAllGradedSizes(undefined, 'Rev 1.0', true, rules);

  const handleRuleChange = (index: number, val: number) => {
    // Copy the rule: editing it in place also changed the defaults, so Reset did nothing.
    setRules(rules.map((r, i) => i === index ? { ...r, gradePerSizeCm: val } : r));
  };

  const handleResetRules = () => {
    setRules(DEFAULT_GRADING_RULES);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Multi-Size Differential Pattern Grading</h2>
            <DemoBadge label="CAD NEST ENGINE" />
          </div>
          <p className="text-xs text-slate-500">
            Cartesian POM grading rules generating genuine non-uniform vector contours across sizes XS to XXL.
          </p>
        </div>

        {/* Size Selection / Filter */}
        <div className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-lg border border-slate-200">
          <button
            onClick={() => setActiveSizeFilter('All')}
            className={`px-2.5 py-1 text-xs font-medium rounded ${
              activeSizeFilter === 'All' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Sizes Stack
          </button>
          {(['XS', 'S', 'M', 'L', 'XL', 'XXL'] as GarmentSize[]).map((sz) => (
            <button
              key={sz}
              onClick={() => setActiveSizeFilter(sz)}
              className={`flex items-center gap-1.5 px-2 py-1 text-xs font-medium rounded ${
                activeSizeFilter === sz ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sizePalette[sz].color }} />
              <span>{sz}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Grading Rule Table (5 cols) */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-teal-700" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Cartesian Grade Rule Increments
              </h3>
            </div>
            <button
              onClick={handleResetRules}
              className="text-[11px] text-teal-700 font-semibold hover:underline"
            >
              Reset Defaults
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/60 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3.5 py-2 font-semibold">POM Code</th>
                  <th className="px-3.5 py-2 font-semibold">Dimension</th>
                  <th className="px-3 py-2 font-semibold text-right">Step (cm/size)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rules.map((rule, idx) => (
                  <tr key={rule.pomCode} className="hover:bg-slate-50">
                    <td className="px-3.5 py-2.5 font-mono font-bold text-slate-800">{rule.pomCode}</td>
                    <td className="px-3.5 py-2.5 text-slate-700">
                      <span className="font-semibold block">{rule.name}</span>
                      <span className="text-[10px] text-slate-400">{rule.description}</span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        step="0.1"
                        value={rule.gradePerSizeCm}
                        onChange={(e) => handleRuleChange(idx, parseFloat(e.target.value) || 0)}
                        className="w-16 rounded border border-slate-200 px-1.5 py-0.5 text-right font-mono font-bold text-teal-700 focus:border-teal-600 focus:outline-none"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Size-wise Summary Table */}
          <div className="border-t border-slate-200 p-3 bg-slate-50/70">
            <span className="text-[11px] font-bold text-slate-700 uppercase block mb-1.5">
              Resulting Size Area Matrix (m² per Garment)
            </span>
            <div className="grid grid-cols-6 gap-1 text-center font-mono text-[10px]">
              {(['XS', 'S', 'M', 'L', 'XL', 'XXL'] as GarmentSize[]).map((sz) => (
                <div key={sz} className="p-1 rounded bg-white border border-slate-200">
                  <span className="font-bold text-slate-900 block">{sz}</span>
                  <span className="text-teal-700 font-semibold">{gradedSets[sz].totalGarmentAreaSqMeters}m²</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Color-Coded Graded Nest Canvas (7 cols) */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <span className="text-xs font-mono font-bold text-teal-700">HPS ORIGIN ALIGNED</span>
              <h3 className="text-sm font-bold text-slate-900">{selectedPieceType} Graded Vector Stack</h3>
            </div>

            <div className="flex items-center gap-2">
              {/* Piece Selector */}
              <select
                value={selectedPieceType}
                onChange={(e) => setSelectedPieceType(e.target.value as any)}
                className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none"
              >
                <option value="Front Body">Front Body Panel</option>
                <option value="Back Body">Back Body Panel</option>
                <option value="Sleeve">Short Sleeve</option>
              </select>

              {/* Zoom */}
              <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
                <button
                  onClick={() => setZoomLevel((z) => Math.max(0.7, z - 0.1))}
                  className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                  title="Zoom Out"
                >
                  -
                </button>
                <span className="text-[11px] font-mono text-slate-500 w-12 text-center">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  onClick={() => setZoomLevel((z) => Math.min(1.8, z + 0.1))}
                  className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                  title="Zoom In"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Graded Nest Blueprint Canvas */}
          <div className="relative h-[430px] w-full rounded-lg bg-[#0b132b] overflow-hidden flex items-center justify-center border border-slate-800 p-4">
            <svg className="absolute inset-0 h-full w-full opacity-15 pointer-events-none">
              <defs>
                <pattern id="grade-nest-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#2dd4bf" strokeWidth="0.5" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grade-nest-grid)" />
            </svg>

            {/* Render stacked contours */}
            <div
              style={{
                transform: `scale(${zoomLevel})`,
                transition: 'transform 0.15s ease-out',
              }}
              className="relative"
            >
              <svg width="340" height="400" viewBox="-30 -20 180 220" className="overflow-visible">
                {(['XXL', 'XL', 'L', 'M', 'S', 'XS'] as GarmentSize[]).map((sz) => {
                  if (activeSizeFilter !== 'All' && activeSizeFilter !== sz) return null;

                  const targetPiece = gradedSets[sz].pieces.find((p) => p.category === selectedPieceType);
                  if (!targetPiece) return null;

                  const color = sizePalette[sz].color;
                  const isBase = sz === 'M';

                  return (
                    <g key={sz}>
                      <path
                        d={pointsToSvgPath(targetPiece.points)}
                        fill="none"
                        stroke={color}
                        strokeWidth={isBase ? '2.5' : '1.5'}
                        strokeOpacity={activeSizeFilter === sz ? 1 : isBase ? 0.95 : 0.75}
                      />
                      {/* Size text marker at bottom hem */}
                      <text
                        x={targetPiece.widthCm / 2 - 5}
                        y={targetPiece.heightCm + 8}
                        fill={color}
                        fontSize="6"
                        fontFamily="monospace"
                        fontWeight="bold"
                      >
                        {sz}
                      </text>
                    </g>
                  );
                })}

                {/* HPS Origin Crosshair */}
                <circle cx="0" cy="0" r="3" fill="#ef4444" />
                <line x1="-10" y1="0" x2="10" y2="0" stroke="#ef4444" strokeWidth="1" />
                <line x1="0" y1="-10" x2="0" y2="10" stroke="#ef4444" strokeWidth="1" />
                <text x="5" y="-5" fill="#ef4444" fontSize="6" fontFamily="monospace">
                  ORIGIN (HPS)
                </text>
              </svg>
            </div>

            {/* Bottom Color Legend */}
            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono bg-slate-950/85 backdrop-blur-xs px-3 py-1.5 rounded border border-slate-800">
              <div className="flex items-center gap-3">
                {(['XS', 'S', 'M', 'L', 'XL', 'XXL'] as GarmentSize[]).map((sz) => (
                  <div key={sz} className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sizePalette[sz].color }} />
                    <span className={sz === 'M' ? 'text-white font-bold' : 'text-slate-300'}>{sz}</span>
                  </div>
                ))}
              </div>
              <span className="text-teal-400">Non-uniform differential grading</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
