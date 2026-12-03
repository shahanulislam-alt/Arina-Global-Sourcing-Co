import React, { useState } from 'react';
import {
  Scissors,
  Download,
  Upload,
  ZoomIn,
  ZoomOut,
  RotateCw,
  CheckCircle2,
  Layers,
  ShieldCheck,
  Edit3,
  Save,
  FileCheck,
  AlertCircle,
  Eye,
  Ruler,
} from 'lucide-react';
import {
  MeasurementInputs,
  DEFAULT_TSHIRT_MEASUREMENTS_M,
  draftTShirtPattern,
  VectorPatternPiece,
  exportPiecesToRealDxf,
  pointsToSvgPath,
} from '../../services/patternDraftingEngine';
import { DemoBadge } from '../common/DemoBadge';

export const CadPatternDevelopment: React.FC = () => {
  const [measurements, setMeasurements] = useState<MeasurementInputs>(DEFAULT_TSHIRT_MEASUREMENTS_M);
  const [revision, setRevision] = useState('Rev 1.0');
  const [isApproved, setIsApproved] = useState(false);
  const [technicianName, setTechnicianName] = useState('Md. Aminul Islam (Senior CAD Technologist)');
  const [activeSize, setActiveSize] = useState<'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL'>('M');
  const [selectedPieceIndex, setSelectedPieceIndex] = useState(0);

  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [rotationAngle, setRotationAngle] = useState<number>(0);
  const [showSeamAllowance, setShowSeamAllowance] = useState(true);
  const [showGrainline, setShowGrainline] = useState(true);
  const [showNotches, setShowNotches] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Generate vector pattern pieces
  const pieces = draftTShirtPattern(measurements, activeSize, revision, isApproved);
  const selectedPiece: VectorPatternPiece = pieces[selectedPieceIndex] || pieces[0];

  const handleUpdateMeasurement = (field: keyof MeasurementInputs, value: number) => {
    setMeasurements((prev) => ({
      ...prev,
      [field]: value,
    }));
    // If measurements change, revert approval to Draft
    if (isApproved) {
      setIsApproved(false);
      setStatusNotice('Measurements updated: Pattern returned to Draft status awaiting re-approval.');
    }
  };

  const handleToggleApproval = () => {
    const nextApproved = !isApproved;
    setIsApproved(nextApproved);
    setStatusNotice(
      nextApproved
        ? `Pattern ${revision} (${activeSize}) approved by ${technicianName} for production nesting.`
        : `Pattern returned to Draft mode.`
    );
    setTimeout(() => setStatusNotice(null), 4000);
  };

  const handleExportDxf = () => {
    setIsExporting(true);
    setTimeout(() => {
      const dxfContent = exportPiecesToRealDxf(pieces);
      const blob = new Blob([dxfContent], { type: 'application/dxf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ArinaGlobal_Pattern_${activeSize}_${revision.replace(/\s+/g, '_')}.dxf`;
      a.click();
      setIsExporting(false);
      setStatusNotice(`ASTM/AAMA DXF file downloaded with exact vector geometry for all ${pieces.length} pieces.`);
      setTimeout(() => setStatusNotice(null), 4000);
    }, 400);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">2D CAD Geometric Pattern Drafting</h2>
            <DemoBadge label="GEOMETRIC BLOCK ENGINE" />
          </div>
          <p className="text-xs text-slate-500">
            Real apparel block drafting with vector geometry, seam offsets, shrinkage compensation, and technician sign-off.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Approval Action */}
          <button
            onClick={handleToggleApproval}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-colors ${
              isApproved
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{isApproved ? 'Technician Approved' : 'Sign-Off & Approve Pattern'}</span>
          </button>

          <button
            onClick={handleExportDxf}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 transition-colors shadow-xs"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isExporting ? 'Generating DXF...' : 'Export ASTM/AAMA DXF'}</span>
          </button>
        </div>
      </div>

      {statusNotice && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900 flex items-center justify-between">
          <span>{statusNotice}</span>
          <button onClick={() => setStatusNotice(null)} className="text-teal-700 font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Grid: Parameters / Pieces List / Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Pattern Pieces & Parametric Editing (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Piece Selector */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scissors className="h-4 w-4 text-teal-700" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Pattern Pieces ({pieces.length})
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-500">Base: {activeSize} • {revision}</span>
            </div>

            <div className="divide-y divide-slate-100">
              {pieces.map((piece, idx) => {
                const isSelected = idx === selectedPieceIndex;
                return (
                  <div
                    key={piece.id}
                    onClick={() => setSelectedPieceIndex(idx)}
                    className={`p-3.5 cursor-pointer transition-colors ${
                      isSelected ? 'bg-teal-50/60 border-l-3 border-teal-600' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-mono text-xs font-bold text-slate-800">{piece.code}</span>
                        <span className="text-xs font-semibold text-slate-900 ml-2">{piece.name}</span>
                      </div>
                      <span className="text-[11px] font-mono text-teal-700 font-semibold bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                        Cut: {piece.cutQuantity}
                      </span>
                    </div>

                    <div className="mt-2 grid grid-cols-3 gap-2 text-[11px] text-slate-600">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Dimensions</span>
                        <span className="font-mono font-medium">{piece.widthCm}×{piece.heightCm} cm</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Net Area</span>
                        <span className="font-mono font-medium">{piece.areaSqMeters} m²</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Perimeter</span>
                        <span className="font-mono font-medium">{piece.perimeterCm} cm</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Parametric Pattern Inputs */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3 text-xs">
            <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
              <span className="font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Edit3 className="h-3.5 w-3.5 text-teal-600" />
                <span>Parametric Measurements ({measurements.unit})</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">Live Vector Recompute</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-600 block text-[11px] mb-0.5">Body Length (HPS)</label>
                <input
                  type="number"
                  step="0.5"
                  value={measurements.bodyLengthHps}
                  onChange={(e) => handleUpdateMeasurement('bodyLengthHps', parseFloat(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label className="text-slate-600 block text-[11px] mb-0.5">1/2 Chest Width</label>
                <input
                  type="number"
                  step="0.5"
                  value={measurements.halfChestWidth}
                  onChange={(e) => handleUpdateMeasurement('halfChestWidth', parseFloat(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label className="text-slate-600 block text-[11px] mb-0.5">Across Shoulder</label>
                <input
                  type="number"
                  step="0.5"
                  value={measurements.acrossShoulder}
                  onChange={(e) => handleUpdateMeasurement('acrossShoulder', parseFloat(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label className="text-slate-600 block text-[11px] mb-0.5">Sleeve Length</label>
                <input
                  type="number"
                  step="0.5"
                  value={measurements.sleeveLength}
                  onChange={(e) => handleUpdateMeasurement('sleeveLength', parseFloat(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label className="text-slate-600 block text-[11px] mb-0.5">Armhole Straight</label>
                <input
                  type="number"
                  step="0.5"
                  value={measurements.armholeStraight}
                  onChange={(e) => handleUpdateMeasurement('armholeStraight', parseFloat(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label className="text-slate-600 block text-[11px] mb-0.5">Seam Allowance (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={measurements.seamAllowanceCm}
                  onChange={(e) => handleUpdateMeasurement('seamAllowanceCm', parseFloat(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
            </div>

            {/* Shrinkage Compensation */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="text-slate-600 block text-[11px] mb-0.5">Shrinkage Length (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={measurements.shrinkageLengthPct}
                  onChange={(e) => handleUpdateMeasurement('shrinkageLengthPct', parseFloat(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label className="text-slate-600 block text-[11px] mb-0.5">Shrinkage Width (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={measurements.shrinkageWidthPct}
                  onChange={(e) => handleUpdateMeasurement('shrinkageWidthPct', parseFloat(e.target.value) || 0)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1 font-mono text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Vector CAD Canvas (7 cols) */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-teal-700">{selectedPiece.code}</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    isApproved ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {isApproved ? 'TECHNICIAN APPROVED' : 'DRAFT IN REVIEW'}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900">{selectedPiece.name} (Size {activeSize})</h3>
            </div>

            {/* Display View Toggles */}
            <div className="flex items-center gap-2 text-xs">
              <label className="flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showSeamAllowance}
                  onChange={(e) => setShowSeamAllowance(e.target.checked)}
                  className="rounded text-teal-600"
                />
                <span>Seam Line</span>
              </label>
              <label className="flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showGrainline}
                  onChange={(e) => setShowGrainline(e.target.checked)}
                  className="rounded text-teal-600"
                />
                <span>Grainline</span>
              </label>
              <label className="flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showNotches}
                  onChange={(e) => setShowNotches(e.target.checked)}
                  className="rounded text-teal-600"
                />
                <span>Notches</span>
              </label>

              {/* Controls */}
              <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
                <button
                  onClick={() => setZoomLevel((z) => Math.max(0.6, z - 0.15))}
                  className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                  title="Zoom Out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setZoomLevel((z) => Math.min(2.0, z + 0.15))}
                  className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                  title="Zoom In"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setRotationAngle((a) => (a + 90) % 360)}
                  className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                  title="Rotate 90°"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Canvas SVG */}
          <div className="relative h-[420px] w-full rounded-lg bg-[#0b132b] overflow-hidden flex items-center justify-center border border-slate-800 p-4">
            {/* Engineering Millimeter Grid */}
            <svg className="absolute inset-0 h-full w-full opacity-20 pointer-events-none">
              <defs>
                <pattern id="cad-grid-lines" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#2dd4bf" strokeWidth="0.5" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#cad-grid-lines)" />
            </svg>

            {/* Geometric Vector Display */}
            <div
              style={{
                transform: `scale(${zoomLevel}) rotate(${rotationAngle}deg)`,
                transition: 'transform 0.15s ease-out',
              }}
              className="relative"
            >
              <svg
                width={selectedPiece.widthCm * 3 + 40}
                height={selectedPiece.heightCm * 3 + 40}
                viewBox={`-20 -20 ${selectedPiece.widthCm + 40} ${selectedPiece.heightCm + 40}`}
                className="overflow-visible"
              >
                {/* Seam Allowance Offset (Outer Dashed Contour) */}
                {showSeamAllowance && (
                  <path
                    d={pointsToSvgPath(selectedPiece.points)}
                    fill="none"
                    stroke="#2dd4bf"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                  />
                )}

                {/* Net Cutting Outline (Solid Vector) */}
                <path
                  d={pointsToSvgPath(selectedPiece.points)}
                  fill="#0d9488"
                  fillOpacity="0.22"
                  stroke="#ffffff"
                  strokeWidth="2.2"
                />

                {/* Vertex Points */}
                {selectedPiece.points.map((pt, i) => (
                  <circle key={i} cx={pt.x} cy={pt.y} r="2" fill="#38bdf8" />
                ))}

                {/* Grainline */}
                {showGrainline && (
                  <g>
                    <line
                      x1={selectedPiece.grainline.start.x}
                      y1={selectedPiece.grainline.start.y}
                      x2={selectedPiece.grainline.end.x}
                      y2={selectedPiece.grainline.end.y}
                      stroke="#facc15"
                      strokeWidth="2"
                    />
                    <circle cx={selectedPiece.grainline.start.x} cy={selectedPiece.grainline.start.y} r="3" fill="#facc15" />
                    <circle cx={selectedPiece.grainline.end.x} cy={selectedPiece.grainline.end.y} r="3" fill="#facc15" />
                    <text
                      x={selectedPiece.grainline.start.x + 5}
                      y={(selectedPiece.grainline.start.y + selectedPiece.grainline.end.y) / 2}
                      fill="#fef08a"
                      fontSize="7"
                      fontFamily="monospace"
                    >
                      GRAIN
                    </text>
                  </g>
                )}

                {/* Notches */}
                {showNotches &&
                  selectedPiece.notches.map((n) => (
                    <g key={n.id}>
                      <circle cx={n.position.x} cy={n.position.y} r="3.5" fill="#ef4444" stroke="#ffffff" strokeWidth="1" />
                      <line
                        x1={n.position.x - 3}
                        y1={n.position.y}
                        x2={n.position.x + 3}
                        y2={n.position.y}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                    </g>
                  ))}

                {/* Piece Label */}
                <text
                  x={selectedPiece.widthCm / 2 - 15}
                  y={selectedPiece.heightCm / 2}
                  fill="#ffffff"
                  fontSize="8"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  {selectedPiece.name} [{selectedPiece.size}]
                </text>
                <text
                  x={selectedPiece.widthCm / 2 - 15}
                  y={selectedPiece.heightCm / 2 + 12}
                  fill="#2dd4bf"
                  fontSize="7"
                  fontFamily="monospace"
                >
                  {selectedPiece.areaSqMeters} m² · SA {selectedPiece.seamAllowanceCm}cm
                </text>
              </svg>
            </div>

            {/* On-Canvas Status Legend */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[10px] font-mono text-slate-300 bg-slate-950/80 backdrop-blur-xs px-3 py-1.5 rounded border border-slate-800">
              <div className="flex items-center gap-3">
                <span>Scale: {Math.round(zoomLevel * 100)}%</span>
                <span>Perimeter: {selectedPiece.perimeterCm}cm</span>
                <span className="text-teal-400">Vertices: {selectedPiece.points.length}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-amber-300">Grainline 0° (Straight)</span>
                <span className="text-slate-400">•</span>
                <span>{selectedPiece.notches.length} Notches</span>
              </div>
            </div>
          </div>

          {/* Technical Sign-Off Footer */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <div className="flex items-center gap-2">
              <FileCheck className="h-4 w-4 text-teal-700" />
              <div>
                <span className="font-semibold text-slate-900">Pattern Revision Status:</span>
                <span className="text-slate-600 ml-1">
                  {isApproved ? `Approved by ${technicianName}` : 'Requires CAD Technologist approval before cutting marker release'}
                </span>
              </div>
            </div>

            <button
              onClick={handleToggleApproval}
              className="text-xs font-semibold text-teal-700 hover:text-teal-900 underline"
            >
              {isApproved ? 'Revoke Approval' : 'Authorize Now'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
