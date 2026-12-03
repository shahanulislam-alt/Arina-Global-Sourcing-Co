import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  X,
  Scissors,
  Sparkles,
  Ruler,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { Buyer, GarmentCategory, PomSpec } from '../../types';
import {
  ALL_PRODUCT_CATEGORIES,
  STYLE_PRESETS,
} from '../../services/partConsumptionEngine';

export interface CreateCadStylePayload {
  styleNumber: string;
  styleName: string;
  buyerName: string;
  buyerId: string;
  productCategory: string;
  season: string;
  gender: 'Men' | 'Women' | 'Kids' | 'Unisex';
  unit: 'cm' | 'inches';
  fabricType: string;
  composition: string;
  gsm: number;
  cuttableWidthInches: number;
  shrinkageLengthPct: number;
  shrinkageWidthPct: number;
  layDirection: 'One-Way (Nap / Print Directional)' | 'Two-Way (Symmetrical / Interlocking)';
  orderQuantity: number;
  specs: PomSpec[];
}

interface CreateCadStyleModalProps {
  isOpen: boolean;
  onClose: () => void;
  buyers: Buyer[];
  onCreateStyle: (payload: CreateCadStylePayload) => void;
}

const DEFAULT_BLANK_POMS: PomSpec[] = [
  { code: 'POM-01', description: '1/2 Chest (2.5cm below armhole)', tol: 1.0, xs: 50, s: 52.5, m: 55, l: 57.5, xl: 60.5, xxl: 63.5 },
  { code: 'POM-02', description: 'Body Length (HPS to bottom edge)', tol: 1.5, xs: 68, s: 70, m: 72, l: 74, xl: 76.5, xxl: 79 },
  { code: 'POM-03', description: 'Across Shoulder (Seam to seam)', tol: 0.8, xs: 44, s: 46, m: 48, l: 50, xl: 52.5, xxl: 55 },
  { code: 'POM-04', description: 'Sleeve Length (From shoulder seam)', tol: 0.5, xs: 22, s: 23, m: 24, l: 25, xl: 26, xxl: 27 },
];

export const CreateCadStyleModal: React.FC<CreateCadStyleModalProps> = ({
  isOpen,
  onClose,
  buyers,
  onCreateStyle,
}) => {
  const [styleNumber, setStyleNumber] = useState('');
  const [styleName, setStyleName] = useState('');
  const [buyerName, setBuyerName] = useState(buyers[0]?.name || 'H&M Hennes & Mauritz GBC');
  const [productCategory, setProductCategory] = useState<string>(ALL_PRODUCT_CATEGORIES[0]);
  const [season, setSeason] = useState('SS28');
  const [gender, setGender] = useState<'Men' | 'Women' | 'Kids' | 'Unisex'>('Unisex');
  const [unit, setUnit] = useState<'cm' | 'inches'>('cm');

  const [fabricType, setFabricType] = useState('Single Jersey (100% Combed Compact)');
  const [composition, setComposition] = useState('100% Combed Cotton');
  const [gsm, setGsm] = useState(220);
  const [cuttableWidthInches, setCuttableWidthInches] = useState(64);
  const [shrinkageLengthPct, setShrinkageLengthPct] = useState(-3.0);
  const [shrinkageWidthPct, setShrinkageWidthPct] = useState(-2.0);
  const [layDirection, setLayDirection] = useState<
    'One-Way (Nap / Print Directional)' | 'Two-Way (Symmetrical / Interlocking)'
  >('Two-Way (Symmetrical / Interlocking)');
  const [orderQuantity, setOrderQuantity] = useState(10000);

  const [brandPoms, setBrandPoms] = useState<PomSpec[]>(DEFAULT_BLANK_POMS);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const suffix = String(Math.floor(100 + Math.random() * 900));
    setStyleNumber(`AGS-${new Date().getFullYear()}-${suffix}`);
    setStyleName('');
    setBuyerName(buyers[0]?.name || 'Custom Brand Buyer');
    setError(null);
  }, [isOpen, buyers]);

  if (!isOpen) return null;

  const handleLoadCategoryBenchmark = (cat: string) => {
    const preset =
      STYLE_PRESETS.find((p) => p.productCategory === cat) || STYLE_PRESETS[0];
    setFabricType(preset.fabricType);
    setComposition(preset.composition);
    setGsm(preset.gsm);
    setCuttableWidthInches(preset.cuttableWidthInches);
    setShrinkageLengthPct(preset.shrinkageLengthPct);
    setShrinkageWidthPct(preset.shrinkageWidthPct);
    setLayDirection(preset.layDirection);
    setBrandPoms(preset.specs.map((s) => ({ ...s })));
  };

  const handleUpdatePom = (idx: number, field: keyof PomSpec, value: string | number) => {
    setBrandPoms((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const handleAddPomRow = () => {
    setBrandPoms((prev) => [
      ...prev,
      {
        code: `POM-${String(prev.length + 1).padStart(2, '0')}`,
        description: '',
        tol: 1.0,
        xs: 0,
        s: 0,
        m: 0,
        l: 0,
        xl: 0,
        xxl: 0,
      },
    ]);
  };

  const handleRemovePomRow = (idx: number) => {
    if (brandPoms.length <= 1) return;
    setBrandPoms((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!styleNumber.trim() || !styleName.trim() || !buyerName.trim()) {
      setError('Please enter Style No, Style Name, and Brand / Buyer Name.');
      return;
    }

    const validPoms = brandPoms
      .map((p, idx) => ({
        ...p,
        code: p.code.trim() || `POM-${String(idx + 1).padStart(2, '0')}`,
        description: p.description.trim() || `Measurement Point ${idx + 1}`,
      }))
      .filter((p) => p.m > 0 || p.s > 0 || p.xs > 0 || p.l > 0);

    if (validPoms.length === 0) {
      setError('Please enter at least one measurement row with size values (M / XS / S / L).');
      return;
    }

    const matchedBuyer = buyers.find(
      (b) => b.name.toLowerCase() === buyerName.trim().toLowerCase()
    );

    onCreateStyle({
      styleNumber: styleNumber.trim().toUpperCase(),
      styleName: styleName.trim(),
      buyerName: buyerName.trim(),
      buyerId: matchedBuyer?.id || `b-custom-${Date.now()}`,
      productCategory,
      season: season.trim() || 'SS28',
      gender,
      unit,
      fabricType: fabricType.trim() || 'Single Jersey',
      composition: composition.trim() || '100% Cotton',
      gsm: Number(gsm) || 200,
      cuttableWidthInches: Number(cuttableWidthInches) || 60,
      shrinkageLengthPct: Number(shrinkageLengthPct) || 0,
      shrinkageWidthPct: Number(shrinkageWidthPct) || 0,
      layDirection,
      orderQuantity: Number(orderQuantity) || 1000,
      specs: validPoms,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-style-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#0f284e] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
              <Scissors className="h-5 w-5" />
            </div>
            <div>
              <h2 id="create-style-modal-title" className="text-base font-bold">
                Create New Style &amp; Brand Measurement Chart
              </h2>
              <p className="text-[11px] text-slate-300">
                Input style metadata, fabric quality, and full brand POM measurements to generate CAD body part-by-part consumption.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 font-semibold text-rose-800">
                {error}
              </div>
            )}

            {/* Section 1: Style & Brand Info */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider text-[#0f284e] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                  1. Style &amp; Brand Identification
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Style No <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={styleNumber}
                    onChange={(e) => setStyleNumber(e.target.value)}
                    placeholder="e.g. ZARA-SS28-104"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Style Name / Garment Description <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={styleName}
                    onChange={(e) => setStyleName(e.target.value)}
                    placeholder="e.g. Heavyweight Boxy Drop-Shoulder Crew Tee"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Brand / Buyer Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    list="arina-buyers-list"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Type or select brand..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  <datalist id="arina-buyers-list">
                    {buyers.map((b) => (
                      <option key={b.id} value={b.name} />
                    ))}
                  </datalist>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Garment Category (For CAD Part Deduction)
                  </label>
                  <select
                    value={productCategory}
                    onChange={(e) => {
                      const nextCat = e.target.value;
                      setProductCategory(nextCat);
                      handleLoadCategoryBenchmark(nextCat);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    {ALL_PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Season</label>
                    <input
                      type="text"
                      value={season}
                      onChange={(e) => setSeason(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as any)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-slate-900 focus:border-teal-600 focus:outline-none"
                    >
                      <option value="Unisex">Unisex</option>
                      <option value="Women">Women</option>
                      <option value="Men">Men</option>
                      <option value="Kids">Kids</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Fabric Quality & Order Params */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <span className="font-bold uppercase tracking-wider text-[#0f284e] flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-teal-600" />
                2. Fabric Quality &amp; Spreading Parameters
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Fabric Quality / Construction <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fabricType}
                    onChange={(e) => setFabricType(e.target.value)}
                    placeholder="e.g. Single Jersey, French Terry, Oxford Poplin, Stretch Twill..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Yarn / Fiber Composition
                  </label>
                  <input
                    type="text"
                    value={composition}
                    onChange={(e) => setComposition(e.target.value)}
                    placeholder="e.g. 95% Organic Cotton / 5% Elastane"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fabric GSM *</label>
                  <input
                    type="number"
                    min={50}
                    max={900}
                    value={gsm}
                    onChange={(e) => setGsm(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Width (In)</label>
                  <input
                    type="number"
                    min={30}
                    max={100}
                    value={cuttableWidthInches}
                    onChange={(e) => setCuttableWidthInches(parseFloat(e.target.value) || 60)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Shrink L%</label>
                  <input
                    type="number"
                    step="0.5"
                    value={shrinkageLengthPct}
                    onChange={(e) => setShrinkageLengthPct(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Shrink W%</label>
                  <input
                    type="number"
                    step="0.5"
                    value={shrinkageWidthPct}
                    onChange={(e) => setShrinkageWidthPct(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Order Qty</label>
                  <input
                    type="number"
                    step="100"
                    value={orderQuantity}
                    onChange={(e) => setOrderQuantity(parseInt(e.target.value, 10) || 0)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Lay Mode</label>
                  <select
                    value={layDirection}
                    onChange={(e) => setLayDirection(e.target.value as any)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="Two-Way (Symmetrical / Interlocking)">2-Way</option>
                    <option value="One-Way (Nap / Print Directional)">1-Way</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 3: Full Brand Measurement Chart */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold uppercase tracking-wider text-[#0f284e] flex items-center gap-1.5">
                    <Ruler className="h-3.5 w-3.5 text-teal-600" />
                    3. Brand Full Measurement Chart ({brandPoms.length} Points of Measure)
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Enter or customize all brand measurement rows across XS – XXL. CAD garment parts calibrate directly from these measurements.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center rounded-lg bg-slate-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setUnit('cm')}
                      className={`px-2.5 py-1 rounded font-semibold ${
                        unit === 'cm' ? 'bg-[#0f284e] text-white' : 'text-slate-600'
                      }`}
                    >
                      CM
                    </button>
                    <button
                      type="button"
                      onClick={() => setUnit('inches')}
                      className={`px-2.5 py-1 rounded font-semibold ${
                        unit === 'inches' ? 'bg-[#0f284e] text-white' : 'text-slate-600'
                      }`}
                    >
                      Inches
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLoadCategoryBenchmark(productCategory)}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Load Category POMs
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setBrandPoms([
                        {
                          code: 'POM-01',
                          description: '',
                          tol: 1.0,
                          xs: 0,
                          s: 0,
                          m: 0,
                          l: 0,
                          xl: 0,
                          xxl: 0,
                        },
                      ])
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Clear Chart
                  </button>

                  <button
                    type="button"
                    onClick={handleAddPomRow}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 font-bold text-white hover:bg-teal-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add POM Row</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-64 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-[#0f1c3f] text-white z-10">
                    <tr>
                      <th className="py-2 px-2.5">Code</th>
                      <th className="py-2 px-2.5 min-w-[190px]">Point of Measure (Brand Spec)</th>
                      <th className="py-2 px-1.5 text-center">Tol</th>
                      <th className="py-2 px-1.5 text-center">XS</th>
                      <th className="py-2 px-1.5 text-center">S</th>
                      <th className="py-2 px-1.5 text-center bg-teal-600">M (Base)</th>
                      <th className="py-2 px-1.5 text-center">L</th>
                      <th className="py-2 px-1.5 text-center">XL</th>
                      <th className="py-2 px-1.5 text-center">XXL</th>
                      <th className="py-2 px-1.5 text-center">Del</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {brandPoms.map((pom, idx) => (
                      <tr key={idx}>
                        <td className="p-1.5">
                          <input
                            type="text"
                            value={pom.code}
                            onChange={(e) => handleUpdatePom(idx, 'code', e.target.value)}
                            className="w-20 rounded border border-slate-300 px-2 py-1 font-mono font-bold text-slate-800"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="text"
                            value={pom.description}
                            onChange={(e) => handleUpdatePom(idx, 'description', e.target.value)}
                            placeholder="e.g. 1/2 Chest 2.5cm below armhole"
                            className="w-full rounded border border-slate-300 px-2 py-1 text-slate-800"
                          />
                        </td>
                        {(['tol', 'xs', 's', 'm', 'l', 'xl', 'xxl'] as const).map((sz) => (
                          <td
                            key={sz}
                            className={`p-1 ${sz === 'm' ? 'bg-teal-50/70' : ''}`}
                          >
                            <input
                              type="number"
                              step="0.5"
                              value={pom[sz]}
                              onChange={(e) =>
                                handleUpdatePom(idx, sz, parseFloat(e.target.value) || 0)
                              }
                              className={`w-14 rounded border px-1 py-1 text-center font-mono ${
                                sz === 'm'
                                  ? 'border-teal-400 bg-white font-bold text-teal-900'
                                  : 'border-slate-300 text-slate-800'
                              }`}
                            />
                          </td>
                        ))}
                        <td className="p-1.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemovePomRow(idx)}
                            disabled={brandPoms.length <= 1}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                            title="Delete POM row"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5 text-xs">
            <span className="text-slate-500">
              Saves style to Style Library &amp; calculates body part-by-part CAD consumption automatically.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-5 py-2 font-bold text-white shadow-xs hover:bg-teal-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Save Style &amp; Generate CAD Consumption</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
