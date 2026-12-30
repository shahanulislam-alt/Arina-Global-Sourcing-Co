import React from 'react';
import { FileText, Upload } from 'lucide-react';
import { parseSizeRatio, type SizeRatio } from '../../services/sizeRatio';
import type { CostSheet } from '../../services/fobCostSheet';

export interface CostSheetFields {
  imageDataUrl?: string;
  season: string;
  ratioText: string;
  pictureChanged?: boolean;
  ratioChanged?: boolean;
}

/** Picture, season and size ratio for the PDF, with the size-wise quantity shown before download. */
export const CostSheetPanel: React.FC<{
  fields: CostSheetFields;
  onChange: (next: Partial<CostSheetFields>) => void;
  onPicture: (file: File) => void;
  sheet: CostSheet;
  warnings: string[];
  orderNumber?: string;
  imageSource?: string;
  ratioSource?: string;
  busy: boolean;
  blocked: string;
  error: string;
  onDownload: (audience: 'internal' | 'buyer') => void;
}> = ({ fields, onChange, onPicture, sheet, warnings, orderNumber, imageSource, ratioSource, busy, blocked, error, onDownload }) => {
  let ratioError = '';
  try { parseSizeRatio(fields.ratioText); } catch (e) { ratioError = e instanceof Error ? e.message : 'Check the size ratio.'; }
  const sizes = Object.entries(sheet.sizeQuantities);
  return (
    <section aria-label="FOB cost sheet PDF" className="rounded-xl border-2 border-teal-600 bg-white p-5 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Two costing sheets</h2>
          {!blocked && <p className="font-semibold text-slate-900">Our cost ${sheet.costPerPc.toFixed(2)} + {sheet.upliftPct}% = customer price ${sheet.fobPerPc.toFixed(2)} per piece</p>}
          <p className="text-slate-600">Picture, season and size ratio are filled from CAD Studio, the Style Library and your order.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy || !!blocked} onClick={() => onDownload('internal')} className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 font-bold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">
            <FileText className="h-4 w-4" /> Internal sheet (our cost)
          </button>
          <button type="button" disabled={busy || !!blocked} onClick={() => onDownload('buyer')} className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700 bg-white px-3.5 py-2 font-bold text-teal-800 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50">
            <FileText className="h-4 w-4" /> Customer sheet{sheet.upliftPct > 0 ? ` (+${sheet.upliftPct}%)` : ''}
          </button>
        </div>
      </div>
      {(blocked || error) && <p role="alert" className="font-semibold text-rose-700">{error || blocked}</p>}
      <div className="grid gap-4 sm:grid-cols-[9rem_1fr]">
        <div className="space-y-2">
          <div className="flex h-44 w-36 items-center justify-center overflow-hidden rounded-lg border border-slate-300 bg-slate-50 text-center text-slate-500">
            {fields.imageDataUrl ? <img src={fields.imageDataUrl} alt={`Style ${sheet.styleNumber}`} className="h-full w-full object-contain" /> : busy ? 'Loading…' : 'No picture'}
          </div>
          {imageSource && <p className="w-36 text-center text-slate-600">From: {imageSource}</p>}
          <label className="inline-flex w-36 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-2 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 focus-within:ring-2 focus-within:ring-teal-600">
            <Upload className="h-3.5 w-3.5" /> {fields.imageDataUrl ? 'Change picture' : 'Add picture'}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) onPicture(f); e.target.value = ''; }} />
          </label>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="font-semibold text-slate-700">Season
              <input value={fields.season} onChange={(e) => onChange({ season: e.target.value })} placeholder="e.g. AW27" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-normal text-slate-900" />
            </label>
            <label className="font-semibold text-slate-700">Size ratio
              <input value={fields.ratioText} aria-invalid={!!ratioError} onChange={(e) => onChange({ ratioText: e.target.value, ratioChanged: true })} placeholder="S:1, M:2, L:2, XL:1" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-normal text-slate-900" />
              {ratioSource && <span className="mt-1 block font-normal text-slate-600">From: {ratioSource}</span>}
            </label>
          </div>
          {ratioError && <p role="alert" className="font-semibold text-rose-700">{ratioError}</p>}
          {sizes.length > 0 && (
            <div className="overflow-x-auto">
              <table className="text-center">
                <thead><tr className="bg-slate-100 text-slate-700">{sizes.map(([s]) => <th key={s} className="px-3 py-1.5">{s}</th>)}<th className="px-3 py-1.5">Total</th></tr></thead>
                <tbody><tr className="font-mono font-bold text-slate-900">{sizes.map(([s, q]) => <td key={s} className="px-3 py-1.5">{q.toLocaleString()}</td>)}<td className="px-3 py-1.5">{sizes.reduce((a, [, q]) => a + q, 0).toLocaleString()}</td></tr></tbody>
              </table>
              <p className="mt-1 text-slate-500">{sheet.sizeQuantitiesFromOrder ? `Quantities from order ${orderNumber}.` : 'Quantities from the size ratio.'}</p>
            </div>
          )}
          {warnings.length > 0 && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-amber-900">
              <strong>Check before sending</strong>
              <ul className="list-disc pl-4">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export function ratioOrEmpty(text: string): SizeRatio {
  try { return parseSizeRatio(text); } catch { return {}; }
}
